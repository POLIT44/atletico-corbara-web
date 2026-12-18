import {useEffect,useState} from 'react'
import {testi} from './testi'
import {NomeConFoto,Voto} from './pagelle'

interface PlayerRating {id:number; name:string; mean:number|null; matches:number}

export function MedieSquadra() {
  const [players,setPlayers]=useState<PlayerRating[]|null>(null)
  const [failed,setFailed]=useState(false)
  const [attempt,setAttempt]=useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    setFailed(false)
    async function load(){
      const response=await fetch('/api/partite?view=ratings',{signal:controller.signal})
      if(!response.ok) throw Error()
      const data=await response.json()
      if(!controller.signal.aborted) setPlayers(data.players)
    }
    load().catch(()=>{if(!controller.signal.aborted)setFailed(true)})
    return ()=>controller.abort()
  },[attempt])
  const t=testi.squadra, labels=testi.partite
  return <section className="roster-ratings">
    <h2>{t.medie}</h2>
    {failed ? <p role="alert">{labels.errore} <button className="fill" onClick={()=>setAttempt(a=>a+1)}>{labels.riprova}</button></p>
      : players===null ? <p role="status">{labels.carica}</p>
      : !players.length ? <p>{t.vuoto}</p>
      : <><p>{t.legenda}</p><div className="score-table"><table>
        <thead><tr>{[labels.giocatore,labels.voto,t.pagelle].map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{players.map(p=><tr key={p.id}><th scope="row"><NomeConFoto nome={p.name}/></th>
          <td><Voto valore={p.mean}/></td><td>{p.matches}</td></tr>)}</tbody>
      </table></div></>}
  </section>
}
