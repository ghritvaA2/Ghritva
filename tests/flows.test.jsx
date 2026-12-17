// @vitest-environment jsdom
import React from 'react'
import { it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, waitFor, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Auth } from '../src/auth'
import { Account, Checkout, summary } from '../src/orders'
import { Product, Story } from '../src/storefront'
import { supa, api } from '../src/client'
vi.mock('../src/client', () => ({
  supa: {
    auth: {
      signInWithOAuth: vi.fn().mockResolvedValue({ data: {} }),
      signUp: vi.fn().mockResolvedValue({ data: { session: null } }),
      verifyOtp: vi.fn().mockResolvedValue({ data: {} }),
      signInWithPassword: vi.fn().mockResolvedValue({ data: {} }),
    },
  },
  settings: { configured: true, online: false, fee: 0, google: true },
  read: (k, d) => JSON.parse(localStorage.getItem(k)) ?? d,
  write: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
  api: vi.fn(),
}))
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.clearAllMocks()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
const click = async (name) => userEvent.click(screen.getByRole('button', { name }))
it('plays the story in the center, pauses on either side and keeps its position', async () => {
  let center = 720
  vi.stubGlobal('innerHeight', 800)
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.spyOn(HTMLVideoElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({
    height: 550,
    top: center - 275,
  }))
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  const { container, rerender } = render(<Story />)
  const video = container.querySelector('video')
  expect(video.getAttribute('src')).toBe('/videos/ghritva-story.mp4')
  expect(video.playsInline && video.muted && video.loop).toBe(true)
  expect(play).not.toHaveBeenCalled()
  const scroll = async (nextCenter) => {
    center = nextCenter
    fireEvent.scroll(window)
    await new Promise(requestAnimationFrame)
  }
  await scroll(400)
  expect(play).toHaveBeenCalledTimes(1)
  video.currentTime = 8
  await scroll(310)
  expect(pause).not.toHaveBeenCalled()
  await scroll(230)
  expect(pause).toHaveBeenCalledTimes(1)
  await scroll(400)
  expect(play).toHaveBeenCalledTimes(2)
  expect(video.currentTime).toBe(8)
  await scroll(600)
  expect(pause).toHaveBeenCalledTimes(2)
  await scroll(400)
  expect(play).toHaveBeenCalledTimes(3)
  rerender(<Story covered />)
  expect(pause.mock.calls.length).toBeGreaterThan(2)
  await scroll(400)
  expect(play).toHaveBeenCalledTimes(3)
})
it('keeps manual playback available for reduced motion and lets the viewer enable audio', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  vi.spyOn(HTMLVideoElement.prototype, 'getBoundingClientRect').mockReturnValue({
    height: window.innerHeight,
    top: 0,
  })
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  const { container } = render(<Story />)
  expect(play).not.toHaveBeenCalled()
  await click('Play story video')
  expect(play).toHaveBeenCalledOnce()
  await click('Unmute story video')
  expect(container.querySelector('video').muted).toBe(false)
})
it('signup resumes after tab close without storing secrets and accepts pasted OTP', async () => {
  const first = render(<Auth />)
  await click(/New to Ghritva/)
  await userEvent.type(screen.getByLabelText('Email address'), 'tester@example.org')
  await userEvent.type(screen.getByPlaceholderText('At least 8 characters'), 'test-input-only')
  await click('Send verification code')
  expect(await screen.findByLabelText('Six-digit code')).toBeTruthy()
  expect(localStorage.getItem('pending')).not.toMatch(/test-input-only/)
  first.unmount()
  render(<Auth />)
  const field = screen.getByLabelText('Six-digit code')
  fireEvent.change(field, { target: { value: '012345' } })
  await click('Verify & sign in')
  expect(supa.auth.verifyOtp).toHaveBeenCalledWith({
    email: 'tester@example.org',
    token: '012345',
    type: 'email',
  })
  expect(JSON.parse(localStorage.getItem('pending'))).toBeNull()
})
it('uses Google sign-in with the current store origin as the return URL', async () => {
  render(<Auth />)
  await click('Continue with Google')
  expect(supa.auth.signInWithOAuth).toHaveBeenCalledWith({
    provider: 'google',
    options: { redirectTo: location.origin + '/' },
  })
  expect(JSON.parse(localStorage.getItem('authReturn'))).toEqual(true)
})
it('subsequent logins use password without sending an OTP', async () => {
  render(<Auth />)
  await userEvent.type(screen.getByLabelText('Email address'), 'tester@example.org')
  await userEvent.type(screen.getByPlaceholderText('Enter your password'), 'test-input-only')
  await click('Sign in')
  expect(supa.auth.signInWithPassword).toHaveBeenCalledOnce()
  expect(supa.auth.verifyOtp).not.toHaveBeenCalled()
})
it('pack changes update WhatsApp, Amazon and the bag', async () => {
  const add = vi.fn()
  render(<Product sku="cow500" add={add} />)
  await click('2 × 1 L')
  await click('Increase quantity')
  expect(screen.getByRole('link', { name: 'Buy on Amazon' }).href).toContain('B0HJZ1KDBW')
  expect(decodeURIComponent(screen.getByRole('link', { name: 'WhatsApp' }).href)).toContain(
    '2 × A2 Gir Cow Ghee (2 × 1 L)',
  )
  await click('Add to bag · ₹7,600')
  expect(add).toHaveBeenCalledWith('cow2000', 2)
})
const order = {
  id: '12345678-abcd',
  created_at: new Date().toISOString(),
  total: 599,
  method: 'cod',
  payment: 'due',
  status: 'placed',
  address: { name: 'Example', phone: '9000000000', city: 'Dhokadva' },
  items: [{ sku: 'buffalo500', qty: 1, name: 'Desi Buffalo Ghee', price: 599, size: '500 ml' }],
}
it('checkout uses server pricing and a request ID, no card or amount data', async () => {
  api.mockResolvedValueOnce({ order })
  const onOrder = vi.fn()
  render(
    <Checkout items={[{ sku: 'buffalo500', qty: 1 }]} user={{ id: 'example' }} onOrder={onOrder} />,
  )
  for (const [name, value] of Object.entries({
    'Full name': 'Example Buyer',
    'Mobile number': '9000000000',
    'Flat, building and street': 'Example road',
    City: 'Dhokadva',
    'State or union territory': 'Gujarat',
    'PIN code': '362565',
  }))
    fireEvent.change(screen.getByLabelText(name), { target: { value } })
  await click('Place order')
  await waitFor(() => expect(onOrder).toHaveBeenCalled())
  const payload = api.mock.calls[0][1]
  expect(payload.method).toEqual('cod')
  expect(payload.total).toBeUndefined()
  expect(payload.requestId).toMatch(/^[a-f0-9-]{36}$/)
})
it('admin report excludes cancelled orders and tracks cash separately', async () => {
  const rows = [
    order,
    { ...order, payment: 'void', status: 'cancelled' },
    { ...order, payment: 'collected', status: 'delivered' },
  ]
  const { stats, packs } = summary(rows)
  expect(packs['Desi Buffalo Ghee · 500 ml']).toEqual(2)
  expect(Object.fromEntries(stats)['Payments received']).toEqual('₹599')
  api.mockResolvedValue([order])
  render(<Account user={{ id: 'demo', admin: true }} admin />)
  expect(await screen.findByText('COD due · 1')).toBeTruthy()
  await userEvent.click(screen.getByText(/GH-12345678/))
  await click('Confirm order')
  expect(api.mock.calls[1][0]).toBe('admin/orders/' + order.id)
})
