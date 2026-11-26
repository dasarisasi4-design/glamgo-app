import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth, useLoad, inr, pay } from '../lib.jsx'

export const FLOW = ['placed', 'packed', 'shipped', 'out_for_delivery', 'delivered']
export const NAME = { pending_payment: 'Awaiting payment', placed: 'Placed', packed: 'Packed', shipped: 'Shipped', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' }
export function Track({ status }) {
  if (status === 'cancelled') return <div className="mut">This order was cancelled.</div>
  const k = FLOW.indexOf(status)
  return <div className="bar">{FLOW.map((s, i) => <div key={s} className={i <= k ? 'd' : ''}><i />{NAME[s]}</div>)}</div>
}

export default function Orders() {
  const { user } = useAuth()
  const [form, setForm] = useState({})
  const [d, load] = useLoad(async () => {
    const [o, r] = await Promise.all([
      supabase.from('orders').select('*,order_items(*),order_events(*)').eq('customer_id', user.id).order('created_at', { ascending: false }),
      supabase.from('product_reviews').select('product_id').eq('user_id', user.id),
    ])
    return { list: o.data || [], reviewed: new Set((r.data || []).map((x) => x.product_id)) }
  })
  const cancel = async (id) => { const { error } = await supabase.rpc('cancel_order', { p_id: id }); error ? alert(error.message) : load() }
  const payNow = async (o) => { try { await pay('order', o.id) } catch (e) { alert(e.message) } setTimeout(load, 2500) }
  const review = async (it) => {
    const x = form[it.product_id] || {}
    const { error } = await supabase.from('product_reviews').insert({ product_id: it.product_id, user_id: user.id, rating: +(x.r || 5), comment: x.c || '' })
    error ? alert(error.message) : load()
  }
  const upd = (id, k, v) => setForm({ ...form, [id]: { ...form[id], [k]: v } })
  if (!d) return <p className="mut">Loading…</p>
  return (
    <>
      <h2>My orders</h2>
      {d.list.length === 0 ? <><p className="mut">No orders yet.</p><Link className="btn" to="/shop">Go to shop</Link></> : (
        <div className="stack">{d.list.map((o) => (
          <div key={o.id} className="card cb">
            <div className="row"><b>#{o.id.slice(0, 8)}</b><span className={o.status === 'cancelled' ? 'mut' : 'ok'}>{NAME[o.status]}</span></div>
            {o.status !== 'pending_payment' && <Track status={o.status} />}
            {o.order_items.map((it) => (
              <div key={it.id}>
                <div className="line"><span>{it.name} × {it.qty}</span><span>{inr(it.price * it.qty)}</span></div>
                {o.status === 'delivered' && it.product_id && !d.reviewed.has(it.product_id) && (
                  <div className="row" style={{ padding: '6px 0' }}>
                    <select defaultValue="5" onChange={(e) => upd(it.product_id, 'r', e.target.value)}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}★</option>)}</select>
                    <input style={{ flex: 1 }} placeholder="Review this product" onChange={(e) => upd(it.product_id, 'c', e.target.value)} />
                    <button className="chip" onClick={() => review(it)}>Submit</button>
                  </div>
                )}
              </div>
            ))}
            {o.discount > 0 && <div className="line ok"><span>Coupon {o.coupon}</span><span>−{inr(o.discount)}</span></div>}
            <div className="line tot"><span>Total</span><span>{inr(o.total)}</span></div>
            <div className="mut" style={{ marginTop: 6 }}>{o.payment_method === 'cod' ? 'Cash on delivery' : 'Paid online'} · {o.phone}<br />{o.address}</div>
            <div className="mut" style={{ fontSize: 13, marginTop: 6 }}>{[...o.order_events].sort((a, b) => a.id - b.id).map((e) => <div key={e.id}>{NAME[e.status]}: {new Date(e.at).toLocaleString()}</div>)}</div>
            <div style={{ marginTop: 8 }}>
              {o.status === 'pending_payment' && <button className="btn" onClick={() => payNow(o)}>Pay now</button>}{' '}
              {['placed', 'pending_payment'].includes(o.status) && o.payment_status !== 'paid' && <button className="btn alt" onClick={() => cancel(o.id)}>Cancel order</button>}
            </div>
          </div>
        ))}</div>
      )}
    </>
  )
}
