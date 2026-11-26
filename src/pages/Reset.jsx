import { useState } from 'react'
import { supabase } from '../supabase'
import { useAuth } from '../lib.jsx'

export default function Reset() {
  const { clearRecovery } = useAuth()
  const [p, setP] = useState(''), [p2, setP2] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const save = async () => {
    setErr('')
    if (p.length < 8) return setErr('Password must be at least 8 characters')
    if (p !== p2) return setErr('The two passwords do not match')
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: p })
    setBusy(false)
    if (error) return setErr(error.message)
    alert('Password updated. You are logged in.')
    clearRecovery()
  }
  return (
    <div className="card cb f" style={{ maxWidth: 380, margin: '30px auto' }}>
      <h2>Set a new password</h2>
      <label>New password<input type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="new-password" /></label>
      <label>Confirm new password<input type="password" value={p2} onChange={(e) => setP2(e.target.value)} autoComplete="new-password" /></label>
      <button className="btn" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
      {err && <p className="err">{err}</p>}
    </div>
  )
}
