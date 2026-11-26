import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { useAuth, useLoad } from '../lib.jsx'

export default function Notifications() {
  const { user } = useAuth(), nav = useNavigate()
  const [l, load] = useLoad(async () => (await supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50)).data || [])
  useEffect(() => {
    const ch = supabase.channel('notif-page-' + user.id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, load).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [])
  const ping = () => window.dispatchEvent(new Event('glam-notif'))
  const open = async (n) => {
    if (!n.read) await supabase.from('notifications').update({ read: true }).eq('id', n.id)
    ping(); n.link ? nav(n.link) : load()
  }
  const all = async () => { await supabase.from('notifications').update({ read: true }).eq('user_id', user.id).eq('read', false); ping(); load() }
  if (!l) return <p className="mut">Loading…</p>
  return (
    <>
      <div className="row"><h2>Notifications</h2>{l.some((n) => !n.read) && <button className="chip" onClick={all}>Mark all as read</button>}</div>
      {l.length === 0 ? <p className="mut">Nothing yet. Booking, order and message updates will appear here.</p> : (
        <div className="stack">{l.map((n) => (
          <div key={n.id} className="card cb" style={{ cursor: 'pointer', borderLeft: n.read ? undefined : '4px solid var(--ac)' }} onClick={() => open(n)}>
            <div className="row"><b>{n.title}</b><span className="mut" style={{ fontSize: 12 }}>{new Date(n.created_at).toLocaleString()}</span></div>
            <div className="mut">{n.body}</div>
          </div>
        ))}</div>
      )}
    </>
  )
}
