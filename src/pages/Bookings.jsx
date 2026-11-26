import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth, useLoad, inr, pay, refundInfo } from '../lib.jsx'

const LABEL = { pending_payment: 'Awaiting payment', pending: 'Waiting for artist', accepted: 'Confirmed', completed: 'Completed', declined: 'Declined (refunded)', cancelled: 'Cancelled', expired: 'Expired' }

export default function Bookings() {
  const { user } = useAuth()
  const [form, setForm] = useState({})
  const [d, load] = useLoad(async () => {
    const [b, r] = await Promise.all([
      supabase.from('bookings').select('*,artists(name)').eq('customer_id', user.id).order('created_at', { ascending: false }),
      supabase.from('artist_reviews').select('booking_id').eq('customer_id', user.id),
    ])
    return { list: b.data || [], reviewed: new Set((r.data || []).map((x) => x.booking_id)) }
  })
  const payNow = async (b) => { try { await pay('booking', b.id) } catch (e) { alert(e.message) } setTimeout(load, 2500) }
  const cancel = async (b) => {
    const r = refundInfo(b)
    const msg = b.payment_status !== 'paid' ? 'Cancel this booking?' : r.pct ? `Cancel this booking? You will get ${inr(r.amount)} back (${r.pct}%).` : 'Cancel this booking? No refund applies this close to the appointment.'
    if (!confirm(msg)) return
    const { data, error } = await supabase.functions.invoke('cancel-booking', { body: { id: b.id } })
    alert(error || data?.error ? (data?.error || error.message) : 'Booking cancelled.' + (data.refund ? ` A refund of ${inr(data.refund)} has been started.` : ''))
    load()
  }
  const review = async (b) => {
    const x = form[b.id] || {}
    const { error } = await supabase.from('artist_reviews').insert({ booking_id: b.id, artist_id: b.artist_id, customer_id: user.id, rating: +(x.r || 5), comment: x.c || '' })
    error ? alert(error.message) : load()
  }
  const upd = (id, k, v) => setForm({ ...form, [id]: { ...form[id], [k]: v } })
  if (!d) return <p className="mut">Loading…</p>
  return (
    <>
      <h2>My bookings</h2>
      {d.list.length === 0 ? <><p className="mut">No bookings yet.</p><Link className="btn" to="/">Find artists</Link></> : (
        <div className="grid">{d.list.map((b) => (
          <div key={b.id} className="card cb">
            <div className="row"><b>{b.artists?.name}</b><span className={b.status === 'accepted' || b.status === 'completed' ? 'ok' : 'mut'}>{LABEL[b.status]}</span></div>
            <div className="mut">{b.service_name}</div>
            <div className="mut">{b.day} at {b.slot}</div>
            <div className="price" style={{ margin: '6px 0' }}>{inr(b.amount)}</div>
            {b.refunded_amount > 0 && <div className="mut">Refunded {inr(b.refunded_amount)}</div>}
            {b.status === 'pending_payment' && <button className="btn" onClick={() => payNow(b)}>Pay now</button>}
            {['pending_payment', 'pending', 'accepted'].includes(b.status) && <button className="btn alt" style={{ marginLeft: 8 }} onClick={() => cancel(b)}>Cancel booking</button>}
            {b.status === 'completed' && !d.reviewed.has(b.id) && (
              <div className="f" style={{ marginTop: 8 }}>
                <select onChange={(e) => upd(b.id, 'r', e.target.value)} defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}</select>
                <input placeholder="Write a short review" onChange={(e) => upd(b.id, 'c', e.target.value)} />
                <button className="btn" onClick={() => review(b)}>Submit review</button>
              </div>
            )}
          </div>
        ))}</div>
      )}
    </>
  )
}
