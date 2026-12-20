import * as THREE from 'three';
import teFont from '@fontsource/noto-sans-telugu/files/noto-sans-telugu-telugu-600-normal.woff2';
import laFont from '@fontsource/noto-sans-telugu/files/noto-sans-telugu-latin-600-normal.woff2';
import voiceUrl from '../assets/audio/voice.mp3';
import { makeMats } from './materials.js';
import { buildWorld } from './world.js';
import { makePost } from './post.js';
import { createDirector } from './director.js';
import { INTRO, DURATION, LINES, S, sentenceAt } from './timing.js';
import script from '../voiceover_script_te.txt';
const $ = id => document.getElementById(id), qs = new URLSearchParams(location.search);
const TE = 'U+0C00-0C7F,U+200C-200D,U+25CC', LA = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
async function boot() {
  const faces = [new FontFace('NotoTe', `url(${teFont})`, { weight: '600', unicodeRange: TE }), new FontFace('NotoTe', `url(${laFont})`, { weight: '600', unicodeRange: LA })];
  for (const f of faces) { await f.load(); document.fonts.add(f); } await document.fonts.load('600 30px NotoTe', 'అ A');
  const gl = $('gl'), ov = $('ov'), octx = ov.getContext('2d'); let H = +(qs.get('q') || 1080) * 16 / 9 | 0, Wd = H * 9 / 16 | 0; if (+(qs.get('q') || 1080) === 1080) { Wd = 1080; H = 1920; } if (+(qs.get('q')) === 2160) { Wd = 2160; H = 3840; }
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .86;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 9 / 16, .25, 9000);
  const mats = makeMats(null), world = buildWorld(mats); scene.add(world.root);
  const dir = createDirector({ scene, renderer, W: world, mats }); const post = makePost(renderer, scene, camera, Wd, H);
  function resize(w, h) { Wd = w; H = h; renderer.setSize(w, h, false); ov.width = w; ov.height = h; octx._W = w; octx._H = h; post.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  resize(Wd, H);
  const audio = new Audio(); audio.src = voiceUrl; audio.preload = 'auto';
  const st = { t: 0, playing: false, wall: 0, base: 0, speed: 1, rendering: false, lastDraw: -1 };
  function renderAt(t) {
    const s = H / 1920, r = dir.update(t, camera); post.fin.uniforms.flash.value = r.flash; post.fin.uniforms.flashK.value = r.fk; post.fin.uniforms.flashCol.value.setRGB(...r.fc); post.fin.uniforms.fade.value = r.fade; post.fin.uniforms.time.value = t * 1.37;
    post.composer.render(); dir.drawOverlay(octx, t, camera, s); st.lastDraw = t; $('time').textContent = fmt(t) + ' / ' + fmt(DURATION); $('scrub').value = t / DURATION * 1000 | 0; hilite(t);
  }
  const fmt = t => (t / 60 | 0) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  /* clock: audio is master while it plays (keeps the picture locked to the real voice) */
  function now() { return performance.now() / 1000; }
  function curT() { if (!st.playing) return st.t; let t = st.base + (now() - st.wall) * st.speed; if (t >= INTRO && audio.paused && t < DURATION - 2.4) startAudio(t); if (!audio.paused && audio.readyState > 2) { const ta = audio.currentTime + INTRO; if (Math.abs(ta - t) > .1) { st.base = ta; st.wall = now(); t = ta; } } return t; }
  function startAudio(t) { audio.currentTime = Math.max(0, t - INTRO); audio.playbackRate = st.speed; audio.play().catch(() => { }); }
  function play() { if (st.t >= DURATION - .05) st.t = 0; st.playing = true; st.base = st.t; st.wall = now(); if (st.t >= INTRO) startAudio(st.t); $('play').textContent = '⏸ Pause'; }
  function pause() { st.t = Math.min(curT(), DURATION); st.playing = false; audio.pause(); $('play').textContent = '▶ Play'; }
  function seek(t) { t = Math.max(0, Math.min(DURATION, t)); st.t = t; st.base = t; st.wall = now(); if (st.playing) { audio.pause(); if (t >= INTRO) startAudio(t); } renderAt(t); }
  function loop() { requestAnimationFrame(loop); if (st.rendering) return; if (st.playing) { const t = curT(); st.t = t; if (t >= DURATION) { pause(); st.t = DURATION; } renderAt(Math.min(t, DURATION)); } }
  /* UI */
  $('play').onclick = () => st.playing ? pause() : play(); $('scrub').oninput = e => seek(e.target.value / 1000 * DURATION);
  $('speed').onchange = e => { st.speed = +e.target.value; st.base = curT(); st.wall = now(); audio.playbackRate = st.speed; };
  $('quality').onchange = e => { const q = +e.target.value; resize(Math.round(q * 9 / 16), q); renderAt(st.t); }; $('quality').value = String(qs.get('q') || 1080);
  $('tags').onchange = e => { dir.showTags = e.target.checked; renderAt(st.t); }; $('caps').onchange = e => { dir.captions = e.target.checked; renderAt(st.t); };
  const sp = $('script'); sp.innerHTML = LINES.map((l, i) => `<p id="L${i + 1}">${i + 1}. ${l}</p>`).join(''); $('scriptBtn').onclick = () => sp.style.display = sp.style.display === 'block' ? 'none' : 'block';
  let lastL = 0; function hilite(t) { const i = sentenceAt(t); if (i !== lastL) { lastL && $('L' + lastL)?.classList.remove('on'); i && $('L' + i)?.classList.add('on'); if (i && sp.style.display === 'block') $('L' + i).scrollIntoView({ block: 'nearest' }); lastL = i; } }
  const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  $('dlScript').onclick = () => save(new Blob([script], { type: 'text/plain;charset=utf-8' }), 'voiceover_script_te.txt');
  $('voiceFile').onchange = e => { const f = e.target.files[0]; if (f) { audio.src = URL.createObjectURL(f); } };
  const compose = () => { const c = document.createElement('canvas'); c.width = Wd; c.height = H; const x = c.getContext('2d'); x.drawImage(gl, 0, 0); x.drawImage(ov, 0, 0); return c; };
  window.__png = () => compose().toDataURL('image/png'); $('png').onclick = () => compose().toBlob(b => save(b, `frame_${st.t.toFixed(2)}.png`));
  $('frames').onclick = async () => { if (!window.showDirectoryPicker) return alert('Use Chrome/Edge (File System Access API).'); const d = await window.showDirectoryPicker({ mode: 'readwrite' }); pause(); st.rendering = true; const n = Math.ceil(DURATION * 30); for (let i = 0; i < n; i++) { renderAt(i / 30); const b = await new Promise(r => compose().toBlob(r)); const fh = await d.getFileHandle(`f${String(i).padStart(5, '0')}.png`, { create: true }); const w = await fh.createWritable(); await w.write(b); await w.close(); $('time').textContent = `frames ${i + 1}/${n}`; await new Promise(r => setTimeout(r, 0)); } st.rendering = false; };
  $('rec').onclick = async () => { pause(); seek(0); const rc = document.createElement('canvas'); rc.width = Wd; rc.height = H; const x = rc.getContext('2d'); const stream = rc.captureStream(30); try { const as = audio.captureStream(); as.getAudioTracks().forEach(t => stream.addTrack(t)); } catch (e) { } const chunks = []; const mr = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus' : 'video/webm', videoBitsPerSecond: 14e6 }); mr.ondataavailable = e => e.data.size && chunks.push(e.data); mr.onstop = () => save(new Blob(chunks, { type: 'video/webm' }), 'solar_explainer.webm'); mr.start(); st.speed = 1; $('speed').value = '1'; play(); const iv = setInterval(() => { x.drawImage(gl, 0, 0); x.drawImage(ov, 0, 0); if (!st.playing) { clearInterval(iv); setTimeout(() => mr.stop(), 300); } }, 1000 / 30); };
  $('fs').onclick = () => $('frame').requestFullscreen?.();
  addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); $('play').click(); } if (e.code === 'ArrowRight') seek(curT() + 2); if (e.code === 'ArrowLeft') seek(curT() - 2); });
  $('msg').style.display = 'none';
  window.__still = t => { st.rendering = true; renderAt(t); return new Promise(r => requestAnimationFrame(() => { renderAt(t); r(true); })); };
  window.__info = () => ({ dur: DURATION, mode: dir.mode, seg: dir.seg, tris: renderer.info.render.triangles, calls: renderer.info.render.calls });
  window.__ready = true; if (qs.get('t') == null) renderAt(0); loop();
}
boot().catch(e => { console.error(e); document.getElementById('msg').textContent = 'Error: ' + e.message; window.__err = String(e.stack || e); });
