// Uses the app the way a person would, and tells test/phone/server.ts how far it got. Only test builds carry it.
(async () => {
  const site = document.querySelector('script[data-site]').dataset.site, began = Date.now();
  const tell = (step, more = {}) => fetch(`${site}/report`, { method: 'POST', body: JSON.stringify({ step, after: Date.now() - began, ...more }) }).catch(() => {});
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const until = async (what, find, ms = 30_000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(200)) { const x = find(); if (x) return x; } throw new Error(`Never saw ${what}. The page says: ${document.body.innerText.slice(0, 400)}`); };
  const button = (text) => until(text, () => [...document.querySelectorAll('main button, main a, dialog button')].find((b) => !b.disabled && b.innerText.trim().startsWith(text)));
  const type = (input, text) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text); input.dispatchEvent(new Event('input', { bubbles: true })); };
  addEventListener('error', (e) => tell('page error', { error: e.message })); addEventListener('unhandledrejection', (e) => tell('page error', { error: String(e.reason?.message ?? e.reason) }));
  // Every 20 seconds, how far the video is.
  setInterval(() => { const p = document.querySelector('.renders progress'); if (p) void tell('at', { done: p.value, of: p.max }); }, 20_000);
  try {
    const able = async (kind, setup) => { try { return (await globalThis[kind].isConfigSupported(setup)).supported; } catch (e) { return String(e.message ?? e); } };
    await tell('open', { agent: navigator.userAgent, secure: isSecureContext, video: await able('VideoEncoder', { codec: 'avc1.640028', width: 1080, height: 1920, bitrate: 8e6, framerate: 30 }), audio: await able('AudioEncoder', { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 }), camera: !!navigator.mediaDevices?.getUserMedia });
    const [name, sells] = await until('the first form', () => { const f = [...document.querySelectorAll('main input')]; return f.length > 2 && f; });
    type(name, 'Your Brand'); type(sells, 'Team calendar'); await wait(300); (await button('Open my studio')).click();
    await wait(2500); await tell('studio');
    location.hash = 'cards'; await wait(1500); (await until('a layout', () => document.querySelector('main .shelf a'))).click(); (await button('Download picture')).click();
    await wait(6000); await tell('picture', { note: document.querySelector('.saved-note')?.innerText ?? '' });
    location.hash = 'films/real'; await wait(4000); await tell('real ad', { says: document.querySelector('main').innerText.slice(0, 200) });
    (await button('Make this ad')).click();
    (await until('the quality choice', () => [...document.querySelectorAll('.make label')].find((l) => l.innerText.startsWith('Draft video')))).click(); await wait(500);
    (await button('Make video')).click(); await tell('making');
    const file = await until('a finished video', () => document.querySelector('.renders a[download$=".mp4"]') ?? undefined, 420_000);
    await tell('made', { file: file.outerHTML.slice(0, 200) });
    document.querySelector('a[download$=".mp4"]')?.click(); await wait(8000); await tell('saved', { note: document.querySelector('.saved-note')?.innerText ?? '' });
    await tell('done');
  } catch (e) { await tell('failed', { error: String(e.message ?? e) }); }
})();
