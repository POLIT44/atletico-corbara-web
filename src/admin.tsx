import {useEffect,useState,type CSSProperties,type KeyboardEvent} from 'react'
import {testi} from './testi'
import {fascia,NomeConFoto,Voto} from './pagelle'
import {useSession} from './accesso'

function CampoVoto({player}: {player:Player}) {
  const [value,setValue] = useState<number|null>(null)
  const position=value??6.5
  return <label className="vote-slider" data-fascia={value===null?undefined:fascia(value)}>
    <span className="vote-heading"><NomeConFoto nome={player.name}/><Voto valore={value}/></span>
    <span className="vote-control" style={{'--progress':((position-4)/6*100)+'%'} as CSSProperties}>
      <span className="vote-rail" aria-hidden="true">
        <span className="vote-stops">{Array.from({length:13},(_,i)=>
          <i key={i} className={4+i/2<position?'passed':undefined}/>)}</span>
      </span>
      <input type="range" min={4} max={10} step={0.5} value={position} name={String(player.id)}
      aria-label={labels.voto+' · '+player.name}
      ref={input=>{input?.setCustomValidity(value===null?t.scegliVoto:'')}}
      onChange={e=>setValue(e.currentTarget.valueAsNumber)}
      onClick={e=>setValue(e.currentTarget.valueAsNumber)}
      onKeyDown={e=>{
        if(e.key==='ArrowRight'||e.key==='ArrowLeft')e.stopPropagation()
        if(e.key===' '){e.preventDefault();setValue(position)}
      }}/>
    </span>
  </label>
}

const t=testi.admin, labels=testi.partite
interface GoalEvent{scorer:number,assist:number|null}
interface Game{id:number,date:string,opponent:string,scored:number,conceded:number,closed:boolean,reopenable:boolean,goalEvents:GoalEvent[]|null,goalAssists:{scorer:number,goal:number,assist:number}[]}
interface Player{id:number,name:string,goals:number,assists:number,mean:number|null,mvp:boolean}
interface List{matches:Game[],names:string[]}

function PlayerName({name, initial='', roster, onChange}: {name:string; initial?:string; roster:string[]; onChange:(value:string)=>void}) {
  const [value,setValue]=useState(initial)
  const [searching,setSearching]=useState(false)
  const term=value.trim().toLocaleLowerCase('it')
  const matches=searching&&term ? roster.filter(player=>player.toLocaleLowerCase('it').includes(term)).slice(0,6) : []
  return <div className="player-search" onBlur={event=>{
    if(!event.currentTarget.contains(event.relatedTarget))setSearching(false)
  }} onKeyDown={event=>{
    if(event.key==='Escape')setSearching(false)
  }}>
    <label>{labels.giocatore} {Number(name.slice(4))+1}
      <input required autoComplete="off" name={name} value={value}
        onKeyDown={event=>{
          if(event.key==='Tab' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey && matches.length){
            setValue(matches[0])
            onChange(matches[0])
            setSearching(false)
          }
        }}
        onChange={event=>{setValue(event.target.value);onChange(event.target.value);setSearching(true)}}/>
    </label>
    {!!matches.length && <ul aria-label={t.suggerimenti}>{matches.map(player=><li key={player}>
      <button type="button" onClick={event=>{
        event.currentTarget.closest('.player-search')?.querySelector('input')?.focus()
        setValue(player)
        onChange(player)
        setSearching(false)
      }}>{player}</button>
    </li>)}</ul>}
  </div>
}

