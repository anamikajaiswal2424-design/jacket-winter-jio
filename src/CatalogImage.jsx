import { useState } from 'react'
import { ImageOff } from 'lucide-react'

export default function CatalogImage({ src, alt, className, ...imageProps }) {
  const [failed, setFailed] = useState(null)

  if (!src || failed === src) {
    return (
      <span className={`catalog-image-fallback ${className ?? ''}`} role="img" aria-label={alt || 'Photo unavailable'}>
        <ImageOff aria-hidden="true" />
      </span>
    )
  }

  return (
    <img
      {...imageProps}
      src={src}
      alt={alt}
      className={className}
      referrerPolicy="no-referrer"
      onError={() => setFailed(src)}
    />
  )
}
