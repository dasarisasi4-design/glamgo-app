import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from './supabase'

export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
export const CATS = ['Bridal', 'Groom', 'Wedding guest', 'Engagement', 'Party', 'Photoshoot']
export const SLOTS = ['07:00', '09:00', '11:00', '14:00', '16:00', '18:00']

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(null)
  const [recovery, setRecovery] = useState(false)
  const load = useCallback(async (s) => {
    if (!s) return setProfile(null)
    const { data } = await supabase.from('profiles').select('*').eq('id', s.user.id).single()
    setProfile(data)
  }, [])
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); load(data.session) })
    const { data: l } = supabase.auth.onAuthStateChange((e, s) => {
      if (e === 'PASSWORD_RECOVERY' || (s && sessionStorage.getItem('glam_recovery'))) setRecovery(true)
      setSession(s); load(s)
    })
    return () => l.subscription.unsubscribe()
  }, [load])
  const clearRecovery = () => { sessionStorage.removeItem('glam_recovery'); setRecovery(false) }
  return <Ctx.Provider value={{ session, user: session?.user, profile, loading: session === undefined, recovery, clearRecovery }}>{children}</Ctx.Provider>
}

export function useLoad(fn) {
  const [d, setD] = useState(null)
  const load = useCallback(async () => setD(await fn()), [])
  useEffect(() => { load() }, [load])
  return [d, load]
}

// Opens Razorpay Checkout for a booking or order. Resolves true if the user completed payment.
// The server marks it paid via the webhook, so refresh the list a moment later.
export async function pay(kind, id) {
  const { data, error } = await supabase.functions.invoke('create-payment', { body: { kind, id } })
  if (error || data?.error) throw new Error(data?.error || error.message)
  await new Promise((res, rej) => {
    if (window.Razorpay) return res()
    const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.onload = res; s.onerror = () => rej(new Error('Could not load Razorpay')); document.body.appendChild(s)
  })
  return new Promise((resolve) => {
    new window.Razorpay({
      key: data.key_id, amount: data.amount, currency: 'INR', order_id: data.order_id, name: 'GlamGo',
      theme: { color: '#c2386a' }, handler: () => resolve(true), modal: { ondismiss: () => resolve(false) },
    }).open()
  })
}

export function useCart() {
  const [items, setItems] = useState(() => JSON.parse(localStorage.getItem('glam_cart') || '[]'))
  const save = (x) => { setItems(x); localStorage.setItem('glam_cart', JSON.stringify(x)) }
  return {
    items,
    add: (id) => save(items.find((i) => i.id === id) ? items.map((i) => (i.id === id ? { ...i, qty: i.qty + 1 } : i)) : [...items, { id, qty: 1 }]),
    dec: (id) => save(items.flatMap((i) => (i.id === id ? (i.qty > 1 ? [{ ...i, qty: i.qty - 1 }] : []) : [i]))),
    clear: () => save([]),
  }
}

export async function uploadImage(bucket, path, file, max = 1000) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file) })
  const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas')
  c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82))
  const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: 'image/jpeg' })
  if (error) throw error
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}

// Replace these with your real business details before launch.
export const BUSINESS = 'GlamGo'
export const SUPPORT_EMAIL = 'support@yourdomain.com'

// Refund the customer would get if they cancel now (India time). Server enforces the same rule.
export function refundInfo(b) {
  if (b.payment_status !== 'paid') return { pct: 0, amount: 0 }
  const h = (new Date(`${b.day}T${b.slot}:00+05:30`).getTime() - Date.now()) / 36e5
  const pct = h >= 48 ? 100 : h >= 24 ? 50 : 0
  return { pct, amount: Math.round((b.amount * pct) / 100) }
}
