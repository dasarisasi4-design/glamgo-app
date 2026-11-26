import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth, inr, pay } from '../lib.jsx'

export default function Artist() {
  const { id } = useParams(), { user } = useAuth(), nav = useNavigate()
  const [a, setA] = useState(), [sv, setSv] = useState([]), [ph, setPh] = useState([]), [rv, setRv] = useState([])
  const [slots, setSlots] = useState([]), [pct, setPct] = useState(0), [busy, setBusy] = useState(false), [msg, setMsg] = useState('')
  const [f, setF] = useState({ service: '', day: '', slot: '', address: '', phone: '', notes: '', coupon: '' })
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }))

  useEffect(() => {
    (async () => {
      const [x, s, p, r] = await Promise.all([
        supabase.from('artists').select('*').eq('id', id).single(),
        supabase.from('services').select('*').eq('artist_id', id).order('price'),
        supabase.from('portfolio').select('*').eq('artist_id', id).order('created_at', { ascending: false }),
        supabase.from('artist_reviews').select('*').eq('artist_id', id).order('created_at', { ascending: false }),
      ])
      setA(x.data); setSv(s.data || []); setPh(p.data || []); setRv(r.data || [])
      setF((v) => ({ ...v, service: s.data?.[0]?.id || '' }))
    })()
  }, [id])
  useEffect(() => {
    if (!f.day) return
    supabase.rpc('free_slots', { p_artist: id, p_day: f.day }).then(({ data }) => { setSlots(data || []); setF((v) => ({ ...v, slot: '' })) })
  }, [f.day, id])

  const s = sv.find((x) => x.id === f.service)
  const disc = s ? Math.round((s.price * pct) / 100) : 0
  const applyCoupon = async () => {
    const { data } = await supabase.rpc('check_coupon', { p_code: f.coupon, p_kind: 'Booking' })
    setPct(data || 0); setMsg(data ? `${data}% off applied` : 'Invalid or inactive code')
  }
  const book = async () => {
    if (!user) return nav('/login')
    if (!f.slot || !f.address.trim() || !/^\d{10}$/.test(f.phone)) return setMsg('Choose a slot and add your address and a 10-digit phone number')
    setBusy(true); setMsg('')
    try {
      const { data: b, error } = await supabase.rpc('create_booking', { p_service: f.service, p_day: f.day, p_slot: f.slot, p_address: f.address, p_phone: f.phone, p_notes: f.notes, p_coupon: pct ? f.coupon : null })
      if (error) throw error
      await pay('booking', b.id)          // webhook confirms payment; My bookings shows the status
      nav('/bookings')
    } catch (e) { setMsg(e.message) }
    setBusy(false)
  }
  if (!a) return <p className="mut">Loading…</p>
  const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10)
  return (
    <div className="two">
      <div>
        <div className="card">
          <div className="cover" style={ph[0] ? { backgroundImage: `url(${ph[0].image_url})` } : null} />
          <div className="cb">
            <h2>{a.name} {a.verification === 'approved' && <span className="ok" style={{ fontSize: 14 }}>✓ Verified</span>}</h2>
            <div className="mut">{a.area} · <span className="star">★</span> {a.review_count ? a.rating : 'New'} ({a.review_count} reviews)</div>
            <p>{a.bio}</p>
            {user && user.id !== a.id && <Link className="btn alt" to={`/messages/${a.id}`}>Message artist</Link>}
          </div>
        </div>
        <h3 className="sec">Services</h3>
        {sv.map((x) => <div key={x.id} className="line"><span>{x.name} <span className="tag">{x.category}</span></span><b>{inr(x.price)}</b></div>)}
        <h3 className="sec">Portfolio</h3>
        {ph.length ? <div className="photos">{ph.map((p) => <div key={p.id} title={p.caption} style={{ backgroundImage: `url(${p.image_url})` }} />)}</div> : <p className="mut">No photos yet.</p>}
        <h3 className="sec">Reviews</h3>
        {rv.length ? rv.map((r) => <div key={r.id} className="card cb" style={{ marginBottom: 8 }}><span className="star">{'★'.repeat(r.rating)}</span><div className="mut">{r.comment}</div></div>) : <p className="mut">No reviews yet.</p>}
      </div>
      <div className="card cb f" style={{ alignSelf: 'start' }}>
        <h3>Book {a.name}</h3>
        <label>Service<select value={f.service} onChange={(e) => { set('service')(e) }}>{sv.map((x) => <option key={x.id} value={x.id}>{x.name} – {inr(x.price)}</option>)}</select></label>
        <label>Date<input type="date" min={tomorrow} value={f.day} onChange={set('day')} /></label>
        <label>Time<select value={f.slot} onChange={set('slot')}>
          <option value="">{f.day ? (slots.length ? 'Choose a slot' : 'No slots on this date') : 'Pick a date first'}</option>
          {slots.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>Venue / home address<textarea rows="2" value={f.address} onChange={set('address')} /></label>
        <label>Phone<input type="tel" value={f.phone} onChange={set('phone')} /></label>
        <label>Notes<input value={f.notes} onChange={set('notes')} placeholder="Look reference, saree colour…" /></label>
        <label>Coupon<span className="row"><input style={{ flex: 1 }} value={f.coupon} onChange={set('coupon')} /><button className="btn alt" onClick={applyCoupon}>Apply</button></span></label>
        {s && <div>
          <div className="line"><span>Service price</span><span>{inr(s.price)}</span></div>
          {pct > 0 && <div className="line ok"><span>Coupon ({pct}%)</span><span>−{inr(disc)}</span></div>}
          <div className="line tot"><span>You pay</span><span>{inr(s.price - disc)}</span></div>
        </div>}
        {msg && <div className={msg.includes('applied') ? 'ok' : 'err'}>{msg}</div>}
        <button className="btn" onClick={book} disabled={busy || !s}>{busy ? 'Please wait…' : 'Book and pay'}</button>
        <div className="mut">The final amount is calculated again on the server.</div>
      </div>
    </div>
  )
}
