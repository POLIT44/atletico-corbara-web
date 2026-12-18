import { access, adminAccess } from './access.mjs'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { administer } from './admin.mjs'
import { neonQuery, readArchive } from './partite.mjs'

export function localArchivePlugin(env) {
  const connection=env.DATABASE_URL
  let db
  let ready
  async function localQuery(sql, params) {
    if (!ready) {
      db = new PGlite('./.atc-data')
      ready = Promise.all(['db/001_partite.sql','db/002_accesso.sql'].map(path=>readFile(path,'utf8'))).then(schemas=>db.exec(schemas.join('\n')))
    }
    await ready
    return (await db.query(sql,params)).rows
  }
  const query = connection ? neonQuery(connection) : localQuery
  return {
    name: 'atc-archive',
    configureServer(server) {
      for(const path of ['/api/access','/api/admin']){
        server.middlewares.use(path,async(req,res)=>{
          try{
            let body=''
            for await(const part of req){body+=part;if(body.length>32000){res.writeHead(413);res.end();return}}
            const address=req.socket.remoteAddress
            const request=new Request('http://'+req.headers.host+path+new URL(req.url,'http://localhost').search,{method:req.method,headers:req.headers,body:body||undefined})
            const result=path==='/api/access'
              ? await access(request,env,query,{ip:address,loopback:!connection && ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(address)})
              : connection ? new Response(null,{status:403}) : await adminAccess(request,env,query,async input=>{
                await localQuery('SELECT 1',[])
                return administer(db,input)
              })
            const headers=Object.fromEntries(result.headers)
            if(result.headers.has('set-cookie')) headers['set-cookie']=result.headers.getSetCookie()
            res.writeHead(result.status,headers)
            res.end(await result.text())
          }catch{res.writeHead(503);res.end()}
        })
      }
      server.middlewares.use('/api/partite',async(req,res)=>{
        if(req.method!=='GET'){ res.writeHead(405,{Allow:'GET'}); res.end(); return }
        try {
          const result = await readArchive(new URL(req.url,'http://localhost'), query)
          res.writeHead(result.status,{'Content-Type':'application/json'})
          res.end(await result.text())
        } catch {
          res.writeHead(503,{'Content-Type':'application/json'})
          res.end(JSON.stringify({error:'archive_unavailable'}))
        }
      })
    },
    async closeBundle(){ if(db) await db.close() }
  }
}
