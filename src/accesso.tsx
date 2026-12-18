import {createContext,useContext,useEffect,useState} from 'react'
import {testi} from './testi'

type User={name:string;email:string;admin:boolean;playerId:number|null}
type Session={user:User|null;setUser:(user:User|null)=>void}
export const SessionContext=createContext<Session>({user:null,setUser:()=>{}})
export const useSession=()=>useContext(SessionContext)
const t=testi.accesso
export function useDeviceSession(){
  const [user,setUser]=useState<User|null>(null)
  useEffect(()=>{
    const controller=new AbortController()
    fetch('/api/access',{cache:'no-store',signal:controller.signal}).then(async r=>{
      if(r.ok)setUser((await r.json()).user)
    }).catch(()=>{})
    return ()=>controller.abort()
  },[])
  return {user,setUser}
}
export function AccessForm({done}:{done:()=>void}){
  const {user,setUser}=useSession()
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState(location.hash==='#accesso-errore'?t.googleErrore:'')
  async function submit(action:'google'|'logout'){
    setBusy(true);setMessage('')
    try{
      const response=await fetch('/api/access',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action})})
      if(!response.ok){
        setMessage(response.status===503?t.googleConfig:location.protocol==='http:' && !['localhost','127.0.0.1'].includes(location.hostname)?t.https:t.googleErrore)
        return
      }
      const result=await response.json()
      if(action==='google')location.assign(result.url)
      else{setUser(null);done()}
    }catch{setMessage(t.googleErrore)}
    finally{setBusy(false)}
  }
  return <div className="access-form">
    {user ? <><p>{user.name.split(' ')[0]} · {user.admin?t.admin:t.user}</p>
      <button className="fill" disabled={busy} onClick={()=>submit('logout')}>{t.esci}</button></>
    : <button className="fill" disabled={busy} onClick={()=>submit('google')}>{t.google}</button>}
    <p role="status">{message}</p>
  </div>
}
