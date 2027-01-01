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
  const box = b.closest('.yb-code'), cell = c => c.innerHTML.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const text = (box.classList.contains('is-grid') ? [...box.querySelectorAll('.cap, tr, pre')].map(l => l.tagName === 'TR' ? [...l.children].slice(1, -1).map(cell).join('\t') : l.textContent) : [...box.querySelectorAll('.l')].map(l => l.textContent)).join('\n');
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
// 댓글과 조회수. 댓글 서버가 없거나 멈춰도 글은 그대로 읽힌다. 남이 쓴 글자는 모두 textContent 로만 넣는다
// 글의 자리: 고른 문장(quote)과 앞뒤 글자(pre, post)를 함께 적어 두고, 열 때마다 글에서 다시 찾는다. 문장이 바뀌어 못 찾으면 아래 목록에만 나온다
// 글쓴이: 맨 아래 '글쓴이 로그인' → 댓글 서버의 로그인 화면 → 주소 끝에 한 번만 쓰는 번호를 달고 돌아온다 → 열쇠로 바꿔 이 브라우저에 둔다
const talkOwner = (() => { const api = document.documentElement.dataset.talk, link = document.querySelector('[data-owner]'), me = { key: '', ready: Promise.resolve(), drop: () => { try { if (localStorage.getItem('talk-owner') === me.key) localStorage.removeItem('talk-owner'); } catch {} me.key = ''; show(); } };
  const post = (path, body) => fetch(api + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(me.key ? { authorization: 'Bearer ' + me.key } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
  const show = () => { if (!link) return; link.textContent = me.key ? '글쓴이 로그아웃' : '글쓴이 로그인'; const at = document.querySelector('.talk[data-post]')?.dataset.post; link.href = `${api}/owner${at ? '#' + at : ''}`; };
  try { me.key = localStorage.getItem('talk-owner') || ''; } catch {} if (!api) return me; const code = /^#owner=([\w-]{32})$/.exec(location.hash)?.[1];
  if (code) { history.replaceState(null, '', location.pathname + location.search); me.ready = post('/v1/owner', { code }).then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error); me.key = j.key; localStorage.setItem('talk-owner', j.key); show(); }).catch(e => { if (link) link.textContent = e.message || '로그인하지 못했어요'; }); }
  link?.addEventListener('click', async e => { if (!me.key) return; e.preventDefault(); try { if (!(await post('/v1/owner/out', {})).ok) throw 0; } catch { link.textContent = '로그아웃하지 못했어요. 다시 눌러 주세요'; return; } me.drop(); location.reload(); }); show(); return me; })();
