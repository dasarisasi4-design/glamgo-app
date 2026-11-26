import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth } from '../lib.jsx'

export default function Messages() {
  const { other } = useParams(), { user, profile } = useAuth(), isA = profile?.role === 'artist'
  const [msgs, setMsgs] = useState([]), [names, setNames] = useState({}), [t, setT] = useState('')
  const load = async () => { const { data } = await supabase.from('messages').select('*').order('created_at'); setMsgs(data || []) }
  useEffect(() => {
    load()
    const ch = supabase.channel('msgs-' + user.id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, load).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [])
  useEffect(() => { supabase.from('artists').select('id,name').then(({ data }) => setNames(Object.fromEntries((data || []).map((a) => [a.id, a.name])))) }, [])
  const key = (m) => (isA ? m.customer_id : m.artist_id)
  const label = (m) => (isA ? m.customer_name || 'Customer' : names[m.artist_id] || 'Artist')

  if (!other) {
    const last = {}; msgs.forEach((m) => { last[key(m)] = m })
    const ks = Object.keys(last)
    return (
      <>
        <h2>Messages</h2>
        {ks.length === 0 ? <p className="mut">No messages yet.{isA ? ' Customers can message you from your profile.' : ' Open an artist profile and tap Message artist.'}</p> : (
          <div className="stack">{ks.map((k) => <Link key={k} to={`/messages/${k}`} className="card cb"><b>{label(last[k])}</b><div className="mut">{last[k].body}</div></Link>)}</div>
        )}
      </>
    )
  }
  const th = msgs.filter((m) => key(m) === other)
  const send = async () => {
    const body = t.trim(); if (!body) return
    const row = isA
      ? { artist_id: user.id, customer_id: other, customer_name: th[0]?.customer_name || 'Customer' }
      : { artist_id: other, customer_id: user.id, customer_name: profile.full_name || profile.email.split('@')[0] }
    const { error } = await supabase.from('messages').insert({ ...row, sender_id: user.id, body })
    if (error) return alert(error.message)
    setT(''); load()
  }
  return (
    <>
      <Link className="chip" to="/messages">← All messages</Link>
      <h2 style={{ marginTop: 12 }}>{th[0] ? label(th[0]) : isA ? 'Customer' : names[other] || 'Artist'}</h2>
      <div className="card cb stack" style={{ minHeight: 220, alignContent: 'start' }}>
        {th.length ? th.map((m) => <div key={m.id} className={'bubble' + (m.sender_id === user.id ? ' me' : '')}>{m.body}<div style={{ fontSize: 11, opacity: .7 }}>{new Date(m.created_at).toLocaleString()}</div></div>) : <p className="mut">Say hello and ask about availability, looks or pricing.</p>}
      </div>
      <div className="row" style={{ marginTop: 10, flexWrap: 'nowrap' }}>
        <input style={{ flex: 1 }} value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Type a message" />
        <button className="btn" onClick={send}>Send</button>
      </div>
    </>
  )
}
