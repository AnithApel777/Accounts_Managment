import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { PORT = 5000, MONGO_URI = 'mongodb://127.0.0.1:27017/adaikala_matha', ADMIN_PIN } = process.env;

const Record = mongoose.model('Record', new mongoose.Schema({
  nameEnglish: { type: String, trim: true, maxlength: 80 },
  nameTamil: { type: String, required: true, trim: true, maxlength: 80 },
  principal: { type: Number, required: true, min: 1 },
  rate: { type: Number, required: true, min: 0, max: 100, default: 2 },
  monthly: Number,
  yearly: Number,
  total: Number,
}, { timestamps: true }));

const round = (n) => Math.round(n * 100) / 100;
const app = express();
app.use(cors());
app.use(express.json({ limit: '10kb' }));

// English -> Tamil name suggestions (Google Input Tools; the browser has an offline fallback)
app.get('/api/transliterate', async (req, res) => {
  const text = String(req.query.text || '').slice(0, 80);
  if (!/^[A-Za-z .]+$/.test(text)) return res.json({ options: [] });
  try {
    const words = text.split(/[ .]+/).filter(Boolean);
    const lists = await Promise.all(words.map(async (word) => {
      const url = `https://inputtools.google.com/request?itc=ta-t-i0-und&num=5&text=${encodeURIComponent(word)}`;
      const data = await (await fetch(url, { signal: AbortSignal.timeout(4000) })).json();
      if (data[0] !== 'SUCCESS') throw new Error('transliteration failed');
      return data[1][0][1];
    }));
    const options = [0, 1, 2, 3, 4].map((i) => lists.map((l) => l[i] || l[0]).join(' '));
    res.json({ options: [...new Set(options)] });
  } catch {
    res.status(502).json({ options: [] });
  }
});

// Records are private: every request needs the PIN
const auth = (req, res, next) => {
  if (!ADMIN_PIN || req.get('x-pin') !== ADMIN_PIN) return res.status(401).json({ error: 'தவறான கடவு எண்' });
  next();
};
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

app.get('/api/records', auth, wrap(async (req, res) => {
  res.json(await Record.find().sort({ createdAt: 1 }));
}));

app.post('/api/records', auth, wrap(async (req, res) => {
  const { nameEnglish, nameTamil } = req.body;
  const principal = Number(req.body.principal);
  const rate = Number(req.body.rate ?? 2);
  const monthly = round(principal * rate / 100);
  const yearly = round(monthly * 12);
  res.status(201).json(await Record.create({
    nameEnglish, nameTamil, principal, rate, monthly, yearly, total: round(principal + yearly),
  }));
}));

app.delete('/api/records/:id', auth, wrap(async (req, res) => {
  await Record.findByIdAndDelete(req.params.id);
  res.status(204).end();
}));

// Serve the built React app in production
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');
app.use(express.static(dist));

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(err.name === 'ValidationError' || err.name === 'CastError' ? 400 : 500)
    .json({ error: 'பதிவு செய்ய இயலவில்லை' });
});

mongoose.connect(MONGO_URI)
  .then(() => app.listen(PORT, () => console.log(`Server: http://localhost:${PORT}`)))
  .catch((e) => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
