import { useRef, useState, type ReactElement } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, ZoomIn, X } from 'lucide-react'
import { testi } from './testi'
import './sezioni.css'

const { immagini, comandi, territorio, musica, merchandising } = testi

// Le grafiche per Instagram sono divise in due quadrati consecutivi.
// Il punto di giunzione coincide con il centro della finestra di ritaglio.
function Diptych({left, right, alt}: {left: string, right: string, alt: string}) {
  return <div className="diptych" role="img" aria-label={alt}>
    <img src={'/'+left+'.jpg'} alt=""/>
    <img src={'/'+right+'.jpg'} alt=""/>
  </div>
}

type ChapterProps = {
  id?: string
  variant?: 'roots'
  text: {occhiello:string, titolo:string, testo:string, luogo?:string, scorri?:string}
  children: ReactElement
}

export function StoryChapter({id,variant,text,children}: ChapterProps) {
  const track = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)

  function readStory() {
    if (!track.current || !stage.current) return
    const stickyTop = parseFloat(getComputedStyle(stage.current).top)
    const start = scrollY + track.current.getBoundingClientRect().top - stickyTop
    const distance = track.current.offsetHeight - stage.current.offsetHeight
    window.scrollTo({top:start + distance * .85})
  }

  return <section ref={track} id={id} className="story-track">
    <div ref={stage} className={'chapter story-stage '+(variant??'')}>
      <div className="story-title">
        <div className="kicker">{text.occhiello}</div>
        <h2>{text.titolo}</h2>
        {text.luogo && <p className="place">{text.luogo}</p>}
      </div>
      {children}
      <p className="story-copy">{text.testo}</p>
      {text.scorri && <button className="story-scroll" type="button" onClick={readStory}>
        {text.scorri}<span className="round"><ArrowDown aria-hidden="true"/></span>
      </button>}
    </div>
  </section>
}

export function Territory() {
  const [place, setPlace] = useState(0)
  function change(step: number) {
    const count=territorio.panorami.length
    setPlace(i => (i + step + count) % count)
  }
  return <div id="corbara">
    <StoryChapter variant="roots" text={territorio}>
      <img loading="lazy" src="/corbara.jpg" width="1080" height="1080" alt={immagini.corbara}/>
    </StoryChapter>
    <figure className="landscape">
      <img className="tribune-panorama" src={place===0 ? '/Piscina_ATC.jpeg' : '/Campo_ATC.jpeg'}
        width="2816" height="1408" alt={place===0 ? immagini.tribune : immagini.tevere}/>
      <figcaption>
        <span aria-live="polite">{territorio.panorami[place]}</span>
        <button className="round" onClick={()=>change(-1)} aria-label={comandi.precedente}><ArrowLeft/></button>
        <button className="round" onClick={()=>change(1)} aria-label={comandi.successiva}><ArrowRight/></button>
      </figcaption>
    </figure>
  </div>
}

function Bag() {
  return <img className="bag" src="/bag_ATC.jpeg" alt={immagini.borsa}/>
}

export function Merch() {
  const modal = useRef<HTMLDialogElement>(null)
  return <section className="feature store">
    <button className="product" aria-label={merchandising.ingrandisci} onClick={()=>modal.current?.showModal()}>
      <Bag/><span className="round"><ZoomIn/></span>
    </button>
    <div className="feature-text">
      <h1 className="kicker">{testi.menu.merchandising}</h1>
      <h2>{merchandising.prodotto}</h2>
      <p>{merchandising.descrizione}</p>
      <div className="availability">{merchandising.testo}</div>
    </div>
    <dialog className="zoom" ref={modal} aria-label={merchandising.prodotto} onClick={()=>modal.current?.close()}>
      <Bag/>
      <button className="close round" aria-label={comandi.chiudi}><X/></button>
    </dialog>
  </section>
}

const searches = ['https://open.spotify.com/search/', 'https://music.apple.com/it/search?term=']
const playlistPath = 'playlist/5sZ9cRpkmbNJiCHLoaktym'

function Tracklist() {
  const [service,setService] = useState(0)
  return <section className="tracks" id="scaletta" aria-labelledby="tracks-heading">
    <div className="tracks-header">
      <h2 id="tracks-heading">{musica.scaletta}</h2>
      <div className="services" role="group" aria-label={musica.cerca}>
        <span>{musica.cerca}</span>
        {musica.servizi.map((name,i)=>
          <button key={i} aria-pressed={i===service} onClick={()=>setService(i)}>{name}</button>)}
      </div>
    </div>
    <ol>
      {musica.tracce.map(([title,artist],i)=>
        <li key={i}>
          <a target="_blank" rel="noopener noreferrer" href={searches[service]+encodeURIComponent(title+' '+artist)}>
            <span className="number" aria-hidden="true">{String(i+1).padStart(2,'0')}</span>
            <strong>{title}</strong><span className="artist">{artist}</span>
            <span className="sr">{musica.servizi[service]}</span>
            <ArrowUpRight size={19}/>
          </a>
        </li>)}
    </ol>
  </section>
}

export function RadioPlayer({close}: {close: () => void}) {
  return <aside className="radio-dock" aria-label={musica.titolo}>
    <div><strong>{musica.titolo}</strong><button autoFocus onClick={close} aria-label={musica.chiudiLettore}><X/></button></div>
    <iframe title={musica.titolo + ' · Spotify'}
      src={'https://open.spotify.com/embed/' + playlistPath + '?theme=0'}
      width="100%" height="152" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"/>
  </aside>
}

export function Music({openPlayer}: {openPlayer: () => void}) {
  const [episode,setEpisode] = useState(0)
  return <>
    <section className="feature radio">
      <div className="record">
        <div className="sleeve">
          {episode === 0 ? <img src="/radio-1.jpg" alt={immagini.radio[0]}/>
            : <Diptych left="radio-2-sx" right="radio-2-dx" alt={immagini.radio[1]}/>}
        </div>
      </div>
      <div className="feature-text">
        <div className="kicker">{testi.menu.musica}</div>
        <h1>{musica.titolo}</h1>
        <div className="episodes">
          {musica.episodi.map((name,i)=>
            <button key={i} onClick={()=>setEpisode(i)} aria-pressed={episode===i}>{name}</button>)}
        </div>
        <div aria-live="polite" className="details">
          {episode===0 ? <>
            <p>{musica.descrizione}</p>
            <div className="episode-player">
              <button className="radio-launch" onClick={openPlayer}>{musica.apriLettore}</button>
              <a href={'https://open.spotify.com/' + playlistPath} target="_blank" rel="noopener noreferrer">
                {musica.apriPlaylist}<ArrowUpRight size={16} aria-hidden="true"/>
              </a>
            </div>
            <button className="discover" onClick={()=>document.getElementById('scaletta')?.scrollIntoView()}>
              <span className="round"><ArrowDown/></span>
              {musica.scaletta} · {musica.tracce.length} {musica.brani}
            </button>
          </> : <p>{musica.annuncio}</p>}
        </div>
      </div>
    </section>
    {episode===0 && <Tracklist/>}
  </>
}
