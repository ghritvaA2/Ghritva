import React, { useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Maximize2, ZoomIn, ZoomOut } from 'lucide-react'
import { imageUrl, photosFor, thumbnailUrl } from './catalog'
import { Overlay } from './ui'

function EnlargedPhoto({ photo, zoomed, toggle }) {
  const frame = useRef(null)
  const origin = useRef(null)
  useLayoutEffect(() => {
    if (!zoomed) return
    const el = frame.current
    const [x, y] = origin.current || [0.5, 0.5]
    el.scrollLeft = x * el.scrollWidth - el.clientWidth / 2
    el.scrollTop = y * el.scrollHeight - el.clientHeight / 2
    origin.current = null
  }, [zoomed])
  function magnify(event) {
    if (!zoomed && event.detail) {
      const bounds = event.currentTarget.getBoundingClientRect()
      origin.current = [
        (event.clientX - bounds.left) / bounds.width,
        (event.clientY - bounds.top) / bounds.height,
      ]
    }
    toggle(!zoomed)
  }
  return (
    <div className="photo-scroll" ref={frame}>
      <button
        className={zoomed ? 'magnified' : ''}
        aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
        onClick={magnify}
      >
        <img src={imageUrl(photo.key)} alt={photo.alt} draggable="false" />
      </button>
    </div>
  )
}

export function ProductGallery({ sku }) {
  const photos = photosFor(sku)
  const [index, setIndex] = useState(0)
  const [expanded, expand] = useState(false)
  const [zoomed, zoom] = useState(false)
  const touch = useRef(null)
  const photo = photos[index]
  const multiple = photos.length > 1

  function step(direction) {
    zoom(false)
    setIndex((i) => (i + direction + photos.length) % photos.length)
  }
  const navigation = {
    onKeyDown(e) {
      if (zoomed || !multiple) return
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'ArrowRight') step(1)
    },
    onTouchStart(e) {
      touch.current = !zoomed && e.touches.length === 1 ? e.touches[0] : null
    },
    onTouchEnd(e) {
      if (!touch.current || !multiple) return
      const dx = e.changedTouches[0].clientX - touch.current.clientX
      const dy = e.changedTouches[0].clientY - touch.current.clientY
      if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.5)) step(dx < 0 ? 1 : -1)
      touch.current = null
    },
  }
  const arrows = multiple && (
    <>
      <button className="photo-prev" aria-label="Previous photo" onClick={() => step(-1)}>
        <ChevronLeft size={20} />
      </button>
      <button className="photo-next" aria-label="Next photo" onClick={() => step(1)}>
        <ChevronRight size={20} />
      </button>
    </>
  )
  return (
    <>
      <div className="gallery" role="group" aria-label="Product photos" {...navigation}>
        <div className={'photo-stage' + (index === 0 ? ' pasture' : '')}>
          <button className="photo-open" aria-label="Enlarge photo" onClick={() => expand(true)}>
            <img className="main-pic" key={photo.key} src={imageUrl(photo.key)} alt={photo.alt} />
            <span>
              <Maximize2 size={16} />
            </span>
          </button>
          {arrows}
        </div>
        {multiple && (
          <div className="thumbnails">
            {photos.map(({ key, alt }, i) => (
              <button
                key={key}
                aria-label={'Photo ' + (i + 1) + ', ' + alt}
                aria-pressed={index === i}
                onClick={() => setIndex(i)}
              >
                <img src={thumbnailUrl(key)} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>
      {expanded && (
        <Overlay
          label="Enlarged product photos"
          kind="photo-viewer"
          close={() => {
            expand(false)
            zoom(false)
          }}
        >
          <div className="photo-detail" {...navigation}>
            <EnlargedPhoto key={photo.key} photo={photo} zoomed={zoomed} toggle={zoom} />
            <div className="photo-controls">
              {arrows}
              <span aria-live="polite">
                {index + 1} / {photos.length}
              </span>
              <button
                aria-label={zoomed ? 'Fit to screen' : 'Magnify photo'}
                onClick={() => zoom(!zoomed)}
              >
                {zoomed ? <ZoomOut size={20} /> : <ZoomIn size={20} />}
              </button>
            </div>
          </div>
        </Overlay>
      )}
    </>
  )
}
