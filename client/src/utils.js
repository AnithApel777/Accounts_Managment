const round = (n) => Math.round(n * 100) / 100;

export function calculate(principal, rate) {
  const p = Number(principal) || 0;
  const monthly = round(p * (Number(rate) || 0) / 100); // rate is per month
  const yearly = round(monthly * 12);
  return { principal: p, monthly, yearly, total: round(p + yearly) };
}

export const money = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });

const DAYS = ['ஞாயிற்றுக்கிழமை', 'திங்கட்கிழமை', 'செவ்வாய்க்கிழமை', 'புதன்கிழமை', 'வியாழக்கிழமை', 'வெள்ளிக்கிழமை', 'சனிக்கிழமை'];
const MONTHS = ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'];
export const tamilDate = (d = new Date()) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
export const tamilDay = (d = new Date()) => DAYS[d.getDay()];

// Offline fallback for English -> Tamil (approximate; the user can edit the result)
const VOWELS = { aa: ['ஆ', 'ா'], ai: ['ஐ', 'ை'], au: ['ஔ', 'ௌ'], ee: ['ஈ', 'ீ'], ii: ['ஈ', 'ீ'], oo: ['ஊ', 'ூ'], uu: ['ஊ', 'ூ'], oa: ['ஓ', 'ோ'], a: ['அ', ''], i: ['இ', 'ி'], u: ['உ', 'ு'], e: ['எ', 'ெ'], o: ['ஒ', 'ொ'] };
const CONS = { ksh: 'க்ஷ', ng: 'ங்க', nj: 'ஞ்ச', nth: 'ந்த', nd: 'ண்ட', th: 'த', dh: 'த', zh: 'ழ', sh: 'ஷ', ch: 'ச', ph: 'ஃப', kh: 'க', gh: 'க', bh: 'ப', k: 'க', g: 'க', c: 'க', q: 'க', j: 'ஜ', t: 'ட', d: 'ட', n: 'ன', p: 'ப', b: 'ப', f: 'ஃப', m: 'ம', y: 'ய', r: 'ர', l: 'ல', v: 'வ', w: 'வ', s: 'ச', h: 'ஹ', z: 'ஸ', x: 'க்ஸ' };
const match = (table, s, i) => [3, 2, 1].map((n) => s.slice(i, i + n)).find((k) => Object.hasOwn(table, k));

function word(s) {
  let out = '';
  let i = 0;
  while (i < s.length) {
    const c = match(CONS, s, i);
    if (c) {
      // a final "y" after a consonant sounds like "i" (Samy -> சமி)
      if (c === 'y' && i === s.length - 1 && out.endsWith('்')) { out = out.slice(0, -1) + 'ி'; break; }
      let letters = CONS[c];
      if (c === 'n' && i === 0) letters = 'ந';
      i += c.length;
      const v = match(VOWELS, s, i);
      if (v) {
        i += v.length;
        // a final "a" in Tamil names is usually long (Mala -> மாலா)
        out += letters + (v === 'a' && i === s.length ? 'ா' : VOWELS[v][1]);
      } else out += letters + '்';
    } else {
      const v = match(VOWELS, s, i);
      if (v) { out += VOWELS[v][0]; i += v.length; } else i += 1;
    }
  }
  return out;
}

// Common names in our parish, spelled correctly even offline. Add more here.
const NAMES = { mary: 'மேரி', arockiya: 'ஆரோக்கிய', arokiya: 'ஆரோக்கிய', anthony: 'அந்தோணி', samy: 'சாமி', joseph: 'ஜோசப்', john: 'ஜான்', xavier: 'சேவியர்', selvaraj: 'செல்வராஜ்', raj: 'ராஜ்', mala: 'மாலா', peter: 'பீட்டர்', paul: 'பால்', david: 'டேவிட்', maria: 'மரியா', sebastian: 'செபஸ்தியான்', susai: 'சூசை', savarimuthu: 'சவரிமுத்து', adaikalam: 'அடைக்கலம்', rani: 'ராணி', selvi: 'செல்வி', kumar: 'குமார்' };

export const toTamil = (text) => text.toLowerCase().split(/[ .]+/).filter(Boolean)
  .map((w) => (Object.hasOwn(NAMES, w) ? NAMES[w] : word(w))).join(' ');

// Everyone's money added together
export const totals = (records) => Object.fromEntries(['principal', 'monthly', 'yearly', 'total']
  .map((k) => [k, round(records.reduce((sum, r) => sum + r[k], 0))]));