function moveBetweenFields(event: KeyboardEvent<HTMLFormElement>) {
  const input=event.target
  if(!(input instanceof HTMLInputElement)||input.type==='date'||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.nativeEvent.isComposing)return
  const direction=event.key
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(direction))return
  const vertical=direction==='ArrowUp'||direction==='ArrowDown'
  if(!vertical&&input.type==='text'&&!input.inputMode){
    const edge=direction==='ArrowLeft'?0:input.value.length
    if(input.selectionStart!==edge||input.selectionEnd!==edge)return
  }
  const forward=direction==='ArrowDown'||direction==='ArrowRight'
  const origin=input.getBoundingClientRect()
  const nearby=Array.from(event.currentTarget.querySelectorAll<HTMLInputElement>('input:not(:disabled)')).flatMap(field=>{
    if(field===input)return []
    const rect=field.getBoundingClientRect()
    const dx=rect.left-origin.left,dy=rect.top-origin.top
    const distance=vertical?dy:dx
    if((forward?distance:-distance)<2||(!vertical&&Math.abs(dy)>4))return []
    return [{field,primary:Math.abs(distance),secondary:Math.abs(vertical?dx:dy)}]
  }).sort((a,b)=>a.primary-b.primary||a.secondary-b.secondary)
  if(vertical||nearby.length)event.preventDefault()
  if(nearby.length){
    nearby[0].field.focus()
    if(nearby[0].field.inputMode)nearby[0].field.select()
  }
}
class VotingUnavailable extends Error {}

function notifyRatings(id:number){
  const channel=new BroadcastChannel('atc-pagelle')
  channel.postMessage(id)
  channel.close()
}

