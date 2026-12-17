import React, { useState } from 'react'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { read, write, settings, supa } from './client'
import { whatsapp } from './catalog'
function Google() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.25h5.94a5.1 5.1 0 0 1-2.2 3.34v2.76h3.57c2.09-1.92 3.29-4.75 3.29-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.98 0 5.48-.99 7.31-2.65l-3.57-2.76A6.8 6.8 0 0 1 5.6 14.1H1.93v2.85A11 11 0 0 0 12 23Z"
      />
      <path fill="#FBBC05" d="M5.6 14.1a6.7 6.7 0 0 1 0-4.2V7.05H1.93a11 11 0 0 0 0 9.9Z" />
      <path
        fill="#EA4335"
        d="M12 5.35c1.62 0 3.06.56 4.2 1.63l3.16-3.15A10.7 10.7 0 0 0 12 1 11 11 0 0 0 1.93 7.05L5.6 9.9A6.7 6.7 0 0 1 12 5.35Z"
      />
    </svg>
  )
}
export function Auth({ recovery = false, open }) {
  const pending = read('pending', null)
  const [mode, set] = useState(recovery ? 'reset' : pending ? 'otp' : 'login')
  const [email, setEmail] = useState(pending?.email || ''),
    [password, setPassword] = useState(''),
    [code, setCode] = useState(''),
    [busy, working] = useState(false),
    [error, warn] = useState(''),
    [info, tell] = useState(''),
    [show, reveal] = useState(false)
  const change = (m) => {
    set(m)
    tell('')
    warn('')
    setPassword('')
    setCode('')
    if (m !== 'otp') write('pending', null)
  }
  async function run(fn) {
    working(true)
    warn('')
    tell('')
    try {
      if (!supa) throw Error('Sign in is unavailable. Please order on WhatsApp.')
      await fn()
    } catch (e) {
      warn(e.message)
    } finally {
      working(false)
    }
  }
  const checked = async (promise) => {
    const { data, error } = await promise
    if (error) throw error
    return data
  }
  const submit = (e) => {
    e.preventDefault()
    run(async () => {
      const address = email.trim().toLowerCase()
      if (mode === 'login')
        await checked(supa.auth.signInWithPassword({ email: address, password }))
      if (mode === 'signup') {
        const data = await checked(supa.auth.signUp({ email: address, password }))
        if (!data.session) {
          write('pending', { email: address })
          setEmail(address)
          change('otp')
        }
      }
      if (mode === 'otp') {
        await checked(supa.auth.verifyOtp({ email: address, token: code, type: 'email' }))
        write('pending', null)
      }
      if (mode === 'forgot') {
        await checked(
          supa.auth.resetPasswordForEmail(address, { redirectTo: location.origin + '/reset' }),
        )
        tell('If the address is registered, a reset link will arrive by email.')
      }
      if (mode === 'reset') {
        await checked(supa.auth.updateUser({ password }))
        history.replaceState(null, '', '/')
        open('account')
      }
    })
  }
  const title = {
    login: 'Welcome back',
    signup: 'Create an account',
    otp: 'Check your email',
    forgot: 'Reset password',
    reset: 'Set a new password',
  }[mode]
  return (
    <div className="auth">
      <div className="eyebrow">Ghritva account</div>
      <h2>{title}</h2>
      {['login', 'signup'].includes(mode) && (
        <>
          <button
            className="btn outline full"
            disabled={busy}
            onClick={() =>
              run(async () => {
                if (!settings.google) {
                  const providers = await fetch(settings.url + '/auth/v1/settings', {
                    headers: { apikey: settings.key },
                  }).then((r) => r.json())
                  if (!providers.external?.google)
                    throw Error(
                      'Google sign-in is being set up. Please use your email and password.',
                    )
                }
                write('authReturn', true)
                await checked(
                  supa.auth.signInWithOAuth({
                    provider: 'google',
                    options: { redirectTo: location.origin + '/' },
                  }),
                )
              })
            }
          >
            <Google />
            Continue with Google
          </button>
          <div className="or">or use email</div>
        </>
      )}
      <form onSubmit={submit}>
        {mode === 'otp' ? (
          <>
            <p>
              Enter the six-digit code sent to <b>{email}</b>. You can leave this page and come
              back.
            </p>
            <input
              required
              type="text"
              aria-label="Six-digit code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              className="otp"
              placeholder="000000"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </>
        ) : (
          mode !== 'reset' && (
            <label>
              Email address
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </label>
          )
        )}
        {['signup', 'login', 'reset'].includes(mode) && (
          <label>
            Password
            <div className="password">
              <input
                required
                type={show ? 'text' : 'password'}
                minLength={mode === 'login' ? 1 : 8}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                aria-label={show ? 'Hide password' : 'Show password'}
                type="button"
                onClick={() => reveal(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
        )}
        {mode === 'login' && (
          <button type="button" className="minor" onClick={() => change('forgot')}>
            Forgot password?
          </button>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {info && <p role="status">{info}</p>}
        <button className="btn full" disabled={busy}>
          {busy
            ? 'Please wait…'
            : {
                login: 'Sign in',
                signup: 'Send verification code',
                otp: 'Verify & sign in',
                forgot: 'Send reset link',
                reset: 'Update password',
              }[mode]}{' '}
          <ArrowRight size={18} />
        </button>
      </form>
      {mode === 'otp' && (
        <button
          className="text-btn"
          disabled={busy}
          onClick={() =>
            run(async () => {
              await checked(supa.auth.resend({ type: 'signup', email }))
              tell('A fresh code has been requested.')
            })
          }
        >
          Resend code
        </button>
      )}
      {mode !== 'reset' && (
        <button
          className="text-btn"
          onClick={() => change(mode === 'login' || mode === 'otp' ? 'signup' : 'login')}
        >
          {mode === 'login'
            ? 'New to Ghritva? Sign up'
            : mode === 'otp'
              ? 'Use a different email'
              : 'Back to sign in'}
        </button>
      )}
      {!supa && (
        <a className="text-btn" href={whatsapp()}>
          Order on WhatsApp
        </a>
      )}
    </div>
  )
}