document.querySelectorAll('.talk[data-post]').forEach(box => {
  const api = box.dataset.api, post = box.dataset.post, root = box.parentElement, art = root.querySelector('.yb-prose'); if (!art || (!api && !window.talkApi)) return;
  const call = window.talkApi || (async (path, body) => { let r, j; try { r = await fetch(api + path, { headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(talkOwner.key ? { authorization: 'Bearer ' + talkOwner.key } : {}) }, ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(12000) }); j = await r.json(); } catch { throw new Error('지금은 댓글 서버에 연결할 수 없어요'); } if (!r.ok) throw Object.assign(new Error(j.error || '지금은 할 수 없어요'), { code: r.status }); return j; });
  const el = (tag, cls = '', text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; }, wait = ms => new Promise(r => setTimeout(r, ms)), px = v => Math.round(v) + 'px';
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth', small = matchMedia('(max-width:1100px)'), touch = matchMedia('(pointer:coarse)');
  const PLUS = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 1 1 0 16H5a1 1 0 0 1-1-1v-7a8 8 0 0 1 8-8ZM12 9v6M9 12h6"/></svg>`, CHAT = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 1 1 0 16H5a1 1 0 0 1-1-1v-7a8 8 0 0 1 8-8ZM8.7 10.6h6.6M8.7 13.9h4"/></svg>`, CROSS = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>`, SEND = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5.5M6 11.5l6-6 6 6"/></svg>`, TRASH = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 14h9l1-14M10.5 10.5v6M13.5 10.5v6"/></svg>`, EYE = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/></svg>`, day = t => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }).replaceAll('-', '.');
  const ago = t => { const m = Math.floor((Date.now() - t) / 6e4); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : m < 10080 ? `${Math.floor(m / 1440)}일 전` : day(t); };
  // 얼굴: 글쓴이는 창구리, 나머지는 이름 첫 글자. 색은 이름으로 정해서 늘 같다
  const face = (name, owner) => { const e = el('span', 'talk-face'); e.ariaHidden = 'true'; if (owner) { const i = new Image(); i.src = document.querySelector('#top img')?.src || ''; i.alt = ''; e.append(i); } else { e.textContent = [...name.trim()][0]?.toUpperCase() || '?'; e.dataset.c = [...name].reduce((s, c) => (s * 31 + c.codePointAt(0)) % 997, 7) % 4; } return e; };
  const when = c => { const t = el('time', '', ago(c.at)); t.dateTime = new Date(c.at).toISOString(); t.title = new Date(c.at).toLocaleString('ko', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' }); return t; };
  let all = [], spots = [], pick = null, card = null, cardFor = null, mine = false, canAsk = false;
  // AI 답변의 글: 문단, 코드 상자, `코드`, **굵게**, [1] 만 안다. 나머지는 글자 그대로 둔다
  const rich = (c) => { const out = el('div', 'said'), refs = c.refs || [], line = (p, s) => { for (const t of s.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*|\[\d{1,2}\])/)) { if (!t) continue; const n = /^\[(\d+)\]$/.exec(t), ref = n && refs[n[1] - 1]; if (ref) { const a = link(ref, n[1]); a.className = 'n'; a.title = ref.title; a.setAttribute('aria-label', `참고한 자료 ${n[1]}: ${ref.title}`); p.append(a); } else if (/^`.+`$/.test(t)) p.append(el('code', '', t.slice(1, -1))); else if (/^\*\*.+\*\*$/.test(t)) p.append(el('b', '', t.slice(2, -2))); else p.append(t); } return p; };
    c.text.split(/^```.*$/m).forEach((s, i) => { if (i % 2) { const pre = el('pre'); pre.tabIndex = 0; pre.append(el('code', '', s.replace(/^\n|\n$/g, ''))); out.append(pre); } else for (const p of s.split(/\n{2,}/)) if (p.trim()) out.append(line(el('p'), p.trim())); });
    if (refs.length) { const ol = el('ol', 'refs'); refs.forEach(r => { const li = el('li'); li.append(link(r, r.title), el('small', '', new URL(r.url).hostname.replace(/^www\./, ''))); ol.append(li); }); out.append(el('p', 'refs-t', '참고한 자료'), ol); } return out; };
  const link = (r, text) => { const a = el('a', '', text); if (/^https?:\/\//.test(r.url)) a.href = r.url; a.target = '_blank'; a.rel = 'noopener noreferrer nofollow'; return a; };
  const aiFace = () => { const e = el('span', 'talk-face is-ai', 'AI'); e.ariaHidden = 'true'; return e; }, faceOf = c => c.ai ? aiFace() : face(c.name, c.owner);

  /* 글자의 자리: 빈칸을 뺀 글자로 센다. 그림, 코드 단추, 말풍선은 뺀다 */
  const skip = '.says,.steps,figure,button,svg,details,.talk-pin,script,style', gap = /[\s\u00AD\u200B-\u200F\u2060-\u206F\uFEFF]/, flat = s => [...(s || '').normalize('NFC')].filter(c => !gap.test(c)).join('');
  const scan = () => { const w = document.createTreeWalker(art, NodeFilter.SHOW_TEXT, n => n.parentElement.closest(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT), nodes = []; let text = '';
    while (w.nextNode()) { const n = w.currentNode, at = []; for (let i = 0; i < n.data.length; i++) if (!gap.test(n.data[i])) at.push(i); if (at.length) { nodes.push({ n, at, from: text.length }); for (const i of at) text += n.data[i]; } } return { nodes, text }; };
  const locate = c => { const { text } = scan(), q = flat(c.quote), a = flat(c.pre), z = flat(c.post); if (!q) return null; let best = -1, top = -1;
    for (let i = text.indexOf(q); i >= 0; i = text.indexOf(q, i + 1)) { let s = 0; while (s < a.length && text[i - 1 - s] === a[a.length - 1 - s]) s++; let e = 0; while (e < z.length && text[i + q.length + e] === z[e]) e++; if (s + e > top) { top = s + e; best = i; } } return best < 0 ? null : [best, best + q.length]; };
  const paint = ([from, to], cls) => { const out = []; for (const { n, at, from: f } of scan().nodes) { const a = Math.max(from, f) - f, b = Math.min(to, f + at.length) - f; if (a >= b) continue; const mid = n.splitText(at[a]); mid.splitText(at[b - 1] - at[a] + 1); const m = el('mark', cls); mid.replaceWith(m); m.append(mid); out.push(m); } return out; };
  const wipe = marks => { for (const m of marks) { const p = m.parentNode; if (!p) continue; m.replaceWith(...m.childNodes); p.normalize(); } };
  const chosen = () => { const s = getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return null; const r = s.getRangeAt(0); if (!art.contains(r.startContainer) || !art.contains(r.endContainer) && !r.intersectsNode(art)) return null;
    const { nodes, text } = scan(); let from = -1, to = -1, quote = '', was = null; const block = n => n.parentElement.closest('p,li,h2,h3,h4,td,th,pre,blockquote');
    for (const { n, at, from: f } of nodes) { if (!r.intersectsNode(n)) continue; const a = n === r.startContainer ? r.startOffset : 0, b = n === r.endContainer ? r.endOffset : n.data.length, i = at.findIndex(x => x >= a), j = at.findLastIndex(x => x < b); if (i < 0 || j < i) continue; if (from < 0) from = f + i; to = f + j + 1; quote += (was && was !== block(n) ? ' ' : '') + n.data.slice(a, b); was = block(n); }
    quote = quote.replace(/\s+/g, ' ').trim(); if (from < 0 || to - from < 2 || [...quote].length > 300) return null; return { quote, pre: text.slice(Math.max(0, from - 30), from), post: text.slice(to, to + 30), at: [from, to], rect: [...r.getClientRects()].at(-1) || r.getBoundingClientRect() }; };

  // 긴 댓글은 앞의 여섯 줄만 보인다. 펼친 것은 다시 그려도 펼쳐 둔다
  const wide = new Set([+/^#c-(\d+)$/.exec(location.hash)?.[1]]);
  const fold = (e, c) => { const b = el('button', 'more-of'), set = on => { on ? wide.add(c.id) : wide.delete(c.id); e.classList.toggle('is-cut', !on); b.textContent = on ? '접기' : '더 보기'; b.ariaExpanded = String(on); }; b.onclick = () => { const on = e.classList.contains('is-cut'); set(on); if (!on) { const li = b.closest('li'), top = li.getBoundingClientRect().top; if (top < 80 || card?.contains(li) && top < card.getBoundingClientRect().top + 60) li.scrollIntoView({ block: 'start', behavior: 'instant' }); } }; e.addEventListener('focusin', () => { if (e.classList.contains('is-cut')) set(true); }); set(wide.has(c.id)); return b; };
  /* 댓글 하나 */
  const kids = id => all.filter(c => c.parent === id);
  const item = (c, inBox) => { const li = el('li', c.owner ? 'is-owner' : ''); if (!inBox) li.id = 'c-' + c.id; const main = el('div', 'what');
    if (c.gone) { li.append(face('·'), main); main.append(el('p', 'gone', '지운 댓글이에요')); }
    else { const head = el('header'); head.append(el('b', '', c.ai ? 'AI 답변' : c.name)); if (c.owner) head.append(el('span', 'me', '글쓴이')); head.append(when(c));
      if (c.owner || c.ai ? mine : !mine) { const b = el('button', 'talk-act'); b.innerHTML = TRASH; b.setAttribute('aria-label', `${c.ai ? 'AI 답변' : c.name + '의 댓글'} 지우기`); b.onclick = () => dropForm(main, c); head.append(b); } main.append(head);
      if (c.quote && !inBox) { const spot = spots.find(s => s.ids.includes(c.id)), at = el(spot ? 'button' : 'p', 'at'); at.append(el('span', '', c.quote)); if (spot) { at.title = '글에서 보기'; at.onclick = () => go(spot); } else at.append(el('small', '', '글을 고치면서 바뀐 문장이에요')); main.append(at); }
      const said = c.ai ? rich(c) : el('p', '', c.text); main.append(said); if ([...c.text].length > 320 || c.text.split('\n').length > 9) main.append(fold(said, c)); li.append(faceOf(c), main);
      if (c.ask === 'wait') { const w = el('p', 'asking', 'AI가 자료를 찾고 있어요. 몇 분 걸려요'); w.setAttribute('role', 'status'); main.append(w); } else if (c.ask === 'fail') main.append(el('p', 'asking is-off', 'AI가 답을 찾지 못했어요'));
      if (mine) { const acts = el('div', 'acts'), act = (t, f) => { const b = el('button', '', t); b.onclick = f; acts.append(b); }; if (!c.parent && !inBox) act('답글', () => { const had = main.querySelector(':scope>.talk-form'); if (had) return had.remove(); const f = form(null, c.id); main.append(f); f.querySelector('textarea').focus(); });
        if (c.owner && canAsk && c.ask !== 'wait' && !all.some(x => x.ai && x.parent === (c.parent || c.id) && x.id > c.id)) act(c.ask ? '다시 물어보기' : 'AI에게 물어보기', async e => { e.target.disabled = true; try { await call(`/v1/comments/${c.id}/ask`, {}); await load(); again(); } catch (x) { e.target.textContent = x.message; } }); if (acts.children.length) main.append(acts); } }
    const sub = kids(c.id); if (sub.length) { const ol = el('ol'); ol.append(...sub.map(x => item(x, inBox))); main.append(ol); } return li; };
  const dropForm = (li, c) => { const old = li.querySelector(':scope>.drop'); if (old) { old.remove(); return; } const f = el('form', 'drop'), i = el('input'), ok = el('button', 'btn is-small', '지우기'), say = el('span', 'talk-say'); i.type = 'password'; i.placeholder = '비밀번호'; i.autocomplete = 'off'; i.maxLength = 64; i.required = true; i.setAttribute('aria-label', '댓글을 쓸 때 정한 비밀번호'); ok.type = 'submit'; say.setAttribute('role', 'alert'); f.append(i, ok, say); if (mine) { i.remove(); say.textContent = '정말 지울까요?'; f.prepend(say); } li.querySelector(':scope>.said,:scope>p:not(.at)').after(f); (mine ? ok : i).focus();
    f.onsubmit = async e => { e.preventDefault(); ok.setAttribute('aria-busy', 'true'); try { await call(`/v1/comments/${c.id}/delete`, { pass: i.value }); await load(); if (card && cardFor) { const s = spots.find(x => x.key === cardFor.key); if (s) open(s, true); else shut(); } } catch (x) { say.className = 'talk-say bad'; say.textContent = x.message; ok.removeAttribute('aria-busy'); i.select(); } }; };

  /* 쓰는 칸: 아래 목록과 댓글 창이 같은 것을 쓴다 */
  let uid = 0; const saved = () => { try { return localStorage.getItem('talk-name') || ''; } catch { return ''; } };
  const form = (spot, parent) => { if (mine) return ownForm(spot, parent); const f = el('form', 'talk-form'), say = el('p', 'talk-say'), go = el('button', 'send'); go.innerHTML = SEND; go.setAttribute('aria-label', '댓글 남기기'); go.type = 'submit'; say.setAttribute('role', 'status'); let ticket = null, got = 0;
    const field = (cls, label, tag, set) => { const d = el('div', cls), l = el('label', '', label), i = el(tag); i.id = `talk-${post}-${++uid}`; l.htmlFor = i.id; Object.assign(i, set); d.append(l, i); return [d, i]; };
    const [a, text] = field('say-it', spot ? '이 문장에 대한 댓글' : '댓글', 'textarea', { maxLength: 2000, required: true, placeholder: '댓글 쓰기', rows: 1 }), [b, name] = field('', '이름', 'input', { maxLength: 20, required: true, autocomplete: 'nickname', value: saved(), placeholder: '이름' }), [c, pass] = field('', '비밀번호: 댓글을 지울 때 써요', 'input', { type: 'password', minLength: 4, maxLength: 64, required: true, autocomplete: 'new-password', placeholder: '삭제 비밀번호' }), [d, site] = field('site', '비워 두세요', 'input', { tabIndex: -1, autocomplete: 'off' }); d.ariaHidden = 'true';
    const me = el('div', 'me'), pen = el('div', 'pen'), who = el('div', 'who'), look = () => { me.replaceChildren(name.value.trim() ? face(name.value) : Object.assign(el('span', 'talk-face is-none'), { innerHTML: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/></svg>', ariaHidden: 'true' })); }; look(); name.addEventListener('input', look); who.append(b, c); pen.append(a, who, go); const ready = () => { f.classList.toggle('is-open', f.contains(document.activeElement) || !!text.value); go.classList.toggle('is-ready', !!text.value.trim()); }; text.addEventListener('input', ready); f.addEventListener('focusin', ready); f.addEventListener('focusout', () => setTimeout(ready)); // 쓰기 시작하면 이름과 비밀번호 칸이 열린다
    text.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); f.requestSubmit(); } });
    const fresh = async () => { got = Date.now(); ticket = call(`/v1/posts/${post}/ticket`).then(j => j.ticket); ticket.catch(() => { got = 0; }); return ticket; };
    f.addEventListener('focusin', () => { if (!got || Date.now() - got > 60 * 6e4) fresh().catch(() => {}); }); f.append(me, pen, d, say); if (spot) f.classList.add('is-open');
    f.onsubmit = async e => { e.preventDefault(); if (go.ariaBusy === 'true') return; go.setAttribute('aria-busy', 'true'); say.className = 'talk-say'; say.textContent = '';
      const body = { name: name.value, text: text.value, pass: pass.value, site: site.value, ...(spot ? { quote: spot.quote, pre: spot.pre, post: spot.post } : {}) };
      const push = async () => { if (!got || Date.now() - got > 100 * 6e4) fresh(); const t = await ticket; await wait(Math.max(0, got + 1800 - Date.now())); return call(`/v1/posts/${post}/comments`, { ...body, ticket: t }); };
      try { let made; try { made = await push(); } catch (x) { if (x.code !== 409 || !/다시 열어/.test(x.message)) throw x; got = 0; made = await push(); } try { localStorage.setItem('talk-name', name.value); } catch {} got = 0; text.value = ''; pass.value = ''; ready(); await load();
        if (spot) { const s = spots.find(x => x.ids.includes(made.id)); if (s) open(s, true); else shut(); } else { say.textContent = '댓글을 남겼어요'; box.querySelector('#c-' + made.id)?.scrollIntoView({ behavior: calm(), block: 'nearest' }); } }
      catch (x) { say.className = 'talk-say bad'; say.textContent = x.message; } finally { go.removeAttribute('aria-busy'); } }; return f; };

  // 글쓴이의 쓰는 칸: 이름과 비밀번호가 없고, AI 에게 물을지 고른다. 마지막에 고른 것을 기억한다
  const ownForm = (spot, parent) => { const f = el('form', 'talk-form is-own'), pen = el('div', 'pen'), say = el('p', 'talk-say'), go = el('button', 'send'), me = el('div', 'me'), text = el('textarea'), low = el('div', 'low'), lab = el('label', 'ask'), ask = el('input'); const root = spot?.ids?.[0]; parent ||= root;
    go.type = 'submit'; go.innerHTML = SEND; go.setAttribute('aria-label', '댓글 남기기'); say.setAttribute('role', 'status'); me.append(face('황창구리', 1)); Object.assign(text, { maxLength: 2000, required: true, rows: 1, placeholder: parent ? '이어서 쓰기' : '궁금한 것이나 메모' }); text.setAttribute('aria-label', parent ? '답글' : '댓글'); ask.type = 'checkbox'; try { ask.checked = localStorage.getItem('talk-ask') !== '0'; } catch { ask.checked = true; } ask.onchange = () => { try { localStorage.setItem('talk-ask', ask.checked ? '1' : '0'); } catch {} };
    lab.append(ask, el('span', '', 'AI에게 물어보기')); if (canAsk) low.append(lab); pen.append(text, low, go); f.append(me, pen, say); text.addEventListener('input', () => go.classList.toggle('is-ready', !!text.value.trim())); text.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); f.requestSubmit(); } });
    f.onsubmit = async e => { e.preventDefault(); if (go.ariaBusy === 'true') return; go.setAttribute('aria-busy', 'true'); say.className = 'talk-say'; say.textContent = '';
      try { const made = await call(`/v1/posts/${post}/comments`, { text: text.value, ask: canAsk && ask.checked, ...(parent ? { parent } : spot ? { quote: spot.quote, pre: spot.pre, post: spot.post } : {}) }); text.value = ''; go.classList.remove('is-ready'); await load(); again(); if (spot) { const s = spots.find(x => x.ids.includes(made.parent || made.id)); if (s) open(s, true); else shut(); } else { if (!parent) say.textContent = '댓글을 남겼어요'; box.querySelector('#c-' + made.id)?.scrollIntoView({ behavior: calm(), block: 'nearest' }); } }
      catch (x) { say.className = 'talk-say bad'; say.textContent = x.message; } finally { go.removeAttribute('aria-busy'); } }; return f; };
  // 답을 기다리는 동안 10초마다 본다. 20분이 지나면 그만 본다. 쓰던 글이 있으면 건드리지 않는다
  let poll = 0, since = 0; const again = () => { clearTimeout(poll); since = Date.now(); const look = async () => { if (!all.some(c => c.ask === 'wait') || Date.now() - since > 12e5) return; if (document.visibilityState === 'visible' && !typing()) { const was = JSON.stringify(all); try { await load(was); } catch {} if (JSON.stringify(all) !== was && card && cardFor) { const s = spots.find(x => x.key === cardFor.key), y = card.scrollTop; if (s) { open(s, true); card.scrollTop = y; } else shut(); } } poll = setTimeout(look, 10000); }; poll = setTimeout(look, 10000); };

  /* 댓글 창 */
  const shut = () => { if (!card) return; calmDown(); const back = cardFor?.button; card.close(); card.remove(); card = null; if (cardFor?.fresh) { cardFor.button?.remove(); wipe(cardFor.marks); } cardFor?.marks.forEach(m => m.classList.remove('is-on')); back?.classList.remove('is-on'); cardFor = null; if (back?.isConnected) back.focus({ preventScroll: true }); };
  // 창의 자리: 글 오른쪽. 글을 덮지 않게, 자리가 모자라면 글이 왼쪽으로 비킨다. 용어 말풍선은 그동안 숨는다
  const edge = () => { const css = getComputedStyle(art), pad = parseFloat(css.paddingLeft); let x = 0; for (let e = art; e; e = e.offsetParent) x += e.offsetLeft; return { left: x + pad, right: x + Math.min(art.offsetWidth - parseFloat(css.paddingRight), pad + (art.classList.contains('has-say') ? 680 : 1e4)), pad }; };
  const calmDown = () => { art.style.translate = ''; art.classList.remove('is-talking'); };
  const place = () => { if (!card || small.matches) return; const m = cardFor.marks[0]; if (!m?.isConnected) return; const { left, right } = edge(), w = Math.min(360, Math.max(290, innerWidth - right - 40)), push = Math.min(Math.max(0, right + 20 + w + 16 - document.documentElement.clientWidth), Math.max(0, left - 60)); art.classList.add('is-talking'); art.style.translate = push ? `-${px(push)}` : ''; card.style.width = px(w); card.style.left = px(right - push + 20 + scrollX); card.style.top = px(m.getClientRects()[0].top - 10 + scrollY); };
  const open = (spot, keep) => { if (card) { const f = cardFor; cardFor = null; card.close(); card.remove(); card = null; if (f?.fresh && f !== spot) { f.button?.remove(); wipe(f.marks); } f?.marks.forEach(m => m.classList.remove('is-on')); } hidePick(); cardFor = spot; spot.marks.forEach(m => m.classList.add('is-on')); document.querySelectorAll('.talk-pin.is-on').forEach(b => b.classList.remove('is-on')); spot.button?.classList.add('is-on'); card = el('dialog', 'talk-box'); card.setAttribute('aria-label', '이 문장의 댓글');
    const live = all.filter(c => (spot.ids.includes(c.id) || spot.ids.includes(c.parent)) && !c.gone).length, head = el('div', 'head'), q = el('div', 'on-what'), x = el('button', 'shut'); q.append(el('b', '', live ? `댓글 ${live}` : '새 댓글'), el('span', '', spot.quote)); x.innerHTML = CROSS; x.setAttribute('aria-label', '닫기'); x.onclick = shut; head.append(q, x); card.append(head);
    if (spot.ids.length) { const ol = el('ol', 'talk-list'); ol.append(...all.filter(c => spot.ids.includes(c.id)).map(c => item(c, true))); card.append(ol); } card.append(form(spot)); document.body.append(card); card.addEventListener('cancel', e => { e.preventDefault(); shut(); });
    if (small.matches) { card.showModal(); card.onclick = e => { if (e.target === card && e.clientY < card.getBoundingClientRect().top) shut(); }; } else { place(); card.show(); } card.scrollTop = 0; if (spot.fresh) card.querySelector('textarea').focus({ preventScroll: true }); else x.focus({ preventScroll: true });
    if (!small.matches && !keep) { const r = card.getBoundingClientRect(); if (r.bottom > innerHeight - 16) scrollBy({ top: Math.min(r.bottom - innerHeight + 24, spot.marks[0].getBoundingClientRect().top - 90), behavior: calm() }); }
    if (small.matches) { const b = spot.marks.at(-1).getBoundingClientRect().bottom, over = b + 28 - (innerHeight - card.offsetHeight); if (over > 0) scrollBy({ top: Math.min(over, spot.marks[0].getBoundingClientRect().top - 24), behavior: calm() }); } }; // 아래에서 올라온 창이 그 문장을 덮지 않게
  const go = (spot, how = calm()) => { open(spot, true); scrollTo({ top: spot.marks[0].getBoundingClientRect().top + scrollY - (small.matches ? 60 : 140), behavior: how }); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && card && !small.matches) shut(); }); addEventListener('resize', place); small.addEventListener('change', shut); document.fonts?.ready.then(place);
  document.addEventListener('pointerdown', e => { if (!card || small.matches || card.contains(e.target) || e.target.closest?.('.talk-at,.talk-pin,.talk-pick,.at')) return; if ([...card.querySelectorAll('textarea')].some(t => t.value.trim())) return; shut(); });

  /* 문장을 고르면 버튼 */
  let btn = null, t0; const hidePick = () => { btn?.remove(); btn = null; pick = null; };
  const showPick = () => { const c = chosen(); if (!c) { clearTimeout(t0); t0 = setTimeout(hidePick, 250); return; } if (card && small.matches) return; clearTimeout(t0); pick = c; if (!btn) { btn = el('button', 'talk-pick'); btn.innerHTML = PLUS; btn.append(el('span', '', '댓글')); btn.title = '이 문장에 댓글 쓰기'; btn.setAttribute('aria-label', '고른 문장에 댓글 쓰기'); btn.addEventListener('pointerdown', e => e.preventDefault()); btn.onclick = () => { const p = pick; if (!p) return; getSelection().removeAllRanges(); hidePick(); if (card) shut(); const same = spots.find(s => flat(s.quote) === flat(p.quote) && s.at[0] === p.at[0]); if (same) return open(same); const s = { ...p, key: '', ids: [], fresh: true, marks: paint(p.at, 'talk-at is-new') }; s.button = pinOf(s, []); pend = s; set(); pend = null; open(s); }; document.body.append(btn); }
    if (!touch.matches) { const { right } = edge(), gap = document.documentElement.clientWidth - right >= 44; btn.classList.toggle('is-side', gap); btn.style.top = px(gap ? c.rect.top + c.rect.height / 2 - 18 + scrollY : c.rect.bottom + scrollY + 8); btn.style.left = px(gap ? right + 3 : Math.max(8, Math.min(innerWidth - 110, c.rect.right - 50))); } }; // 글과 말풍선 사이의 빈 틈. 다음 줄을 덮지 않는다
  let hold; document.addEventListener('selectionchange', () => { clearTimeout(hold); hold = setTimeout(showPick, touch.matches ? 350 : 120); });

  /* 그리기 */
  // 핀: 글 왼쪽의 빈 여백에 문장과 나란히(오른쪽은 용어 말풍선 자리). 여백이 없으면 문장 끝의 작은 아이콘. 어느 쪽도 글을 덮거나 줄을 밀지 않는다
  const pinOf = (s, live) => { const b = el('button', 'talk-pin'), c = live[0], tiny = el('span', 'tiny'); tiny.innerHTML = c ? CHAT : PLUS; if (live.length > 1) tiny.append(String(live.length)); b.append(c ? faceOf(c) : Object.assign(el('span', 'talk-face is-none'), { innerHTML: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>' }), tiny); if (live.length > 1) b.append(el('span', 'more', String(live.length))); b.setAttribute('aria-label', live.length ? `이 문장의 댓글 ${live.length}개 보기` : '새 댓글의 자리'); s.marks.at(-1)?.after(b); return b; };
  const set = () => { if (!art.offsetWidth) return; const top = art.getBoundingClientRect().top, { left, pad } = edge(), side = left >= 50; let low = -99;
    for (const s of [...spots, ...(cardFor?.fresh ? [cardFor] : []), ...(pend ? [pend] : [])].filter(s => s.button).sort((a, b) => a.at[0] - b.at[0])) { const b = s.button, r = s.marks[0]?.getClientRects()[0]; b.classList.toggle('is-side', side && !!r?.width); if (!side || !r) { b.style.cssText = ''; continue; } const y = Math.max(r.top + r.height / 2 - 16 - top, low + 38); low = y; b.style.top = px(y); b.style.left = px(pad - 42); } place(); };
  let pend = null; new ResizeObserver(set).observe(art); art.querySelectorAll('img').forEach(i => i.addEventListener('load', set)); document.fonts?.ready.then(set);
  const draw = () => { const fresh = cardFor?.fresh ? cardFor : null; if (fresh) { fresh.button?.remove(); wipe(fresh.marks); fresh.marks = []; } for (const s of spots) { s.button?.remove(); wipe(s.marks); } spots = [];
    for (const c of all) if (c.quote && !c.parent) { const key = [c.quote, c.pre, c.post].map(flat).join('|'), had = spots.find(s => s.key === key); if (had) { had.ids.push(c.id); continue; } const at = locate(c); if (!at) continue; const twin = spots.find(s => s.at[0] === at[0] && s.at[1] === at[1]); if (twin) twin.ids.push(c.id); else spots.push({ key, quote: c.quote, pre: c.pre, post: c.post, at, ids: [c.id], marks: [] }); }
    for (const s of spots) { s.marks = paint(s.at, 'talk-at'); const live = all.filter(c => (s.ids.includes(c.id) || s.ids.includes(c.parent)) && !c.gone), b = s.button = pinOf(s, live);
      const show = e => { if (e.currentTarget !== b && getSelection()?.isCollapsed === false || e.target.closest('a,dfn')) return; cardFor === s ? shut() : open(s); }, warm = on => () => { s.marks.forEach(m => m.classList.toggle('is-warm', on)); b.classList.toggle('is-warm', on); }; b.onclick = show; for (const x of [b, ...s.marks]) { x.onpointerenter = warm(true); x.onpointerleave = warm(false); } s.marks.forEach(m => { m.onclick = show; }); }
    set(); const top = all.filter(c => !c.parent), n = all.filter(c => !c.gone).length; box.querySelector('h2 small').textContent = n || ''; const ol = box.querySelector(':scope>.talk-list'); const kept = [...ol.querySelectorAll('.talk-form.is-own')].filter(f => f.querySelector('textarea').value.trim()).map(f => [f, f.closest('li')?.id]); ol.replaceChildren(...top.map(c => item(c))); for (const [f, id] of kept) ol.querySelector(`#${id}>.what`)?.append(f); const nums = root.querySelector('[data-talk-n]'); if (nums) { nums.innerHTML = CHAT; nums.append(String(n)); nums.setAttribute('aria-label', `댓글 ${n}개`); nums.hidden = !n; } };
  const seen = n => { const s = root.querySelector('[data-views]'); if (s && n) { s.innerHTML = EYE; s.append(n.toLocaleString('ko')); s.title = `조회 ${n}`; s.hidden = false; } };
  const typing = () => [...document.querySelectorAll('.talk-list :is(textarea,input:not([type=checkbox])),.talk-box :is(textarea,input[type=password])')].some(t => t.value.trim() || t === document.activeElement) || !!(card && cardFor?.fresh); const load = async was => { const j = await call(`/v1/posts/${post}`); if (was != null && typing()) return; if (talkOwner.key && j.owner === false) talkOwner.drop(); mine = !!j.owner; canAsk = !!j.ai; all = j.comments; if (JSON.stringify(all) !== was) draw(); seen(j.views); };
  const start = async () => { const hint = box.querySelector('.hint'); try { await talkOwner.ready; await load(); again(); if (touch.matches) hint.lastChild.textContent = '문장을 길게 눌러 고르면 그 자리에 댓글을 남길 수 있어요'; box.append(form(null)); } catch { hint.lastChild.textContent = '지금은 댓글을 불러올 수 없어요'; return; }
    const m = /^#c-(\d+)$/.exec(location.hash); if (m) { const s = spots.find(x => x.ids.includes(+m[1])); if (s) { await document.fonts.ready; go(s, 'instant'); } else { const li = box.querySelector('#c-' + m[1]); li?.classList.add('is-here'); li?.scrollIntoView({ block: 'center' }); } }
    const count = () => { if (document.visibilityState === 'visible') setTimeout(() => { if (document.visibilityState === 'visible' && !box.dataset.told) { box.dataset.told = 1; call(`/v1/posts/${post}/view`, {}).then(j => seen(j.views)).catch(() => {}); } }, 3000); }; count(); document.addEventListener('visibilitychange', count); };
  start();
});
// 목록과 카드의 조회수: 한 번에 받는다. 아직 0 이면 비워 둔다
{ const api = document.documentElement.dataset.talk, at = [...document.querySelectorAll('[data-seen]')], ask = window.talkApi || (path => fetch(api + path, { signal: AbortSignal.timeout(12000) }).then(r => r.ok ? r.json() : Promise.reject())); if (at.length && (api || window.talkApi)) ask('/v1/views').then(({ views }) => { for (const e of at) { const n = views?.[e.dataset.seen]; if (!(n > 0)) continue; e.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/></svg>`; e.append(n.toLocaleString('ko')); e.title = `조회 ${n}`; e.hidden = false; } }).catch(() => {}); }
// 글 입력: 보낼 때 살펴서 틀린 칸에 .bad 의 말을 보인다. 한 번 틀린 칸은 고치는 동안 바로 살펴 맞는 순간 지운다
document.querySelectorAll('.field .bad').forEach((bad, i) => {
  const box = bad.parentElement.querySelector('input,textarea,select'); if (!box) return; let seen = !bad.hidden; bad.id ||= `field-bad-${i}`;
  const help = (box.getAttribute('aria-describedby') || '').split(' ').filter(id => id && id !== bad.id);
  const tell = wrong => { bad.hidden = !wrong; box.setAttribute('aria-invalid', wrong); box.setAttribute('aria-describedby', [...help, wrong && bad.id].filter(Boolean).join(' ')); };
  box.addEventListener('invalid', e => { e.preventDefault(); if (!document.activeElement?.closest('[aria-invalid=true]')) box.focus(); seen = true; tell(true); });
  box.addEventListener('input', () => { if (seen) tell(!box.validity.valid); });
});
