import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'

const okEmail = (e) => /^\S+@\S+\.\S+$/.test(e)

export default function Login() {
  const [mode, setMode] = useState('login') // login | signup | confirm | forgot | resetcode
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'customer', phone: '', code: '' })
  const [err, setErr] = useState(''), [info, setInfo] = useState(''), [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const go = (m) => { sessionStorage.removeItem('glam_recovery'); setMode(m); setErr(''); setInfo('') }
  const run = async (fn) => { setErr(''); setInfo(''); setBusy(true); try { await fn() } catch (e) { setErr(e.message) } setBusy(false) }
  const email = f.email.trim()

  const login = () => run(async () => {
    const { error } = await supabase.auth.signInWithPassword({ email, password: f.password })
    if (error) throw error
  })
  const signup = () => run(async () => {
    if (f.name.trim().length < 2) throw new Error('Enter your name')
    if (!okEmail(email)) throw new Error('Enter a valid email')
    if (f.password.length < 8) throw new Error('Password must be at least 8 characters')
    if (f.role === 'artist' && !/^\d{10}$/.test(f.phone)) throw new Error('Artists must enter a 10-digit phone number. Only the GlamGo team can see it.')
    const { data, error } = await supabase.auth.signUp({
      email, password: f.password,
      options: { data: { full_name: f.name.trim(), role: f.role, phone: f.role === 'artist' ? f.phone : null }, emailRedirectTo: window.location.origin },
    })
    if (error) throw error
    if (data.user && data.user.identities && data.user.identities.length === 0) throw new Error('This email is already registered. Log in, or use Forgot password.')
    if (!data.session) { setMode('confirm'); setInfo(`We emailed a code to ${email}.`) }   // confirm-email is on
  })
  const confirm = () => run(async () => {
    const { error } = await supabase.auth.verifyOtp({ email, token: f.code.trim(), type: 'signup' })
    if (error) throw error
  })
  const forgot = () => run(async () => {
    if (!okEmail(email)) throw new Error('Enter your email')
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
    if (error) throw error
    setMode('resetcode'); setInfo(`If ${email} has an account, we emailed a code and a reset link.`)
  })
  const resetcode = () => run(async () => {
    sessionStorage.setItem('glam_recovery', '1')   // after the code is verified the app asks for the new password
    const { error } = await supabase.auth.verifyOtp({ email, token: f.code.trim(), type: 'recovery' })
    if (error) { sessionStorage.removeItem('glam_recovery'); throw error }
  })

  const Msg = () => <>{info && <p className="ok">{info}</p>}{err && <p className="err">{err}</p>}</>
  return (
    <div className="card cb f" style={{ maxWidth: 400, margin: '30px auto' }}>
      {(mode === 'login' || mode === 'signup') && (
        <div className="chips" style={{ paddingBottom: 0 }}>
          <button className={'chip' + (mode === 'login' ? ' on' : '')} onClick={() => go('login')}>Log in</button>
          <button className={'chip' + (mode === 'signup' ? ' on' : '')} onClick={() => go('signup')}>Sign up</button>
        </div>
      )}

      {mode === 'login' && <>
        <label>Email<input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
        <label>Password<input type="password" value={f.password} onChange={set('password')} autoComplete="current-password" onKeyDown={(e) => e.key === 'Enter' && login()} /></label>
        <button className="btn" onClick={login} disabled={busy || !okEmail(email) || !f.password}>{busy ? 'Please wait…' : 'Log in'}</button>
        <button className="chip" onClick={() => go('forgot')}>Forgot password?</button>
        <Msg />
      </>}

      {mode === 'signup' && <>
        <label>I am a<select value={f.role} onChange={set('role')}><option value="customer">Customer</option><option value="artist">Makeup artist</option></select></label>
        <label>Your name<input value={f.name} onChange={set('name')} autoComplete="name" /></label>
        <label>Email<input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
        <label>Password (8+ characters)<input type="password" value={f.password} onChange={set('password')} autoComplete="new-password" /></label>
        {f.role === 'artist' && (
          <label>Phone number
            <input type="tel" inputMode="numeric" maxLength={10} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '') })} placeholder="10-digit mobile number" />
            <span className="mut">Only the GlamGo team sees this, to verify you. It is never shown to customers.</span>
          </label>
        )}
        <button className="btn" onClick={signup} disabled={busy}>{busy ? 'Please wait…' : 'Create account'}</button>
        <div className="mut">By continuing you agree to our <Link to="/terms"><u>Terms</u></Link> and <Link to="/privacy"><u>Privacy Policy</u></Link>.</div>
        <Msg />
      </>}

      {mode === 'confirm' && <>
        <h2>Confirm your email</h2>
        <p className="mut">Enter the code from the email (or open the link in the email on this device).</p>
        <label>Code<input inputMode="numeric" autoComplete="one-time-code" value={f.code} onChange={set('code')} /></label>
        <button className="btn" onClick={confirm} disabled={busy || f.code.trim().length < 6}>Confirm and log in</button>
        <button className="chip" onClick={() => go('signup')}>Back</button>
        <Msg />
      </>}

      {mode === 'forgot' && <>
        <h2>Forgot password</h2>
        <p className="mut">Enter your email. We will send you a code to set a new password.</p>
        <label>Email<input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
        <button className="btn" onClick={forgot} disabled={busy || !okEmail(email)}>{busy ? 'Sending…' : 'Send reset code'}</button>
        <button className="chip" onClick={() => go('login')}>Back to log in</button>
        <Msg />
      </>}

      {mode === 'resetcode' && <>
        <h2>Enter the reset code</h2>
        <label>Code<input inputMode="numeric" autoComplete="one-time-code" value={f.code} onChange={set('code')} /></label>
        <button className="btn" onClick={resetcode} disabled={busy || f.code.trim().length < 6}>Continue</button>
        <button className="chip" onClick={() => go('forgot')}>Send a new code</button>
        <Msg />
      </>}
    </div>
  )
}
