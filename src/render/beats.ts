import type { Role } from '../core/dna.ts';

/** How a caption looks for what its sentence does, on top of whatever lettering the film wears. The face stays clear, because the words keep their place low in the frame. */
export const BEAT_SIZE: Record<Role, number> = { hook: 1.35, problem: 1.1, number: 0.95, steps: 1, contrast: 1.15, question: 1.15, point: 1.5, ask: 1.05, plain: 1 };
const DARK = 'color:#14120e!important;background:none!important;-webkit-text-stroke:0;text-shadow:none!important;box-shadow:none!important';
export const BEAT_CSS = `
.bt .tx{transform-origin:50% 100%}.bt-hook .tx,.bt-number .tx,.bt-point .tx,.bt-ask .tx,.bt-question .tx{align-items:center;text-align:center}
.bt-problem .bg::after{content:'';position:absolute;inset:0;background:rgba(6,8,16,.38)}
.bt-number .hl .w:has([data-hl]){display:block;line-height:.98}.bt-number .hl [data-hl]{font-size:2.5em}
.bt-steps .bn{display:grid;place-items:center;width:1.55em;height:1.55em;border-radius:50%;background:var(--a);color:#14120e;font-family:Inter;font-weight:700;line-height:1;margin-bottom:.3em;flex:none}
.bt-contrast .hl .w[data-no]{position:relative}.bt-contrast .hl .w[data-no]::after{content:'';position:absolute;left:0;top:50%;width:var(--s,0%);height:.11em;border-radius:.1em;background:var(--a);z-index:2}
.bt-question .hl,.bt-ask .hl{align-self:center;background:var(--a)!important;border:0!important;border-radius:.34em;padding:.34em .6em .38em;filter:none!important}.bt-ask .hl{border-radius:1.2em;padding:.5em .95em .54em}
.bt-question .hl .w span,.bt-ask .hl .w span{${DARK}}.bt-question .hl::before,.bt-ask .hl::before{color:#14120e!important}
.bt-number.s-captions-chase .hl .w:has([data-hl]){display:table;margin:0 auto}.bt.s-captions-sing .hl,.bt.s-captions-chase .hl{background:none!important;padding:0}.bt-question.s-captions-sing .hl .w span,.bt-ask.s-captions-sing .hl .w span,.bt-question.s-captions-chase .hl .w span,.bt-ask.s-captions-chase .hl .w span{color:#fff!important;text-shadow:inherit!important}.bt-question.s-captions-sing .hl .w span:not([data-past]),.bt-ask.s-captions-sing .hl .w span:not([data-past]){color:rgba(255,255,255,.5)!important}.bt-question.s-captions-sing .hl .w span[data-now],.bt-ask.s-captions-sing .hl .w span[data-now]{color:var(--a)!important}.bt-question.s-captions-chase .hl .w span[data-now],.bt-ask.s-captions-chase .hl .w span[data-now]{color:#14120e!important;text-shadow:none!important}
.bt.s-captions-bold .hl{background:none!important;padding:0;align-self:stretch;filter:drop-shadow(0 .05em .08em rgba(0,0,0,.5))!important}.bt-question.s-captions-bold .hl .w span,.bt-ask.s-captions-bold .hl .w span{color:var(--a)!important;-webkit-text-stroke:inherit}.bt-steps.s-captions-bold .bn{margin-bottom:1.9em}.bt-number.s-captions-bold .hl .w:has([data-hl]){display:inline-block}.bt-number.s-captions-bold .hl [data-hl]{font-size:1.5em}.bt-contrast.s-captions-bold .hl .w[data-no]::after{display:none}.bt-contrast.s-captions-bold .hl .w[data-no] span{position:relative}.bt-contrast.s-captions-bold .hl .w[data-no] span::after{content:'';position:absolute;left:0;top:48%;width:var(--s,0%);height:.13em;background:var(--a)}`.replace(/\n/g, '');

export function poseBeats(root: ParentNode, t: number) {
  const st = root.querySelector<HTMLElement>('.bt'); if (!st) return; const out = (x: number) => 1 - (1 - Math.max(0, Math.min(1, x))) ** 4, tx = st.querySelector<HTMLElement>('.tx')!;
  // Nothing of the format shows before its first word is said.
  const first = Number(st.querySelector<HTMLElement>('.hl .w span')?.dataset.t ?? 0), k = out((t - first + 0.08) / 0.28), from = st.classList.contains('bt-hook') || st.classList.contains('bt-point') ? 1.16 : st.classList.contains('bt-question') || st.classList.contains('bt-ask') || st.classList.contains('bt-number') ? 0.8 : 1; tx.style.transform = from === 1 ? '' : `scale(${from + (1 - from) * k})`; if (st.matches('.bt-question,.bt-ask')) tx.style.opacity = String(Math.min(1, k * 3));
  // The line goes through each wrong word just after it is said.
  st.querySelectorAll<HTMLElement>('.w[data-no]').forEach((w, i) => { const said = Number((w.firstElementChild as HTMLElement | null)?.dataset.t ?? 0.3 + i * 0.1); w.style.setProperty('--s', `${out((t - said - 0.12) / 0.18) * 100}%`); });
  const n = st.querySelector<HTMLElement>('.bn'); if (n) n.style.transform = `scale(${Math.max(0.001, k)})`;
}
