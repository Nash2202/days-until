'use strict';

const $ = id => document.getElementById(id);
const TONES = [['Blue', '#1f4fd8'], ['Red', '#b8322a'], ['Teal', '#0d6870'], ['Pink', '#a3305f'], ['Purple', '#5b3fa3'], ['Orange', '#96480a']];
const IDEAS = [['Christmas Day', '12-25'], ['New Year’s Day', '01-01'], ['Bonfire Night', '11-05']];
const DRAFT = 'days-until-draft';

let events = [];     // everything saved
let ready = false;   // true once the saved events have been read
let drawn = 0;       // the day number the list was last drawn for

const find = id => events.find(e => e.id === id);
const newId = () => crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);
const percent = n => Math.min(100, Math.max(0, Number.isFinite(n) ? n : 50));

/* ---------- saving: one record per event, on this device only ---------- */

let link = null;     // the open database

const open = () => link ??= new Promise((ok, no) => {
  const r = indexedDB.open('days-until', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('events', { keyPath: 'id' });
  r.onsuccess = () => { r.result.onclose = () => { link = null; }; ok(r.result); };
  r.onerror = () => no(r.error);
  setTimeout(no, 6000, new Error('Storage did not answer'));
});

async function store(mode, work, again = true) {
  try {
    const tx = (await open()).transaction('events', mode), request = work(tx.objectStore('events'));
    return await new Promise((ok, no) => {
      tx.oncomplete = () => ok(request?.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  } catch (problem) {
    link = null;     // iPhones can drop the connection while an app is in the background, so try once more
    if (again) return store(mode, work, false);
    throw problem;
  }
}
const readAll = () => store('readonly', s => s.getAll());
const save = (...list) => store('readwrite', s => { for (const e of list) s.put(e); });
const erase = id => store('readwrite', s => { s.delete(id); });

// Everything read back in is checked, because a backup file could contain anything
function tidy(e) {
  if (!e || !isDate(e.date)) return null;
  return {
    id: typeof e.id === 'string' && e.id ? e.id.slice(0, 60) : newId(),
    name: String(e.name ?? '').trim().slice(0, 60) || 'Untitled',
    date: e.date,
    yearly: e.yearly === true,
    photo: typeof e.photo === 'string' && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(e.photo) ? e.photo : '',
    x: percent(e.x),
    y: percent(e.y),
    tone: TONES[e.tone] ? e.tone : 0,
  };
}

/* ---------- drawing ---------- */

// A wall-calendar page with the days so far crossed off and one day ringed
function calendarPage(ring) {
  const at = new Date(ring * DAY), year = at.getUTCFullYear(), month = at.getUTCMonth() + 1, now = today();
  const first = dayNumber(year, month, 1), count = dayNumber(year, month + 1, 1) - first, lead = weekday(first);
  let days = '', pen = '';
  for (let i = 0; i < count; i++) {
    const x = 26 + (lead + i) % 7 * 45, y = 122 + Math.floor((lead + i) / 7) * 39, wobble = i * 7 % 5 - 2;
    days += `<text x="${x}" y="${y + 7}" fill="${first + i < now && first + i !== ring ? '#a3a9b8' : (lead + i) % 7 === 6 ? '#c62f27' : '#1b1f2a'}">${i + 1}</text>`;
    if (first + i < now && first + i !== ring) pen += `<path d="M${x - 12} ${y - 11 + wobble}q11 8 23 ${21 - wobble}M${x + 11} ${y - 12}q-9 10-22 ${22 + wobble}"/>`;
    if (first + i === ring) pen += `<path stroke="#e0352b" stroke-width="4" d="M${x - 9} ${y - 17}c14-8 32-1 31 16-1 17-20 24-35 17-14-7-14-26-1-34 9-5 21-3 27 2"/>`;
  }
  const loops = [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M${22 + i * 40} 12v-16q4-10 9 0v16"/>`).join('');
  return `<svg viewBox="-16 -22 360 390" aria-hidden="true"><g transform="rotate(-4 161 170)">
    <path fill="#000" opacity=".25" d="M9 13h322v346H9z"/><path fill="#c9cfdb" d="M5 7h322v346H5z"/><path fill="#e4e8ef" d="M3 4h322v346H3z"/>
    <path fill="#fff" d="M0 0h322v346H0z"/><path fill="#d8392e" d="M0 0h322v66H0z"/><path fill="#b32a21" d="M0 63h322v3H0z"/>
    <g fill="none" stroke="#5b6170" stroke-width="5" stroke-linecap="round">${loops}</g><g fill="none" stroke="#e9ecf2" stroke-width="2" stroke-linecap="round">${loops}</g>
    <text x="16" y="49" fill="#fff" font-family="Besley,Rockwell,Georgia,serif" font-weight="800" font-size="29">${MONTHS[month - 1]}</text>
    <text x="306" y="48" fill="#fff" font-size="19" text-anchor="end">${year}</text>
    <g font-size="14" fill="#5b6170" text-anchor="middle">${WEEKDAYS.map((d, i) => `<text x="${26 + i * 45}" y="91">${d[0]}</text>`).join('')}</g>
    <g font-size="20" text-anchor="middle">${days}</g>
    <g fill="none" stroke="#33428a" stroke-width="2.6" stroke-linecap="round">${pen}</g>
  </g></svg>`;
}

function paint(el, event, big) {
  if (!el.firstElementChild) el.append($('event').content.cloneNode(true));
  const q = s => el.querySelector(s), pic = q('.pic'), dated = isDate(event.date);
  const target = dated ? targetDay(event) : 0, left = dated ? target - today() : 0, n = Math.abs(left);

  el.style.setProperty('--tone', TONES[event.tone][1]);
  el.classList.toggle('big', !!big);
  el.classList.toggle('photo', !!event.photo);
  el.classList.toggle('today', dated && !left);
  el.classList.toggle('long', n > 999);
  el.classList.toggle('short', !!left && n < 100);

  q('b').textContent = !dated ? '' : left ? n.toLocaleString('en-GB') : 'Today';
  q('i').textContent = !left ? '' : (n === 1 ? 'day' : 'days') + (left < 0 ? ' ago' : big ? ' until' : '');
  q('strong').textContent = event.name || 'Your event';
  q('.date').textContent = dated ? longDate(target) : 'Pick a date';
  q('.weeks').textContent = left > 13 ? `That’s ${inWeeks(left)}` : '';

  let img = q('img');
  if (event.photo) {
    if (!img) { img = new Image(); img.alt = ''; img.draggable = false; pic.append(img); }
    if (img.shown !== event.photo) img.src = img.shown = event.photo;
    img.style.objectPosition = `${event.x}% ${event.y}%`;
  } else if (img) img.remove();

  // no photo: the big version gets a calendar page instead
  const page = big && dated && !event.photo ? `${target}/${today()}` : '';
  if (pic.dataset.page !== page) {
    pic.querySelector('svg')?.remove();
    if (page) pic.insertAdjacentHTML('beforeend', calendarPage(target));
    pic.dataset.page = page;
  }
}

const rows = new Map();   // event id -> its place in the list, reused so photos don't flicker

function place(ul, list, firstBig) {
  list.forEach((event, i) => {
    let li = rows.get(event.id);
    if (!li) {
      li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'day';
      button.onclick = () => openView(event.id);
      li.append(button);
      rows.set(event.id, li);
    }
    paint(li.firstElementChild, event, firstBig && i === 0);
    if (ul.children[i] !== li) ul.insertBefore(li, ul.children[i] ?? null);
  });
  while (ul.children.length > list.length) ul.lastElementChild.remove();
}

function draw() {
  drawn = today();
  $('now').textContent = longDate(drawn);
  if (!ready) return;
  const sorted = events.map(event => ({ event, left: daysLeft(event, drawn) }))
    .sort((a, b) => a.left - b.left || a.event.name.localeCompare(b.event.name));
  const next = sorted.filter(r => r.left >= 0).map(r => r.event), gone = sorted.filter(r => r.left < 0).map(r => r.event).reverse();

  place($('list'), next, true);
  $('list').style.setProperty('--rest', Math.max(1, next.length - 1));
  place($('old'), gone);
  $('past').hidden = !gone.length;
  $('pastn').textContent = gone.length;
  $('foot').hidden = !events.length;
  $('empty').hidden = next.length > 0;
  $('add').hidden = !next.length;
  if (!next.length) drawEmpty();
  if ($('view').open && find(shown)) paint($('full'), find(shown), true);
}

function drawEmpty() {
  const ideas = IDEAS.map(([name, day]) => ({ name, target: targetDay({ date: `2000-${day}`, yearly: true }, drawn) })).sort((a, b) => a.target - b.target);
  $('page').innerHTML = calendarPage(ideas[0].target);
  $('ideas').replaceChildren(...ideas.map(({ name, target }) => {
    const button = document.createElement('button'), label = document.createElement('span'), left = document.createElement('span');
    button.type = 'button';
    label.textContent = name;
    left.textContent = target === drawn ? 'Today' : plural(target - drawn, 'day');
    button.append(label, left);
    button.onclick = () => openEditor(blank({ name, date: toIso(target), yearly: true }), true);
    return button;
  }));
}

/* ---------- full-screen view ---------- */

let shown = '';

function openView(id) {
  shown = id;
  paint($('full'), find(id), true);
  $('view').showModal();
}
$('back').onclick = () => $('view').close();
$('change').onclick = () => { $('view').close(); openEditor(find(shown)); };

/* ---------- adding and editing ---------- */

let draft = null, fresh = false;

const blank = extra => ({ id: newId(), name: '', date: '', yearly: false, photo: '', x: 50, y: 50, tone: events.length % TONES.length, ...extra });

function openEditor(event, isNew) {
  draft = { ...event };
  fresh = !!isNew;
  $('etitle').textContent = fresh ? 'New event' : 'Edit event';
  $('ename').value = draft.name;
  $('edate').value = draft.date;
  $('yearly').checked = draft.yearly;
  $('del').hidden = fresh;
  complain('');
  preview();
  $('edit').showModal();
  $('edit').scrollTop = 0;
}

// The draft goes first: the browser's own close event comes slightly later, and the app could be gone by then
function closeEditor() {
  draft = null;
  try { localStorage.removeItem(DRAFT); } catch { /* storage is blocked */ }
  $('edit').close();
}

function preview() {
  paint($('preview'), draft, true);
  $('preview').tabIndex = draft.photo ? 0 : -1;
  $('datetext').textContent = isDate(draft.date) ? longDate(dayNumber(...draft.date.split('-').map(Number))) : 'Choose a date';
  $('datetext').classList.toggle('blank', !draft.date);
  $('phototext').textContent = draft.photo ? 'Change photo' : 'Choose a photo';
  $('nophoto').hidden = $('drag').hidden = !draft.photo;
  $('tones').hidden = !!draft.photo;
  for (const input of $('tones').querySelectorAll('input')) input.checked = +input.value === draft.tone;
}

function complain(text, field) {
  $('oops').textContent = text;
  $('oops').hidden = !text;
  if (field) $(field).focus();
}

$('tones').append(...TONES.map(([name, colour], i) => {
  const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'tone', value: i, ariaLabel: name });
  input.style.setProperty('--c', colour);
  input.onchange = () => { draft.tone = i; preview(); };
  return input;
}));

$('add').onclick = $('first').onclick = () => openEditor(blank(), true);
$('cancel').onclick = () => closeEditor();
$('edit').onclose = () => closeEditor();   // the Esc key gets here too
$('ename').oninput = () => { draft.name = $('ename').value; preview(); };
$('ename').onkeydown = ev => { if (ev.key === 'Enter' && !draft.date) { ev.preventDefault(); $('edate').focus(); } };
$('edate').oninput = () => { draft.date = $('edate').value; preview(); };
$('yearly').onchange = () => { draft.yearly = $('yearly').checked; preview(); };
$('nophoto').onclick = () => { draft.photo = ''; preview(); $('photo').focus(); };

$('photo').onchange = async () => {
  const file = $('photo').files[0], mine = draft;
  $('photo').value = '';
  if (!file) return;
  complain('');
  $('phototext').textContent = 'Loading photo';
  $('save').disabled = true;
  try {
    const photo = await shrink(file);
    if (draft === mine) Object.assign(draft, { photo, x: 50, y: 50 });
  } catch {
    if (draft === mine) complain('That photo couldn’t be opened. Try a different one, or a JPEG or PNG copy of it.');
  }
  $('save').disabled = false;
  if (draft === mine) preview();
};

// Phone photos are huge, so keep a copy big enough to fill the screen and no bigger
async function shrink(file) {
  const url = URL.createObjectURL(file), img = new Image();
  try {
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    g.fillStyle = '#fff';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
    const photo = canvas.toDataURL('image/jpeg', .82);
    if (photo.length < 100) throw new Error('Nothing was drawn');
    return photo;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Drag the picture, or use the arrow keys, to choose which part shows
const frame = $('preview');
let grip = null;

function shift(dx, dy, from = draft) {
  const img = frame.querySelector('img'), box = frame.getBoundingClientRect();
  if (!img?.naturalWidth) return;
  const scale = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight);
  const hiddenX = img.naturalWidth * scale - box.width, hiddenY = img.naturalHeight * scale - box.height;
  if (hiddenX > 1) draft.x = percent(from.x - dx / hiddenX * 100);
  if (hiddenY > 1) draft.y = percent(from.y - dy / hiddenY * 100);
  img.style.objectPosition = `${draft.x}% ${draft.y}%`;
}
frame.onpointerdown = ev => {
  if (!draft?.photo) return;
  grip = { startX: ev.clientX, startY: ev.clientY, x: draft.x, y: draft.y };
  frame.setPointerCapture(ev.pointerId);
};
frame.onpointermove = ev => { if (grip) shift(ev.clientX - grip.startX, ev.clientY - grip.startY, grip); };
frame.onpointerup = frame.onpointercancel = () => { grip = null; };
frame.onkeydown = ev => {
  const step = { ArrowUp: [0, 12], ArrowDown: [0, -12], ArrowLeft: [12, 0], ArrowRight: [-12, 0] }[ev.key];
  if (step && draft?.photo) { ev.preventDefault(); shift(...step); }
};

$('form').onsubmit = async ev => {
  ev.preventDefault();
  if ($('save').disabled) return;
  if (!draft.name.trim()) return complain('Give it a name first.', 'ename');
  if (!draft.date) return complain('Pick a date first.', 'edate');
  if (!isDate(draft.date)) return complain('Check the year in that date.', 'edate');
  const event = tidy(draft);
  $('save').disabled = true;
  try {
    await save(event);
  } catch {
    return complain('That didn’t save. Your phone may be low on space, so nothing has been changed.');
  } finally {
    $('save').disabled = false;
  }
  events = [...events.filter(e => e.id !== event.id), event];
  closeEditor();
  draw();
  if (daysLeft(event) < 0) $('past').open = true;
  rows.get(event.id).scrollIntoView({ block: 'nearest' });
  navigator.storage?.persist?.().catch(() => {});   // asks the browser not to clear this out when space is tight
};

$('del').onclick = async () => {
  const gone = find(draft.id);
  try { await erase(gone.id); } catch { return complain('That didn’t delete. Try again.'); }
  events = events.filter(e => e !== gone);
  closeEditor();
  draw();
  toast(`Deleted ${gone.name}`, async () => {
    try { await save(gone); } catch { return toast(`Couldn’t bring ${gone.name} back`); }
    events = [...events, gone];
    draw();
  });
};

let fade;
function toast(text, undo) {
  clearTimeout(fade);
  $('toasttext').textContent = text;
  $('undo').hidden = !undo;
  $('undo').onclick = () => { $('toast').hidden = true; undo(); };
  $('toast').hidden = false;
  fade = setTimeout(() => { $('toast').hidden = true; }, 9000);
}

/* ---------- backup: one file holding every event and photo ---------- */

$('backup').onclick = async () => {
  const name = `days-until-backup-${toIso(today())}.json`;
  const file = new File([JSON.stringify({ app: 'days-until', version: 1, events })], name, { type: 'application/json' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { return await navigator.share({ files: [file] }); } catch (problem) { if (problem.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};

$('restore').onchange = async () => {
  const file = $('restore').files[0];
  $('restore').value = '';
  if (!file) return;
  let found = [];
  try {
    const data = JSON.parse(await file.text());
    if (data.app === 'days-until') found = data.events.map(tidy).filter(Boolean);
  } catch { /* not a backup: found stays empty */ }
  if (!found.length) return toast('That file isn’t a Days Until backup');
  try { await save(...found); } catch { return toast('That didn’t restore. Your phone may be low on space'); }
  const back = new Set(found.map(e => e.id));
  events = [...events.filter(e => !back.has(e.id)), ...found];
  draw();
  toast(`Restored ${plural(found.length, 'event')}`);
};

/* ---------- starting up ---------- */

function resumeDraft() {
  try {
    const kept = JSON.parse(localStorage.getItem(DRAFT));
    if (kept?.draft) openEditor({ ...blank(), ...kept.draft }, kept.fresh || !find(kept.draft.id));
  } catch { /* nothing kept */ }
}

readAll().then(list => {
  events = list.map(tidy).filter(Boolean);
  ready = true;
  draw();
  resumeDraft();
}, () => {
  $('note').textContent = 'Your saved events couldn’t be opened just now. Close the app fully and open it again.';
  $('note').hidden = false;
});
draw();

// keep the count right if the app is left open past midnight, or comes back days later
setInterval(() => { if (today() !== drawn) draw(); }, 20000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { if (today() !== drawn) draw(); return; }
  // iPhones often close apps in the background, so keep anything half typed
  if (draft) try { localStorage.setItem(DRAFT, JSON.stringify({ draft, fresh })); } catch { /* too big to keep */ }
});

document.documentElement.classList.toggle('ios', CSS.supports('-webkit-touch-callout', 'none'));

// On an iPhone, Safari and the Home Screen app keep separate storage
$('install').hidden = !(navigator.standalone === false && navigator.maxTouchPoints > 1);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
