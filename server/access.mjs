const hex = bytes => Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
const token = () => hex(crypto.getRandomValues(new Uint8Array(32)))
const digest = async value => hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))))
const reply = (data,status=200,headers={}) => Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}})
const fail = status => reply({ok:false},status)
function admins(env){
  return (env.ATC_ADMIN_EMAILS||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean)
}
function cookie(request){
  return request.headers.get('cookie')?.match(/(?:^|; )atc_google=([0-9a-f]{64})(?:;|$)/)?.[1]
}
export async function identity(request,env,query){
  const key=cookie(request)
  if(!key)return null
  const [row]=await query('SELECT a.email,a.name,s.admin FROM atc_sessions s JOIN atc_accounts a USING(email) WHERE digest=$1 AND expires>now()',[await digest(key)])
  if(!row)return null
  const admin=row.admin && admins(env).includes(row.email)
  return {...row,admin,playerId:admin ? Number(JSON.parse(env.ATC_ADMIN_PLAYERS||'{}')[row.email])||null : null}
}
export async function access(request,env,query,options={}){
  const url=new URL(request.url)
  const local=options.loopback===true && ['localhost','127.0.0.1'].includes(url.hostname)
  const secure=url.protocol==='https:'
  const makeCookie=(name,key,age)=>name+'='+key+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(secure?'; Secure':'')
  const configured=Boolean(env.ATC_GOOGLE_CLIENT_ID && env.ATC_GOOGLE_CLIENT_SECRET)
  const origin=local ? url.origin : env.ATC_PUBLIC_ORIGIN
  const redirectUri=origin+'/api/access?callback=1'
  if(request.method==='GET' && !url.searchParams.has('callback'))
    return reply({user:await identity(request,env,query),configured})
  if(!local && (!secure || origin!==url.origin))return fail(403)
  if(request.method==='GET'){
    const headers=new Headers({'Cache-Control':'no-store','Referrer-Policy':'no-referrer',Location:'/#accesso-errore'})
    const proof=request.headers.get('cookie')?.match(/(?:^|; )atc_oauth=([0-9a-f]{64})(?:;|$)/)?.[1]
    headers.append('Set-Cookie',makeCookie('atc_oauth','',0))
    if(configured && proof && url.searchParams.get('state')===await digest('state:'+proof) && url.searchParams.has('code')){
      const result=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({
        client_id:env.ATC_GOOGLE_CLIENT_ID,client_secret:env.ATC_GOOGLE_CLIENT_SECRET,grant_type:'authorization_code',
        redirect_uri:redirectUri,code:url.searchParams.get('code'),code_verifier:proof
      })})
      if(result.ok){
        const {access_token}=await result.json()
        const info=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+access_token}})
        if(info.ok){
          const profile=await info.json()
          if(profile.sub && profile.email_verified===true && typeof profile.email==='string'){
            const email=profile.email.toLowerCase()
            const admin=admins(env).includes(email) && (email.endsWith('@gmail.com') || Boolean(profile.hd))
            const key=token()
            await query('DELETE FROM atc_sessions WHERE expires<=now()',[])
            const rows=await query(`WITH account AS (INSERT INTO atc_accounts(email,name,google_sub) VALUES($1,$2,$3)
              ON CONFLICT(email) DO UPDATE SET name=excluded.name,google_sub=excluded.google_sub
              WHERE atc_accounts.google_sub IS NULL OR atc_accounts.google_sub=excluded.google_sub RETURNING email)
              INSERT INTO atc_sessions SELECT $4,email,$5,now()+interval '30 days' FROM account RETURNING admin`,
              [email,profile.given_name||profile.name?.trim().split(/\s+/)[0]||email.split('@')[0],profile.sub,await digest(key),admin])
            if(rows.length){
              headers.append('Set-Cookie',makeCookie('atc_google',key,2592000))
              headers.set('Location','/#home')
            }
          }
        }
      }
    }
    return new Response(null,{status:303,headers})
  }
  if(request.method!=='POST'||request.headers.get('origin')!==url.origin||request.headers.get('content-type')!=='application/json')return fail(403)
  const body=await request.json()
  if(body.action==='logout'){
    if(cookie(request))await query('DELETE FROM atc_sessions WHERE digest=$1',[await digest(cookie(request))])
    return reply({user:null},200,{'Set-Cookie':makeCookie('atc_google','',0)})
  }
  if(body.action!=='google')return fail(400)
  if(!configured)return fail(503)
  const proof=token()
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(proof))
  const challenge=btoa(String.fromCharCode(...new Uint8Array(hash))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
  const params=new URLSearchParams({client_id:env.ATC_GOOGLE_CLIENT_ID,redirect_uri:redirectUri,
    response_type:'code',scope:'openid email profile',prompt:'select_account',state:await digest('state:'+proof),
    code_challenge_method:'S256',code_challenge:challenge})
  return reply({url:'https://accounts.google.com/o/oauth2/v2/auth?'+params},200,{'Set-Cookie':makeCookie('atc_oauth',proof,600)})
}
export async function adminAccess(request,env,query,run){
  if(request.method!=='POST'||request.headers.get('origin')!==new URL(request.url).origin||request.headers.get('content-type')!=='application/json')return fail(403)
  const user=await identity(request,env,query)
  if(!user?.admin)return fail(403)
  const input=await request.json()
  if(input.action==='pending'){
    if(!user.playerId)return reply([])
    return reply(await query(`SELECT m.id FROM atc_matches m JOIN atc_appearances a ON a.match_id=m.id
      WHERE a.player_id=$1 AND NOT m.ratings_closed AND NOT EXISTS
      (SELECT 1 FROM atc_votes v WHERE v.match_id=m.id AND v.voter=$1)
      ORDER BY m.played_on DESC,m.id DESC`,[user.playerId]))
  }
  if(input.action==='vote'){
    if(!user.playerId)return fail(403)
    input.voter=user.playerId
  }
  try{return reply(await run(input))}catch(e){
    if(['already_voted','closed'].includes(e.message))return new Response(e.message,{status:409})
    return new Response(['locked','assists'].includes(e.message)?e.message:'invalid',{status:400})
  }
}
