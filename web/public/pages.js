// Plays the films on the search pages where they are. Without this file each film is a plain link to the video.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stop = (box) => { const v = box?.querySelector('video.whole'); if (v) { v.remove(); box.classList.remove('on'); } };
document.addEventListener('click', (e) => {
  const film = e.target.closest('a.film'); if (!film || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault(); if (film.classList.contains('on')) return;
  document.querySelectorAll('a.film.on').forEach(stop);
  const fan = film.closest('.fan');
  if (fan && !film.classList.contains('mid')) { const mid = fan.querySelector('.mid'), side = film.classList.contains('left') ? 'left' : 'right'; mid.classList.replace('mid', side); film.classList.replace(side, 'mid'); fan.querySelector('.now').textContent = film.dataset.name; }
  const v = document.createElement('video'); v.className = 'whole'; v.controls = true; v.playsInline = true; v.src = film.href; v.setAttribute('aria-label', film.dataset.name);
  film.append(v); film.classList.add('on'); v.focus({ preventScroll: true }); v.play().catch(() => undefined);
});
for (const row of document.querySelectorAll('.pickrow')) { const list = row.querySelector('ul'); for (const b of row.querySelectorAll('button')) b.addEventListener('click', () => list.scrollBy({ left: Number(b.value) * list.clientWidth * 0.8, behavior: calm ? 'auto' : 'smooth' })); }
if (!calm) {
  const seen = new IntersectionObserver((all) => { for (const { target: v, isIntersecting } of all) { if (isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => undefined); } else v.pause(); } }, { threshold: 0.4 });
  document.querySelectorAll('video[data-src]').forEach((v) => seen.observe(v));
}
