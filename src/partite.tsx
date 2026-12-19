import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, ChevronDown } from 'lucide-react'
import { testi } from './testi'
import './partite.css'
import {NomeConFoto,Voto} from './pagelle'
import {useSession} from './accesso'
import {Admin} from './admin'

const copy = testi.partite
const metrics = [
  ['played', copy.giocate], ['won', copy.vinte], ['drawn', copy.pari],
  ['lost', copy.perse], ['goals', copy.fatti], ['against', copy.subiti],
] as const

interface Match {
  id: number
  date: string
  opponent: string
  scored: number
  conceded: number
  closed: boolean
  goalAssists: {scorer:number,goal:number,assist:number}[]
  goalEvents: {scorer:number,assist:number|null}[]|null
  players: {id:number,name:string,goals:number,assists:number,mvp:boolean,mean:number|null}[]
}
interface Archive {
  stats: Record<typeof metrics[number][0],number>
  leaders: {id:number,name:string,goals:number}[]
  matches: Match[]
  assistLeaders: {name:string,value:number}[]
  mvpLeaders: {name:string,value:number}[]
}

const dateFormat = new Intl.DateTimeFormat('it-IT', {day:'2-digit', month:'short', year:'numeric', timeZone:'UTC'})

function outcome(match: Match) {
  if(match.scored===match.conceded) return 'draw'
  return match.scored>match.conceded?'win':'loss'
}

function MatchRow({match}: {match:Match}) {
  const {user}=useSession()
  const result=outcome(match)
  const links=match.goalAssists??[]
  const legacyGoals=match.players.flatMap(player=>Array.from({length:player.goals},(_,index)=>{
    const link=links.find(item=>item.scorer===player.id&&item.goal===index+1)
    return {key:player.id+':'+index,name:player.name,assist:match.players.find(p=>p.id===link?.assist)?.name}
  }))
  const goals=match.goalEvents?.map((goal,index)=>({
    key:String(index),name:match.players.find(p=>p.id===goal.scorer)?.name??copy.senzaMarcatore,
    assist:match.players.find(p=>p.id===goal.assist)?.name,
  }))??legacyGoals
  const unlinked=match.goalEvents?[]:match.players.map(p=>({name:p.name,total:p.assists-links.filter(link=>link.assist===p.id).length})).filter(p=>p.total>0)
  return <details className="match-row">
    <summary>
      <time dateTime={match.date}>{dateFormat.format(new Date(match.date+'T00:00:00Z'))}</time>
      <span className="match-team">{testi.sito.nome}</span>
      <strong className={'match-outcome '+result}><span className="sr">{copy.esiti[result]}: </span>{match.scored} – {match.conceded}</strong>
      <span className="match-team">{match.opponent}</span><ChevronDown size={18} aria-hidden="true"/>
    </summary>
    <div className="match-details">
    <section className="match-goals" aria-label={copy.marcatori}>
      <h3>{copy.marcatori}</h3>
      {match.scored===0 && <p>{copy.nessunGol}</p>}
      <ul>{goals.map(goal=><li key={goal.key}><img src="/pallone.png" alt="" width="17" height="17"/>
        <span><b>{goal.name}</b>{goal.assist&&<span> ({goal.assist})</span>}</span>
      </li>)}</ul>
      {match.scored>goals.length && <p>{copy.senzaMarcatore} · {match.scored-goals.length}</p>}
      {!!unlinked.length && <p>{copy.altriAssist} · {unlinked.map(p=>p.name+' ('+p.total+')').join(' · ')}</p>}
    </section>
    <section className="match-ratings">
    <h3>{copy.votiTitolo}</h3>
    {!match.closed && <p>{copy.inCorso}</p>}
    <div className="score-table"><table><thead><tr><th>{copy.giocatore}</th>{match.closed && <th>{copy.voto}</th>}</tr></thead>
      <tbody>{match.players.map(player=><tr key={player.id}><th scope="row"><NomeConFoto nome={player.name}/></th>
        {match.closed && <td><Voto valore={player.mean}/></td>}</tr>)}</tbody>
    </table></div></section>
    <div className="match-meta">
      <p>{copy.mvp} · <strong>{match.players.find(p=>p.mvp)?.name ?? testi.admin.nessunMvp}</strong></p>
      {user?.admin && <p><a className="match-edit" href={'#partite?partita='+match.id}>{testi.admin.modifica}</a></p>}
    </div></div>
  </details>
}

