import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { inr, CATS } from '../lib.jsx'

export default function Home() {
  const [pos, setPos] = useState(() => JSON.parse(localStorage.getItem('glam_pos') || '{"lat":17.385,"lng":78.4867}'))
  const [rad, setRad] = useState(15), [cat, setCat] = useState(null), [q, setQ] = useState(''), [qq, setQq] = useState(''), [list, setList] = useState(null)
  useEffect(() => {
    setList(null)
    supabase.rpc('nearby_artists', { p_lat: pos.lat, p_lng: pos.lng, p_radius: rad, p_category: cat, p_q: q || null }).then(({ data }) => setList(data || []))
  }, [pos, rad, cat, q])
  const locate = () => navigator.geolocation?.getCurrentPosition(
    (p) => { const v = { lat: p.coords.latitude, lng: p.coords.longitude }; localStorage.setItem('glam_pos', JSON.stringify(v)); setPos(v) },
    () => alert('Location is blocked. Allow location access to see artists near you.'))
  return (
    <>
      <h2>Makeup artists near you</h2>
      <div className="row" style={{ justifyContent: 'flex-start', marginBottom: 12 }}>
        <input style={{ flex: '2 1 180px' }} placeholder="Search artist or area" value={qq} onChange={(e) => setQq(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && setQ(qq)} />
        <select value={rad} onChange={(e) => setRad(+e.target.value)}>{[5, 10, 15, 30, 50].map((r) => <option key={r} value={r}>within {r} km</option>)}</select>
        <button className="btn" onClick={() => setQ(qq)}>Search</button>
        <button className="btn alt" onClick={locate}>Use my location</button>
      </div>
      <div className="chips">
        {[null, ...CATS].map((c) => <button key={c || 'all'} className={'chip' + (c === cat ? ' on' : '')} onClick={() => setCat(c)}>{c || 'All'}</button>)}
      </div>
      {list === null ? <p className="mut">Loading…</p> : list.length === 0 ? <div className="card cb">No artists found nearby. Try a bigger distance or another category.</div> : (
        <div className="grid">
          {list.map((a) => (
            <Link key={a.id} to={`/artist/${a.id}`} className="card">
              <div className="cover" style={a.cover ? { backgroundImage: `url(${a.cover})` } : null} />
              <div className="cb">
                <div className="row"><h3 style={{ margin: 0 }}>{a.name}</h3><span><span className="star">★</span> {a.review_count ? a.rating : 'New'}</span></div>
                <div className="mut">{a.area} · {a.distance_km.toFixed(1)} km away</div>
                <div className="mut" style={{ marginTop: 6 }}>From <span className="price">{inr(a.min_price)}</span></div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
