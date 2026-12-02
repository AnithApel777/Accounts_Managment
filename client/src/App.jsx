import { useEffect, useState } from 'react';
import { calculate, money, tamilDate, tamilDay, totals, toTamil } from './utils.js';
import { COLUMNS, downloadPdf } from './pdf.js';

export default function App() {
  const [english, setEnglish] = useState('');
  const [tamil, setTamil] = useState('');
  const [options, setOptions] = useState([]);
  const [principal, setPrincipal] = useState('');
  const [rate, setRate] = useState('2');
  const [records, setRecords] = useState([]);
  const [pin, setPin] = useState('');
  const [online, setOnline] = useState(false); // true once records are loaded from MongoDB
  const [message, setMessage] = useState('');

  // English typing -> Tamil name
  useEffect(() => {
    setTamil(toTamil(english));
    setOptions([]);
    if (!english.trim()) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/transliterate?text=${encodeURIComponent(english.trim())}`, { signal: stop.signal });
        const data = await res.json();
        if (data.options?.length) { setTamil(data.options[0]); setOptions(data.options); }
      } catch { /* keep the offline result */ }
    }, 300);
    return () => { clearTimeout(timer); stop.abort(); };
  }, [english]);

  const api = async (url, init = {}) => {
    const res = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', 'x-pin': pin } });
    if (!res.ok) throw new Error(res.status === 401 ? 'தவறான கடவு எண்' : 'சேவையகத்தைத் தொடர்பு கொள்ள இயலவில்லை');
    return res.status === 204 ? null : res.json();
  };

  const connect = async (e) => {
    e.preventDefault();
    try {
      const saved = await api('/api/records');
      setRecords(saved);
      setOnline(true);
      setMessage('பதிவுகள் திறக்கப்பட்டன');
    } catch (err) { setMessage(err.message); }
  };

  const result = calculate(principal, rate);
  const grand = totals(records);
  const valid = tamil.trim() && result.principal > 0 && Number(rate) >= 0 && rate !== '';
  const current = { nameEnglish: english, nameTamil: tamil.trim(), rate: Number(rate), ...result };

  const add = async (e) => {
    e.preventDefault();
    if (!valid) return;
    try {
      const saved = online
        ? await api('/api/records', { method: 'POST', body: JSON.stringify(current) })
        : { ...current, _id: `${Date.now()}-${Math.random()}` };
      setRecords((list) => [...list, saved]);
      setEnglish(''); setPrincipal(''); setRate('2');
      setMessage(online ? 'பதிவு சேமிக்கப்பட்டது' : 'அட்டவணையில் சேர்க்கப்பட்டது (நிரந்தரமாகச் சேமிக்க, கடவு எண் இடவும்)');
    } catch (err) { setMessage(err.message); }
  };

  const remove = async (id) => {
    if (!window.confirm('இந்தப் பதிவை நீக்கலாமா?')) return;
    try {
      if (online) await api(`/api/records/${id}`, { method: 'DELETE' });
      setRecords((list) => list.filter((r) => r._id !== id));
    } catch (err) { setMessage(err.message); }
  };

  return (
    <>
      <div className="topbar">✝ அடைக்கல மாதாவே, எங்களுக்காக வேண்டிக்கொள்ளும்</div>

      <header>
        <img src="/logo.png" alt="ஆலயச் சின்னம்" />
        <div className="title">
          <h1>அடைக்கல மாதா ஆலயம்</h1>
          <p>ராமுடையான்பட்டி</p>
        </div>
        <nav>
          <a href="#calc">வட்டிக் கணக்கீடு</a>
          <a href="#list">கணக்குப் பட்டியல்</a>
          {records.length > 0 && <a href="#total">மொத்தக் கணக்கு</a>}
        </nav>
      </header>

      <div className="hero">
        <img className="church" src="/hero-church.png" alt="" />
        <div className="welcome">
          <h2>அடைக்கல மாதா ஆலயம்</h2>
          <p>ராமுடையான்பட்டி</p>
          <a href="#calc">வட்டிக் கணக்கீடு →</a>
        </div>
        <img className="matha" src="/hero-matha.png" alt="அடைக்கல மாதா" />
      </div>

      <main>
        <section className="card" id="calc">
          <h2>வட்டிக் கணக்கீடு</h2>
          <form onSubmit={add}>
            <label>பெயர் (ஆங்கிலத்தில் தட்டச்சு செய்யவும்)
              <input value={english} onChange={(e) => setEnglish(e.target.value.replace(/[^A-Za-z .]/g, ''))} placeholder="Arockiya Mary" maxLength={60} />
            </label>
            <label>தமிழில் பெயர் (தேவையெனில் திருத்தலாம்)
              <input value={tamil} onChange={(e) => setTamil(e.target.value)} maxLength={80} />
            </label>
            {options.length > 1 && (
              <div className="chips">
                {options.map((o) => <button type="button" key={o} onClick={() => setTamil(o)}>{o}</button>)}
              </div>
            )}
            <label>அசல் (₹)
              <input type="number" min="1" step="any" value={principal} onChange={(e) => setPrincipal(e.target.value)} />
            </label>
            <label>வட்டி விகிதம் (மாதத்திற்கு %)
              <input type="number" min="0" max="100" step="any" value={rate} onChange={(e) => setRate(e.target.value)} />
            </label>

            <div className="results">
              {[['மாத வட்டி', result.monthly, 'green'], ['ஆண்டு வட்டி', result.yearly, 'orange'], ['மொத்தம் (அசல் + ஓராண்டு வட்டி)', result.total, 'red']].map(([label, value, tone]) => (
                <div key={label} className={tone}><span>{label}</span><strong>{money(value)}</strong></div>
              ))}
            </div>
            <button className="primary" disabled={!valid}>அட்டவணையில் சேர்</button>
          </form>
        </section>

        <section className="card" id="list">
          <div className="list-head">
            <img src="/logo.png" alt="ஆலயச் சின்னம்" />
            <h2>கணக்குப் பட்டியல்</h2>
            <p><span>தேதி: {tamilDate()}</span><span>கிழமை: {tamilDay()}</span></p>
          </div>
          {records.length === 0 ? <p className="empty">இன்னும் பதிவுகள் இல்லை.</p> : (
            <div className="scroll">
              <table>
                <thead>
                  <tr>{COLUMNS.map((c) => <th key={c.key} style={{ background: c.color }}>{c.title}</th>)}<th /></tr>
                </thead>
                <tbody>
                  {records.map((r) => (
                    <tr key={r._id}>
                      {COLUMNS.map((c) => (
                        <td key={c.key} data-label={c.title} style={{ color: c.color, background: c.tint }}>
                          {c.key === 'nameTamil' ? r.nameTamil : money(r[c.key])}
                        </td>
                      ))}
                      <td><button className="delete" onClick={() => remove(r._id)} aria-label="நீக்கு">✕</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <button className="primary" disabled={!records.length} onClick={() => downloadPdf(records).catch(() => setMessage('PDF உருவாக்க இயலவில்லை'))}>
            ⬇ PDF பதிவிறக்கம்
          </button>
        </section>

        {records.length > 0 && (
          <section className="card" id="total">
            <h2>அனைவரின் மொத்தக் கணக்கு ({records.length} பதிவுகள்)</h2>
            <div className="grand">
              {COLUMNS.slice(1).map((c) => (
                <div key={c.key} style={{ color: c.color, background: c.tint }}>
                  <span>{c.title}</span><strong>{money(grand[c.key])}</strong>
                </div>
              ))}
            </div>
          </section>
        )}

        <form className="pin" onSubmit={connect}>
          <input type="password" value={pin} onChange={(e) => { setPin(e.target.value); setOnline(false); }} placeholder="நிர்வாகி கடவு எண்" />
          <button>பதிவுகளைத் திற</button>
        </form>
        <p className="message" role="status">{message}</p>
      </main>

      <footer><span>✝</span> அடைக்கல மாதாவே, எங்களுக்காக வேண்டிக்கொள்ளும் <span>✝</span></footer>
    </>
  );
}
