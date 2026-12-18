import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Bell, LockKeyhole, Menu, UserRound, X } from 'lucide-react'
import { Partite } from './partite'
import { MedieSquadra } from './medie'
import {AccessForm,SessionContext,useDeviceSession,useSession} from './accesso'
import '@fontsource/anton/latin-400.css'
import '@fontsource-variable/manrope/index.css'
import './style.css'

import { testi } from './testi'
import { StoryChapter, Territory, Music, Merch, RadioPlayer } from './sezioni'
const pages = testi.menu
type Page = keyof typeof pages

function currentPage(): Page {
  const name = location.hash.slice(1).split('?')[0]
  if(name==='admin') return 'partite'
  return Object.hasOwn(pages, name) ? name as Page : 'home'
}

function Header({ page }: { page: Page }) {
  const {user}=useSession()
  const [pending,setPending]=useState<{id:number}[]>([])
  useEffect(()=>{
    setPending([])
    if(!user?.admin || !user.playerId)return
    let controller:AbortController
    async function refresh(){
      controller?.abort()
      controller=new AbortController()
      try{
        const response=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({action:'pending'}),signal:controller.signal})
        setPending(response.ok?await response.json():[])
      }catch{/* La navigazione può annullare una richiesta in corso. */}
    }
    void refresh()
    window.addEventListener('focus',refresh)
    window.addEventListener('hashchange',refresh)
    window.addEventListener('atc-partite',refresh)
    return ()=>{controller?.abort();window.removeEventListener('focus',refresh)
      window.removeEventListener('hashchange',refresh);window.removeEventListener('atc-partite',refresh)}
  },[user])
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(window.scrollY > 24)
  const login = useRef<HTMLDialogElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    if(location.hash==='#accesso-errore')login.current?.showModal()
  },[])
  useEffect(() => {
    const scroll = () => setScrolled(window.scrollY > 24)
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) { setOpen(false); toggle.current?.focus() }
    }
    window.addEventListener('scroll', scroll)
    window.addEventListener('keydown', close)
    return () => {
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('keydown', close)
    }
  }, [open])
  return <>
    <header className={scrolled || open || page !== 'home' ? 'solid' : ''}>
      <a className="badge" href="#home" aria-label={testi.sito.nome + ', ' + pages.home} onClick={() => setOpen(false)}>
        <img src="/stemma.png" alt={testi.immagini.logo} />
      </a>
      <nav id="nav" className={open ? 'expanded' : ''} aria-label={testi.comandi.navigazione}>
        {Object.entries(pages).map(([id, name]) =>
          <a key={id} href={'#'+id} aria-current={page === id ? 'page' : undefined}
            onClick={() => {setOpen(false); window.scrollTo(0,0)}}>{name}</a>)}
      </nav>
      <div className="account-actions">
      {user?.admin && pending.length>0 && <a className="vote-alert" href={'#partite?pagelle='+pending[0].id}
        aria-label={testi.admin.daVotare+' ('+pending.length+')'} title={testi.admin.daVotare}>
        <Bell size={18}/><span>{pending.length}</span></a>}
      <button className="login" onClick={() => {setOpen(false); login.current?.showModal()}}>
        <UserRound size={17} /> <span>{user?.name.split(' ')[0]||testi.accesso.pulsante}</span>
      </button></div>
      <button className="hamburger" aria-controls="nav" aria-expanded={open} aria-label={testi.comandi.menu} ref={toggle}
        onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
    </header>
    <dialog ref={login} aria-labelledby="access" onClick={e => { if (e.target === login.current) login.current.close() }}>
      <div>
        <button aria-label={testi.comandi.chiudi} className="close" onClick={() => login.current?.close()}><X/></button>
        <LockKeyhole size={32} />
        <h2 id="access">{testi.accesso.titolo}</h2>
        <AccessForm key={user?.email || 'guest'} done={()=>login.current?.close()}/>
        {!user && <button className="fill" onClick={() => login.current?.close()}>{testi.accesso.continua}</button>}
      </div>
    </dialog>
  </>
}

