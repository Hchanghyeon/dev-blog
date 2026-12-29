// 메뉴 · 글 찾기 · 코드 복사. 없어도 글은 모두 읽힌다.
const $ = s => document.querySelector(s), menu = $('#menu');
const mark = id => { document.body.dataset.at = id; paint(id); };
const paint = id => menu.querySelectorAll('[data-v]').forEach(a => a.dataset.v === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
$('#open').onclick = () => { menu.showModal(); $('#close').focus(); };
$('#close').onclick = () => menu.close();
menu.onclick = e => { if (e.target === menu || e.target.closest('a')) menu.close(); };
$('#q').oninput = e => { // 찾는 동안에는 목록 자리에 결과만 보인다
  const words = e.target.value.trim().toLowerCase().split(/\s+/).filter(Boolean), found = $('#found');
  const hit = words.length ? POSTS.filter(p => words.every(w => p[2].includes(w))) : [];
  menu.querySelector('nav').hidden = words.length > 0; menu.querySelector('.list').scrollTop = 0;
  found.replaceChildren(...hit.map(([href, title, , pic]) => { const a = document.createElement('a'), s = document.createElement('span'); a.className = 'item'; a.href = href; s.textContent = title;
    if (pic) { const i = new Image(72, 45); i.src = pic; i.alt = ''; a.append(i); } a.append(s); return a; }));
  if (words.length && !hit.length) { const p = document.createElement('p'); p.textContent = '찾은 글이 없어요'; found.append(p); }
};
document.querySelectorAll('.yb-code button').forEach(b => b.onclick = async () => {
  const text = [...b.closest('.yb-code').querySelectorAll('.l')].map(l => l.textContent).join('\n');
  try { await navigator.clipboard.writeText(text); b.textContent = '복사됨'; } catch { b.textContent = '복사 안 됨'; }
  setTimeout(() => b.textContent = '복사', 1600);
});
{ const top = $('#top'); let was = scrollY;
  top.querySelector('a').addEventListener('click', e => { if (document.documentElement.dataset.at === 'home' || document.body.dataset.at === 'home') { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); } });
  const roll = () => { const y = Math.max(0, scrollY); if (Math.abs(y - was) < 6 && y > 8) return; top.classList.toggle('away', y > was && y > 120); top.classList.toggle('lift', y > 8); was = y; };
  addEventListener('scroll', roll, { passive: true }); roll(); }
// 용어 말풍선: 넓으면 오른쪽 여백에 용어와 나란히, 좁으면 누른 용어 바로 아래에. 겹치면 아래로 민다
document.querySelectorAll('.has-say').forEach(art => {
  const pair = [...art.querySelectorAll('dfn')].map(t => [t, document.getElementById(t.getAttribute('aria-describedby'))]), px = v => Math.round(v) + 'px';
  const shut = () => art.querySelectorAll('.hit').forEach(x => x.classList.remove('hit'));
  const place = () => {
    if (!art.offsetWidth) return; const wide = art.clientWidth >= 1000, box = art.getBoundingClientRect(); let low = 0;
    art.classList.add('on'); art.classList.toggle('wide', wide); if (!wide) return;
    for (const [t, s] of pair) { const r = t.getClientRects()[0], y = r.top - box.top, top = Math.max(y - 16, low); s.style.top = px(top); s.style.setProperty('--tail', px(Math.max(14, Math.min(s.offsetHeight - 32, y - top + r.height / 2 - 8)))); low = top + s.offsetHeight + 14; }
  };
  const open = (t, s) => { shut(); t.classList.add('hit'); s.classList.add('hit'); if (art.classList.contains('wide')) return; const r = [...t.getClientRects()].pop(), box = art.getBoundingClientRect(); s.style.top = px(r.bottom - box.top + 12); s.style.setProperty('--tail', px(Math.max(14, Math.min(s.offsetWidth - 34, r.left + Math.min(r.width, 60) / 2 - box.left - 28)))); };
  for (const [t, s] of pair) {
    t.onpointerenter = e => { if (e.pointerType === 'mouse') open(t, s); }; t.onpointerleave = e => { if (e.pointerType === 'mouse') shut(); };
    t.onfocus = () => open(t, s); t.onblur = shut; t.onclick = () => open(t, s); s.onpointerenter = () => { if (art.classList.contains('wide')) open(t, s); }; s.onpointerleave = () => { if (art.classList.contains('wide')) shut(); };
  }
  art.addEventListener('click', e => { if (!e.target.closest('dfn') && !(art.classList.contains('wide') && e.target.closest('.say'))) shut(); }); addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
  new ResizeObserver(place).observe(art); document.fonts.ready.then(place); art.querySelectorAll('img').forEach(i => i.addEventListener('load', place));
});
// 글 그림은 화면에 보일 때만 움직인다
if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); }), { threshold: .35 });
  document.querySelectorAll('video').forEach(v => { v.muted = true; seen.observe(v); });
}
