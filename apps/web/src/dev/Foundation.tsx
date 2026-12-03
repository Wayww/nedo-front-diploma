import { Icon, iconNames } from '../shared/ui/Icon'
import { Sample } from './Sample'

export function FoundationSamples() {
  const colors = ['canvas','surface','surface-selected','ink','muted','action','accent','focus','positive','negative','warning','line']
  return <>
    <Sample title="Цвета"><dl className="showcase-token-list">{colors.map(color=><div key={color}><dt>{color}</dt><dd><span className="showcase-swatch" style={{background:'var(--'+color+')'}}/></dd></div>)}</dl></Sample>
    <Sample title="Типографика">{['xs','sm','md','lg','xl','display'].map(size=><p key={size} style={{fontSize:'var(--text-'+size+')'}}>Стоимость · {size}</p>)}</Sample>
    <Sample title="Отступы">{[1,2,3,4,5,6,8,10,12].map(n=><div key={n}>space-{n}<span className="showcase-ruler" style={{width:'var(--space-'+n+')'}}/></div>)}</Sample>
    <Sample title="Иконки Phosphor"><ul className="showcase-icons">{iconNames.map(name=><li key={name}><Icon name={name}/>{name}</li>)}</ul></Sample>
  </>
}