async function request<T>(action:string,body:object={}):Promise<T>{
  const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...body})})
  if(!r.ok){
    if(r.status===403) throw Error(t.indisponibile)
    if(action==='vote' && r.status===409)throw new VotingUnavailable()
    const reason=await r.text()
    throw Error(reason==='locked'?t.blocco:reason==='assists'?t.erroreAssist:t.errore)
  }
  return r.json()
}
export function Admin({selected,ratingsOnly}:{selected:number;ratingsOnly:boolean}){
  const {user}=useSession()
  const [list,setList]=useState<List>({matches:[],names:[]})
  const [id,setId]=useState(0),[players,setPlayers]=useState<Player[]>([])
  const [missingVoters,setMissingVoters]=useState<string[]>([])
  const voter=players.find(p=>p.id===user?.playerId)?.id
  const [busy,setBusy]=useState(true),[message,setMessage]=useState(''),[revision,refresh]=useState(0)
  const game=list.matches.find(g=>g.id===id)
  const [canVote,setCanVote]=useState<boolean|null>(null)
  useEffect(()=>{
    if(!selected)return
    let active=true
    let version=0
    async function check(refreshMatch=false){
      const current=++version
      try{
        const pending=await request<{id:number}[]>('pending')
        if(refreshMatch && !ratingsOnly){
          const updated=(await request<List>('list')).matches.find(m=>m.id===selected)
          const [details,missing]=await Promise.all([
            updated?.closed?request<Player[]>('details',{id:selected}):Promise.resolve(null),
            updated && (!updated.closed || updated.reopenable)?request<{name:string}[]>('votingStatus',{id:selected}):Promise.resolve([]),
          ])
          if(!active || current!==version)return
          if(updated)setList(previous=>({...previous,matches:previous.matches.map(m=>m.id===selected?updated:m)}))
          if(details)setPlayers(details)
          setMissingVoters(missing.map(player=>player.name))
        }
        if(!active || current!==version)return
        const allowed=pending.some(match=>match.id===selected)
        setCanVote(allowed)
        if(!allowed && ratingsOnly)location.replace('#partite')
      }catch{
        if(active && current===version){setCanVote(null);setMessage(t.errore)}
      }
    }
    void check()
    const channel=new BroadcastChannel('atc-pagelle')
    const sync=()=>{void check(true)}
    channel.onmessage=()=>{sync();window.dispatchEvent(new Event('atc-partite'))}
    window.addEventListener('focus',sync)
    return ()=>{active=false;channel.close();window.removeEventListener('focus',sync)}
  },[selected,ratingsOnly,user?.playerId,game?.closed])
  const [names,setNames]=useState<string[]>([])
  const [score,setScore]=useState('')
  const [goalRows,setGoalRows]=useState<GoalEvent[]>([])
  const [initialRows,setInitialRows]=useState<GoalEvent[]>([])
  const count = /^\d+$/.test(score) && Number.isSafeInteger(Number(score)) && Number(score)<=100 ? Number(score) : 0
  function changeGoal(index:number, key:keyof GoalEvent, value:string){
    setGoalRows(previous=>{
      const next=[...previous]
      next[index]={...(next[index]??{scorer:-1,assist:null}),[key]:value===''?(key==='scorer'?-1:null):Number(value)}
      if(next[index].scorer===next[index].assist)next[index].assist=null
      return next
    })
  }
  async function load(selected:number){
    const l=await request<List>('list')
    if(selected && !l.matches.some(match=>match.id===selected))throw Error(t.garaAssente)
    const matchId=selected
    const selectedGame=l.matches.find(match=>match.id===matchId)
    const [p,missing]=await Promise.all([
      matchId?request<Player[]>('details',{id:matchId}):Promise.resolve([]),
      selectedGame && (!selectedGame.closed || selectedGame.reopenable)?request<{name:string}[]>('votingStatus',{id:matchId}):Promise.resolve([]),
    ])
    const previous=selectedGame?.goalEvents ?? p.flatMap(player=>Array.from({length:player.goals},(_,index)=>({
      scorer:player.id,
      assist:selectedGame?.goalAssists?.find(link=>link.scorer===player.id&&link.goal===index+1)?.assist??null,
    })))
    const rows=previous.map(event=>({scorer:p.findIndex(player=>player.id===event.scorer),
      assist:event.assist===null?null:p.findIndex(player=>player.id===event.assist)}))
    setNames(Array.from({length:8},(_,index)=>p[index]?.name??''))
    setScore(selectedGame?.scored?String(selectedGame.scored):'')
    setGoalRows(rows)
    setInitialRows(rows)
    setList(l);setPlayers(p);setMissingVoters(missing.map(player=>player.name));setId(matchId);refresh(n=>n+1)
  }
  async function run(work:()=>Promise<void>,success=''){
    setBusy(true);setMessage('')
    try{await work();setMessage(success);if(success)window.dispatchEvent(new Event('atc-partite'))}catch(error){setMessage(error instanceof Error?error.message:t.errore)}
    finally{setBusy(false)}
  }
  function changeVoting(action:'close'|'reopen'){
    if(action==='close' && !window.confirm(t.conferma))return
    void run(async()=>{
      await request(action,{id})
      notifyRatings(id)
      await load(id)
    },t.ok)
  }
  useEffect(()=>{
    void run(()=>load(selected))
  },[selected])
  return <section className="inner atc-admin"><a className="match-edit" href="#partite">← {t.torna}</a>
    <h1>{ratingsOnly?t.pagelle:(game||selected)?t.modifica:t.nuova}</h1>
    {game && <p>{game.date} · {game.opponent}</p>}
    <p role="status">{message}</p><fieldset disabled={busy}>
    {!ratingsOnly && (!selected || game) && <>
    <form key={revision} autoComplete="off" onKeyDown={moveBetweenFields} onSubmit={e=>{
      e.preventDefault();const f=new FormData(e.currentTarget)
      void run(async()=>{
        const events=Array.from({length:count},(_,index)=>goalRows[index])
        const keepLegacy=game && game.goalEvents===null && count===game.scored &&
          names.every((name,index)=>name.trim()===players[index]?.name) &&
          JSON.stringify(goalRows.slice(0,count))===JSON.stringify(initialRows)
        const result=await request<{id:number}>('save',{id,date:f.get('date'),opponent:f.get('opponent'),scored:Number(f.get('scored')),conceded:Number(f.get('conceded')),
          players:keepLegacy?players:names.map(name=>({name})),goalRows:keepLegacy?undefined:events})
        if(!id)location.hash='partite?partita='+result.id
        else await load(result.id)
      },t.ok)
    }}>
    <div className="admin-grid"><label>{t.data}<input name="date" type="date" required defaultValue={game?.date}/></label>
      <label>{t.avversario}<input required name="opponent" defaultValue={game?.opponent}/></label>
      <label>{labels.fatti}<input name="scored" inputMode="numeric" pattern="(?:[0-9]{1,2}|100)" value={score} onChange={event=>setScore(event.target.value)}/></label>
      <label>{labels.subiti}<input name="conceded" inputMode="numeric" pattern="[0-9]+" defaultValue={game?.conceded||''}/></label>
    </div>
    <h2>{t.otto}</h2><p>{t.nomi}</p>
    <div className="admin-roster">
    {Array.from({length:8},(_,index)=><PlayerName key={index} name={'name'+index} initial={players[index]?.name} roster={list.names}
      onChange={value=>setNames(previous=>previous.map((name,i)=>i===index?value:name))}/>)}
    </div>
    {!!count && <section><h2>{labels.marcatori}</h2>
      {game?.goalEvents===null && <p>{t.golStorici}</p>}
      {Array.from({length:count},(_,index)=><div className="admin-goal" key={index}>
        <b>{labels.gol} {index+1}</b>
        <label>{t.marcatore}<select required={game?.goalEvents!==null||index<initialRows.length||count!==game.scored} value={goalRows[index]?.scorer>=0?goalRows[index].scorer:''}
          onChange={event=>changeGoal(index,'scorer',event.target.value)}>
          <option value="">{t.scegli}</option>{names.map((name,i)=>name.trim()&&<option key={i} value={i}>{name}</option>)}
        </select></label>
        <label>{t.assistFacoltativo}<select value={goalRows[index]?.assist??''} onChange={event=>changeGoal(index,'assist',event.target.value)}>
          <option value="">{t.senzaAssist}</option>
          {names.map((name,i)=>name.trim()&&i!==goalRows[index]?.scorer&&<option key={i} value={i}>{name}</option>)}
        </select></label>
      </div>)}
    </section>}
    <button className="fill">{game?t.modifica:t.salva}</button>
    {game && <button className="fill match-delete" type="button" onClick={()=>{
      if(window.confirm(game.date+' · '+game.opponent+'\n\n'+t.confermaRimozione))
        void run(async()=>{await request('delete',{id});location.hash='partite'},t.rimossa)
    }}>{t.rimuovi}</button>}</form>
    {game && <form key={'mvp-'+revision} onSubmit={e=>{
      e.preventDefault()
      const selected=Number(new FormData(e.currentTarget).get('mvp'))||null
      void run(async()=>{
        await request('mvp',{id,playerId:selected})
        setPlayers(current=>current.map(p=>({...p,mvp:p.id===selected})))
      },t.ok)
    }}>
      <h2>{labels.mvp}</h2>
      <label>{labels.giocatore}<select name="mvp" defaultValue={players.find(p=>p.mvp)?.id??0}>
        <option value={0}>{t.nessunMvp}</option>
        {players.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
      </select></label>
      <button className="fill">{t.salvaMvp}</button>
    </form>}</>}
    {game && <section><h2>{t.pagelle}</h2>{game.closed?
      <><table><thead><tr>{[labels.giocatore,labels.voto].map(v=><th key={v}>{v}</th>)}</tr></thead><tbody>
      {players.map(p=><tr key={p.id}><td><NomeConFoto nome={p.name}/></td><td><Voto valore={p.mean}/></td></tr>)}</tbody></table>
      {!ratingsOnly && game.reopenable && <p>{t.daVotare}: {missingVoters.length} · {missingVoters.join(', ') || '—'}</p>}</>
      : <>{voter && canVote && <p>{t.prova}</p>}
        {!ratingsOnly && <p>{t.daVotare}: {missingVoters.length} · {missingVoters.join(', ') || '—'}</p>}
        {!!voter && canVote===false && !ratingsOnly && <p>{labels.inCorso}</p>}
        {!!voter && canVote && <form key={voter} autoComplete="off" onKeyDown={moveBetweenFields} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget)
          void run(async()=>{
            const marks=players.filter(p=>p.id!==voter).map(p=>({id:p.id,score:Number(f.get(String(p.id)))}))
            try{await request('vote',{id,marks})}catch(error){
              if(!(error instanceof VotingUnavailable))throw error
            }
            setCanVote(false)
            notifyRatings(id)
            location.hash='partite'
          },t.ok)
        }}>{players.filter(p=>p.id!==voter).map(p=><CampoVoto key={p.id} player={p}/>)}
        <button className="fill">{t.vota}</button></form>}
        </>}
      {!ratingsOnly && !game.closed && <button className="fill" onClick={()=>changeVoting('close')}>{t.chiudi}</button>}
      {!ratingsOnly && game.closed && game.reopenable && <button className="fill" onClick={()=>changeVoting('reopen')}>{t.riapri}</button>}
    </section>}
    </fieldset></section>
}
