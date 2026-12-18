// Card art: one bold flat silhouette per creature, drawn as inline SVG shapes.
// Big shapes and two-tone colour so a card still reads when shrunk to a thumbnail.
import { TRIBES } from './cards.js';

const eyes = (x1, x2, y, r = 3.2) =>
  `<circle cx="${x1}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#fff"/>` +
  `<circle cx="${x1}" cy="${y}" r="${r * 0.45}" fill="#1b1026"/><circle cx="${x2}" cy="${y}" r="${r * 0.45}" fill="#1b1026"/>`;

// Each painter gets the tribe palette {c: main, d: deep, s: soft} and returns SVG inner markup
// on a 120x88 canvas. Silhouette first, one accent, eyes last.
const PAINTERS = {
  imp: ({ c, d, s }) => `<path d="M38 78 Q30 44 44 30 L36 12 L54 24 Q60 18 66 24 L84 12 L76 30 Q90 44 82 78 Z" fill="${c}"/><path d="M46 78 Q48 58 60 54 Q72 58 74 78 Z" fill="${s}"/>${eyes(51, 69, 40)}<path d="M52 50 Q60 56 68 50" stroke="${d}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
  fox: ({ c, d, s }) => `<path d="M28 14 L48 30 Q60 24 72 30 L92 14 L88 46 Q84 72 60 80 Q36 72 32 46 Z" fill="${c}"/><path d="M42 52 Q60 44 78 52 Q72 72 60 80 Q48 72 42 52Z" fill="${s}"/>${eyes(47, 73, 42)}<path d="M54 62 L66 62 L60 70Z" fill="${d}"/>`,
  golem: ({ c, d, s }) => `<path d="M30 82 L26 40 L44 22 L76 22 L94 40 L90 82 L72 82 L70 62 L50 62 L48 82Z" fill="${d}"/><path d="M40 34 L58 28 L54 44 L38 46Z M66 30 L84 38 L76 50 L62 44Z M46 52 L62 50 L60 60 L48 60Z" fill="${c}"/>${eyes(50, 70, 38, 3.6)}`,
  phoenix: ({ c, d, s }) => `<path d="M60 84 Q44 66 48 48 Q30 52 12 34 Q34 30 44 16 Q46 32 56 38 L60 20 L64 38 Q74 32 76 16 Q86 30 108 34 Q90 52 72 48 Q76 66 60 84Z" fill="${c}"/><path d="M52 62 Q60 50 68 62 Q64 76 60 82 Q56 76 52 62Z" fill="${s}"/>${eyes(54, 66, 44, 2.8)}<path d="M56 50 L64 50 L60 57Z" fill="${d}"/>`,
  spark: ({ c, s }) => `<path d="M60 6 Q76 30 74 48 Q86 40 88 26 Q100 48 88 68 Q76 84 60 84 Q44 84 32 68 Q20 48 32 26 Q34 40 46 48 Q44 30 60 6Z" fill="${c}"/><path d="M60 40 Q70 54 66 68 Q62 76 60 76 Q58 76 54 68 Q50 54 60 40Z" fill="${s}"/>`,
  star: ({ c, d, s }) => `<path d="M74 8 L84 34 L112 36 L90 54 L98 82 L74 66 L50 82 L58 54 L36 36 L64 34Z" fill="${c}"/><path d="M20 76 Q44 44 74 20" stroke="${s}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="72" cy="50" r="7" fill="${d}"/>`,
  crab: ({ c, d, s }) => `<circle cx="24" cy="30" r="15" fill="${c}"/><circle cx="96" cy="30" r="15" fill="${c}"/><path d="M24 22 L40 34 L22 40Z M96 22 L80 34 L98 40Z" fill="${s}"/><ellipse cx="60" cy="58" rx="34" ry="24" fill="${c}"/><path d="M30 74 L14 84 M90 74 L106 84 M34 80 L24 88 M86 80 L96 88" stroke="${d}" stroke-width="6" stroke-linecap="round"/>${eyes(48, 72, 52, 4)}`,
  serpent: ({ c, d, s }) => `<path d="M22 80 Q22 58 48 58 Q76 58 74 40 Q72 24 54 24 L44 12 L60 14 L58 6 L72 16 Q92 24 90 44 Q88 70 54 72 Q38 72 38 80Z" fill="${c}"/><path d="M30 80 Q34 66 52 64" stroke="${s}" stroke-width="6" fill="none" stroke-linecap="round"/>${eyes(62, 78, 34, 3.4)}<path d="M88 44 L102 40 M88 48 L100 52" stroke="${d}" stroke-width="3.5" stroke-linecap="round"/>`,
  turtle: ({ c, d, s }) => `<path d="M16 74 Q20 36 60 34 Q100 36 104 74Z" fill="${c}"/><path d="M38 52 L56 42 L70 54 L58 68 L42 66Z" fill="${d}"/><circle cx="102" cy="62" r="11" fill="${s}"/><path d="M28 74 L24 84 L44 84 L44 74 M76 74 L76 84 L96 84 L92 74" fill="${d}"/>${eyes(100, 108, 60, 2.6)}`,
  whale: ({ c, d, s }) => `<path d="M12 52 Q30 24 68 26 Q96 28 104 44 L116 30 L112 58 Q104 76 70 78 Q34 78 18 64Z" fill="${c}"/><path d="M24 64 Q52 76 92 64 Q84 78 62 78 Q38 78 24 64Z" fill="${s}"/><path d="M52 26 Q50 12 38 8 M62 25 Q64 10 76 6" stroke="${d}" stroke-width="5" fill="none" stroke-linecap="round"/>${eyes(34, 34, 50, 3.6)}`,
  wind: ({ c, d, s }) => `<path d="M14 34 Q56 22 84 34 Q96 40 88 50 Q80 58 72 50 M10 56 Q48 46 78 56 Q92 61 84 71 Q76 78 68 71" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M30 16 Q60 8 92 16" stroke="${s}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="100" cy="26" r="6" fill="${d}"/>`,
  wave: ({ c, d, s }) => `<path d="M8 82 Q6 40 40 22 Q72 6 96 24 Q84 26 82 38 Q96 34 104 46 Q92 48 92 60 L94 82Z" fill="${c}"/><path d="M20 82 Q24 52 52 40 Q40 58 44 82Z" fill="${s}"/><circle cx="98" cy="20" r="6" fill="${s}"/><circle cx="84" cy="12" r="4" fill="${s}"/>`,
  sprite: ({ c, d, s }) => `<path d="M44 34 Q20 10 8 22 Q18 46 42 48 M76 34 Q100 10 112 22 Q102 46 78 48" fill="${s}"/><circle cx="60" cy="42" r="20" fill="${c}"/><path d="M48 78 Q52 60 60 58 Q68 60 72 78Z" fill="${d}"/><path d="M84 78 L98 30" stroke="${d}" stroke-width="5" stroke-linecap="round"/><path d="M98 18 L104 34 L90 32Z" fill="${c}"/>${eyes(52, 68, 42, 3.4)}`,
  stag: ({ c, d, s }) => `<path d="M42 30 Q26 8 14 12 Q28 20 30 34 M78 30 Q94 8 106 12 Q92 20 90 34 M46 26 Q40 6 28 2 M74 26 Q80 6 92 2" stroke="${d}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M38 34 Q60 24 82 34 L76 64 Q68 82 60 84 Q52 82 44 64Z" fill="${c}"/><ellipse cx="60" cy="70" rx="13" ry="12" fill="${s}"/>${eyes(48, 72, 48)}<circle cx="60" cy="66" r="4" fill="${d}"/>`,
  treant: ({ c, d, s }) => `<circle cx="38" cy="30" r="20" fill="${c}"/><circle cx="82" cy="30" r="20" fill="${c}"/><circle cx="60" cy="20" r="22" fill="${c}"/><path d="M46 84 L50 44 L70 44 L74 84 L64 84 L62 66 L58 66 L56 84Z" fill="${d}"/><path d="M50 52 L26 66 M70 52 L94 66" stroke="${d}" stroke-width="9" stroke-linecap="round"/>${eyes(52, 68, 52, 3.4)}<path d="M52 62 Q60 66 68 62" stroke="${s}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
  wolf: ({ c, d, s }) => `<path d="M30 12 L46 28 Q60 22 74 28 L90 12 L92 42 L104 58 L84 62 Q80 80 60 84 Q40 80 36 62 L16 58 L28 42Z" fill="${c}"/><path d="M44 58 Q60 50 76 58 Q70 78 60 84 Q50 78 44 58Z" fill="${s}"/>${eyes(47, 73, 44)}<path d="M52 64 L68 64 L60 73Z" fill="${d}"/><path d="M48 76 L54 76 L51 82Z M66 76 L72 76 L69 82Z" fill="#fff"/>`,
  sprout: ({ c, d, s }) => `<path d="M60 84 Q58 56 60 38" stroke="${d}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M60 44 Q34 46 24 20 Q52 18 60 44Z" fill="${c}"/><path d="M60 36 Q86 38 96 12 Q68 10 60 36Z" fill="${s}"/><path d="M34 84 Q60 74 86 84 L82 88 L38 88Z" fill="${d}"/>`,
  leaf: ({ c, d, s }) => `<path d="M96 8 Q30 14 20 66 Q16 82 24 84 Q84 84 94 26Z" fill="${c}"/><path d="M26 80 Q52 44 88 18" stroke="${s}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M24 84 Q16 88 10 88" stroke="${d}" stroke-width="6" stroke-linecap="round"/>`,
  bat: ({ c, d, s }) => `<path d="M46 36 Q22 14 6 26 Q16 36 12 48 Q26 44 32 56 Q40 46 48 50 M74 36 Q98 14 114 26 Q104 36 108 48 Q94 44 88 56 Q80 46 72 50" fill="${d}"/><ellipse cx="60" cy="54" rx="18" ry="24" fill="${c}"/><path d="M46 36 L42 18 L56 30 M74 36 L78 18 L64 30" fill="${c}"/>${eyes(52, 68, 50, 3.6)}<path d="M52 62 L57 62 L54 70Z M63 62 L68 62 L66 70Z" fill="#fff"/><path d="M60 74 L54 86 L60 82 L66 86Z" fill="${s}"/>`,
  owl: ({ c, d, s }) => `<ellipse cx="60" cy="50" rx="32" ry="36" fill="${c}"/><path d="M34 26 L28 8 L48 20 M86 26 L92 8 L72 20" fill="${d}"/><circle cx="47" cy="42" r="12" fill="${s}"/><circle cx="73" cy="42" r="12" fill="${s}"/>${eyes(47, 73, 42, 4.4)}<path d="M53 54 L67 54 L60 64Z" fill="#ffb703"/><path d="M42 84 L42 88 M60 86 L60 88 M78 84 L78 88" stroke="${d}" stroke-width="5" stroke-linecap="round"/>`,
  roc: ({ c, d, s }) => `<path d="M52 44 Q24 20 4 30 Q24 44 30 60 Q42 52 52 58 M68 44 Q96 20 116 30 Q96 44 90 60 Q78 52 68 58" fill="${d}"/><path d="M44 84 Q40 52 60 40 Q80 52 76 84 L66 74 L60 86 L54 74Z" fill="${c}"/><circle cx="60" cy="34" r="15" fill="${c}"/>${eyes(53, 67, 33, 3.2)}<path d="M52 42 L68 42 L60 54Z" fill="#ffb703"/>`,
  wraith: ({ c, d, s }) => `<path d="M34 84 L34 44 Q34 16 60 16 Q86 16 86 44 L86 84 L74 72 L64 84 L54 72 L44 84Z" fill="${c}"/><path d="M34 50 Q16 44 12 30 Q28 32 36 40 M86 50 Q104 44 108 30 Q92 32 84 40" fill="${d}"/><circle cx="49" cy="42" r="5" fill="${s}"/><circle cx="71" cy="42" r="5" fill="${s}"/><ellipse cx="60" cy="58" rx="6" ry="9" fill="${d}"/>`,
  bolt: ({ c, s }) => `<path d="M70 4 L34 52 L56 52 L44 86 L92 36 L66 36Z" fill="#ffd60a" stroke="${c}" stroke-width="4" stroke-linejoin="round"/><circle cx="26" cy="22" r="5" fill="${s}"/><circle cx="100" cy="66" r="5" fill="${s}"/>`,
  surge: ({ c, d, s }) => `<path d="M66 2 L40 40 L58 40 L48 66 L84 30 L64 30Z" fill="#ffd60a"/><path d="M6 88 Q6 62 34 58 Q22 70 26 88 M44 88 Q44 66 68 62 Q58 74 62 88 M82 88 Q82 64 108 60 Q98 72 102 88" fill="${c}"/><path d="M6 88 L114 88 L114 88 L6 88Z" fill="${d}"/>`,
};

// Tribe glyph shown on the cost orb's rim and the card banner: flame / wave / leaf / bolt.
const GLYPHS = {
  flame: 'M12 1 Q17 8 15 13 Q20 10 20 5 Q24 12 20 18 Q16 23 12 23 Q8 23 4 18 Q0 12 4 5 Q4 10 9 13 Q7 8 12 1Z',
  wave: 'M1 15 Q6 7 12 15 Q18 23 23 15 L23 21 Q18 27 12 21 Q6 15 1 21Z M1 7 Q6 0 12 7 Q18 14 23 7 L23 11 Q18 17 12 11 Q6 5 1 11Z',
  leaf: 'M21 2 Q6 3 3 16 Q2 21 5 21 Q19 21 21 6Z M5 20 Q11 12 18 6',
  bolt: 'M14 0 L4 14 L10 14 L7 24 L20 9 L13 9Z',
};

export function tribeGlyph(tribe, size = 24) {
  const t = TRIBES[tribe];
  return `<svg class="glyph" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${GLYPHS[t.glyph]}" fill="currentColor"/></svg>`;
}

