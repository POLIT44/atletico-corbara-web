import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
import {access,adminAccess} from '../server/access.mjs'
const db=await PGlite.create()
await db.exec(await readFile('db/002_accesso.sql','utf8'))
const query=async(s,p)=>(await db.query(s,p)).rows
const origin='http://127.0.0.1:5174'
const env={ATC_GOOGLE_CLIENT_ID:'test',ATC_GOOGLE_CLIENT_SECRET:'fixture',ATC_ADMIN_EMAILS:'admin@example.test',ATC_ADMIN_PLAYERS:'{"admin@example.test":8}'}
const opts={loopback:true,ip:'test'}
const req=(body,cookie='')=>new Request(origin+'/api/access',{method:body?'POST':'GET',headers:{origin,cookie,'Content-Type':'application/json'},body:body&&JSON.stringify(body)})
for(const role of ['user','admin']){
  const email=role+'@example.test'
  const start=await access(req({action:'google'}),env,query,opts)
  const destination=new URL((await start.json()).url)
  assert.equal(destination.origin,'https://accounts.google.com')
  const browserCookie=start.headers.get('set-cookie').split(';')[0]
  const callback=new URL(destination.searchParams.get('redirect_uri'))
  callback.searchParams.set('code','fixture')
  const returned=()=>access(new Request(callback,{headers:{cookie:browserCookie}}),env,query,opts)
  assert.equal((await returned()).headers.get('location'),'/#accesso-errore')
  callback.searchParams.set('state',destination.searchParams.get('state'))
  const originalFetch=globalThis.fetch
  let session
  try{
    globalThis.fetch=async url=>{
      if(url==='https://oauth2.googleapis.com/token')return Response.json({access_token:'fixture'})
      assert.equal(url,'https://openidconnect.googleapis.com/v1/userinfo')
      return Response.json({sub:role,email,email_verified:true,hd:'example.test',name:'Prova'})
    }
    session=await returned()
  }finally{globalThis.fetch=originalFetch}
  assert.equal(session.headers.get('location'),'/#home')
  const cookie=session.headers.getSetCookie().find(c=>c.startsWith('atc_google=')).split(';')[0]
  const current=await (await access(req(null,cookie),env,query,opts)).json()
  assert.equal(current.user.admin,role==='admin')
  const check=()=>adminAccess(req({action:'vote',voter:777},cookie),env,query,async input=>({voter:input.voter}))
  if(role==='admin'){
    assert.equal((await (await check()).json()).voter,8)
    env.ATC_ADMIN_EMAILS=''
  }
  assert.equal((await check()).status,403)
  await access(req({action:'logout'},cookie),env,query,opts)
  assert.equal((await (await access(req(null,cookie),env,query,opts)).json()).user,null)
}
assert.equal((await adminAccess(req({action:'list'}),env,query,()=>{})).status,403)
await db.close()
console.log('Accesso, sessioni, permessi, revoca e uscita OK')

