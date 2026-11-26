import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth, useCart, inr, pay } from '../lib.jsx'

const img = (p) => (p.image_url ? { backgroundImage: `url(${p.image_url})` } : null)

export default function Shop() {
  const [list, setList] = useState(null), [cat, setCat] = useState(null), cart = useCart()
  useEffect(() => { supabase.from('products').select('*').eq('active', true).order('name').then(({ data }) => setList(data || [])) }, [])
  const l = (list || []).filter((p) => !cat || p.category === cat)
  return (
    <>
      <div className="row"><h2>Shop</h2><Link className="btn alt" to="/cart">Cart ({cart.items.reduce((s, i) => s + i.qty, 0)})</Link></div>
      <div className="chips">{[null, 'Makeup', 'Skincare'].map((c) => <button key={c || 'all'} className={'chip' + (c === cat ? ' on' : '')} onClick={() => setCat(c)}>{c || 'All'}</button>)}</div>
      {list === null ? <p className="mut">Loading…</p> : (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))' }}>
          {l.map((p) => (
            <Link key={p.id} to={`/shop/${p.id}`} className="card">
              <div className="cover" style={img(p)} />
              <div className="cb"><b>{p.name}</b><div className="mut">{p.brand}</div>
                <div className="row" style={{ marginTop: 6 }}><span className="price">{inr(p.price)}</span>{p.stock < 1 && <span className="mut">Sold out</span>}</div></div>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}

export function Product() {
  const { id } = useParams(), cart = useCart(), [p, setP] = useState(), [rv, setRv] = useState([])
  useEffect(() => {
    supabase.from('products').select('*').eq('id', id).single().then(({ data }) => setP(data))
    supabase.from('product_reviews').select('*').eq('product_id', id).order('created_at', { ascending: false }).then(({ data }) => setRv(data || []))
  }, [id])
  if (!p) return <p className="mut">Loading…</p>
  const avg = rv.length ? rv.reduce((s, r) => s + r.rating, 0) / rv.length : 0
  return (
    <>
      <Link className="chip" to="/shop">← Back to shop</Link>
      <div className="two" style={{ marginTop: 12 }}>
        <div className="card"><div className="cover" style={{ ...img(p), height: 300 }} /></div>
        <div>
          <h2>{p.name}</h2>
          <div className="mut">{p.brand} · {p.category}{rv.length > 0 && <> · <span className="star">★</span> {avg.toFixed(1)} ({rv.length})</>}</div>
          <div className="price" style={{ fontSize: 26, margin: '8px 0' }}>{inr(p.price)}</div>
          <p>{p.description}</p>
          <h3>Features</h3>
          <ul style={{ paddingLeft: 18 }}>{(p.features || []).map((f, i) => <li key={i}>{f}</li>)}</ul>
          <div className="mut" style={{ margin: '8px 0' }}>{p.stock < 1 ? 'Sold out' : p.stock < 6 ? `Only ${p.stock} left` : 'In stock'} · Delivery in 3-5 days</div>
          {p.stock > 0 && <button className="btn" onClick={() => { cart.add(p.id); alert('Added to cart') }}>Add to cart</button>} <Link className="btn alt" to="/cart">View cart</Link>
        </div>
      </div>
      <h3 className="sec">Reviews</h3>
      {rv.length ? rv.map((r) => <div key={r.id} className="card cb" style={{ marginBottom: 8 }}><span className="star">{'★'.repeat(r.rating)}</span><div className="mut">{r.comment}</div></div>) : <p className="mut">No reviews yet. Customers can review after delivery.</p>}
    </>
  )
}

export function Cart() {
  const cart = useCart(), { user } = useAuth(), nav = useNavigate()
  const [prods, setProds] = useState([]), [pct, setPct] = useState(0), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const [f, setF] = useState({ address: '', phone: '', coupon: '', method: 'cod' }), set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  useEffect(() => {
    const ids = cart.items.map((i) => i.id)
    ids.length ? supabase.from('products').select('*').in('id', ids).then(({ data }) => setProds(data || [])) : setProds([])
  }, [cart.items.length])
  const rows = cart.items.map((i) => ({ ...i, p: prods.find((x) => x.id === i.id) })).filter((r) => r.p)
  const sub = rows.reduce((s, r) => s + r.p.price * r.qty, 0), disc = Math.round((sub * pct) / 100)
  const apply = async () => { const { data } = await supabase.rpc('check_coupon', { p_code: f.coupon, p_kind: 'Shop' }); setPct(data || 0); setMsg(data ? `${data}% off applied` : 'Invalid or inactive code') }
  const place = async () => {
    if (!user) return nav('/login')
    if (!f.address.trim() || !/^\d{10}$/.test(f.phone)) return setMsg('Add a delivery address and a 10-digit phone number')
    setBusy(true); setMsg('')
    try {
      const { data: o, error } = await supabase.rpc('place_order', { p_items: cart.items, p_address: f.address, p_phone: f.phone, p_coupon: pct ? f.coupon : null, p_method: f.method })
      if (error) throw error
      cart.clear()
      if (f.method === 'online') await pay('order', o.id)
      nav('/orders')
    } catch (e) { setMsg(e.message) }
    setBusy(false)
  }
  return (
    <>
      <Link className="chip" to="/shop">← Continue shopping</Link>
      <h2 style={{ marginTop: 12 }}>Cart</h2>
      {rows.length === 0 ? <p className="mut">Your cart is empty.</p> : (
        <div className="two">
          <div>{rows.map((r) => (
            <div key={r.id} className="line"><span>{r.p.name}</span>
              <span><button className="chip" onClick={() => cart.dec(r.id)}>−</button> {r.qty} <button className="chip" onClick={() => cart.add(r.id)}>+</button> {inr(r.p.price * r.qty)}</span></div>
          ))}</div>
          <div className="card cb f" style={{ alignSelf: 'start' }}>
            <label>Coupon<span className="row"><input style={{ flex: 1 }} value={f.coupon} onChange={set('coupon')} /><button className="btn alt" onClick={apply}>Apply</button></span></label>
            {pct > 0 && <div className="line ok"><span>Coupon ({pct}%)</span><span>−{inr(disc)}</span></div>}
            <div className="line tot"><span>Total</span><span>{inr(sub - disc)}</span></div>
            <label>Delivery address<textarea rows="2" value={f.address} onChange={set('address')} /></label>
            <label>Phone<input type="tel" value={f.phone} onChange={set('phone')} /></label>
            <label>Payment<select value={f.method} onChange={set('method')}><option value="cod">Cash on delivery</option><option value="online">Pay online (Razorpay)</option></select></label>
            {msg && <div className={msg.includes('applied') ? 'ok' : 'err'}>{msg}</div>}
            <button className="btn" onClick={place} disabled={busy}>{busy ? 'Please wait…' : 'Place order'}</button>
          </div>
        </div>
      )}
    </>
  )
}