// Full art panel for a card: tribe-tinted sky, ground shadow, the silhouette.
export function cardArt(card) {
  const t = TRIBES[card.tribe];
  const paint = PAINTERS[card.art] || PAINTERS.spark;
  return `<svg class="art-svg" viewBox="0 0 120 88" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    `<rect width="120" height="88" fill="${t.soft}"/>` +
    `<circle cx="98" cy="16" r="17" fill="#ffffff" opacity="0.55"/>` +
    `<ellipse cx="60" cy="82" rx="42" ry="6" fill="${t.deep}" opacity="0.22"/>` +
    paint({ c: t.color, d: t.deep, s: '#ffffff' }) +
    `</svg>`;
}

// Hero portraits: you, the Ember Knight; across the table, the Ash Warden.
export function heroPortrait(who) {
  if (who === 'player') {
    return `<svg viewBox="0 0 120 88" class="art-svg" aria-hidden="true"><rect width="120" height="88" fill="#ffe3c2"/>` +
      `<path d="M34 88 Q36 62 60 60 Q84 62 86 88Z" fill="#b3390f"/><path d="M42 34 Q42 10 60 10 Q78 10 78 34 L74 58 Q60 66 46 58Z" fill="#f2b183"/>` +
      `<path d="M40 30 Q44 6 60 6 Q76 6 80 30 Q70 18 60 20 Q50 18 40 30Z" fill="#5b2a12"/><path d="M60 2 Q68 12 64 20 Q58 14 60 2Z" fill="#e8490f"/>` +
      `${eyes(52, 68, 38, 3.4)}<path d="M52 50 Q60 55 68 50" stroke="#7a3a1a" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>`;
  }
  return `<svg viewBox="0 0 120 88" class="art-svg" aria-hidden="true"><rect width="120" height="88" fill="#2b2140"/>` +
    `<path d="M30 88 Q34 58 60 56 Q86 58 90 88Z" fill="#17102a"/><path d="M38 60 Q34 14 60 10 Q86 14 82 60 Q72 48 60 48 Q48 48 38 60Z" fill="#463a6b"/>` +
    `<ellipse cx="60" cy="40" rx="15" ry="18" fill="#cfc4e8"/><circle cx="53" cy="38" r="3.4" fill="#ffcf3f"/><circle cx="67" cy="38" r="3.4" fill="#ffcf3f"/>` +
    `<path d="M52 52 Q60 48 68 52" stroke="#463a6b" stroke-width="3.5" fill="none" stroke-linecap="round"/>` +
    `<path d="M60 8 L64 20 L56 20Z" fill="#ffcf3f"/></svg>`;
}
