import { useState } from 'react'
import { supabase } from '../supabase'
import { useLoad, inr, uploadImage } from '../lib.jsx'
import { FLOW, NAME, Track } from './Orders.jsx'

export default function Admin() {
  const [tab, setTab] = useState('earn')
  const tabs = [['earn', 'Earnings'], ['art', 'Artists'], ['prod', 'Products'], ['ord', 'Orders'], ['cp', 'Coupons']]
  return (
    <>
      <h2>Owner admin</h2>
      <div className="chips">{tabs.map(([k, l]) => <button key={k} className={'chip' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'earn' && <Earn />}{tab === 'art' && <ArtistsA />}{tab === 'prod' && <Products />}{tab === 'ord' && <OrdersA />}{tab === 'cp' && <Coupons />}
    </>
  )
}

function Earn() {
  const [d] = useLoad(async () => {
    const [b, o] = await Promise.all([
      supabase.from('bookings').select('amount,commission,status').eq('payment_status', 'paid').in('status', ['pending', 'accepted', 'completed']),
      supabase.from('orders').select('total,status').not('status', 'in', '(cancelled,pending_payment)'),
    ])
    return { b: b.data || [], o: o.data || [] }
  })
  if (!d) return <p className="mut">Loading…</p>
  const sum = (a, k) => a.reduce((s, x) => s + x[k], 0), done = d.b.filter((x) => x.status === 'completed')
  const card = (t, v, c) => <div className="card cb"><div className="mut">{t}</div><div className={'price ' + (c || '')}>{v}</div></div>
  return (
    <div className="grid">
      {card('Paid bookings', d.b.length)}{card('Booking value', inr(sum(d.b, 'amount')))}
      {card('Your 10% commission (all paid)', inr(sum(d.b, 'commission')), 'ok')}{card('Commission on completed jobs', inr(sum(done, 'commission')), 'ok')}
      {card('Shop orders', d.o.length)}{card('Shop revenue', inr(sum(d.o, 'total')))}
    </div>
  )
}

const blank = { name: '', brand: '', category: 'Makeup', price: '', stock: '', description: '', features: '' }
function Products() {
  const [l, load] = useLoad(async () => (await supabase.from('products').select('*').order('name')).data || [])
  const [f, setF] = useState(blank), [edit, setEdit] = useState(null), [file, setFile] = useState(null), [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = async () => {
    if (!f.name.trim() || !(+f.price > 0) || f.stock === '' || +f.stock < 0) return alert('Enter name, price and stock')
    setBusy(true)
    try {
      const row = { name: f.name.trim(), brand: f.brand.trim(), category: f.category, price: +f.price, stock: +f.stock, description: f.description.trim(), features: f.features.split('\n').map((x) => x.trim()).filter(Boolean) }
      if (file) row.image_url = await uploadImage('products', `${Date.now()}.jpg`, file, 700)
      const { error } = edit ? await supabase.from('products').update(row).eq('id', edit) : await supabase.from('products').insert(row)
      if (error) throw error
      setF(blank); setEdit(null); setFile(null); load()
    } catch (e) { alert(e.message) }
    setBusy(false)
  }
  const startEdit = (p) => { setEdit(p.id); setFile(null); setF({ name: p.name, brand: p.brand || '', category: p.category, price: p.price, stock: p.stock, description: p.description || '', features: (p.features || []).join('\n') }); window.scrollTo(0, 0) }
  const quick = async (p, k, v) => { await supabase.from('products').update({ [k]: Math.max(0, +v) }).eq('id', p.id) }
  const hide = async (p) => { await supabase.from('products').update({ active: !p.active }).eq('id', p.id); load() }
  return (
    <>
      <div className="card cb f">
        <h3>{edit ? 'Edit product' : 'Add a product'}</h3>
        <label>Name<input value={f.name} onChange={set('name')} /></label>
        <div className="row">
          <label style={{ flex: '1 1 120px' }}>Brand<input value={f.brand} onChange={set('brand')} /></label>
          <label style={{ flex: '1 1 120px' }}>Category<select value={f.category} onChange={set('category')}><option>Makeup</option><option>Skincare</option></select></label>
          <label style={{ flex: '1 1 100px' }}>Price ₹<input type="number" value={f.price} onChange={set('price')} /></label>
          <label style={{ flex: '1 1 100px' }}>Stock<input type="number" value={f.stock} onChange={set('stock')} /></label>
        </div>
        <label>Description<textarea rows="2" value={f.description} onChange={set('description')} /></label>
        <label>Features (one per line)<textarea rows="4" value={f.features} onChange={set('features')} placeholder={'Waterproof\n12 shades\n30 ml'} /></label>
        <label>Product photo<input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0])} /></label>
        <div className="row" style={{ justifyContent: 'flex-start' }}>
          <button className="btn" onClick={save} disabled={busy}>{busy ? 'Saving…' : edit ? 'Save changes' : 'Add product'}</button>
          {edit && <button className="btn alt" onClick={() => { setEdit(null); setF(blank); setFile(null) }}>Cancel</button>}
        </div>
      </div>
      <h3 className="sec">All products ({l?.length || 0})</h3>
      <div style={{ overflowX: 'auto' }}><table><thead><tr><th>Product</th><th>Category</th><th>Price ₹</th><th>Stock</th><th /></tr></thead><tbody>
        {(l || []).map((p) => (
          <tr key={p.id} style={{ opacity: p.active ? 1 : 0.5 }}><td>{p.name}</td><td>{p.category}</td>
            <td><input type="number" style={{ width: 90 }} defaultValue={p.price} onBlur={(e) => +e.target.value > 0 && quick(p, 'price', e.target.value)} /></td>
            <td><input type="number" style={{ width: 70 }} defaultValue={p.stock} onBlur={(e) => quick(p, 'stock', e.target.value)} /></td>
            <td><button className="chip" onClick={() => startEdit(p)}>Edit</button> <button className="chip" onClick={() => hide(p)}>{p.active ? 'Hide' : 'Show'}</button></td></tr>
        ))}</tbody></table></div>
    </>
  )
}

