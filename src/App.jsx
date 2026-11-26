import { useEffect, useState } from 'react'
import { Routes, Route, NavLink, Navigate, Link } from 'react-router-dom'
import { AuthProvider, useAuth, SUPPORT_EMAIL, BUSINESS } from './lib.jsx'
import { supabase } from './supabase'
import Login from './pages/Login.jsx'
import Home from './pages/Home.jsx'
import Artist from './pages/Artist.jsx'
import Bookings from './pages/Bookings.jsx'
import Shop, { Product, Cart } from './pages/Shop.jsx'
import Orders from './pages/Orders.jsx'
import Messages from './pages/Messages.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Admin from './pages/Admin.jsx'
import Notifications from './pages/Notifications.jsx'
import Reset from './pages/Reset.jsx'
import { Terms, Privacy, Refunds } from './pages/Legal.jsx'

function Gate({ role, children }) {
  const { profile, loading, user } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" />
  if (!profile) return null
  return profile.role === role ? children : <Navigate to="/" />
}
function Need({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  return user ? children : <Navigate to="/login" />
}
function useUnread(user) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!user) { setN(0); return }
    const f = async () => {
      const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('read', false)
      setN(count || 0)
    }
    f()
    const ch = supabase.channel('notif-badge-' + user.id).on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, f).subscribe()
    window.addEventListener('glam-notif', f)
    return () => { supabase.removeChannel(ch); window.removeEventListener('glam-notif', f) }
  }, [user?.id])
  return n
}
function Shell() {
  const { user, profile, recovery } = useAuth()
  const unread = useUnread(user)
  const r = profile?.role
  const links = r === 'artist'
    ? [['/dashboard', 'Dashboard'], ['/messages', 'Messages'], ['/shop', 'Shop'], ['/orders', 'My orders']]
    : r === 'owner'
      ? [['/admin', 'Admin'], ['/shop', 'Shop'], ['/', 'Artists']]
      : [['/', 'Artists'], ['/shop', 'Shop'], ['/bookings', 'My bookings'], ['/orders', 'My orders'], ['/messages', 'Messages']]
  if (user) links.push(['/notifications', unread ? `Alerts (${unread})` : 'Alerts'])
  return (
    <>
      <header>
        <Link to="/" className="logo">{BUSINESS}</Link>
        <nav>{links.map(([to, l]) => <NavLink key={to} to={to} end>{l}</NavLink>)}</nav>
        {user ? <button className="chip" onClick={() => supabase.auth.signOut()}>Log out</button> : <Link className="btn" to="/login">Log in</Link>}
      </header>
      <main>
        {recovery && user ? <Reset /> : <Routes>
          <Route path="/" element={r === 'artist' ? <Navigate to="/dashboard" /> : <Home />} />
          <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
          <Route path="/artist/:id" element={<Artist />} />
          <Route path="/bookings" element={<Need><Bookings /></Need>} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/shop/:id" element={<Product />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/orders" element={<Need><Orders /></Need>} />
          <Route path="/messages/:other?" element={<Need><Messages /></Need>} />
          <Route path="/notifications" element={<Need><Notifications /></Need>} />
          <Route path="/dashboard" element={<Gate role="artist"><Dashboard /></Gate>} />
          <Route path="/admin" element={<Gate role="owner"><Admin /></Gate>} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/refunds" element={<Refunds />} />
        </Routes>}
      </main>
      <footer className="mut" style={{ borderTop: '1px solid var(--ln)', padding: 16, textAlign: 'center' }}>
        <Link to="/terms">Terms</Link> · <Link to="/privacy">Privacy</Link> · <Link to="/refunds">Refunds &amp; cancellations</Link> · <a href={`mailto:${SUPPORT_EMAIL}`}>Contact</a>
        <div>© {new Date().getFullYear()} {BUSINESS}</div>
      </footer>
    </>
  )
}
export default function App() { return <AuthProvider><Shell /></AuthProvider> }
