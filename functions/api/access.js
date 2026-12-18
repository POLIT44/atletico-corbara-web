import { access } from '../../server/access.mjs'
import { neonQuery } from '../../server/partite.mjs'

export async function onRequest({request,env}){
  try{return await access(request,env,neonQuery(env.ATC_WRITE_DATABASE_URL),{ip:request.headers.get('CF-Connecting-IP')})}
  catch{return Response.json({ok:false},{status:503,headers:{'Cache-Control':'no-store'}})}
}
