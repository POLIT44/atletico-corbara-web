import { UserRound } from 'lucide-react'
import { testi } from './testi'

const volti = [[560,330],[670,325],[776,318],[901,327],[604,456],[723,466],[836,510],[955,497]]

export function Volto({id, alt=''}: {id:number; alt?:string}) {
  const centro = volti[id-1]
  return <span className="portrait">{centro
    ? <img src="/rosa.jpg" alt={alt} style={{left:`${(49-centro[0])*100/98}%`,top:`${(49-centro[1])*100/98}%`}}/>
    : <UserRound aria-label={alt || undefined} aria-hidden={!alt}/>}</span>
}

function nomeNormalizzato(nome:string) {
  return nome.normalize('NFD').replace(/[\u0300-\u036f'’]/g,'').trim().toLowerCase()
}

export function NomeConFoto({nome}: {nome:string}) {
  const id = testi.squadra.giocatori.findIndex(n=>nomeNormalizzato(n)===nomeNormalizzato(nome))
  return <span className="rated-player"><Volto id={id}/>{nome}</span>
}

const fasce = [[9,'blu'],[8,'turchese'],[7,'verde'],[6.5,'giallo'],[6,'arancio'],[1,'rosso']] as const
export function fascia(voto:number) {
  return fasce.find(([min])=>voto>=min)?.[1]
}
export function Voto({valore}: {valore:number|null}) {
  return valore===null ? <>—</> : <strong className="rating" data-fascia={fascia(valore)}>
    {valore.toLocaleString('it-IT',{maximumFractionDigits:2})}
  </strong>
}
