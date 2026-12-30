// 어디서나 쓰는 것. 없어도 글은 모두 읽힌다.
const $ = s => document.querySelector(s);
const mark = id => { document.body.dataset.at = id; paint(id); };
const paint = id => document.querySelectorAll('[data-v]').forEach(a => a.dataset.v === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
// 화면 모드: 고르기 전에는 기기 설정을 따르고, 한 번 고르면 다음에 와도 그대로. 뒤로 가기로 돌아온 화면도 맞춘다
if ($('#mode')) { const root = document.documentElement, os = matchMedia('(prefers-color-scheme:dark)'), dark = () => root.dataset.theme ? root.dataset.theme === 'dark' : os.matches;
  const name = () => $('#mode').setAttribute('aria-label', dark() ? '밝은 화면으로 바꾸기' : '어두운 화면으로 바꾸기');
  const tell = () => { name(); dispatchEvent(new CustomEvent('mode', { detail: dark() })); }; // 부엉이와 이정표가 듣는다
  const flip = () => { root.dataset.theme = dark() ? 'light' : 'dark'; try { localStorage.setItem('mode', root.dataset.theme); } catch {} tell(); };
  $('#mode').onclick = () => { // 누른 자리에서 원으로 번진다
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) return flip();
    const b = $('#mode').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.dataset.turn = ''; const v = document.startViewTransition(flip);
    v.ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    v.finished.finally(() => { delete root.dataset.turn; }); };
  addEventListener('pageshow', () => { try { const t = localStorage.getItem('mode'); if (t) root.dataset.theme = t; } catch {} name(); }); os.addEventListener('change', tell); name(); }
if ($('#top')) { const top = $('#top'); let was = scrollY;
  top.querySelector('a').addEventListener('click', e => { if (document.documentElement.dataset.at === 'home' || document.body.dataset.at === 'home') { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); } });
  const roll = () => { const y = Math.max(0, scrollY); if (Math.abs(y - was) < 6 && y > 8) return; top.classList.toggle('away', y > was && y > 120); top.classList.toggle('lift', y > 8); was = y; };
  addEventListener('scroll', roll, { passive: true }); roll(); }
