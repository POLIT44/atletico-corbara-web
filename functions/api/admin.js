import { Client } from '@neondatabase/serverless'
import { adminAccess } from '../../server/access.mjs'
import { administer } from '../../server/admin.mjs'
import { neonQuery } from '../../server/partite.mjs'

export async function onRequest({request,env}){
  try{return await adminAccess(request,env,neonQuery(env.ATC_WRITE_DATABASE_URL),input=>administer({
    async transaction(work){
      const client=new Client({connectionString:env.ATC_WRITE_DATABASE_URL})
      await client.connect()
      try{
        await client.query('BEGIN')
        const result=await work(client)
        await client.query('COMMIT')
        return result
      }catch(error){await client.query('ROLLBACK');throw error}
      finally{await client.end()}
    }
  },input))}
  catch{return Response.json({ok:false},{status:503})}
}