const slides = [
  ['campo',testi.immagini.campo],
  ['cerchio',testi.immagini.cerchio],
  ['rosa',testi.immagini.rosa]
]
function Hero() {
  const [active, setActive] = useState(0)
  const swipeStart = useRef<{x:number; y:number} | null>(null)
  function change(step: number) {
    setActive(index => (index + step + slides.length) % slides.length)
  }
  return <section className="hero" aria-label={testi.comandi.galleria} aria-roledescription={testi.comandi.tipoGalleria}
    onTouchStart={event=>{
      const touch=event.touches[0]
      swipeStart.current=event.touches.length===1 && !(event.target as Element).closest('a,button')
        ? {x:touch.clientX,y:touch.clientY} : null
    }}
    onTouchCancel={()=>{swipeStart.current=null}}
    onTouchEnd={event=>{
      const start=swipeStart.current
      swipeStart.current=null
      if(!start) return
      const touch=event.changedTouches[0]
      const dx=touch.clientX-start.x
      const dy=touch.clientY-start.y
      if(Math.abs(dx)>=40 && Math.abs(dx)>Math.abs(dy)*1.3) change(dx<0?1:-1)
    }}>
    {slides.map(([file, description],i) =>
      <img key={file} src={'/'+file+'.jpg'} alt={description} aria-hidden={active !== i}
        fetchPriority={i === 0 ? 'high' : 'low'} className={'slide '+file+(i === active ? ' active' : '')} />)}
    <div className={'shade '+(active ? 'photo' : '')}/>
    <div className={active ? 'intro hidden-title' : 'intro'}>
      <div className="kicker">{testi.copertina.occhiello}</div>
      <h1>{testi.copertina.titolo}</h1>
      <p>{testi.copertina.motto}</p>
    </div>
    <div className="controls">
      <a className="discover" href="#storia"><span className="round"><ArrowDown/></span> {testi.copertina.pulsante}</a>
      <div className="counter" aria-live="polite">
        <span className="sr">{slides[active][1]}. {testi.comandi.foto} </span>0{active+1}
        <span className="track"><i style={{width: (active+1)*100/slides.length+'%'}}/></span>
        <span className="sr">{testi.comandi.di}</span><span>0{slides.length}</span>
      </div>
      <button className="round" aria-label={testi.comandi.precedente} onClick={() => change(-1)}><ArrowLeft/></button>
      <button className="round" aria-label={testi.comandi.successiva} onClick={() => change(1)}><ArrowRight/></button>
    </div>
  </section>
}

function Home() {
  return <><Hero/>
    <StoryChapter id="storia" text={testi.storia}>
      <img loading="lazy" src="/cerchio.jpg" width="1536" height="2048" alt={testi.immagini.storia} />
    </StoryChapter>
    <section className="chapter kit">
      <div>
        <div className="kicker">{testi.maglia.occhiello}</div>
        <h2>{testi.maglia.titolo}</h2>
        <p>{testi.maglia.testo}</p>
      </div>
      <img loading="lazy" src="/maglia.png" width="1254" height="1254" alt={testi.immagini.maglia}/>
    </section>
    <section className="chapter symbol">
      <div>
        <div className="kicker">{testi.stemma.occhiello}</div>
        <h2>{testi.stemma.titolo}</h2>
        <p>{testi.stemma.testo}</p>
      </div>
      <img loading="lazy" src="/stemma.png" width="324" height="430" alt={testi.immagini.stemma}/>
    </section>
    <Territory/>
    <figure className="squad-photo"><img loading="lazy" src="/rosa.jpg" width="1600" height="900" alt={testi.immagini.formazione}/></figure>
  </>
}

import { Volto } from './pagelle'

function Ritratto({id}: {id:number}) {
  const nome = testi.squadra.giocatori[id]
  if (!id) return <Volto id={id} alt={nome}/>
  return <span className="footballer" title={nome}>
    <Volto id={id} alt={nome}/>
    <span aria-hidden="true">{nome[0]}. {nome.split(' ')[1]}</span>
  </span>
}