export function Partite() {
  const {user}=useSession()
  const [hash,setHash]=useState(location.hash)
  useEffect(()=>{
    const change=()=>setHash(location.hash)
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[])
  const editor=user?.admin && hash.match(/^#partite\?(partita|pagelle)=(\d+)$/)
  const [full,setFull] = useState(false)
  const [page,setPage] = useState(1)
  const [attempt,setAttempt] = useState(0)
  const [archive,setArchive] = useState<Archive|null>(null)
  const [failed,setFailed] = useState(false)
  useEffect(()=>{
    const controller = new AbortController()
    setArchive(null)
    setFailed(false)
    async function load() {
      try {
        const response = await fetch('/api/partite?view='+(full?'archive':'latest')+'&page='+page,{signal:controller.signal})
        if(!response.ok) throw new Error('archive')
        const result = await response.json() as Archive
        if(!controller.signal.aborted) setArchive(result)
      } catch {
        if(!controller.signal.aborted) setFailed(true)
      }
    }
    void load()
    return ()=>controller.abort()
  },[full,page,attempt,hash])
  if(editor) return <Admin key={hash} selected={Number(editor[2])} ratingsOnly={editor[1]==='pagelle'}/>
  const pages = Math.ceil((archive?.stats.played ?? 0)/10)
  return <section className="inner matches">
    <div className="kicker">{copy.occhiello}</div><h1>{testi.menu.partite}</h1>
    {user?.admin && <a className="fill match-new" href="#partite?partita=0">{testi.admin.nuova}</a>}
    {failed ? <div role="alert"><p>{copy.errore}</p><button className="fill" onClick={()=>setAttempt(a=>a+1)}>{copy.riprova}</button></div>
      : !archive ? <p role="status">{copy.carica}</p> : <>
      <section className="team-record">
        <h2>{copy.statistiche}</h2>
        <dl>{metrics.map(([key,label])=><div key={key}><dt>{label}</dt><dd>{archive.stats[key]}</dd></div>)}</dl>
        {[
          {label:copy.bomber, players:archive.leaders.map(p=>({name:p.name,total:p.goals+' '+copy.gol}))},
          {label:copy.leaderAssist, players:archive.assistLeaders.map(p=>({name:p.name,total:p.value+' '+copy.assist}))},
          {label:copy.leaderMvp, players:archive.mvpLeaders.map(p=>({name:p.name,total:p.value+' '+copy.mvpBreve}))},
        ].map(({label,players})=><div className="record-leaders" key={label}>
          <b>{label}</b>
          <ul>{players.length ? players.map(({name,total})=><li key={name}>{name} <span>({total})</span></li>) : <li>—</li>}</ul>
        </div>)}
      </section>
      <div className="match-toolbar"><h2>{full?copy.storico:copy.ultime}</h2>
        <button onClick={()=>{setFull(!full);setPage(1)}}>{full?<ArrowLeft size={17}/>:null}{full?copy.torna:copy.storico}{full?null:<ArrowRight size={17}/>}</button>
      </div>
      {!full && !!archive.matches.length && <div className="recent-form">
        <div><b>{copy.forma}</b><small>{copy.ordineForma}</small></div>
        <ol>{archive.matches.slice().reverse().map(match=>{
          const result=outcome(match)
          const description=copy.esiti[result]+' · '+match.opponent+' · '+match.scored+' – '+match.conceded
          return <li key={match.id} className={'match-outcome '+result} title={description}>
            <span aria-hidden="true">{copy.sigle[result]}</span><span className="sr">{description}</span>
          </li>
        })}</ol>
      </div>}
      {archive.matches.length ? archive.matches.map(match=><MatchRow key={match.id} match={match}/>)
        : <div className="empty"><CalendarDays size={38}/><h2>{copy.titoloVuoto}</h2><p>{copy.testoVuoto}</p></div>}
      {full && pages>1 && <div className="match-pagination">
        <button disabled={page===1} onClick={()=>setPage(page-1)}>{copy.precedente}</button>
        <span>{copy.pagina} {page} / {pages}</span>
        <button disabled={page>=pages} onClick={()=>setPage(page+1)}>{copy.successiva}</button>
      </div>}
    </>}
  </section>
}
