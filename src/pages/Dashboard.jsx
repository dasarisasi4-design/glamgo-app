import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { useAuth, useLoad, inr, CATS, SLOTS, uploadImage } from '../lib.jsx'

const DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export default function Dashboard() {
  const { user } = useAuth(), id = user.id
  return <><h2>Artist dashboard</h2><Verify id={id} /><PhoneBox id={id} /><BookingsA id={id} /><Profile id={id} /><Services id={id} /><Avail id={id} /><Portfolio id={id} /></>
}

function BookingsA({ id }) {
  const [l, load] = useLoad(async () => (await supabase.from('bookings').select('*').eq('artist_id', id).in('status', ['pending', 'accepted', 'completed', 'declined', 'cancelled']).order('day')).data || [])
  const set = async (b, s) => { const { error } = await supabase.rpc('artist_set_booking', { p_id: b.id, p_status: s }); error ? alert(error.message) : load() }
  const decline = async (b) => {
    if (!confirm('Decline and refund this booking?')) return
    const { data, error } = await supabase.functions.invoke('refund-booking', { body: { id: b.id } })
    alert(error || data?.error ? (data?.error || error.message) : 'Declined and refunded'); load()
  }
  if (!l) return null
  const sum = (st) => l.filter((b) => st.includes(b.status)).reduce((s, b) => s + b.artist_payout, 0)
  return (
    <>
      <div className="grid" style={{ marginBottom: 6 }}>
        <div className="card cb"><div className="mut">Completed earnings (after 10%)</div><div className="price ok">{inr(sum(['completed']))}</div></div>
        <div className="card cb"><div className="mut">Upcoming (pending + accepted)</div><div className="price">{inr(sum(['pending', 'accepted']))}</div></div>
      </div>
      <h3 className="sec">Booking requests</h3>
      {l.length === 0 ? <p className="mut">No bookings yet.</p> : (
        <div style={{ overflowX: 'auto' }}><table><thead><tr><th>When</th><th>Service</th><th>Where</th><th>You earn</th><th>Status</th><th /></tr></thead><tbody>
          {l.map((b) => (
            <tr key={b.id}><td>{b.day}<br />{b.slot}</td><td>{b.service_name}<br /><span className="mut">{b.phone}</span> <a className="mut" href={`https://wa.me/91${b.phone}`} target="_blank" rel="noreferrer"><u>WhatsApp</u></a></td><td>{b.address}</td><td>{inr(b.artist_payout)}</td><td>{b.status}</td>
              <td>{b.status === 'pending' && <><button className="chip" onClick={() => set(b, 'accepted')}>Accept</button> <button className="chip" onClick={() => decline(b)}>Decline</button></>}
                {b.status === 'accepted' && <button className="chip" onClick={() => set(b, 'completed')}>Mark completed</button>}</td></tr>
          ))}</tbody></table></div>
      )}
    </>
  )
}

function Profile({ id }) {
  const [a] = useLoad(async () => (await supabase.from('artists').select('*').eq('id', id).single()).data), [f, setF] = useState(null)
  useEffect(() => { a && !f && setF(a) }, [a])
  if (!f) return null
  const save = async () => {
    const { error } = await supabase.from('artists').update({ name: f.name, bio: f.bio, area: f.area, lat: f.lat, lng: f.lng, accepting: f.accepting }).eq('id', id)
    alert(error ? error.message : 'Saved')
  }
  const loc = () => navigator.geolocation.getCurrentPosition((p) => setF({ ...f, lat: p.coords.latitude, lng: p.coords.longitude }), () => alert('Allow location access'))
  return (
    <>
      <h3 className="sec">Profile</h3>
      <div className="card cb f">
        <label>Name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label>Area / locality<input value={f.area || ''} onChange={(e) => setF({ ...f, area: e.target.value })} /></label>
        <label>About you<textarea rows="3" value={f.bio || ''} onChange={(e) => setF({ ...f, bio: e.target.value })} /></label>
        <div className="row"><span className="mut">{f.lat ? `Location set (${f.lat.toFixed(3)}, ${f.lng.toFixed(3)})` : 'Location not set. Customers cannot find you until you set it.'}</span><button className="btn alt" onClick={loc}>Use my current location</button></div>
        <label className="row" style={{ justifyContent: 'flex-start' }}><input type="checkbox" checked={f.accepting} onChange={(e) => setF({ ...f, accepting: e.target.checked })} /> Accepting bookings</label>
        <button className="btn" onClick={save}>Save profile</button>
      </div>
    </>
  )
}

