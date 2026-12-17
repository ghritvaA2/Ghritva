import React, { useEffect, useRef, useState } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'

function play(video) {
  // If the browser blocks autoplay, the play button remains available.
  video.play().catch(() => {})
}

export function StoryVideo({ covered = false }) {
  const ref = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const manualPause = useRef(false)

  useEffect(() => {
    // The browser can resolve an incoming fragment before React has mounted the story.
    if (window.location.hash === '#story' && window.scrollY === 0) {
      ref.current.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
  }, [])

  useEffect(() => {
    const video = ref.current
    if (covered) {
      video.pause()
      return
    }
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let centered = false
    let frame = 0

    function syncPlayback() {
      frame = 0
      const { top, height } = video.getBoundingClientRect()
      const distance = Math.abs(top + height / 2 - window.innerHeight / 2)
      // A wider exit band keeps small scroll movements from flickering between play and pause.
      const inside = height > 0 && distance <= window.innerHeight * (centered ? 0.16 : 0.1)
      if (document.hidden || !inside) {
        if (!inside) manualPause.current = false
        if (centered || !video.paused) video.pause()
        centered = false
      } else if (!centered) {
        centered = true
        if (!motion.matches && !manualPause.current) play(video)
      }
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(syncPlayback)
    }
    function refresh() {
      cancelAnimationFrame(frame)
      syncPlayback()
    }
    syncPlayback()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      document.removeEventListener('visibilitychange', refresh)
      video.pause()
    }
  }, [covered])

  function togglePlayback() {
    const video = ref.current
    manualPause.current = !video.paused
    if (video.paused) play(video)
    else video.pause()
  }

  return (
    <div className="story-film">
      <video
        ref={ref}
        width="720"
        height="1280"
        src="/videos/ghritva-story.mp4"
        poster="/videos/ghritva-first-frame.webp"
        aria-label="Fresh Gir cow butter being collected by hand"
        preload="metadata"
        muted={muted}
        playsInline
        loop
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onClick={togglePlayback}
      />
      <button
        className="film-play"
        aria-label={playing ? 'Pause story video' : 'Play story video'}
        onClick={togglePlayback}
      >
        {playing ? <Pause size={17} /> : <Play size={17} />}
      </button>
      <button
        className="film-audio"
        aria-label={muted ? 'Unmute story video' : 'Mute story video'}
        onClick={() => setMuted(!muted)}
      >
        {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
      </button>
    </div>
  )
}
