// Uses the app the way a person would, and tells test/phone/server.ts how far it got. Only test builds carry it.
(async () => {
  const site = document.querySelector('script[data-site]').dataset.site, began = Date.now();
  const tell = (step, more = {}) => fetch(`${site}/report`, { method: 'POST', body: JSON.stringify({ step, after: Date.now() - began, ...more }) }).catch(() => {});
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const until = async (what, find, ms = 30_000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(200)) { const x = find(); if (x) return x; } throw new Error(`Never saw ${what}. At ${location.hash}. Problems: ${[...document.querySelectorAll('[role=alert]')].map((x) => x.innerText).join(' / ')}. Buttons: ${[...document.querySelectorAll('main button.main')].map((x) => x.innerText).join(' / ')}. The page ends: ${(document.querySelector('main')?.innerText ?? '').slice(-300)}`); };
  const button = (text) => until(text, () => [...document.querySelectorAll('main button, main a, dialog button')].find((b) => !b.disabled && b.innerText.trim().startsWith(text)));
  const type = (input, text) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text); input.dispatchEvent(new Event('input', { bubbles: true })); };
  addEventListener('error', (e) => tell('page error', { error: e.message })); addEventListener('unhandledrejection', (e) => tell('page error', { error: String(e.reason?.message ?? e.reason) }));
  // Every 20 seconds, how far the video is.
  setInterval(() => { const p = document.querySelector('.renders progress'), row = document.querySelector('.renders li'); if (row) void tell('at', { done: p?.value, of: p?.max, says: row.innerText.slice(0, 160) }); }, 20_000);
  // How long a filmed clip takes to come out of the app itself.
  const clip = async () => { const t = Date.now(), r = await fetch('/real/again.mp4').catch((e) => e); const b = r.ok ? (await r.blob()).size : String(r.status ?? r.message); return { ms: Date.now() - t, size: b }; };
  // What this phone can really encode, and not only what it says it can.
  const encodes = async (kind, setup, feed) => { let made = 0, bad = ''; try { const e = new globalThis[kind]({ output: () => { made++; }, error: (x) => { bad = `${x.name}: ${x.message}`; } }); e.configure(setup); for (const x of feed()) { e.encode(x); x.close(); } await Promise.race([e.flush(), wait(8000).then(() => { throw new Error('took too long'); })]); } catch (x) { bad ||= `${x.name}: ${x.message}`; } return `${made} ${bad}`.trim(); };
  const frames = (w, h) => () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); return Array.from({ length: 10 }, (_, i) => { g.fillStyle = `hsl(${i * 36} 60% 50%)`; g.fillRect(0, 0, w, h); return new VideoFrame(c, { timestamp: i * 33333, duration: 33333 }); }); };
  const tones = (n, size) => () => Array.from({ length: n }, (_, i) => new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfChannels: 2, numberOfFrames: size, timestamp: Math.round((i * size * 1e6) / 48000), data: new Float32Array(size * 2).map((_, k) => Math.sin(k / 20) * 0.2) }));
  try {
    const able = async (kind, setup) => { try { return (await globalThis[kind].isConfigSupported(setup)).supported; } catch (e) { return String(e.message ?? e); } };
    await tell('open', { agent: navigator.userAgent, secure: isSecureContext, video: await able('VideoEncoder', { codec: 'avc1.640028', width: 1080, height: 1920, bitrate: 8e6, framerate: 30 }), audio: await able('AudioEncoder', { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 }), camera: !!navigator.mediaDevices?.getUserMedia, clip: await clip() });
    const tried = {};
    for (const [w, h] of [[720, 1280], [1080, 1920]]) for (const [what, more] of [['high', { codec: 'avc1.640028' }], ['main', { codec: 'avc1.4d0028' }], ['base', { codec: 'avc1.42e028' }], ['high soft', { codec: 'avc1.640028', hardwareAcceleration: 'prefer-software' }], ['hevc', { codec: 'hvc1.1.6.L123.B0' }]]) tried[`${what} ${w}`] = await encodes('VideoEncoder', { ...more, width: w, height: h, bitrate: 5e6, framerate: 30 }, frames(w, h));
    for (const [what, codec, bitrate, n, size] of [['aac 192', 'mp4a.40.2', 192000, 10, 4800], ['aac 128', 'mp4a.40.2', 128000, 10, 4800], ['aac long', 'mp4a.40.2', 192000, 15, 48000], ['opus', 'opus', 160000, 10, 4800]]) tried[what] = await encodes('AudioEncoder', { codec, bitrate, sampleRate: 48000, numberOfChannels: 2 }, tones(n, size));
    await tell('encoders', tried);
    const [name, sells] = await until('the first form', () => { const f = [...document.querySelectorAll('main input')]; return f.length > 2 && f; });
    type(name, 'Your Brand'); type(sells, 'Team calendar'); await wait(300); (await button('Open my studio')).click();
    await wait(2500); await tell('studio');
    location.hash = 'cards'; await wait(1500); (await until('a layout', () => document.querySelector('main .shelf a'))).click(); (await button('Download picture')).click();
    await wait(3500); await tell('picture', { note: document.querySelector('.saved-note')?.innerText ?? '' });
    location.hash = 'films/real'; await wait(4000); await tell('real ad', { says: document.querySelector('main').innerText.slice(0, 200) });
    (await button('Make this ad')).click();
    (await until('the quality choice', () => [...document.querySelectorAll('.make label')].find((l) => l.textContent.trim().startsWith('Draft video')), 180_000)).click(); await wait(500);
    (await button('Download')).click(); await tell('making'); // The finished video is saved by itself.
    await until('a finished video', () => { const row = document.querySelector('.renders li'); if (row && !document.querySelector('.renders progress') && /could not|cannot|did not|error|failed|not enough|went wrong/i.test(row.innerText)) throw new Error(row.innerText); return document.querySelector('.takeit button'); }, 420_000);
    await tell('made', { says: document.querySelector('.takeit').innerText.slice(0, 200) });
    await until('the note', () => document.querySelector('.saved-note'), 20_000).catch(() => {}); await tell('saved', { note: document.querySelector('.saved-note')?.innerText ?? '' });
    // On an iPhone the save itself opens the phone's own sheet, so only Android can go on to the next step.
    if (/Android/.test(navigator.userAgent)) { (await until('Instagram', () => [...document.querySelectorAll('.places button')].find((b) => !b.disabled && b.innerText === 'Instagram'))).click(); await until('how to post it', () => /Tap Share, then pick Instagram/.test(document.querySelector('dialog')?.innerText ?? '')); await tell('post', { says: document.querySelector('dialog').innerText.slice(0, 200) }); await wait(1500); }
    await tell('done');
  } catch (e) { await tell('failed', { error: String(e.message ?? e) }); }
})();
