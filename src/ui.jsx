import React, { useEffect, useRef } from 'react'
import { Minus, Plus, X } from 'lucide-react'
export function WhatsApp({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 1.5A10.4 10.4 0 0 0 3 17L1.5 22.5 7.1 21A10.4 10.4 0 1 0 12 1.5m0 1.9a8.55 8.55 0 1 1-4.65 15.72l-3.22.84.86-3.13A8.56 8.56 0 0 1 12 3.4" />
      <path d="M8.3 7.2c-.5 0-1.5 1.1-1.5 2.4 0 1.8 2.1 4.6 4.3 5.9 2.8 1.7 4.7 1.6 5.6.3.3-.4.6-1.4.2-1.6l-2.4-1.1c-.5-.2-.8.7-1.4 1.1-.5.3-3.3-1.9-3.5-2.8-.1-.4 1-1.1.9-1.5L9.4 7.4c-.1-.3-.7-.2-1.1-.2" />
    </svg>
  )
}
export function Quantity({ value, change }) {
  return (
    <div className="quantity">
      <button
        aria-label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => change(value - 1)}
      >
        <Minus size={16} />
      </button>
      <span>{value}</span>
      <button
        aria-label="Increase quantity"
        disabled={value >= 30}
        onClick={() => change(value + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  )
}
export function Overlay({ children, close, label, kind = '' }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    const previousOverflow = document.body.style.overflow
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = previousOverflow
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={'overlay ' + kind}
      onCancel={(e) => {
        e.stopPropagation()
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="pane">
        <button className="icon close" onClick={close} aria-label="Close">
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}
export function Flourish() {
  return (
    <svg
      width="44"
      height="20"
      viewBox="0 0 44 20"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
    >
      <path d="M1 17Q22 18 39 5M8 17Q23 15 28 3M16 16Q26 9 29 15T42 12Q37 19 28 17M25 13Q26 4 38 2Q36 10 25 13M18 16Q11 12 13 6Q22 8 18 16" />
    </svg>
  )
}
export function CraftIcon({ type }) {
  const paths = [
    <g key="bilona">
      <path d="M13 24c3 5 4 6 0 11C4 47 14 57 30 57s26-10 17-22c-4-5-3-6 0-11M10 21c0-3 40-3 40 0s-40 4-40 0Zm17-2V6q3-4 6 0v13m-6 5v4q3 4 6 0v-4M18 8q-11 5 4 7l-4-4m4 4-6 2m26-9q11 5-4 7l4-4m-4 4 6 2M12 37q18 6 36 0M10 43q20 6 40 0M12 49q18 6 36 0M15 39l3 5 5-3 5 5 5-5 6 4 5-5" />
    </g>,
    <g key="leaf">
      <path d="M28 55Q36 23 56 14Q58 51 31 49M31 49l17-24M29 48Q25 24 5 23Q4 48 29 48M12 30q11 9 17 18M33 28Q45 14 30 4Q17 20 30 31m0-17v20M22 55h16" />
    </g>,
    <g key="milk">
      <path d="M16 25Q12 13 30 4q2 7 11 16l4 7M28 12q-8 6-8 13M9 31q-6-1-4 4l6 11q2 4 9 6h20q7-2 9-6l6-11q2-5-4-4ZM18 52v4h24v-4M7 35q23 3 46 0M17 31q12-15 19-5 5-4 12 5M43 6v8m-4-4h8M10 13v6m-3-3h6" />
    </g>,
    <g key="tested">
      <path d="M30 4q8 8 21 9v16q-2 16-21 27Q11 45 9 29V13Q22 12 30 4ZM30 10q7 6 16 7v12q-2 13-16 21Q16 42 14 29V17q9-1 16-7ZM21 30l6 6 12-14" />
    </g>,
  ]
  return (
    <svg
      width="55"
      height="55"
      viewBox="0 0 60 60"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[type]}
    </svg>
  )
}
