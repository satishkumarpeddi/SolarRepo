// ALL sentence times live here (from assets/audio/voice_alignment.json, measured on the real recording).
import align from '../assets/audio/voice_alignment.json';
import script from '../voiceover_script_te.txt';
export const INTRO = 1.2;   // silent intro: the voice starts INTRO seconds after the video starts
export const TAIL = 2.5;    // end card stays after the voice ends
export const LINES = script.split('\n').map(s => s.trim()).filter(Boolean);
export const S = align.sentences.map(s => ({ i: s.i, t0: s.t0 + INTRO, t1: s.t1 + INTRO }));
export const DURATION = align.length + INTRO + TAIL;
export const VOICE_LENGTH = align.length;
export const PAUSES = align.pauses.map(p => [p[0] + INTRO, p[1] + INTRO]);
/** start / end (video time) of sentence i (1-based) */
export const A = i => S[i - 1].t0;
export const E = i => S[i - 1].t1;
/** sentence index (1-based) active at video time t (0 before the voice) */
export function sentenceAt(t) { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 0.02) k = i + 1; return k; }
/** a sub-event inside sentence i at character fraction f: predicted by position, snapped to a nearby pause end */
export function sub(i, f) {
  const s = S[i - 1], pred = s.t0 + f * (s.t1 - s.t0);
  let best = null, bd = 1.0;
  for (const [a, b] of PAUSES) if (b > s.t0 + 0.3 && b < s.t1 - 0.2) { const d = Math.abs(b - pred); if (d < bd) { bd = d; best = b - 0.1; } }
  return best ?? pred;
}
/** character-fraction of a word inside sentence i, so sub() can aim at the moment a noun is spoken */
export function frac(i, word) { const L = LINES[i - 1]; const k = L.indexOf(word); return k < 0 ? 0.5 : (k + word.length * .4) / L.length; }
export const at = (i, word) => sub(i, frac(i, word));