function OrdersA() {
  const [l, load] = useLoad(async () => (await supabase.from('orders').select('*,order_items(*)').order('created_at', { ascending: false })).data || [])
  const setS = async (o, s) => { const { error } = await supabase.from('orders').update({ status: s }).eq('id', o.id); error ? alert(error.message) : load() }
  if (!l) return <p className="mut">Loading…</p>
  return l.length === 0 ? <p className="mut">No orders yet.</p> : (
    <div className="stack">{l.map((o) => {
      const nx = FLOW[FLOW.indexOf(o.status) + 1]
      return (
        <div key={o.id} className="card cb">
          <div className="row"><b>#{o.id.slice(0, 8)}</b><span className="ok">{NAME[o.status]}</span></div>
          {o.status !== 'pending_payment' && <Track status={o.status} />}
          {o.order_items.map((it) => <div key={it.id} className="line"><span>{it.name} × {it.qty}</span><span>{inr(it.price * it.qty)}</span></div>)}
          <div className="line tot"><span>Total ({o.payment_method === 'cod' ? 'COD' : o.payment_status})</span><span>{inr(o.total)}</span></div>
          <div className="mut" style={{ margin: '6px 0' }}>{o.phone}<br />{o.address}</div>
          {nx && o.status !== 'cancelled' && o.status !== 'pending_payment' && <button className="btn" onClick={() => setS(o, nx)}>Mark {NAME[nx].toLowerCase()}</button>}{' '}
          {['placed', 'packed'].includes(o.status) && <button className="btn alt" onClick={() => confirm('Cancel this order? Refund paid orders in Razorpay.') && setS(o, 'cancelled')}>Cancel</button>}
        </div>
      )
    })}</div>
  )
}