if ($('#menu')) {
const menu = $('#menu');
$('#open').onclick = () => { menu.showModal(); $('#close').focus(); };
$('#close').onclick = () => menu.close();
menu.onclick = e => { if (e.target === menu || e.target.closest('a')) menu.close(); };
// 찾는 동안에는 목록 자리에 결과만 보인다. 맞는 태그를 먼저 보여 주고, #태그 로 적으면 그 태그가 붙은 글만 찾는다
const flat = s => s.toLowerCase().replace(/\s+/g, ''), el = (name, cls, text) => { const e = document.createElement(name); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const every = [...new Set(POSTS.flatMap(p => p[4]))], look = text => { $('#q').value = text; $('#q').dispatchEvent(new Event('input')); };
$('#q').oninput = e => {
  const text = e.target.value.trim(), only = text[0] === '#', key = flat(only ? text.slice(1) : text), words = text.toLowerCase().split(/\s+/).filter(Boolean), found = $('#found');
  const exact = every.find(t => flat(t) === key), near = key ? every.filter(t => flat(t).includes(key)).sort((a, b) => flat(a).indexOf(key) - flat(b).indexOf(key) || a.length - b.length) : [];
  const tagged = p => p[4].some(t => only && exact ? t === exact : flat(t).includes(key));
  const hit = !text ? [] : only ? (key ? POSTS.filter(tagged) : []) : POSTS.filter(p => tagged(p) || words.every(w => p[2].includes(w))).sort((a, b) => tagged(b) - tagged(a));
  menu.querySelector('nav').hidden = !!text; menu.querySelector('.list').scrollTop = 0; found.replaceChildren();
  const offer = only && exact ? [exact] : only && !key ? every.map(t => [t, POSTS.filter(p => p[4].includes(t)).length]).sort((a, b) => b[1] - a[1]).slice(0, 16).map(t => t[0]) : near.slice(0, 8);
  if (text && offer.length) { const box = el('div', 'tags picks'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', '태그'); for (const t of offer) { const b = el('button', '', t), on = only && t === exact; b.type = 'button'; b.setAttribute('aria-pressed', on); b.onclick = () => { look(on ? '' : '#' + t); $('#q').focus(); }; box.append(b); } found.append(box); }
  for (const [href, title, , pic, tags] of hit) { const a = el('a', 'item'), t = el('span', 'tags'); a.href = href; if (pic) { const i = new Image(72, 45); i.src = pic; i.alt = ''; a.append(i); } const what = el('div'); what.append(el('span', '', title)); t.append(...tags.map(x => el('i', '', x))); if (tags.length) what.append(t); a.append(what); found.append(a); }
  if (text && !hit.length && !(only && !key)) found.append(el('p', '', '찾은 글이 없어요'));
};
// 글 머리의 태그를 누르면 그 기술로 찾은 결과를 메뉴에서 보여 준다. 그 태그가 이 글뿐이면 제목과 소제목에 나오는 글까지 찾는다
document.addEventListener('click', e => { const a = e.target.closest?.('a[data-find]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); $('#open').click(); const t = a.dataset.find; look((POSTS.filter(p => p[4].includes(t)).length > 1 ? '#' : '') + t); });
menu.addEventListener('close', () => { if ($('#q').value) look(''); });
}
// 본문으로 건너뛰기: 주소의 # 은 그대로 두고 초점만 옮긴다. 미리보기에는 화면이 여럿 있으니 지금 보이는 것을 찾는다
document.querySelectorAll('.skip').forEach(a => a.addEventListener('click', e => {
  e.preventDefault(); const to = [a.hash, 'main'].flatMap(s => [...document.querySelectorAll(s)]).find(x => x.offsetHeight); if (!to) return;
  to.tabIndex = -1; to.focus(); to.addEventListener('blur', () => to.removeAttribute('tabindex'), { once: true });
}));
// 읽은 만큼: 글의 자리와 길이는 화면이 바뀔 때만 재고, 스크롤할 때는 막대 길이만 바꾼다
document.querySelectorAll('.progress:not(.is-shown)').forEach(bar => {
  const all = [...bar.parentElement.querySelectorAll('.yb-prose')]; let from = 0, run = 0;
  const draw = () => { if (run > 0) bar.style.setProperty('--p', Math.min(1, Math.max(0, (scrollY - from) / run))); };
  const fit = () => { const art = all.find(a => a.offsetHeight); run = art ? art.offsetHeight - innerHeight : 0; bar.hidden = run <= 0; if (art) from = art.getBoundingClientRect().top + scrollY; draw(); };
  const eye = new ResizeObserver(fit); [document.body, ...all].forEach(x => eye.observe(x)); addEventListener('resize', fit); addEventListener('scroll', draw, { passive: true });
});
// 글 목차: 누르면 그 제목으로 가고, 지금 읽는 제목을 진하게 한다. 주소의 # 은 미리보기가 쓰므로 바꾸지 않는다
document.querySelectorAll('.toc').forEach(nav => {
  const box = nav.querySelector('details'), art = nav.parentElement.querySelector('.yb-prose'), wide = matchMedia('(width>=1440px)');
  const fit = e => { if (e || wide.matches) box.open = wide.matches; }; if (nav.matches(':is(main,.view)>*')) { wide.addEventListener('change', fit); fit(); }
  const rows = [...nav.querySelectorAll('a')].map(a => [a, art?.querySelector(`[id="${a.hash.slice(1)}"]`)]).filter(([, h]) => h), past = new Set(), held = nav.matches('.is-side'); let now = rows.findIndex(([a]) => a.ariaCurrent), hold = 0;
  const how = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth';
  const show = i => { if (i === now || held && i < 0) return; rows[now]?.[0].removeAttribute('aria-current'); now = i; const a = rows[i]?.[0]; if (!a) return; a.setAttribute('aria-current', 'location'); box.scrollTo({ top: a.offsetTop - box.clientHeight / 2, behavior: how() }); };
  const eye = new IntersectionObserver(es => { es.forEach(e => past[e.isIntersecting ? 'add' : 'delete'](e.target)); if (performance.now() > hold) show(past.size - 1); }, { root: document, rootMargin: '999999px 0px -60%' }); // 화면 위쪽 40% 선을 지나간 제목의 수
  rows.forEach(([, h]) => eye.observe(h));
  nav.addEventListener('click', e => { const a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); const i = rows.findIndex(r => r[0] === a), h = rows[i]?.[1]; if (!h) return;
    hold = performance.now() + 1500; show(i); h.scrollIntoView({ behavior: how() }); h.tabIndex = -1; h.focus({ preventScroll: true }); });
  addEventListener('scrollend', () => { hold = 0; show(past.size - 1); });
});
// 맨 위로: 화면 두 개를 넘게 내려온 뒤 위로 올리기 시작하면 나온다. 내리거나 끝에 닿으면 숨는다
document.querySelectorAll('.to-top:not(.is-shown)').forEach(b => { let was = scrollY, low = 0;
  const fit = () => { low = document.documentElement.scrollHeight - innerHeight - 160; };
  const roll = () => { const y = scrollY; if (Math.abs(y - was) < 6) return; b.classList.toggle('is-on', y < was && y < low && y > innerHeight * (b.classList.contains('is-on') ? 1 : 2)); was = y; };
  b.onclick = e => { if (!e.detail) document.querySelector('#top a')?.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' }); }; // 키보드로 눌렀으면 초점도 위 막대로
  new ResizeObserver(fit).observe(document.body); addEventListener('resize', fit); addEventListener('scroll', roll, { passive: true });
});
// 글 그림은 화면에 보일 때만 움직인다
if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); }), { threshold: .35 });
  document.querySelectorAll('video').forEach(v => { v.muted = true; seen.observe(v); });
}
// 연재 머리: 읽은 글이 하나라도 있으면 읽은 수와 이어서 읽을 글을 채운다. 읽은 글의 목록(localStorage 'read')은 rows 가 읽어서 알려 준다
{
  const all = [...document.querySelectorAll('.shelf[data-posts],.shelf [data-posts]')];
  if (all.length) addEventListener('read', ({ detail: read }) => all.forEach(box => {
    const posts = box.dataset.posts.split(' '), left = posts.filter(p => !read.includes(p)), n = posts.length - left.length, next = box.querySelector('.next'); if (!n) return;
    const last = posts.indexOf(read.findLast(p => posts.includes(p))), to = left.find(p => posts.indexOf(p) > last) || left[0]; // 마지막에 읽은 글의 다음 편. 끝까지 갔으면 건너뛴 글
    box.querySelector('.count').textContent = to ? `${posts.length}편 중 ${n}편 읽음` : `${posts.length}편 모두 읽음`;
    next.hidden = !to; if (to) { next.href = to; next.textContent = `${box.dataset.nums?.split(' ')[posts.indexOf(to)] ?? posts.indexOf(to) + 1}편부터 이어서 읽기`; }
  }));
  // 같은 화면에 있는 연재로 갈 때는 주소의 # 을 바꾸지 않고 내려간다
  document.querySelectorAll('.shelf li :is(h2,h3) a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const to = (a.closest('.view') || document).querySelector(`[id="${a.hash.slice(1)}"]`); if (!to || e.ctrlKey || e.metaKey) return; e.preventDefault();
    Object.assign(to.style, { scrollMarginTop: '88px', outline: 'none' }); to.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' }); to.tabIndex = -1; to.focus({ preventScroll: true });
  }));
}
// 읽은 글: 글을 80% 넘게 내려 읽으면 그 주소를 이 기기에만 남기고(localStorage 'read' 배열), data-read 가 붙은 링크에 체크를 붙인다. 저장이 막혀 있으면 이 화면이 열려 있는 동안만 기억한다
{
  const at = u => u.hash.startsWith('#post-') ? u.hash : u.pathname; // 배포한 블로그는 /dev-blog/os-thread/, 미리보기는 #post-os-thread
  let read = []; const load = () => { try { const v = JSON.parse(localStorage.getItem('read')); if (Array.isArray(v)) read = [...new Set([...v, ...read])]; } catch {} };
  const show = () => { load();
    document.querySelectorAll('a[data-read]').forEach(a => { if (read.includes(at(a)) && !a.querySelector('.seen')) (a.querySelector('strong') || a).insertAdjacentHTML('beforeend', '\u2060<i class="seen" role="img" aria-label="읽음"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7"/></svg></i>'); });
    dispatchEvent(new CustomEvent('read', { detail: read })); }; // 연재 머리(shelf)가 듣고 읽은 수를 센다
  const posts = [...document.querySelectorAll('.top.post~.yb-prose')];
  if (posts.length) addEventListener('scroll', () => { const me = at(location), art = !read.includes(me) && posts.find(p => p.offsetParent); if (!art) return;
    const { top, height } = art.getBoundingClientRect(); if (innerHeight - top < height * .8) return;
    load(); read.push(me); try { localStorage.setItem('read', JSON.stringify(read)); } catch {} show(); }, { passive: true });
  ['pageshow', 'storage'].forEach(e => addEventListener(e, show)); show(); // 뒤로 가기로 돌아왔을 때, 다른 탭에서 읽었을 때
}
// 고르기 칩: 링크는 주소의 # 을 바꾸지 않고 그 자리로 내려가고, 버튼은 고른 칸(aria-controls)만 남긴다. 스크립트가 없으면 링크는 그대로 되고 칸은 모두 보인다
document.querySelectorAll('.chips').forEach(box => {
  const find = id => id && (box.closest('.view') || document).querySelector('#' + CSS.escape(id)), how = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth';
  const mid = (chip, behavior) => box.scrollTo({ left: chip.offsetLeft - (box.clientWidth - chip.offsetWidth) / 2, behavior }), more = () => box.classList.toggle('is-more', box.scrollWidth - box.clientWidth - box.scrollLeft > 4);
  box.addEventListener('scroll', more, { passive: true });
  new ResizeObserver(() => { const on = box.querySelector('[aria-pressed=true],[aria-current]'); if (on) mid(on, 'instant'); more(); }).observe(box); // 고른 칩이 화면 밖에 있지 않게
  box.addEventListener('click', e => { const chip = e.target.closest('.chips>*'); if (!chip || e.ctrlKey || e.metaKey) return; mid(chip, how());
    if (chip.tagName === 'A') { const to = find(decodeURIComponent(chip.hash.slice(1))); if (!to) return; e.preventDefault(); Object.assign(to.style, { scrollMarginTop: '88px', outline: 'none' }); to.scrollIntoView({ behavior: how() }); to.tabIndex = -1; to.focus({ preventScroll: true }); return; }
    for (const c of box.children) { c.setAttribute('aria-pressed', c === chip); const to = find(c.getAttribute('aria-controls')); if (to) to.hidden = chip.hasAttribute('aria-controls') && c !== chip; }
  });
});
document.querySelectorAll('.yb-code button').forEach(b => b.onclick = async () => {
  const text = [...b.closest('.yb-code').querySelectorAll('.l')].map(l => l.textContent).join('\n');
  try { await navigator.clipboard.writeText(text); b.textContent = '복사됨'; } catch { b.textContent = '복사 안 됨'; }
  setTimeout(() => b.textContent = '복사', 1600);
});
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
// 단계 그림: 그림을 누르거나 버튼 · 화살표 키 · 밀기로 넘긴다. 마지막 장 다음은 처음으로
document.querySelectorAll('.steps').forEach(fig => {
  const frames = [...fig.querySelectorAll('.frame')], tell = fig.querySelector('.tell'), says = [...tell.children], n = frames.length; let at = 0, x0 = null;
  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, make = (tag, c, html = '') => { const e = document.createElement(tag); e.className = c; e.innerHTML = html; return e; }, NEXT = icon('M9 5.5 15.5 12 9 18.5'), AGAIN = icon('M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4v4.2h4.2');
  const ctrl = make('div', 'ctrl'), dots = make('div', 'dots'), btns = make('div', 'btns', `<button type="button" aria-label="앞 단계">${icon('M15 5.5 8.5 12 15 18.5')}</button><button type="button"></button>`), [prev, next] = btns.children;
  dots.append(...frames.map((_, k) => { const b = make('button', ''); b.type = 'button'; b.setAttribute('aria-label', `${k + 1}단계 보기`); b.onclick = () => go(k); return b; }));
  tell.setAttribute('aria-live', 'polite'); tell.before(ctrl); ctrl.append(dots, tell, btns); fig.classList.add('on');
  const go = k => { at = (k + n) % n; frames.forEach((f, i) => f.classList.toggle('is-on', i === at)); says.forEach((s, i) => { s.classList.toggle('is-on', i === at); s.ariaHidden = i !== at; }); [...dots.children].forEach((d, i) => { d.classList.toggle('is-done', i <= at); if (i === at) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); }); if (!at && document.activeElement === prev) next.focus({ preventScroll: true }); prev.disabled = !at; const end = at === n - 1; next.innerHTML = end ? AGAIN : NEXT; next.setAttribute('aria-label', end ? '처음부터 다시 보기' : '다음 단계'); };
  prev.onclick = () => go(at - 1); next.onclick = () => go(at + 1);
  // 그림을 누른 뒤에도 화살표 키가 되게 초점을 다음 버튼에 둔다
  const pad = fig.querySelector('.frames'); pad.ondragstart = e => e.preventDefault(); pad.onpointerdown = e => { x0 = e.isPrimary && !e.button ? e.clientX : null; }; pad.onpointercancel = () => { x0 = null; };
  pad.onpointerup = e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) < 8) go(at + 1); else if (Math.abs(d) > 36) go(Math.max(0, Math.min(n - 1, at + (d < 0 ? 1 : -1)))); next.focus({ preventScroll: true }); };
  fig.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(Math.min(n - 1, at + 1)); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(Math.max(0, at - 1)); } });
  new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); fig.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); }, { rootMargin: '400px' }).observe(fig); go(0);
});