function Services({ id }) {
  const [l, load] = useLoad(async () => (await supabase.from('services').select('*').eq('artist_id', id).order('name')).data || [])
  const [n, setN] = useState({ name: '', category: CATS[0], price: '' })
  const add = async () => {
    if (!n.name.trim() || !(+n.price > 0)) return alert('Enter a service name and price')
    const { error } = await supabase.from('services').insert({ artist_id: id, name: n.name.trim(), category: n.category, price: +n.price })
    error ? alert(error.message) : (setN({ name: '', category: CATS[0], price: '' }), load())
  }
  const del = async (s) => { await supabase.from('services').delete().eq('id', s.id); load() }
  return (
    <>
      <h3 className="sec">My services and prices</h3>
      <div className="card cb">
        {(l || []).map((s) => (
          <div key={s.id} className="row" style={{ padding: '6px 0' }}>
            <span>{s.name} <span className="tag">{s.category}</span></span>
            <span><input type="number" style={{ width: 100 }} defaultValue={s.price} onBlur={(e) => +e.target.value > 0 && supabase.from('services').update({ price: +e.target.value }).eq('id', s.id)} /> <button className="chip" onClick={() => del(s)}>Remove</button></span>
          </div>
        ))}
        {l && l.length === 0 && <p className="mut">No services yet. Add one to appear in customer search.</p>}
        <div className="row" style={{ marginTop: 12 }}>
          <input style={{ flex: '2 1 150px' }} placeholder="Service name" value={n.name} onChange={(e) => setN({ ...n, name: e.target.value })} />
          <select value={n.category} onChange={(e) => setN({ ...n, category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
          <input type="number" style={{ width: 110 }} placeholder="Price ₹" value={n.price} onChange={(e) => setN({ ...n, price: e.target.value })} />
          <button className="btn" onClick={add}>Add service</button>
        </div>
        <div className="mut" style={{ marginTop: 8 }}>You earn 90% of each booking after the 10% platform commission.</div>
      </div>
    </>
  )
}

function Avail({ id }) {
  const [d, load] = useLoad(async () => {
    const [a, b] = await Promise.all([supabase.from('availability').select('*').eq('artist_id', id).single(), supabase.from('blocked_dates').select('day').eq('artist_id', id).order('day')])
    return { a: a.data, off: (b.data || []).map((x) => x.day) }
  })
  const [dt, setDt] = useState('')
  if (!d?.a) return null
  const upd = async (patch) => { await supabase.from('availability').update(patch).eq('artist_id', id); load() }
  const tog = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v].sort())
  const block = async () => { if (dt) { await supabase.from('blocked_dates').upsert({ artist_id: id, day: dt }); load() } }
  const unblock = async (day) => { await supabase.from('blocked_dates').delete().eq('artist_id', id).eq('day', day); load() }
  return (
    <>
      <h3 className="sec">Availability</h3>
      <div className="card cb">
        <div className="mut">Customers can only book the days and time slots you select. Booked slots close automatically.</div>
        <div className="chips" style={{ paddingBottom: 0 }}>{DN.map((n, i) => <button key={n} className={'chip' + (d.a.days.includes(i) ? ' on' : '')} onClick={() => upd({ days: tog(d.a.days, i) })}>{n}</button>)}</div>
        <div className="chips" style={{ paddingBottom: 0 }}>{SLOTS.map((s) => <button key={s} className={'chip' + (d.a.slots.includes(s) ? ' on' : '')} onClick={() => upd({ slots: tog(d.a.slots, s) })}>{s}</button>)}</div>
        <div className="row" style={{ justifyContent: 'flex-start', marginTop: 8 }}><input type="date" value={dt} onChange={(e) => setDt(e.target.value)} /><button className="btn alt" onClick={block}>Block this date</button></div>
        <div style={{ marginTop: 8 }}>{d.off.map((x) => <span key={x} className="tag">{x} <button className="chip" style={{ padding: '0 6px' }} onClick={() => unblock(x)}>✕</button></span>)}</div>
      </div>
    </>
  )
}

function Portfolio({ id }) {
  const [l, load] = useLoad(async () => (await supabase.from('portfolio').select('*').eq('artist_id', id).order('created_at', { ascending: false })).data || [])
  const [cap, setCap] = useState(''), [cat, setCat] = useState(CATS[0]), [busy, setBusy] = useState(false)
  const up = async (e) => {
    const files = [...e.target.files].slice(0, Math.max(0, 12 - (l?.length || 0)))
    if (!files.length) return alert('Maximum 12 photos')
    setBusy(true)
    try {
      for (const f of files) {
        const url = await uploadImage('portfolio', `${id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`, f)
        await supabase.from('portfolio').insert({ artist_id: id, image_url: url, caption: cap, category: cat })
      }
    } catch (x) { alert(x.message) }
    setBusy(false); e.target.value = ''; load()
  }
  const del = async (p) => {
    const path = p.image_url.split('/portfolio/')[1]
    await supabase.storage.from('portfolio').remove([path]); await supabase.from('portfolio').delete().eq('id', p.id); load()
  }
  return (
    <>
      <h3 className="sec">Portfolio photos</h3>
      <div className="card cb f">
        <div className="mut">Upload photos of your previous makeup looks (up to 12).</div>
        <div className="row"><input style={{ flex: '2 1 150px' }} placeholder="Caption (optional)" value={cap} onChange={(e) => setCap(e.target.value)} /><select value={cat} onChange={(e) => setCat(e.target.value)}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
        <input type="file" accept="image/*" multiple onChange={up} disabled={busy} />
        {busy && <div className="mut">Uploading…</div>}
        <div className="photos">{(l || []).map((p) => <div key={p.id} style={{ backgroundImage: `url(${p.image_url})`, position: 'relative' }}><button className="chip" style={{ position: 'absolute', right: 4, top: 4, padding: '0 8px' }} onClick={() => del(p)}>✕</button></div>)}</div>
      </div>
    </>
  )
}

function Verify({ id }) {
  const [a] = useLoad(async () => (await supabase.from('artists').select('verification,verify_note').eq('id', id).single()).data)
  const [n, setN] = useState(null)
  if (!a) return null
  const note = n ?? a.verify_note ?? ''
  const info = {
    pending: ['Under review', 'Customers cannot see you yet. Set your location, add services and portfolio photos, and add your Instagram/website link or experience below. The owner will review your profile.'],
    approved: ['Verified ✓', 'You are visible to customers.'],
    rejected: ['Needs changes', 'Please update your profile and note below, then contact support to be reviewed again.'],
  }[a.verification]
  const save = async () => {
    const { error } = await supabase.from('artists').update({ verify_note: note }).eq('id', id)
    alert(error ? error.message : 'Saved. The owner will see your note.')
  }
  return (
    <div className="card cb f" style={{ margin: '12px 0' }}>
      <div className="row"><b>{info[0]}</b><span className={a.verification === 'approved' ? 'ok' : 'mut'}>{a.verification}</span></div>
      <div className="mut">{info[1]}</div>
      {a.verification !== 'approved' && <div className="row" style={{ flexWrap: 'nowrap' }}>
        <input style={{ flex: 1 }} placeholder="Instagram / website link or experience details" value={note} onChange={(e) => setN(e.target.value)} />
        <button className="btn alt" onClick={save}>Save note</button>
      </div>}
    </div>
  )
}

function PhoneBox({ id }) {
  const [d, load] = useLoad(async () => ({ phone: (await supabase.from('artist_private').select('phone').eq('artist_id', id).maybeSingle()).data?.phone || '' }))
  const [v, setV] = useState('')
  if (!d) return null
  const save = async () => {
    const { error } = await supabase.rpc('set_artist_phone', { p_phone: v })
    if (error) return alert(error.message)
    setV(''); load(); alert('Phone number saved.')
  }
  return (
    <div className="card cb f" style={{ margin: '12px 0' }}>
      <b>Verification phone number {d.phone ? '✓' : '(required)'}</b>
      <div className="mut">Only the GlamGo team can see this number, to verify you. It is never shown to customers.</div>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <input type="tel" inputMode="numeric" maxLength={10} style={{ flex: 1 }} value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, ''))}
          placeholder={d.phone ? `Saved (ends ${d.phone.slice(-4)}). Enter a new number to change` : '10-digit mobile number'} />
        <button className="btn alt" onClick={save} disabled={v.length !== 10}>Save</button>
      </div>
    </div>
  )
}