function Squad() {
  const t = testi.squadra
  const [index,setIndex] = useState(0)
  const slider = useRef<HTMLDivElement>(null)
  const current = t.formazioni[index]
  function move(step:number) {
    const el = slider.current
    if(el) el.scrollTo({left:el.clientWidth*((index+step+t.formazioni.length)%t.formazioni.length)})
  }
  const [ratings,setRatings] = useState(false)
  return <section className="inner squad" data-view={ratings?'ratings':'field'}>
    <h1>{testi.menu.squadra}</h1>
    <div className="squad-switch">
      <button aria-pressed={!ratings} onClick={()=>setRatings(false)}>{t.formazioniTitolo}</button>
      <button aria-pressed={ratings} onClick={()=>setRatings(true)}>{t.medie}</button>
    </div>
    <div className="squad-layout">
    <div className="lineups" onKeyDown={e=>{
      if(e.key==='ArrowRight' || e.key==='ArrowLeft'){
        e.preventDefault()
        move(e.key==='ArrowRight'?1:-1)
      }
    }}>
      <div className="lineup-head">
        <div className="lineup-switch">
          <button className="round" aria-label={t.precedente} onClick={()=>move(-1)}><ArrowLeft/></button>
          <h2 aria-live="polite" aria-atomic="true">{current.nome}<span>{current.modulo}</span></h2>
          <button className="round" aria-label={t.successiva} onClick={()=>move(1)}><ArrowRight/></button>
        </div>
      </div>
      <div ref={slider} className="lineup-slider" tabIndex={0} role="region" aria-label={testi.comandi.campo}
        onScroll={e=>setIndex(Math.round(e.currentTarget.scrollLeft/e.currentTarget.clientWidth) <= 0 ? 0 : 1)}>
        {t.formazioni.map(({nome,linee},k)=><div className="pitch" key={nome} aria-hidden={k!==index}>
          <div className="markings"><span/></div>
          {linee.map((row,i) => <div className="row" key={i}>
            {row.map(([role,first,second]) => <div className="player" key={first}>
              <Ritratto id={first}/>
              {second && <Ritratto id={second}/>}
              <strong>{role}</strong>
            </div>)}
          </div>)}
        </div>)}
      </div>
      <div className="lineup-note">{t.legendaRuoli}
        <span aria-hidden="true">{t.formazioni.map((f,i)=><i key={f.nome} className={index===i?'selected':''}/>)}</span>
      </div>
    </div>
    <MedieSquadra/>
    </div>
  </section>
}

function Content({page}: {page: Page}) {
  switch (page) {
    case 'home': return <Home/>
    case 'squadra': return <Squad/>
    case 'partite': return <Partite/>
    case 'merchandising': return <Merch/>
  }
}

function App() {
  const session=useDeviceSession()
  const [page,setPage] = useState(currentPage)
  const [playerOpen,setPlayerOpen] = useState(false)
  useEffect(() => {
    function route() {
      if(/^#admin(?:\?|$)/.test(location.hash)){
        const previousId=new URLSearchParams(location.hash.split('?')[1]).get('partita')
        history.replaceState(null,'',previousId && /^\d+$/.test(previousId)?'#partite?partita='+previousId:'#partite')
      }
      const next = currentPage()
      setPage(next)
      document.title = next === 'home' ? testi.sito.nome : pages[next]+' | '+testi.sito.nome
      requestAnimationFrame(() => {
        if (location.hash === '#storia' || location.hash === '#corbara') document.getElementById(location.hash.slice(1))?.scrollIntoView()
        else window.scrollTo(0,0)
      })
    }
    route()
    window.addEventListener('hashchange', route)
    return () => window.removeEventListener('hashchange', route)
  }, [])
  return <>
    <SessionContext.Provider value={session}><Header page={page}/>
    <main>{page === 'musica' ? <Music openPlayer={()=>setPlayerOpen(true)}/> : <Content page={page}/>}</main>
    <footer><img src="/stemma.png" alt=""/>{testi.sito.nome}
      <button className="round" aria-label={testi.comandi.tornaSu} onClick={() => window.scrollTo(0,0)}><ArrowUp/></button>
    </footer>
    {playerOpen && <RadioPlayer close={()=>setPlayerOpen(false)}/>}
    </SessionContext.Provider>
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