function Coupons() {
  const [l, load] = useLoad(async () => (await supabase.from('coupons').select('*').order('code')).data || [])
  const [n, setN] = useState({ code: '', pct: '', applies_to: 'Both' })
  const add = async () => {
    const code = n.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (!code || !(+n.pct > 0 && +n.pct <= 90)) return alert('Enter a code and a 1-90% discount')
    const { error } = await supabase.from('coupons').insert({ code, pct: +n.pct, applies_to: n.applies_to })
    error ? alert(error.message) : (setN({ code: '', pct: '', applies_to: 'Both' }), load())
  }
  return (
    <>
      <div className="card cb row">
        <input style={{ flex: '1 1 140px' }} placeholder="Code e.g. DIWALI20" value={n.code} onChange={(e) => setN({ ...n, code: e.target.value })} />
        <input type="number" style={{ width: 110 }} placeholder="% off" value={n.pct} onChange={(e) => setN({ ...n, pct: e.target.value })} />
        <select value={n.applies_to} onChange={(e) => setN({ ...n, applies_to: e.target.value })}><option>Both</option><option>Booking</option><option>Shop</option></select>
        <button className="btn" onClick={add}>Create</button>
      </div>
      <div style={{ overflowX: 'auto', marginTop: 12 }}><table><thead><tr><th>Code</th><th>Discount</th><th>Applies to</th><th>Active</th><th /></tr></thead><tbody>
        {(l || []).map((c) => (
          <tr key={c.code}><td><b>{c.code}</b></td><td>{c.pct}%</td><td>{c.applies_to}</td>
            <td><input type="checkbox" defaultChecked={c.active} onChange={(e) => supabase.from('coupons').update({ active: e.target.checked }).eq('code', c.code)} /></td>
            <td><button className="chip" onClick={async () => { await supabase.from('coupons').delete().eq('code', c.code); load() }}>Delete</button></td></tr>
        ))}</tbody></table></div>
      <p className="mut">Commission (10%) is calculated on what the customer pays after the discount.</p>
    </>
  )
}

function ArtistsA() {
  const [l, load] = useLoad(async () => (await supabase.from('artists').select('*,profiles(email),services(id),artist_private(phone)')).data || [])
  const set = async (a, s) => { const { error } = await supabase.rpc('review_artist', { p_id: a.id, p_status: s }); error ? alert(error.message) : load() }
  if (!l) return <p className="mut">Loading…</p>
  const order = { pending: 0, rejected: 1, approved: 2 }
  const rows = [...l].sort((a, b) => order[a.verification] - order[b.verification])
  return rows.length === 0 ? <p className="mut">No artists yet.</p> : (
    <div style={{ overflowX: 'auto' }}><table><thead><tr><th>Artist</th><th>Details</th><th>Note from artist</th><th>Status</th><th /></tr></thead><tbody>
      {rows.map((a) => (
        <tr key={a.id}>
          <td><b>{a.name}</b><br /><span className="mut">{a.profiles?.email}</span><br />{phoneOf(a) ? <><a href={`tel:${phoneOf(a)}`}>📞 {phoneOf(a)}</a> · <a href={`https://wa.me/91${phoneOf(a)}`} target="_blank" rel="noreferrer">WhatsApp</a></> : <span className="err">no phone yet</span>}</td>
          <td className="mut">{a.area || 'no area'}<br />{a.lat ? 'location set' : 'no location'} · {a.services?.length || 0} services</td>
          <td>{a.verify_note || <span className="mut">none</span>}</td>
          <td className={a.verification === 'approved' ? 'ok' : ''}>{a.verification}</td>
          <td>{a.verification !== 'approved' && <button className="chip" disabled={!phoneOf(a)} title={phoneOf(a) ? '' : 'Artist has not added a phone number'} onClick={() => set(a, 'approved')}>Approve</button>} {a.verification !== 'rejected' && <button className="chip" onClick={() => set(a, 'rejected')}>Reject</button>}</td>
        </tr>
      ))}</tbody></table></div>
  )
}

function phoneOf(a) {
  const x = Array.isArray(a.artist_private) ? a.artist_private[0] : a.artist_private
  return x?.phone
}
