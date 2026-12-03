import { useState } from 'react'
import { resolveApiImageUrl } from '../api/http'
import './instrument-avatar.css'

export function InstrumentAvatar({ ticker, logoUrl }: { ticker: string; logoUrl?: string | null }) {
  const url = resolveApiImageUrl(logoUrl)
  const [image, setImage] = useState<{ url: string; status: 'loaded' | 'failed' }>()
  const loaded = Boolean(url && image?.url === url && image.status === 'loaded')
  const failed = image?.url === url && image?.status === 'failed'
  return <span className="instrument-avatar" aria-hidden="true">
    {!loaded && <span>{ticker.trim().slice(0, 5) || '—'}</span>}
    {url && !failed && <img
      key={url}
      src={url}
      alt=""
      width="42"
      height="42"
      decoding="async"
      loading="lazy"
      referrerPolicy="no-referrer"
      data-loaded={loaded}
      onLoad={() => setImage({ url, status: 'loaded' })}
      onError={() => setImage({ url, status: 'failed' })}
    />}
  </span>
}
