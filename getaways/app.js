/* =====================================================================
   Getaways: the Johnstons' holiday planner.
   One page per trip: day by day (like the old spreadsheet), a running
   budget, bookings with cancel-by and pay-by dates, credits and refunds,
   and lists (to do, packing for each person, to buy, remember).
   Everything is shared (households/johnston/trip_*), so Thea and Nathan
   plan together and see each other's changes as they happen.
   ===================================================================== */
import * as F from '/family.js';
import { PAST_WRITES } from './past.js';
import { OCCASIONS, WHERE, WEATHER, MODES as PMODES, WHO, CATS as PCATS, KIDS as PKIDS, buildList, nightsLabel as packNights } from './pack.js';

const $ = s => document.querySelector(s);
const esc = F.esc;
const TODAY = () => F.isoDate(new Date());

/* ---------- Dates and money ---------- */
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return F.isoDate(d); };
const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const short = s => F.DAYS[parseD(s).getDay()].slice(0, 3);
const nice = (s, yr) => { if(!s) return ''; const d = parseD(s); return short(s) + ' ' + d.getDate() + ' ' + F.MONTHS[d.getMonth()].slice(0, 3) + (yr || d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''); };
const dm = s => { const d = parseD(s); return d.getDate() + ' ' + F.MONTHS[d.getMonth()].slice(0, 3); };
const range = (a, b) => { const out = []; if(!a || !b || b < a) return out; for(let d = a; d <= b && out.length < 400; d = addDays(d, 1)) out.push(d); return out; };
const num = v => { const n = parseFloat(String(v ?? '').replace(/[$,\s]/g, '')); return isFinite(n) ? n : 0; };
const money = v => { const n = Math.round(num(v)); return (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-AU'); };
const PEOPLE = ['Thea', 'Nathan', 'Thomas', 'Isabel', 'Everyone'];
const PCOL = {Thea:'blush', Nathan:'sky', Thomas:'butter', Isabel:'lilac', Everyone:''};

/* SA government school holidays (education.sa.gov.au); independent schools can differ */
const SA_HOLS = [['2027-04-10','2027-04-25','Autumn 2027'],['2027-07-03','2027-07-18','Winter 2027'],['2027-09-25','2027-10-10','Spring 2027']];

/* Budget groups. Bookings land in a group by kind; day-by-day costs get their own line. */
const CATS = [['flights','Flights','✈️'],['stays','Stays','🏡'],['car','Car & getting around','🚗'],['activities','Activities & tickets','🎟️'],['food','Food & groceries','🧺'],
  ['insurance','Insurance','🛟'],['kids','Kids’ gear (seats, etc.)','🧸'],['spending','Spending money','👛'],['other','Other','📌']];
const catName = k => (CATS.find(c => c[0] === k) || CATS[CATS.length - 1])[1];
const KINDS = [['stay','Stay','🏡','stays'],['flight','Flight','✈️','flights'],['car','Car & transport','🚗','car'],['activity','Activity / tickets','🎟️','activities'],['other','Other','📌','other']];
const kindOf = k => KINDS.find(x => x[0] === k) || KINDS[4];
const SUGGEST = [['Travel insurance','insurance'],['Kids’ car seats','kids'],['Groceries','food'],['Eating out & treats','food'],['Petrol','car'],['Spending money','spending'],['Souvenirs','spending'],['Parking & tolls','car']];
const LISTS = [['todo','To book & do','✅'],['pack','Packing','🧳'],['buy','To buy','🛍️'],['remember','Remember','💭']];

/* ---------- State ---------- */
let user = null, me = 'Someone';
let D = {trips:[], days:{}, bookings:[], costs:[], items:[], credits:[], log:[], files:[], goals:[], goallog:[], packs:[]};
let route = {trip:null, tab:'days', list:'todo', pack:null, pwho:''};
let pendingRender = false, narrow = window.innerWidth < 821;

const tripById = id => D.trips.find(t => t.id === id);
const ofTrip = (arr, id) => arr.filter(x => x.trip === id);

/* ---------- Saving (shared collections) ---------- */
const saveErr = () => toast('Saved on this device. It will sync when you’re back online.');
const put = (c, it) => F.put(c, it).catch(saveErr);
const patch = (c, id, d) => F.patch(c, id, d).catch(saveErr);
const del = (c, id) => F.remove(c, id).catch(saveErr);
function logIt(trip, text){ put('trip_log', {id:F.uid('l'), trip, who:me, text, at:Date.now()}); }

/* ---------- Money in AUD ---------- */
const rateOf = t => num(t && t.rate) || 0;
function aud(amount, cur, t){ const a = num(amount); if(!cur || cur === 'AUD') return a; return rateOf(t) ? a * rateOf(t) : a; }
const curOpts = (t, sel) => ['AUD', ...(t.cur2 ? [t.cur2] : [])].map(c => `<option ${c === (sel || 'AUD') ? 'selected' : ''}>${c}</option>`).join('');

function budget(t){
  const rows = [];
  ofTrip(D.bookings, t.id).filter(b => b.status !== 'cancelled').forEach(b => { const total = aud(b.cost, b.cur, t); const paid = b.status === 'paid' ? total : aud(b.paid, b.cur, t);
    rows.push({cat:kindOf(b.kind)[3], name:b.name || kindOf(b.kind)[1], amount:total, paid:Math.min(paid, total || paid), src:'booking', id:b.id, priced:num(b.cost) > 0}); });
  ofTrip(D.costs, t.id).forEach(c => { const total = aud(c.amount, c.cur, t); rows.push({cat:c.cat || 'other', name:c.name, amount:total, paid:c.paid ? total : 0, src:'cost', id:c.id, priced:num(c.amount) > 0}); });
  const dayTotal = range(t.from, t.to).reduce((s, d) => s + num((D.days[t.id + '_' + d] || {}).cost), 0);
  if(dayTotal) rows.push({cat:'activities', name:'Day-by-day costs', amount:dayTotal, paid:0, src:'days', priced:true});
  const planned = rows.reduce((s, r) => s + r.amount, 0), paid = rows.reduce((s, r) => s + r.paid, 0);
  return {rows, planned, paid, toPrice:rows.filter(r => !r.priced).length};
}
function toBook(t){ return ofTrip(D.bookings, t.id).filter(b => !b.status || b.status === 'idea').length + ofTrip(D.items, t.id).filter(i => i.list === 'todo' && !i.done).length; }
function deadlines(t){
  const out = [];
  ofTrip(D.bookings, t.id).forEach(b => { if(b.cancelBy && b.status !== 'cancelled') out.push({date:b.cancelBy, text:`Free cancellation ends: ${b.name || kindOf(b.kind)[1]}`, b});
    if(b.payBy && b.status !== 'paid') out.push({date:b.payBy, text:`Pay ${b.payNote || 'the rest'}: ${b.name || kindOf(b.kind)[1]}`, b}); });
  ofTrip(D.items, t.id).forEach(i => { if(i.list === 'todo' && i.due && !i.done) out.push({date:i.due, text:i.text}); });
  ofTrip(D.credits, t.id).forEach(c => { if(c.validUntil && num(c.credit) > num(c.used)) out.push({date:c.validUntil, text:`Use credit by: ${c.what}`}); });
  return out.sort((a, b) => a.date < b.date ? -1 : 1);
}

/* ---------- Routing: #trip/<id>/<tab> ---------- */
function readHash(){ const p = location.hash.replace(/^#\/?/, '').split('/'); route.trip = p[0] === 'trip' ? p[1] : null; route.tab = p[2] || 'days'; route.pack = p[0] === 'pack' ? (p[1] || '') : null; }
function go(trip, tab){ location.hash = trip ? `trip/${trip}/${tab || 'days'}` : ''; }
window.addEventListener('hashchange', () => { readHash(); render(); window.scrollTo(0, 0); });

/* ---------- Render ---------- */
function render(){
  if(!user) return;
  // Keep whatever box is being typed in (and its text) when the page redraws, e.g. when the other person saves something
  const ae = document.activeElement, keep = ae && ae.id && ae.closest && ae.closest('#app') && ae.matches('input,textarea,select') ? {id:ae.id, v:ae.value, s:ae.selectionStart, e:ae.selectionEnd} : null;
  pendingRender = false;
  $('#who').innerHTML = `<span>${F.DEMO ? 'Demo · nothing is saved' : 'Saves as you type'}</span><span><span class="av" title="Thea">T</span><span class="av" title="Nathan">N</span></span>`;
  const t = route.trip && tripById(route.trip);
  $('#app').innerHTML = t ? tripView(t) : route.pack != null ? (route.pack ? packView(D.packs.find(x => x.id === route.pack)) : packHome()) : (route.trip && !loaded ? '<p class="empty">Loading…</p>' : home());
  $('#foot').innerHTML = `${F.DEMO ? 'Demo' : esc(user.email)} · ${F.stylePicker()} · <button class="link" type="button" id="out">Sign out</button>`;
  document.title = t ? `${t.name} · Getaways` : route.pack != null ? 'Packing lists · Getaways' : 'Getaways';
  if(keep){ const el = document.getElementById(keep.id); if(el){ if(el.tagName !== 'SELECT') el.value = keep.v; el.focus({preventScroll:true}); try{ if(keep.s != null) el.setSelectionRange(keep.s, keep.e); }catch(e){} } }
}
window.addEventListener('resize', () => { const n = window.innerWidth < 821; if(n !== narrow){ narrow = n; render(); } });

const STICKERS = ['<path d="M2 36 17 10l8 12 6-8 15 22Z" fill="#FAF5EE"/><circle cx="38" cy="8" r="4" fill="#F6E39A"/>',
  '<path d="M4 26 40 10l-9 24-8-10Z" fill="#FAF5EE"/><path d="m23 24-3 10"/>',
  '<path d="M4 32c6 0 6-5 12-5s6 5 12 5 6-5 12-5" /><circle cx="24" cy="12" r="7" fill="#F6E39A"/>'];
const sticker = (i, bg) => `<span class="stk" style="background:var(--${bg})" aria-hidden="true"><svg width="46" height="40" viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">${STICKERS[i % STICKERS.length]}</svg></span>`;
const TRIP_BG = ['sky','butter','blush','lilac','peri'];

function home(){
  const up = D.trips.filter(t => !t.to || t.to >= TODAY()).sort((a, b) => (a.from || '9') < (b.from || '9') ? -1 : 1);
  const past = D.trips.filter(t => t.to && t.to < TODAY()).sort((a, b) => a.from < b.from ? 1 : -1);
  const card = (t, i) => { const bud = budget(t), n = range(t.from, t.to).length, until = t.from ? daysBetween(TODAY(), t.from) : null, bg = t.colour || TRIP_BG[i % TRIP_BG.length];
    const when = until == null ? 'Dates to pick' : t.to && t.to < TODAY() ? `Past trip · ${parseD(t.from).getFullYear()}` : until > 60 ? `${Math.round(until / 30.4)} months to go` : until > 1 ? `${until} days to go` : until >= 0 ? 'Almost time!' : 'Happening now';
    return `<a class="trip" href="#trip/${esc(t.id)}/days" style="background:var(--${bg})">${sticker(i, 'olive')}
      <p class="mono">${esc(when)}</p><h2>${esc(t.name)}</h2>
      <p style="margin:0;font-weight:500">${t.from ? `${nice(t.from, 1)} – ${nice(t.to, 1)} · ${n} days` : 'No dates yet'}</p>
      ${(t.places||[]).length ? `<div class="chips" style="margin:10px 0">${(stayPlaces(t).length ? stayPlaces(t) : t.places).map(p => `<span class="chip">${esc(p)}</span>`).join('')}</div>` : '<div style="height:10px"></div>'}
      <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700"><span>${money(bud.planned)} planned</span><span>${money(bud.paid)} paid</span></div>
      <div class="bar" style="margin-top:6px"><i style="width:${bud.planned ? Math.min(100, bud.paid / bud.planned * 100) : 0}%"></i></div>
      <p style="margin:8px 0 0;font-size:13px">${t.to && t.to < TODAY() ? `${n} days of plans to look back on` : `${toBook(t)} to book or do${bud.toPrice ? ` · ${bud.toPrice} costs to price` : ''}`}</p></a>`; };
  return `<p class="mono">Thea &amp; Nathan · planning together</p><h1 class="big" style="color:var(--hot);margin-bottom:4px">Our getaways</h1>
    <p class="note" style="margin-top:0">Every trip, day by day, with the budget, bookings and lists in one place.</p>
    ${up.length ? `<div class="trips">${up.map(card).join('')}</div>` : '<div class="card butter"><b>No upcoming getaways yet.</b><p class="note" style="margin:4px 0 0">Tap below to plan your first one: pick the dates and Getaways makes a row for every day.</p></div>'}
    <div class="hbtns"><button class="btn dash" type="button" id="newTrip">+ Plan a new getaway</button><a class="btn soft" href="#pack">🧳 Packing lists<span class="s" style="font-weight:500">· beach days to big trips</span></a></div>
    ${past.length ? `<h2 class="mono" style="margin:28px 0 10px">Past trips</h2><div class="trips">${past.map((t, i) => card(t, i + up.length)).join('')}</div>` : ''}`;
}

/* ---------- One trip ---------- */
function tripView(t){
  const n = range(t.from, t.to).length, until = t.from ? daysBetween(TODAY(), t.from) : null;
  const tab = route.tab;
  const tabs = [['days','Day by day','🗓️'],['budget','Budget','💰'],['bookings','Bookings','🏡'],['lists','Lists','✅'],['files','Files','📎']];
  let body = tab === 'budget' ? budgetTab(t) : tab === 'bookings' ? bookingsTab(t) : tab === 'lists' ? listsTab(t) : tab === 'files' ? filesTab(t) : daysTab(t);
  return `<div class="thead"><div><p class="mono"><a href="#" style="text-decoration:none">‹ All getaways</a>${until != null && until > 0 ? ` · ${until > 60 ? Math.round(until / 30.4) + ' months' : until + ' days'} to go` : ''}</p>
      <h1 class="big">${esc(t.name)}</h1>${t.note ? `<p class="note" style="margin:4px 0 0;max-width:60ch">${esc(t.note)}</p>` : ''}${t.by === 'Spreadsheet' ? '<p class="note" style="margin:2px 0 0">📄 Brought in from the old spreadsheet.</p>' : ''}</div>
    <div class="dates">
      <div><span class="l" style="margin-top:0">From</span><button class="dbtn" type="button" data-dates="${esc(t.id)}">${t.from ? nice(t.from, 1) : 'Pick dates'} <span aria-hidden="true">▾</span></button></div>
      <div><span class="l" style="margin-top:0">To</span><button class="dbtn" type="button" data-dates="${esc(t.id)}">${t.to ? nice(t.to, 1) : 'Pick dates'} <span aria-hidden="true">▾</span></button></div>
      ${n ? `<span class="dbtn" style="background:var(--butter)">${n} days · ${n - 1} nights</span>` : ''}
      <button class="dbtn" type="button" data-tset="${esc(t.id)}" aria-label="Trip settings">⚙️</button>
    </div></div>
    <div class="tabs" role="tablist" aria-label="Trip sections">${tabs.map(([k, l, e]) => `<button type="button" role="tab" aria-selected="${tab === k}" data-tab="${k}"><span class="e" aria-hidden="true">${e}</span>${l}</button>`).join('')}</div>
    <div class="split"><section>${body}</section><aside>${sideBar(t)}</aside></div>`;
}

function sideBar(t){
  const bud = budget(t), dl = deadlines(t).filter(x => x.date >= addDays(TODAY(), -1)).slice(0, 5), log = ofTrip(D.log, t.id).sort((a, b) => b.at - a.at).slice(0, 6);
  const jar = D.goals.find(g => /holiday/i.test(g.name || '')), jarBal = jar ? num(jar.start) + D.goallog.filter(x => x.goal === jar.id).reduce((s, x) => s + num(x.amt), 0) : null;
  return `<div class="card butter"><p class="mono">Running budget</p><p class="money">${money(bud.planned)}</p>
      <p style="margin:0 0 8px;font-size:13px">planned · ${money(bud.paid)} paid${bud.toPrice && !(t.to && t.to < TODAY()) ? ` · ${bud.toPrice} to price` : ''}</p>
      ${jar ? `<p style="margin:0;font-size:13px">🫙 Holiday jar in Our Budget: <b>${money(jarBal)}</b></p>` : ''}
      <button class="link" type="button" data-tab="budget">See the budget ›</button></div>
    ${dl.length ? `<div class="card"><p class="mono" style="margin-bottom:6px">Coming up</p>${dl.map(x => `<div class="row"><span class="tag ${daysBetween(TODAY(), x.date) <= 14 ? 'warn' : 'mid'}">${dm(x.date)}</span><span class="grow" style="font-size:13.5px">${esc(x.text)}</span></div>`).join('')}</div>` : ''}
    <div class="card dashed"><p class="mono" style="margin-bottom:8px">Ideas to fit in</p>${ideasHTML(t)}</div>
    ${log.length ? `<div class="card sky log"><p class="mono" style="margin-bottom:6px">Who changed what</p>${log.map(l => `<p><b>${esc(l.who)}</b> ${esc(l.text)} <span class="s" style="display:inline">· ${ago(l.at)}</span></p>`).join('')}</div>` : ''}`;
}
const ago = at => { const m = Math.round((Date.now() - at) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };

function ideasHTML(t){
  const ideas = ofTrip(D.items, t.id).filter(i => i.list === 'ideas'), days = range(t.from, t.to);
  return `${ideas.length ? ideas.map(i => `<div class="row"><span class="grow"><b style="font-size:14px">${esc(i.text)}</b></span>
      ${days.length ? `<label class="sr" for="iday-${esc(i.id)}">Add ${esc(i.text)} to a day</label><select class="f" id="iday-${esc(i.id)}" data-ideaday="${esc(i.id)}" style="width:auto;min-height:36px;padding:4px 8px;font-size:13px"><option value="">Add to a day…</option>${days.map(d => `<option value="${d}">${nice(d)}</option>`).join('')}</select>` : ''}
      <button class="x" type="button" data-del="trip_items|${esc(i.id)}" aria-label="Remove idea ${esc(i.text)}" style="width:36px;height:36px;font-size:16px">×</button></div>`).join('') : '<p class="note" style="margin:0 0 6px">Places and things you might do. Add them to a day when you decide.</p>'}
    <form class="addrow" data-add="ideas"><label class="sr" for="newIdea">New idea</label><input class="f" id="newIdea" name="text" placeholder="e.g. Hot pools" autocomplete="off"><button class="btn sm" type="submit">Add</button></form>`;
}

/* ---------- Day by day ---------- */
function staysOn(t, d){ return ofTrip(D.bookings, t.id).filter(b => b.kind === 'stay' && b.from && b.to && b.from <= d && d < b.to); }
function checkOut(t, d){ return ofTrip(D.bookings, t.id).filter(b => b.kind === 'stay' && b.to === d); }
function stayCell(t, d){
  const s = staysOn(t, d), out = checkOut(t, d).filter(b => !s.includes(b));
  const one = b => { const first = b.from === d, nights = daysBetween(b.from, b.to);
    return `<div>${b.link ? `<a href="${esc(b.link)}" target="_blank" rel="noopener">${esc(b.name || 'Stay')} ↗</a>` : `<button class="link" type="button" data-book="${esc(b.id)}" style="padding:0">${esc(b.name || 'Stay')}</button>`}
      <span class="s">${first ? `Check in · ${nights} night${nights === 1 ? '' : 's'}${num(b.cost) ? ' · ' + money(aud(b.cost, b.cur, t)) : ''}` : 'continued'}</span></div>`; };
  return `${s.map(one).join('')}${out.map(b => `<span class="s">Check out: ${esc(b.name || 'stay')}</span>`).join('')}${!s.length ? `<button class="link" type="button" data-newbook="stay|${d}" style="font-size:12.5px;padding:2px 0">+ stay</button>` : ''}`;
}
/* ---------- Where we'll be: a place, or "from → to" on travel days ----------
   Older entries saved as "A → B" in one box are read the same way. */
function whereOf(r){
  if(r.whereTo != null && r.whereTo !== '') return {from:(r.where || '').trim(), to:r.whereTo.trim()};
  const w = String(r.where || ''), i = w.lastIndexOf('→');
  return i >= 0 ? {from:w.slice(0, i).trim(), to:w.slice(i + 1).trim()} : {from:w.trim(), to:''};
}
const whereText = r => { const w = whereOf(r); return w.to ? `${w.from} → ${w.to}` : w.from; };
// Where you'll be at the start of a day: the stay you wake up in, else where the day before ended
function startPlace(t, d){
  // Look back day by day (up to the trip's start) for last night's stay or where a day ended
  for(let k = 1, x = addDays(d, -1); k <= 60 && (!t.from || x >= t.from); k++, x = addDays(x, -1)){
    const stay = staysOn(t, x)[0]; if(stay && stay.place) return stay.place;
    const r = D.days[t.id + '_' + x]; if(r){ const w = whereOf(r); if(w.to || w.from) return w.to || w.from; }
  }
  return '';
}
let travelOpen = new Set();
function whereCell(t, d){
  const r = D.days[t.id + '_' + d] || {}, w = whereOf(r), stay = staysOn(t, d)[0], start = startPlace(t, d);
  const nextStay = stay && stay.from === d && stay.place && stay.place !== start ? stay.place : '';
  const moving = w.to || travelOpen.has(d), list = `places-${esc(t.id)}`;
  const phFrom = start || (stay && stay.place) || '', phTo = nextStay || 'to…';
  return `<div class="wh${moving ? ' mv' : ''}"><label class="sr" for="c-${d}-where">Where we’ll be${moving ? ' (from)' : ''}, ${nice(d)}</label><input class="c" id="c-${d}-where" list="${list}" data-day="${d}" data-f="where" value="${esc(w.from)}" placeholder="${esc(phFrom)}" autocomplete="off">
    ${moving ? `<span class="to"><span class="arr" aria-hidden="true">→</span><label class="sr" for="c-${d}-whereTo">Travelling to, ${nice(d)}</label><input class="c" id="c-${d}-whereTo" list="${list}" data-day="${d}" data-f="whereTo" value="${esc(w.to)}" placeholder="${esc(phTo)}" autocomplete="off"></span>`
      : `<button class="link mvbtn" type="button" data-travel="${d}" title="Travelling somewhere this day?">→ travel day</button>`}${(l => l ? `<span class="nights">${esc(l.place)}: ${nightsLabel(l.nights)}</span>` : '')(legFor(t, d))}</div>`;
}
// Bookings on a day (flights, car, activities…) show where they belong in the plan
function bookingChips(t, d, kinds){
  return ofTrip(D.bookings, t.id).filter(b => kinds.includes(b.kind) && b.from === d && b.status !== 'cancelled')
    .map(b => `<button class="chip bk" type="button" data-book="${esc(b.id)}">${kindOf(b.kind)[2]} ${esc(b.name || kindOf(b.kind)[1])}${b.time ? ' · ' + esc(b.time) : ''}</button>`).join('');
}

/* ---------- Nights in each place, and the drives between them ----------
   Walks the days: a travel day ("A → B") moves you to B that night. Each place's nights are counted
   until the next travel day. The last day of the trip has no night. */
function legs(t){
  const days = range(t.from, t.to), out = []; let cur = '';
  days.forEach((d, i) => {
    const w = whereOf(D.days[t.id + '_' + d] || {}), stay = staysOn(t, d)[0];
    if(!cur) cur = w.from || (stay && stay.place) || '';
    if(w.to){ cur = w.to; }
    else if(w.from && w.from !== cur) cur = w.from;
    else if(!w.from && stay && stay.place && stay.place !== cur) cur = stay.place;
    if(i === days.length - 1) return;                    // no night on the last day
    const last = out[out.length - 1];
    if(last && last.place === cur) last.nights++; else out.push({place:cur || 'Somewhere', from:d, nights:1});
  });
  return out;
}
// The places you're actually staying (from the route), not every place you've typed while trying options
const stayPlaces = t => [...new Set(legs(t).map(l => l.place).filter(p => p && p !== 'Somewhere'))];
const nightsLabel = n => `${n} night${n === 1 ? '' : 's'}`;
function legFor(t, d){ return legs(t).find(l => l.from === d); }
const driveMins = v => { const s = String(v || ''); let m = 0; const h = s.match(/(\d+(?:\.\d+)?)\s*h/i), mm = s.match(/(\d+)\s*m/i), c = s.match(/^(\d+):(\d{2})$/);
  if(c) return +c[1] * 60 + +c[2]; if(h) m += parseFloat(h[1]) * 60; if(mm) m += +mm[1]; if(!h && !mm && num(s)) m = num(s) * 60; return Math.round(m); };
const fmtMins = m => m ? (Math.floor(m / 60) ? Math.floor(m / 60) + ' h' : '') + (m % 60 ? ' ' + (m % 60) + ' min' : '') : '';
/* How you get there on a travel day. Only driving days count towards the km and drive time.
   If nobody has picked, a flight booked that day means flying; otherwise it's a drive. */
const MODES = [['drive','🚗','Drive'],['fly','✈️','Fly'],['other','⛴️','Other']];
function modeOf(t, d){
  const r = D.days[t.id + '_' + d] || {}; if(r.mode) return r.mode;
  return ofTrip(D.bookings, t.id).some(b => b.kind === 'flight' && b.from === d && b.status !== 'cancelled') ? 'fly' : 'drive';
}
function routeCard(t){
  const ls = legs(t); if(!ls.length || !ls.some(l => l.place !== 'Somewhere')) return '';
  const days = range(t.from, t.to).filter(d => whereOf(D.days[t.id + '_' + d] || {}).to);
  const drives = days.filter(d => modeOf(t, d) === 'drive').map(d => D.days[t.id + '_' + d]), other = days.length - drives.length;
  const km = drives.reduce((s, r) => s + num(r.km), 0), mins = drives.reduce((s, r) => s + driveMins(r.drive), 0);
  const flights = days.filter(d => modeOf(t, d) === 'fly').length;
  return `<div class="card" style="padding:10px 14px"><p class="mono" style="margin-bottom:6px">The route</p><div class="chips" style="align-items:center">${ls.map((l, i) => `${i ? '<span aria-hidden="true" style="color:var(--hot);font-weight:700">→</span>' : ''}<span class="chip" style="background:var(--${TRIP_BG[i % TRIP_BG.length]})">${esc(l.place)} · ${nightsLabel(l.nights)}</span>`).join('')}</div>
    ${km || mins || other ? `<p class="note" style="margin:8px 0 0">${km || mins ? `🚗 ${km ? Math.round(km).toLocaleString('en-AU') + ' km' : ''}${km && mins ? ' · ' : ''}${mins ? 'about ' + fmtMins(mins) + ' of driving' : ''} across ${drives.length} driving day${drives.length === 1 ? '' : 's'}` : ''}${other ? `${km || mins ? ' · ' : ''}${flights ? `✈️ ${flights} flying day${flights === 1 ? '' : 's'}` : ''}${flights && other - flights ? ' and ' : ''}${other - flights ? `${other - flights} other travel day${other - flights === 1 ? '' : 's'}` : ''} not counted` : ''}</p>` : ''}</div>`;
}
// On a travel day: drive, fly or other. Driving days get distance and drive time (type them, or tap Estimate).
function driveRow(t, d){
  const r = D.days[t.id + '_' + d] || {}; if(!whereOf(r).to) return '';
  const m = modeOf(t, d);
  const pick = `<span class="modes" role="group" aria-label="How you’re travelling, ${nice(d)}">${MODES.map(([k, e, l]) => `<button type="button" class="md" data-mode="${d}|${k}" aria-pressed="${m === k}" title="${l}" aria-label="${l}">${e}</button>`).join('')}</span>`;
  if(m !== 'drive') return `<div class="dist off">${pick}<span style="font-size:11.5px">${m === 'fly' ? 'Flying' : 'Other'}: not in the km</span></div>`;
  return `<div class="dist">${pick}<label class="sr" for="c-${d}-km">Distance in km, ${nice(d)}</label><input class="c n" id="c-${d}-km" inputmode="decimal" data-day="${d}" data-f="km" value="${esc(r.km || '')}" placeholder="km"><span>km</span>
    <label class="sr" for="c-${d}-drive">Drive time, ${nice(d)}</label><input class="c" id="c-${d}-drive" data-day="${d}" data-f="drive" value="${esc(r.drive || '')}" placeholder="drive time">
    <button class="link" type="button" data-estimate="${d}" style="font-size:12px">Estimate</button></div>`;
}
async function estimateDrive(t, d){
  const r = D.days[t.id + '_' + d] || {}, w = whereOf(r), from = w.from || startPlace(t, d), to = w.to;
  if(!from || !to) return toast('Add where you’re going from and to first');
  toast('Working out the drive…');
  try{
    const geo = async (q, cc) => { const u = `https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&q=${encodeURIComponent(q)}${cc ? '&countrycodes=' + cc : ''}`;
      const j = await (await fetch(u, {headers:{'Accept-Language':'en-AU'}})).json(); return j && j[0]; };
    const a = await geo(from); if(!a) return toast(`Couldn’t find ${from} on the map`);
    const cc = a.address && a.address.country_code, b = await geo(to, cc) || await geo(to); if(!b) return toast(`Couldn’t find ${to} on the map`);
    const j = await (await fetch(`https://router.project-osrm.org/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=false`)).json();
    const rt = j && j.routes && j.routes[0]; if(!rt) return toast('No driving route found (is there a ferry or flight in between?)');
    const km = String(Math.round(rt.distance / 1000)), drive = fmtMins(Math.round(rt.duration / 60 / 5) * 5).trim();
    const id = t.id + '_' + d; D.days[id] = {...(D.days[id] || {}), id, trip:t.id, date:d, km, drive}; put('trip_days', D.days[id]);
    logIt(t.id, `estimated the drive on ${nice(d)}: ${km} km, about ${drive}`); toast(`${from} → ${to}: about ${km} km, ${drive} (without stops)`);
  }catch(e){ toast('Couldn’t work out the drive just now. Type it in instead.'); }
}

const FIELDS = [['where','Where we’ll be'],['travel','Travel'],['doing','What we’re doing'],['food','Food'],['cost','Cost (AUD)'],['notes','Notes']];
function cell(t, d, f, v, ph){
  const id = `c-${d}-${f}`, lab = `<label class="sr" for="${id}">${FIELDS.find(x => x[0] === f)[1]}, ${nice(d)}</label>`;
  if(f === 'cost') return lab + `<input class="c n" id="${id}" inputmode="decimal" data-day="${d}" data-f="cost" value="${v ? esc(v) : ''}" placeholder="–">`;
  if(f === 'where' && (String(v || '').length > 14 || /→/.test(v || ''))) return lab + `<textarea class="c" id="${id}" rows="1" data-day="${d}" data-f="where" placeholder="${esc(ph || '')}">${esc(v || '')}</textarea>`;
  if(f === 'where') return lab + `<input class="c" id="${id}" list=""places-${esc(t.id)}" data-day="${d}" data-f="where" value="${esc(v || '')}" placeholder="${esc(ph || '')}" autocomplete="off">`;
  return lab + `<textarea class="c" id="${id}" rows="1" data-day="${d}" data-f="${f}" placeholder="${esc(ph || '')}">${esc(v || '')}</textarea>`;
}
function daysTab(t){
  const days = range(t.from, t.to);
  if(!days.length) return `<div class="card butter"><b>Pick your dates first.</b><p class="note">Tap From or To above. You’ll get a row for every day, ready for where you’ll be, travel, stays and plans.</p><button class="btn" type="button" data-dates="${esc(t.id)}">Pick dates</button></div>`;
  const places = [...new Set([...(t.places || []), ...ofTrip(D.bookings, t.id).map(b => b.place), ...days.flatMap(d => { const w = whereOf(D.days[t.id + '_' + d] || {}); return [w.from, w.to]; })].filter(x => x && !/→/.test(x)))];
  const dl = `<datalist id="places-${esc(t.id)}">${places.map(p => `<option value="${esc(p)}">`).join('')}</datalist>`;
  const aside = Object.values(D.days).filter(x => x.trip === t.id && (x.date < t.from || x.date > t.to) && ['where','whereTo','travel','doing','food','cost','notes'].some(f => x[f]));
  const total = days.reduce((s, d) => s + num((D.days[t.id + '_' + d] || {}).cost), 0);
  const setAside = aside.length ? `<div class="card lilac" style="margin-top:14px"><p class="mono" style="margin-bottom:6px">Set aside: outside your dates (${aside.length})</p>
      <p class="note" style="margin-top:0">Plans from days you took off. They come back if the dates cover them again.</p>
      ${aside.sort((a, b) => a.date < b.date ? -1 : 1).map(x => `<div class="row"><span class="grow"><b>${nice(x.date, 1)}</b><span class="s">${esc([whereText(x), x.travel, x.doing, x.notes].filter(Boolean).join(' · '))}</span></span><button class="btn soft sm" type="button" data-del="trip_days|${esc(x.id)}">Delete</button></div>`).join('')}</div>` : '';
  if(narrow){
    return dl + routeCard(t) + days.map((d, i) => { const r = D.days[t.id + '_' + d] || {}, stay = staysOn(t, d)[0];
      return `<div class="dcard${whereOf(r).to ? ' mvday' : ''}"><header><b class="mono" style="font-size:12px">${nice(d)}</b><span style="font-size:13px">Day ${i + 1} <button class="mvday-btn" type="button" data-moveday="${d}" aria-label="Move days from ${nice(d)}">⇅ move</button></span></header><div class="b">
        <label>Where we’ll be</label>${whereCell(t, d)}
        <label for="c-${d}-travel">Travel</label>${bookingChips(t, d, ['flight','car'])}${cell(t, d, 'travel', r.travel, 'Flights, drives, times').replace(/<label[^>]*>.*?<\/label>/, '')}${driveRow(t, d)}
        <label>Stay</label><div style="padding:2px 6px;font-size:14px">${stayCell(t, d)}</div>
        <label for="c-${d}-doing">What we’re doing</label>${bookingChips(t, d, ['activity','other'])}${cell(t, d, 'doing', r.doing, '').replace(/<label[^>]*>.*?<\/label>/, '')}
        <label for="c-${d}-food">Food</label>${cell(t, d, 'food', r.food, '').replace(/<label[^>]*>.*?<\/label>/, '')}
        <label for="c-${d}-cost">Cost (AUD)</label>${cell(t, d, 'cost', r.cost).replace(/<label[^>]*>.*?<\/label>/, '')}
        <label for="c-${d}-notes">Notes</label>${cell(t, d, 'notes', r.notes, '').replace(/<label[^>]*>.*?<\/label>/, '')}
      </div></div>`; }).join('') + `<p class="note">Day-by-day costs: <b>${money(total)}</b>. They’re added to the budget.</p>` + setAside;
  }
  return dl + routeCard(t) + `<div class="tw"><table class="days"><thead><tr><th scope="col" style="width:8%">DATE</th><th scope="col" style="width:4%">DAY</th><th scope="col" style="width:16%">WHERE WE’LL BE</th><th scope="col" style="width:12%">TRAVEL</th><th scope="col" style="width:13%">STAY</th><th scope="col" style="width:17%">WHAT WE’RE DOING</th><th scope="col" style="width:11%">FOOD</th><th scope="col" style="width:6%;text-align:right">COST</th><th scope="col" style="width:13%">NOTES</th></tr></thead><tbody>
    ${days.map((d, i) => { const r = D.days[t.id + '_' + d] || {}, stay = staysOn(t, d)[0], wk = i && parseD(d).getDay() === 1;
      return `<tr class="${wk ? 'wk' : ''}${whereOf(r).to ? ' mvday' : ''}"><td class="dd">${dm(d)}${clipFor(t, 'd:' + d)}<br><button class="mvday-btn" type="button" data-moveday="${d}" title="Add, remove or move days" aria-label="Move days from ${nice(d)}">⇅ move</button></td><td class="dw">${short(d)}</td><td>${whereCell(t, d)}</td><td>${bookingChips(t, d, ['flight','car'])}${cell(t, d, 'travel', r.travel)}${driveRow(t, d)}</td><td class="stay">${stayCell(t, d)}</td>
        <td>${bookingChips(t, d, ['activity','other'])}${cell(t, d, 'doing', r.doing)}</td><td>${cell(t, d, 'food', r.food)}</td><td>${cell(t, d, 'cost', r.cost)}</td><td>${cell(t, d, 'notes', r.notes)}</td></tr>`; }).join('')}
    </tbody><tfoot><tr><td>Total</td><td><br></td><td>${(n => n + (n === 1 ? ' place' : ' places'))(stayPlaces(t).length)}</td><td><br></td><td>${(n => n + (n === 1 ? ' stay' : ' stays'))(ofTrip(D.bookings, t.id).filter(b => b.kind === 'stay').length)}</td><td><br></td><td><br></td><td class="r num">${money(total)}</td><td style="font-weight:500;font-size:13px">Budget: ${money(budget(t).planned)}</td></tr></tfoot></table></div>
    <p class="note">Click any box to type. Tap “→ travel day” to say you’re going from one place to another; the next day starts where you ended up. Bookings show on their days: stays on every night, flights and the car under Travel, activities under What we’re doing.</p>${setAside}`;
}

/* ---------- Budget ---------- */
function budgetTab(t){
  const bud = budget(t), byCat = CATS.map(([k, l, e]) => ({k, l, e, rows:bud.rows.filter(r => r.cat === k)})).filter(c => c.rows.length);
  const costs = ofTrip(D.costs, t.id).sort((a, b) => (a.at || 0) - (b.at || 0));
  const have = new Set(costs.map(c => c.name));
  return `<div class="card butter"><p class="mono">Planned so far</p><p class="money" style="font-size:40px">${money(bud.planned)}</p>
      <p style="margin:0 0 10px">${money(bud.paid)} paid · ${money(bud.planned - bud.paid)} still to pay${bud.toPrice ? ` · <b>${bud.toPrice} to price</b>` : ''} · in AUD${t.cur2 ? ` (1 ${esc(t.cur2)} = $${rateOf(t) ? rateOf(t).toFixed(3) : '?'} AUD)` : ''}</p>
      <div class="bar"><i style="width:${bud.planned ? Math.min(100, bud.paid / bud.planned * 100) : 0}%"></i></div></div>
    ${byCat.length ? `<div class="card">${byCat.map(c => { const tot = c.rows.reduce((s, r) => s + r.amount, 0), pd = c.rows.reduce((s, r) => s + r.paid, 0);
        return `<div class="row"><span aria-hidden="true">${c.e}</span><span class="grow"><b>${esc(c.l)}</b><span class="s">${c.rows.map(r => esc(r.name)).join(', ')}</span></span><span class="r"><b class="num">${money(tot)}</b><span class="s">${money(pd)} paid</span></span></div>`; }).join('')}</div>` : ''}
    <h2 class="mono" style="margin:20px 0 8px">Other costs</h2>
    <p class="note" style="margin-top:0">Things that aren’t bookings: insurance, groceries, spending money and so on. Bookings and day-by-day costs are added automatically.</p>
    <div class="card" style="padding:4px 12px">${costs.length ? costs.map(c => `<div class="row" style="flex-wrap:wrap">
        <label class="sr" for="cn-${esc(c.id)}">Cost name</label><input class="c" id="cn-${esc(c.id)}" data-cost="${esc(c.id)}" data-f="name" value="${esc(c.name)}" style="flex:2 1 180px;font-weight:700">
        <label class="sr" for="cc-${esc(c.id)}">Group</label><select class="c" id="cc-${esc(c.id)}" data-cost="${esc(c.id)}" data-f="cat" style="flex:1 1 140px">${CATS.map(([k, l]) => `<option value="${k}" ${k === c.cat ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
        <label class="sr" for="ca-${esc(c.id)}">Amount</label><input class="c n" id="ca-${esc(c.id)}" inputmode="decimal" data-cost="${esc(c.id)}" data-f="amount" value="${num(c.amount) ? esc(c.amount) : ''}" placeholder="to price" style="flex:0 1 100px">
        ${t.cur2 ? `<label class="sr" for="cu-${esc(c.id)}">Currency</label><select class="c" id="cu-${esc(c.id)}" data-cost="${esc(c.id)}" data-f="cur" style="flex:0 0 80px">${curOpts(t, c.cur)}</select>` : ''}
        <label style="display:flex;gap:6px;align-items:center;font-size:13px;font-weight:700"><input type="checkbox" class="chk" data-costpaid="${esc(c.id)}" ${c.paid ? 'checked' : ''}> Paid</label>
        <button class="x" type="button" data-del="trip_costs|${esc(c.id)}" aria-label="Remove ${esc(c.name)}" style="width:36px;height:36px;font-size:16px">×</button></div>`).join('') : '<p class="empty">No other costs yet.</p>'}
      <form class="addrow" data-addcost="1" style="padding:8px 0"><label class="sr" for="newCost">New cost</label><input class="f" id="newCost" name="text" placeholder="Add a cost, e.g. Travel insurance" autocomplete="off"><button class="btn sm" type="submit">Add</button></form></div>
    ${SUGGEST.filter(([n]) => !have.has(n)).length ? `<p class="mono" style="margin:4px 0 8px">Quick add</p><div class="chips">${SUGGEST.filter(([n]) => !have.has(n)).map(([n, c]) => `<button class="chip" type="button" data-suggest="${esc(n)}|${c}">+ ${esc(n)}</button>`).join('')}</div>` : ''}`;
}

/* ---------- Bookings ---------- */
function bookingsTab(t){
  const bs = ofTrip(D.bookings, t.id), cr = ofTrip(D.credits, t.id);
  const status = b => b.status === 'paid' ? '<span class="tag ok">Paid</span>' : b.status === 'booked' ? `<span class="tag mid">Booked${num(b.paid) ? ' · ' + money(aud(b.paid, b.cur, t)) + ' paid' : ''}</span>` : b.status === 'cancelled' ? '<span class="tag">Cancelled</span>' : '<span class="tag">Not booked</span>';
  const card = b => { const k = kindOf(b.kind), dates = b.kind === 'stay' && b.from && b.to ? `${nice(b.from)} – ${nice(b.to)} · ${daysBetween(b.from, b.to)} nights` : b.from ? nice(b.from) + (b.time ? ' · ' + b.time : '') : '';
    return `<div class="card" style="display:flex;gap:12px;align-items:flex-start"><span class="av" style="width:44px;height:44px;border-radius:14px;background:var(--${{stay:'blush',flight:'sky',car:'butter',activity:'olive'}[b.kind] || 'lilac'});flex:none" aria-hidden="true">${k[2]}</span>
      <div class="grow"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b style="font-size:15px">${esc(b.name || k[1])}</b><b class="num">${num(b.cost) ? money(aud(b.cost, b.cur, t)) + (b.cur && b.cur !== 'AUD' ? ` <span class="s" style="display:inline">(${esc(b.cur)} ${num(b.cost).toLocaleString('en-AU')})</span>` : '') : '<span class="s" style="display:inline">no price yet</span>'}</b></div>
        <span class="s">${esc([dates, b.place, b.ref ? 'Ref ' + b.ref : ''].filter(Boolean).join(' · '))}</span>
        <div class="chips" style="margin-top:6px">${status(b)}${clipFor(t, 'b:' + b.id)}${b.cancelBy ? `<span class="tag ${b.cancelBy < addDays(TODAY(), 14) && b.cancelBy >= TODAY() ? 'warn' : ''}">Free cancel until ${dm(b.cancelBy)}</span>` : ''}${b.payBy && b.status !== 'paid' ? `<span class="tag ${b.payBy < addDays(TODAY(), 14) ? 'warn' : 'mid'}">Pay ${esc(b.payNote || 'the rest')} by ${dm(b.payBy)}</span>` : ''}</div>
        ${b.notes ? `<p class="note" style="margin:6px 0 0">${esc(b.notes)}</p>` : ''}
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:4px">${b.link ? `<a class="link" href="${esc(b.link)}" target="_blank" rel="noopener">Open link ↗</a>` : ''}<button class="link" type="button" data-book="${esc(b.id)}">Edit</button></div></div></div>`; };
  const groups = KINDS.map(k => ({k, list:bs.filter(b => (b.kind || 'other') === k[0]).sort((a, b) => (a.from || '') < (b.from || '') ? -1 : 1)}));
  return `<div class="chips" style="margin-bottom:14px">${KINDS.map(k => `<button class="chip" type="button" data-newbook="${k[0]}|"><span aria-hidden="true">${k[2]}</span> + ${esc(k[1])}</button>`).join('')}</div>
    ${bs.length ? groups.filter(g => g.list.length).map(g => `<h2 class="mono" style="margin:16px 0 8px">${({stay:'Stays', flight:'Flights', car:'Car & transport', activity:'Activities & tickets', other:'Other'})[g.k[0]]} · ${g.list.length}</h2>${g.list.map(card).join('')}`).join('') : '<div class="card butter"><b>Nothing booked yet.</b><p class="note" style="margin:4px 0 0">Add stays (paste the Airbnb link), flights, the hire car and activities. Add cancel-by and pay-by dates and they show in Coming up.</p></div>'}
    <h2 class="mono" style="margin:24px 0 8px">Credits &amp; refunds</h2>
    <div class="card" style="padding:4px 12px">${cr.length ? cr.map(c => `<div class="row" style="flex-wrap:wrap"><span class="grow" style="min-width:180px"><b>${esc(c.what)}</b><span class="s">${esc([c.ref ? 'Ref ' + c.ref : '', c.validUntil ? 'Valid until ' + nice(c.validUntil, 1) : '', c.note].filter(Boolean).join(' · '))}</span></span>
        ${num(c.credit) ? `<span class="r"><b class="num">${money(num(c.credit) - num(c.used))} left</b><span class="s">${money(c.credit)} credit · ${money(c.used)} used</span></span>` : ''}<button class="link" type="button" data-credit="${esc(c.id)}">Edit</button></div>`).join('') : '<p class="note">Flight credits, vouchers and refunds you’re waiting on, with the amount used, valid-until date and reference number.</p>'}
      <button class="btn soft sm" type="button" data-credit="" style="margin:8px 0">+ Add a credit or refund</button></div>`;
}

/* ---------- Lists ---------- */
function listsTab(t){
  const L = route.list, items = ofTrip(D.items, t.id).filter(i => i.list === L).sort((a, b) => (a.done - b.done) || ((a.at || 0) - (b.at || 0)));
  const row = i => `<div class="row ${i.done ? 'done' : ''}"><input type="checkbox" class="chk" id="it-${esc(i.id)}" data-tick="${esc(i.id)}" ${i.done ? 'checked' : ''}>
      <label class="grow" for="it-${esc(i.id)}"><b style="font-weight:500">${esc(i.text)}</b>${i.due ? `<span class="s">By ${nice(i.due)}</span>` : ''}${i.sent ? '<span class="s">Sent to Our List ✓</span>' : ''}</label>
      ${L === 'buy' && !i.done ? `<button class="btn soft sm" type="button" data-tolist="${esc(i.id)}">→ Our List</button>` : ''}
      <button class="x" type="button" data-del="trip_items|${esc(i.id)}" aria-label="Remove ${esc(i.text)}" style="width:36px;height:36px;font-size:16px">×</button></div>`;
  const addForm = (extra, ph) => `<form class="addrow" data-add="${L}"${extra}><label class="sr" for="add-${L}${extra ? '-' + esc(extra.match(/"(.*)"/)[1]) : ''}">Add</label><input class="f" id="add-${L}${extra ? '-' + esc(extra.match(/"(.*)"/)[1]) : ''}" name="text" placeholder="${ph}" autocomplete="off">${L === 'todo' ? `<label class="sr" for="due-todo">Due by</label><input class="f" type="date" id="due-todo" name="due" style="flex:0 0 160px">` : ''}<button class="btn sm" type="submit">Add</button></form>`;
  let body;
  if(L === 'pack'){
    body = `<div class="ppl">${PEOPLE.map(p => { const mine = items.filter(i => (i.who || 'Everyone') === p), done = mine.filter(i => i.done).length;
      return `<div class="card ${PCOL[p]}" style="padding:10px 14px"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:16px">${p}</b><span class="s">${mine.length ? `${done} of ${mine.length} packed` : ''}</span></div>
        <div style="background:#fff;border-radius:12px;padding:0 10px;margin-top:6px">${mine.map(row).join('') || '<p class="note" style="margin:0;padding:8px 0">Nothing yet.</p>'}</div>${addForm(` data-who="${p}"`, 'Add an item')}</div>`; }).join('')}</div>
      <div class="chips" style="margin-top:12px"><button class="btn sm" type="button" data-packfill="1">✨ Fill from a packing template</button>${D.trips.length > 1 ? `<button class="btn soft sm" type="button" data-copypack="1">Copy a packing list from another trip</button>` : ''}${D.packs.length ? `<button class="btn soft sm" type="button" data-packcopy="1">Add a saved packing list</button>` : ''}</div>`;
  } else {
    body = `<div class="card" style="padding:4px 14px">${items.map(row).join('') || `<p class="empty">${{todo:'Things to book and get done, with a due date if there is one.', buy:'Things to buy before you go. Send them to Our List when you’re ready.', remember:'Anything you don’t want to forget: passports, pet sitter, mail…'}[L]}</p>`}
      ${addForm('', {todo:'e.g. Book travel insurance', buy:'e.g. Warm layers for the kids', remember:'e.g. Ask about the dog sitter'}[L])}</div>`;
  }
  return `<div class="chips" style="margin-bottom:14px" role="tablist" aria-label="Lists">${LISTS.map(([k, l, e]) => { const n = ofTrip(D.items, t.id).filter(i => i.list === k && !i.done).length;
      return `<button class="chip" type="button" role="tab" aria-pressed="${L === k}" aria-selected="${L === k}" data-list="${k}"><span aria-hidden="true">${e}</span> ${l}${n ? ` · ${n}` : ''}</button>`; }).join('')}</div>${body}`;
}

/* ---------- Screenshots & files ----------
   Each file is two documents: trip_files (name, a small thumbnail, what it's about) and
   trip_filedata (the file itself), which only loads when someone opens it. A Firestore document
   holds up to about 1 MB, so screenshots are resized and compressed; PDFs and other files up to
   about 650 KB fit. Bigger files can go in as a link (Google Drive, Dropbox, email…). */
const MAXDATA = 900000;
const filesAbout = (t, about) => ofTrip(D.files, t.id).filter(f => f.about === about);
function clipFor(t, about){ const fs = filesAbout(t, about); if(!fs.length) return '';
  return ` <button class="chip" type="button" data-openfile="${esc(fs[0].id)}" title="${esc(fs.map(f => f.name).join(', '))}" style="min-height:26px;padding:1px 8px;font-size:12px">📎${fs.length > 1 ? ' ' + fs.length : ''}</button>`; }
function aboutLabel(t, about){
  if(!about) return 'The whole trip';
  if(about.startsWith('b:')){ const b = D.bookings.find(x => x.id === about.slice(2)); return b ? (b.name || kindOf(b.kind)[1]) : 'A booking'; }
  if(about.startsWith('d:')) return nice(about.slice(2));
  return '';
}
const aboutOptions = (t, sel) => `<option value="">The whole trip</option>${ofTrip(D.bookings, t.id).map(b => `<option value="b:${esc(b.id)}" ${sel === 'b:' + b.id ? 'selected' : ''}>${esc(kindOf(b.kind)[2] + ' ' + (b.name || kindOf(b.kind)[1]))}</option>`).join('')}${range(t.from, t.to).map(d => `<option value="d:${d}" ${sel === 'd:' + d ? 'selected' : ''}>🗓️ ${nice(d)}</option>`).join('')}`;
function filesTab(t){
  const fs = ofTrip(D.files, t.id).sort((a, b) => b.at - a.at);
  const card = f => `<button type="button" class="card" data-openfile="${esc(f.id)}" style="text-align:left;padding:0;overflow:hidden;cursor:pointer;display:flex;flex-direction:column;margin:0">
      <span style="display:block;aspect-ratio:4/3;background:var(--lilac) ${f.thumb ? `url(${f.thumb}) center/cover no-repeat` : ''};border-bottom:var(--bw) solid var(--edge);display:flex;align-items:center;justify-content:center;font-size:40px">${f.thumb ? '' : f.kind === 'link' ? '🔗' : /pdf/.test(f.type || '') ? '📄' : '📎'}</span>
      <span style="padding:8px 10px;display:block"><b style="font-size:14px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(f.name)}</b><span class="s">${esc(aboutLabel(t, f.about))} · ${esc(f.by || '')}</span></span></button>`;
  return `<div class="card dashed" id="dropzone" style="text-align:center;padding:22px 16px">
      <p style="margin:0 0 4px;font-weight:700;font-size:16px">📎 Screenshots &amp; files</p>
      <p class="note" style="margin:0 0 12px">Drop them here, paste a screenshot (${/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'}+V), or choose them. Booking confirmations, flight details, maps, ideas…</p>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn" type="button" data-attachto="">Choose screenshots or files</button><button class="btn soft" type="button" data-addlink="">🔗 Add a link instead</button></div>
      <p class="note" style="margin:10px 0 0;font-size:12.5px">Screenshots are shrunk to fit. PDFs and other files can be up to about 650 KB; for bigger ones, add a link (e.g. Google Drive).</p></div>
    ${fs.length ? `<div style="display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(180px,1fr))">${fs.map(card).join('')}</div>` : '<p class="empty">Nothing here yet.</p>'}`;
}
let pickAbout = '';
function pickFiles(t, about){
  pickAbout = about || ''; let inp = document.getElementById('filePick');
  if(!inp){ inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = 'image/*,application/pdf,.pdf,.doc,.docx,.txt'; inp.id = 'filePick'; inp.hidden = true; document.body.appendChild(inp);
    inp.addEventListener('change', () => { const tt = route.trip && tripById(route.trip); if(tt && inp.files.length) addFiles(tt, [...inp.files], pickAbout); inp.value = ''; }); }
  inp.click();
}
const readURL = file => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
function shrink(img, max, q){ const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); }
async function addFiles(t, files, about){
  let added = 0;
  for(const file of files){
    try{
      let data, thumb = '', kind = 'file';
      if(/^image\//.test(file.type)){
        kind = 'image'; const img = await loadImg(await readURL(file));
        for(const [max, q] of [[2000, .82], [1600, .78], [1300, .72], [1000, .65]]){ data = shrink(img, max, q); if(data.length < MAXDATA) break; }
        thumb = shrink(img, 420, .7);
      } else data = await readURL(file);
      if(!data || data.length > MAXDATA){ toast(`“${file.name}” is too big to keep here. Add it as a link instead (e.g. Google Drive).`); continue; }
      const id = F.uid('f');
      await F.put('trip_filedata', {id, trip:t.id, data});
      await F.put('trip_files', {id, trip:t.id, name:file.name || 'Screenshot', type:file.type || '', kind, thumb, size:file.size, about:about || '', at:Date.now(), by:me});
      added++;
    }catch(e){ toast(`Couldn’t add “${file.name}”. Check you’re online.`); }
  }
  if(added){ logIt(t.id, `added ${added === 1 ? 'a file' : added + ' files'}${about ? ' to ' + aboutLabel(t, about) : ''}`); toast(added === 1 ? 'Added 📎' : `${added} files added 📎`); if(!$('#sheet').hidden && about.startsWith('b:')){ const b = D.bookings.find(x => x.id === about.slice(2)); if(b) setTimeout(() => bookingSheet(t, b), 300); } }
}
function linkSheet(t, about){
  openSheet('Add a link', `<label class="l" for="ln">Name</label><input class="f" id="ln" placeholder="e.g. Flight booking confirmation">
    <label class="l" for="lu">Link</label><input class="f" id="lu" type="url" placeholder="Paste the link (Google Drive, Dropbox, email, website…)">
    <label class="l" for="la">About</label><select class="f" id="la">${aboutOptions(t, about)}</select>
    <button class="btn wide" type="button" id="lgo">Add</button>`, body => {
    body.querySelector('#lgo').onclick = () => { let url = body.querySelector('#lu').value.trim(); if(!url) return toast('Paste the link first');
      if(!/^https?:\/\//i.test(url)) url = 'https://' + url; const name = body.querySelector('#ln').value.trim() || url.replace(/^https?:\/\//, '').slice(0, 40);
      put('trip_files', {id:F.uid('f'), trip:t.id, name, kind:'link', url, about:body.querySelector('#la').value, at:Date.now(), by:me}); logIt(t.id, `added a link: ${name}`); closeSheet(); toast('Link added 🔗'); };
  });
}
async function fileSheet(t, f){
  openSheet(f.name, `<div id="fview" style="text-align:center;margin-bottom:10px">${f.kind === 'link' ? `<a class="btn" href="${esc(f.url)}" target="_blank" rel="noopener">Open the link ↗</a>` : f.thumb ? `<img src="${f.thumb}" alt="${esc(f.name)}" style="max-width:100%;border-radius:12px;border:var(--bw) solid var(--edge)">` : '<p class="note">Loading…</p>'}</div>
    <p class="note" style="margin:0 0 8px">Added by ${esc(f.by || 'someone')} · ${nice(F.isoDate(new Date(f.at)), 1)}</p>
    <label class="l" for="fn">Name</label><input class="f" id="fn" value="${esc(f.name)}">
    <label class="l" for="fa">About</label><select class="f" id="fa">${aboutOptions(t, f.about)}</select>
    <button class="btn wide" type="button" id="fsave">Save</button>
    <div style="display:flex;gap:10px;margin-top:10px">${f.kind === 'link' ? '' : '<button class="btn soft" type="button" id="fdl" style="flex:1;justify-content:center">Open full size</button>'}<button class="btn soft" type="button" id="fdel" style="flex:1;justify-content:center;color:#A3322A">Delete</button></div>`, body => {
    let full = null;
    const getFull = async () => { if(full) return full; const doc = await F.getOne('trip_filedata', f.id); full = doc && doc.data; return full; };
    if(f.kind === 'image') getFull().then(src => { const v = body.querySelector('#fview img'); if(src && v) v.src = src; }).catch(() => {});
    else if(f.kind === 'file') body.querySelector('#fview').innerHTML = `<p style="font-size:44px;margin:0">${/pdf/.test(f.type || '') ? '📄' : '📎'}</p>`;
    body.querySelector('#fsave').onclick = () => { patch('trip_files', f.id, {name:body.querySelector('#fn').value.trim() || f.name, about:body.querySelector('#fa').value}); closeSheet(); toast('Saved ✓'); };
    const dl = body.querySelector('#fdl'); if(dl) dl.onclick = async () => { const src = await getFull().catch(() => null); if(!src) return toast('Couldn’t open it. Check you’re online.');
      const blob = await (await fetch(src)).blob(), url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener';
      if(f.kind !== 'image' && !/pdf/.test(f.type || '')) a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); };
    body.querySelector('#fdel').onclick = () => confirmSheet(`Delete ${f.name}?`, 'It’s removed for both of you.', 'Delete', () => { del('trip_files', f.id); if(f.kind !== 'link') del('trip_filedata', f.id); logIt(t.id, `deleted ${f.name}`); });
  });
}
// Drag and drop, and pasting screenshots, anywhere on a trip page
document.addEventListener('dragover', e => { if(route.trip && e.dataTransfer && [...e.dataTransfer.types].includes('Files')){ e.preventDefault(); const z = $('#dropzone'); if(z) z.style.background = 'var(--butter)'; } });
document.addEventListener('dragleave', e => { const z = $('#dropzone'); if(z && !e.relatedTarget) z.style.background = ''; });
document.addEventListener('drop', e => { const t = route.trip && tripById(route.trip); if(!t || !e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault();
  addFiles(t, [...e.dataTransfer.files], ''); if(route.tab !== 'files') go(t.id, 'files'); });
document.addEventListener('paste', e => { const t = route.trip && tripById(route.trip); if(!t || !e.clipboardData) return;
  const imgs = [...e.clipboardData.items].filter(i => i.kind === 'file' && /^image\//.test(i.type)).map(i => i.getAsFile()).filter(Boolean); if(!imgs.length) return;
  e.preventDefault(); imgs.forEach((f, i) => { try{ Object.defineProperty(f, 'name', {value:`Screenshot ${nice(TODAY())}${imgs.length > 1 ? ' ' + (i + 1) : ''}.png`}); }catch(err){} });
  const inSheet = !$('#sheet').hidden && $('#sheetBody [data-attachto]'), about = inSheet ? inSheet.dataset.attachto : '';
  addFiles(t, imgs, about); if(!inSheet && route.tab !== 'files') go(t.id, 'files'); });

/* ---------- Sheets ---------- */
let sheetCleanup = null;
function openSheet(title, html, onMount){
  $('#sheetTitle').textContent = title; $('#sheetBody').innerHTML = html; $('#sheet').hidden = false;
  const first = $('#sheetBody').querySelector('input,select,textarea,button'); if(first && !narrow) first.focus();
  if(onMount) sheetCleanup = onMount($('#sheetBody')) || null;
}
function closeSheet(){ $('#sheet').hidden = true; $('#sheetBody').innerHTML = ''; if(sheetCleanup) sheetCleanup(); sheetCleanup = null; if(pendingRender) render(); }
$('#sheet').addEventListener('click', e => { if(e.target.id === 'sheet' || e.target.closest('[data-close]')) closeSheet(); });
document.addEventListener('keydown', e => { if(e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });

/* A two-month range calendar: tap a start day, then an end day */
function calendar(st){
  const months = [0, 1].map(k => { const d = new Date(st.y, st.m + k, 1); return [d.getFullYear(), d.getMonth()]; });
  const end = st.b || st.a, holDay = s => SA_HOLS.some(([a, b]) => s >= a && s <= b);
  return `<div class="calnav"><button class="btn soft sm" type="button" data-calmove="-1" aria-label="Earlier months">‹</button><span class="s">${st.a ? (st.b ? `${nice(st.a, 1)} – ${nice(st.b, 1)} · ${range(st.a, st.b).length} days` : `From ${nice(st.a, 1)}: now tap the last day`) : 'Tap the first day'}</span><button class="btn soft sm" type="button" data-calmove="1" aria-label="Later months">›</button></div>
    <div class="cal">${months.map(([y, m]) => { const lead = (new Date(y, m, 1).getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
      let cells = ''; for(let i = 0; i < lead; i++) cells += '<span></span>';
      for(let n = 1; n <= dim; n++){ const s = F.isoDate(new Date(y, m, n)), cls = [st.a && s >= st.a && end && s <= end ? 'in' : '', s === st.a || s === end ? 'edge' : '', holDay(s) ? 'hol' : ''].join(' ');
        cells += `<button type="button" class="${cls}" data-cd="${s}" aria-label="${nice(s, 1)}${holDay(s) ? ', school holidays' : ''}" aria-pressed="${s === st.a || s === end}">${n}</button>`; }
      return `<div><p class="mh">${F.MONTHS[m]} ${y}</p><div class="wkh"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div><div class="mg">${cells}</div></div>`; }).join('')}</div>
    <p class="note" style="margin:6px 0 0">Underlined days are SA government school holidays. Check your school’s dates too.</p>`;
}
function wireCalendar(body, st, onChange){
  const draw = () => { body.querySelector('#calBox').innerHTML = calendar(st); onChange && onChange(); };
  body.querySelector('#calBox').addEventListener('click', e => {
    const mv = e.target.closest('[data-calmove]'); if(mv){ const d = new Date(st.y, st.m + num(mv.dataset.calmove), 1); st.y = d.getFullYear(); st.m = d.getMonth(); return draw(); }
    const c = e.target.closest('[data-cd]'); if(!c) return; const s = c.dataset.cd;
    if(!st.a || st.b){ st.a = s; st.b = null; } else if(s < st.a){ st.b = st.a; st.a = s; } else st.b = s;
    draw();
  });
  draw();
  return st;
}
const calStart = a => { const d = a ? parseD(a) : new Date(); return {y:d.getFullYear(), m:d.getMonth()}; };

function newTripSheet(){
  const st = {a:null, b:null, ...calStart()};
  const others = D.trips.slice().sort((a, b) => (a.from || '') < (b.from || '') ? 1 : -1);
  openSheet('Plan a new getaway', `<label class="l" for="tn">Name</label><input class="f" id="tn" placeholder="e.g. New Zealand" autocomplete="off">
    <label class="l" for="tp">Places (optional)</label><input class="f" id="tp" placeholder="e.g. Christchurch, Wanaka, Queenstown" autocomplete="off">
    <span class="l">Dates</span><div class="chips" style="margin-bottom:8px">${SA_HOLS.filter(h => h[1] >= TODAY()).map(h => `<button class="chip" type="button" data-hol="${h[0]}|${h[1]}">SA school holidays: ${h[2]}</button>`).join('')}</div>
    <div id="calBox"></div>
    ${others.length ? `<label class="l" for="tcopy">Start with lists from</label><select class="f" id="tcopy"><option value="">Nothing: a blank getaway</option>${others.map(o => `<option value="${esc(o.id)}">${esc(o.name)}${o.from ? ' · ' + nice(o.from, 1) : ''}</option>`).join('')}</select><p class="note">Copies packing, to-do and to-buy lists (unticked) and the other-cost names, without amounts.</p>` : ''}
    <button class="btn wide" type="button" id="tgo">Make the days</button>`, body => {
    const upd = () => { body.querySelector('#tgo').textContent = st.a && st.b ? `Make ${range(st.a, st.b).length} days` : st.a ? 'Pick the last day' : 'Make the getaway (dates later)'; };
    wireCalendar(body, st, upd);
    body.querySelectorAll('[data-hol]').forEach(b => b.onclick = () => { const [a, c] = b.dataset.hol.split('|'); st.a = a; st.b = c; Object.assign(st, calStart(a)); body.querySelector('#calBox').innerHTML = calendar(st); upd(); });
    body.querySelector('#tgo').onclick = async () => {
      const name = body.querySelector('#tn').value.trim(); if(!name){ body.querySelector('#tn').focus(); return toast('Give it a name first'); }
      if(st.a && !st.b) st.b = st.a;
      const id = F.uid('t'), places = body.querySelector('#tp').value.split(',').map(s => s.trim()).filter(Boolean);
      const t = {id, name, from:st.a || '', to:st.b || '', places, cur2:'', rate:0, colour:TRIP_BG[D.trips.length % TRIP_BG.length], createdAt:Date.now(), by:me};
      await put('trip_trips', t); logIt(id, `started planning ${name}`);
      const cp = body.querySelector('#tcopy') && body.querySelector('#tcopy').value;
      if(cp){ ofTrip(D.items, cp).filter(i => ['pack','todo','buy'].includes(i.list)).forEach(i => put('trip_items', {...i, id:F.uid('i'), trip:id, done:false, due:'', at:Date.now()}));
        ofTrip(D.costs, cp).forEach(c => put('trip_costs', {id:F.uid('c'), trip:id, name:c.name, cat:c.cat, amount:'', cur:'AUD', paid:false, at:Date.now()})); }
      closeSheet(); go(id, 'days'); toast(`${name} is ready ✈️`);
    };
  });
}

function datesSheet(t){
  const hasPlans = !!t.from && (Object.values(D.days).some(r => r.trip === t.id) || ofTrip(D.bookings, t.id).length > 0);
  const st = {a:t.from || null, b:t.to || null, ...calStart(t.from)};
  openSheet('Trip dates', `<div class="chips" style="margin-bottom:8px">${SA_HOLS.filter(h => h[1] >= TODAY()).map(h => `<button class="chip" type="button" data-hol="${h[0]}|${h[1]}">SA school holidays: ${h[2]}</button>`).join('')}</div>
    <div id="calBox"></div>${hasPlans ? `<label class="l" style="display:flex;gap:8px;align-items:center;font-weight:600;text-transform:none;letter-spacing:0"><input type="checkbox" id="dmove" checked style="width:20px;height:20px"> If the first day changes, move our plans and bookings with it</label>
    <p class="note">So Day 1’s plans stay on Day 1. Untick to keep plans on their dates; days you take off keep their plans in “Set aside”.</p>` : '<p class="note">Days you add get new rows. Days you take off keep their plans in “Set aside”, so nothing is lost.</p>'}<button class="btn wide" type="button" id="dgo">Save dates</button>`, body => {
    wireCalendar(body, st);
    body.querySelectorAll('[data-hol]').forEach(b => b.onclick = () => { const [a, c] = b.dataset.hol.split('|'); st.a = a; st.b = c; Object.assign(st, calStart(a)); body.querySelector('#calBox').innerHTML = calendar(st); });
    body.querySelector('#dgo').onclick = () => { if(!st.a) return toast('Tap the first day'); const b = st.b || st.a;
      const mv = body.querySelector('#dmove');
      if(mv && mv.checked && t.from && st.a !== t.from){ closeSheet(); return applyMove(t, {kind:'shift', n:daysBetween(t.from, st.a), withB:true, newTo:b}); }
      patch('trip_trips', t.id, {from:st.a, to:b}); logIt(t.id, `set the dates to ${dm(st.a)} – ${dm(b)}`); closeSheet(); toast('Dates saved ✓'); };
  });
}

function tripSettings(t){
  openSheet('Trip settings', `<label class="l" for="sn">Name</label><input class="f" id="sn" value="${esc(t.name)}">
    <label class="l" for="sp">Places (for the “Where we’ll be” suggestions)</label><input class="f" id="sp" value="${esc((t.places || []).join(', '))}" placeholder="e.g. Christchurch, Twizel, Wanaka">
    <div class="grid2"><div><label class="l" for="sc">Second currency (optional)</label><input class="f" id="sc" value="${esc(t.cur2 || '')}" placeholder="e.g. NZD" maxlength="3" style="text-transform:uppercase"></div>
    <div><label class="l" for="sr">1 of it = how many AUD?</label><div style="display:flex;gap:8px"><input class="f" id="sr" inputmode="decimal" value="${rateOf(t) || ''}" placeholder="e.g. 0.91"><button class="btn soft sm" type="button" id="rateGet">Today’s rate</button></div></div></div>
    <p class="note">Costs in the second currency are shown in AUD using this rate. Update it closer to the trip.</p>
    <span class="l">Card colour</span><div class="chips">${TRIP_BG.map(c => `<button class="chip" type="button" data-col="${c}" aria-pressed="${(t.colour || 'sky') === c}" style="background:var(--${c})">${c}</button>`).join('')}</div>
    <button class="btn wide" type="button" id="sgo">Save</button>
    <button class="btn soft wide" type="button" id="sdel" style="color:#A3322A">Delete this getaway</button>`, body => {
    let col = t.colour || 'sky';
    body.querySelectorAll('[data-col]').forEach(b => b.onclick = () => { col = b.dataset.col; body.querySelectorAll('[data-col]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    body.querySelector('#rateGet').onclick = async () => { const c = body.querySelector('#sc').value.trim().toUpperCase(); if(!c) return toast('Type the currency first, e.g. NZD');
      try{ const j = await (await fetch(`https://api.frankfurter.app/latest?from=${encodeURIComponent(c)}&to=AUD`)).json(); const r = j && j.rates && j.rates.AUD;
        if(r){ body.querySelector('#sr').value = r; toast(`1 ${c} = $${r} AUD today`); } else toast('Couldn’t find that currency'); }catch(e){ toast('Couldn’t get the rate just now. Type it in instead.'); } };
    body.querySelector('#sgo').onclick = () => { const name = body.querySelector('#sn').value.trim() || t.name;
      patch('trip_trips', t.id, {name, places:body.querySelector('#sp').value.split(',').map(s => s.trim()).filter(Boolean), cur2:body.querySelector('#sc').value.trim().toUpperCase(), rate:num(body.querySelector('#sr').value), colour:col});
      logIt(t.id, 'updated the trip settings'); closeSheet(); toast('Saved ✓'); };
    body.querySelector('#sdel').onclick = () => confirmSheet(`Delete ${t.name}?`, 'This deletes the days, bookings, budget and lists for both of you. It can’t be undone.', 'Delete it', async () => {
      const all = [['trip_days', Object.values(D.days).filter(x => x.trip === t.id)], ['trip_bookings', ofTrip(D.bookings, t.id)], ['trip_costs', ofTrip(D.costs, t.id)], ['trip_items', ofTrip(D.items, t.id)], ['trip_credits', ofTrip(D.credits, t.id)], ['trip_log', ofTrip(D.log, t.id)], ['trip_files', ofTrip(D.files, t.id)], ['trip_filedata', ofTrip(D.files, t.id)]];
      for(const [c, rows] of all) rows.forEach(r => del(c, r.id)); await del('trip_trips', t.id); go(null); toast('Deleted'); });
  });
}
/* ---------- Moving days ----------
   Add days (this day and the rest move later), take days out (the rest move earlier), swap with the
   day before or after, or move the whole trip. Plans, travel, attachments and (if ticked) bookings
   move with their days. Free-cancel and pay-by dates never move: they're the companies' dates. */
function moveSheet(t, d){
  const first = d === t.from, last = d === t.to, left = daysBetween(d, t.to) + 1;
  const nb = ofTrip(D.bookings, t.id).filter(b => b.status !== 'cancelled' && (b.from >= d || (b.to && b.to > d))).length;
  const opts = n => [
    ['add', '➕', `Add ${n === 1 ? 'a day' : n + ' days'} before ${nice(d)}`, `${nice(d)} and every day after move ${n === 1 ? 'a day' : n + ' days'} later. Great for an extra night somewhere.`],
    ...(first && n >= left ? [] : [['remove', '➖', n === 1 ? `Take out ${nice(d)}` : `Take out ${nice(d)} to ${nice(addDays(d, Math.min(n, left) - 1))}`, `Their plans are removed and the days after move earlier.`]]),
    ...(first ? [] : [['swapPrev', '⬆️', `Swap with the day before`, `Swaps the plans for ${nice(addDays(d, -1))} and ${nice(d)}.`]]),
    ...(last ? [] : [['swapNext', '⬇️', `Swap with the day after`, `Swaps the plans for ${nice(d)} and ${nice(addDays(d, 1))}.`]]),
    ['later', '⏩', `Move the whole trip ${n === 1 ? 'a day' : n + ' days'} later`, `Everything shifts, so ${nice(t.from)} becomes ${nice(addDays(t.from, n))}.`],
    ['earlier', '⏪', `Move the whole trip ${n === 1 ? 'a day' : n + ' days'} earlier`, `Everything shifts, so ${nice(t.from)} becomes ${nice(addDays(t.from, -n))}.`]];
  const list = n => opts(n).map(([k, e, l, s]) => `<button class="btn soft wide mvopt" type="button" data-mv="${k}" style="justify-content:flex-start;text-align:left;margin-top:8px"><span aria-hidden="true">${e}</span><span><b>${l}</b><span class="s">${s}</span></span></button>`).join('');
  openSheet(`Move days: ${nice(d)}`, `<span class="l" style="margin-top:0">How many days?</span><div class="chips">${[1, 2, 3, 4, 5, 7].map(n => `<button class="chip" type="button" data-mvn="${n}" aria-pressed="${n === 1}">${n}</button>`).join('')}</div>
    <div id="mvlist">${list(1)}</div>
    ${nb ? `<label class="l" style="display:flex;gap:8px;align-items:center;font-weight:600;text-transform:none;letter-spacing:0"><input type="checkbox" id="mvb" checked style="width:20px;height:20px"> Move bookings with their days (${nb})</label>
    <p class="note">Already booked? Remember to change it with the company too. Free-cancel and pay-by dates stay put.</p>` : ''}
    <p class="note">You can undo straight after.</p>`, body => {
    let n = 1;
    body.querySelectorAll('[data-mvn]').forEach(c => c.onclick = () => { n = +c.dataset.mvn; body.querySelectorAll('[data-mvn]').forEach(x => x.setAttribute('aria-pressed', String(x === c))); body.querySelector('#mvlist').innerHTML = list(n); });
    body.querySelector('#mvlist').onclick = e => { const b = e.target.closest('[data-mv]'); if(!b) return; const mb = body.querySelector('#mvb');
      const kind = b.dataset.mv; closeSheet(); applyMove(t, {kind, d, n: kind.startsWith('swap') ? 1 : kind === 'remove' ? Math.min(n, left) : n, withB: !mb || mb.checked}); };
  });
}
function applyMove(t, {kind, d, n, withB, newTo}){
  let map, from = t.from, to = t.to, what;
  if(kind === 'add'){ map = x => x >= d ? addDays(x, n) : x; to = addDays(t.to, n); what = `added ${n === 1 ? 'a day' : n + ' days'} before ${nice(d)}`; }
  else if(kind === 'remove'){ const end = addDays(d, n); map = x => x < d ? x : x < end ? null : addDays(x, -n); to = addDays(t.to, -n);
    if(to < from) return toast('A trip needs at least one day'); what = `took out ${n === 1 ? nice(d) : nice(d) + ' to ' + nice(addDays(d, n - 1))}`; }
  else if(kind === 'swapPrev' || kind === 'swapNext'){ const o = addDays(d, kind === 'swapPrev' ? -1 : 1); map = x => x === d ? o : x === o ? d : x; what = `swapped ${nice(d)} and ${nice(o)}`; }
  else { const k = kind === 'later' ? n : kind === 'earlier' ? -n : n; map = x => addDays(x, k); from = addDays(t.from, k); to = newTo || addDays(t.to, k);
    what = kind === 'shift' ? `moved the plans to start ${nice(from)}` : `moved the whole trip ${Math.abs(k)} day${Math.abs(k) === 1 ? '' : 's'} ${k > 0 ? 'later' : 'earlier'}`; }
  const swap = kind.startsWith('swap');
  // Days
  const rows = Object.values(D.days).filter(r => r.trip === t.id), before = rows.map(r => ({...r}));
  const puts = [], newIds = new Set();
  rows.forEach(r => { const nd = map(r.date); if(nd && nd !== r.date){ const nr = {...r, id:t.id + '_' + nd, date:nd}; puts.push(nr); newIds.add(nr.id); } });
  const dels = rows.filter(r => map(r.date) !== r.date && !newIds.has(r.id)).map(r => r.id);
  dels.forEach(id => delete D.days[id]); puts.forEach(r => D.days[r.id] = r);
  puts.forEach(r => put('trip_days', r)); dels.forEach(id => del('trip_days', id));
  // Bookings (a stay that runs over the moved day stretches or shrinks; one wholly on a removed day stays put)
  const bBefore = [], skipped = [];
  if(withB) ofTrip(D.bookings, t.id).filter(b => b.status !== 'cancelled').forEach(b => {
    let f2, t2;
    if(swap){ if(b.kind === 'stay' || !b.from) return; f2 = map(b.from); if(f2 === b.from) return; t2 = b.to ? addDays(b.to, daysBetween(b.from, f2)) : b.to; }
    else { const fm = b.from ? map(b.from) : b.from, tm = b.to ? map(b.to) : b.to;
      if(b.from && fm === null && (b.kind !== 'stay' || tm === null || (tm || d) <= d)){ skipped.push(b); return; }
      f2 = fm === null ? d : fm; t2 = tm === null ? d : tm; if(b.kind === 'stay' && f2 && t2 && t2 <= f2){ skipped.push(b); return; } }
    if(f2 === b.from && t2 === b.to) return;
    bBefore.push({id:b.id, from:b.from || '', to:b.to || ''}); Object.assign(b, {from:f2, to:t2}); patch('trip_bookings', b.id, {from:f2, to:t2});
  });
  // Attachments on a day go with it (one on a removed day moves to the whole trip)
  const fBefore = [];
  ofTrip(D.files, t.id).filter(f => (f.about || '').startsWith('d:')).forEach(f => { const nd = map(f.about.slice(2)), about = nd ? 'd:' + nd : '';
    if(about !== f.about){ fBefore.push({id:f.id, about:f.about}); f.about = about; patch('trip_files', f.id, {about}); } });
  const tBefore = {from:t.from, to:t.to};
  if(from !== t.from || to !== t.to){ Object.assign(t, {from, to}); patch('trip_trips', t.id, {from, to}); }
  travelOpen.clear(); logIt(t.id, what); render();
  toast(`Done: ${what}${skipped.length ? `. ${skipped.length} booking${skipped.length === 1 ? '' : 's'} on the removed day didn’t move` : ''}`, () => {
    puts.forEach(r => { if(!before.some(o => o.id === r.id)){ delete D.days[r.id]; del('trip_days', r.id); } });
    before.filter(r => dels.includes(r.id) || newIds.has(r.id)).forEach(r => { D.days[r.id] = r; put('trip_days', r); });
    bBefore.forEach(x => { const b = D.bookings.find(y => y.id === x.id); if(b) Object.assign(b, {from:x.from, to:x.to}); patch('trip_bookings', x.id, {from:x.from, to:x.to}); });
    fBefore.forEach(x => { const f = D.files.find(y => y.id === x.id); if(f) f.about = x.about; patch('trip_files', x.id, {about:x.about}); });
    if(tBefore.from !== t.from || tBefore.to !== t.to){ Object.assign(t, tBefore); patch('trip_trips', t.id, tBefore); }
    logIt(t.id, `undid: ${what}`); render(); toast('Undone ✓');
  });
}
function confirmSheet(title, text, yes, onYes){
  openSheet(title, `<p>${esc(text)}</p><button class="btn wide" type="button" id="cy" style="background:#A3322A">${esc(yes)}</button><button class="btn soft wide" type="button" data-close>Cancel</button>`, body => { body.querySelector('#cy').onclick = () => { closeSheet(); onYes(); }; });
}

function bookingSheet(t, b){
  const isNew = !b.id; b = {kind:'stay', status:'idea', cur:'AUD', ...b};
  // New bookings start on the trip's first day (so the date picker opens on the trip, not today)
  if(isNew && !b.from && t.from){ b.from = t.from; if(b.kind === 'stay' && !b.to) b.to = addDays(t.from, 1); }
  const k = kindOf(b.kind);
  openSheet(isNew ? `Add a ${k[1].toLowerCase()}` : `Edit ${b.name || k[1].toLowerCase()}`, `
    <span class="l">Type</span><div class="chips">${KINDS.map(x => `<button class="chip" type="button" data-kind="${x[0]}" aria-pressed="${x[0] === b.kind}"><span aria-hidden="true">${x[2]}</span> ${esc(x[1])}</button>`).join('')}</div>
    <label class="l" for="bn">Name</label><input class="f" id="bn" value="${esc(b.name || '')}" placeholder="${b.kind === 'stay' ? 'e.g. Wanaka Airbnb' : b.kind === 'flight' ? 'e.g. Adelaide → Christchurch' : 'Name'}">
    <label class="l" for="bl">Link (Airbnb, booking page…)</label><input class="f" id="bl" type="url" value="${esc(b.link || '')}" placeholder="Paste the link">
    <div class="grid2"><div><label class="l" for="bf" id="bfl">${b.kind === 'stay' ? 'Check in' : 'Date'}</label><input class="f" id="bf" type="date" value="${esc(b.from || '')}"></div>
      <div><label class="l" for="bt" id="btl">${b.kind === 'stay' ? 'Check out' : 'Time (optional)'}</label>${b.kind === 'stay' ? `<input class="f" id="bt" type="date" value="${esc(b.to || '')}">` : `<input class="f" id="bt" value="${esc(b.time || '')}" placeholder="e.g. 6:05 am">`}</div></div>
    ${b.kind === 'stay' ? `<label class="l" for="bp">Place (fills “Where we’ll be”)</label><input class="f" id="bp" value="${esc(b.place || '')}" placeholder="e.g. Wanaka">` : ''}
    <div class="grid2"><div><label class="l" for="bc">Total cost</label><div style="display:flex;gap:8px"><input class="f" id="bc" inputmode="decimal" value="${num(b.cost) ? esc(b.cost) : ''}" placeholder="0">${t.cur2 ? `<select class="f" id="bcu" style="width:90px">${curOpts(t, b.cur)}</select>` : ''}</div></div>
      <div><label class="l" for="bpd">Paid so far</label><input class="f" id="bpd" inputmode="decimal" value="${num(b.paid) ? esc(b.paid) : ''}" placeholder="0"></div></div>
    <span class="l">Status</span><div class="chips">${[['idea','Not booked'],['booked','Booked'],['paid','Paid in full'],['cancelled','Cancelled']].map(([v, l]) => `<button class="chip" type="button" data-st="${v}" aria-pressed="${b.status === v}">${l}</button>`).join('')}</div>
    <div class="grid2"><div><label class="l" for="bcb">Free cancellation until</label><input class="f" id="bcb" type="date" value="${esc(b.cancelBy || '')}"></div>
      <div><label class="l" for="bpb">Pay the rest by</label><input class="f" id="bpb" type="date" value="${esc(b.payBy || '')}"></div></div>
    <label class="l" for="bpn">What’s due then (optional)</label><input class="f" id="bpn" value="${esc(b.payNote || '')}" placeholder="e.g. the second half">
    <label class="l" for="br">Reference number</label><input class="f" id="br" value="${esc(b.ref || '')}">
    <label class="l" for="bno">Notes</label><textarea class="f" id="bno">${esc(b.notes || '')}</textarea>
    ${isNew ? '' : `<span class="l">Screenshots &amp; files</span><div class="chips">${filesAbout(t, 'b:' + b.id).map(f => `<button class="chip" type="button" data-openfile="${esc(f.id)}">📎 ${esc(f.name)}</button>`).join('')}<button class="chip" type="button" data-attachto="b:${esc(b.id)}">+ Add a screenshot or file</button></div>`}
    <button class="btn wide" type="button" id="bgo">${isNew ? 'Add' : 'Save'}</button>${isNew ? '' : '<button class="btn soft wide" type="button" id="bdel">Delete</button>'}`, body => {
    let kind = b.kind, status = b.status;
    const bf = body.querySelector('#bf'), btd = body.querySelector('#bt');
    if(bf && btd && btd.type === 'date') bf.addEventListener('change', () => { if(bf.value && (!btd.value || btd.value <= bf.value)) btd.value = addDays(bf.value, 1); });
    body.querySelectorAll('[data-kind]').forEach(x => x.onclick = () => { const vals = collect(); bookingSheet(t, {...b, ...vals, kind:x.dataset.kind}); });
    body.querySelectorAll('[data-st]').forEach(x => x.onclick = () => { status = x.dataset.st; body.querySelectorAll('[data-st]').forEach(y => y.setAttribute('aria-pressed', String(y === x))); });
    const v = id => (body.querySelector(id) || {}).value || '';
    const collect = () => ({name:v('#bn').trim(), link:v('#bl').trim(), from:v('#bf'), ...(kind === 'stay' ? {to:v('#bt'), place:v('#bp').trim()} : {time:v('#bt').trim(), to:''}),
      cost:v('#bc'), cur:v('#bcu') || 'AUD', paid:v('#bpd'), status, cancelBy:v('#bcb'), payBy:v('#bpb'), payNote:v('#bpn').trim(), ref:v('#br').trim(), notes:v('#bno').trim()});
    body.querySelector('#bgo').onclick = () => { const vals = collect();
      if(kind === 'stay' && vals.from && vals.to && vals.to <= vals.from) return toast('Check out needs to be after check in');
      if(vals.link && !/^https?:\/\//i.test(vals.link)) vals.link = 'https://' + vals.link;
      const id = b.id || F.uid('b'); put('trip_bookings', {...b, ...vals, id, kind, trip:t.id, at:b.at || Date.now()});
      if(kind === 'stay' && vals.place && !(t.places || []).includes(vals.place)) patch('trip_trips', t.id, {places:[...(t.places || []), vals.place]});
      logIt(t.id, `${isNew ? 'added' : 'updated'} ${vals.name || kindOf(kind)[1].toLowerCase()}${!isNew && status !== b.status ? ` (${{idea:'not booked', booked:'booked', paid:'paid', cancelled:'cancelled'}[status]})` : ''}`);
      closeSheet(); toast(isNew ? 'Added ✓' : 'Saved ✓'); };
    const d = body.querySelector('#bdel'); if(d) d.onclick = () => confirmSheet(`Delete ${b.name || 'this booking'}?`, 'It comes off the budget and the day-by-day plan.', 'Delete', () => { del('trip_bookings', b.id); logIt(t.id, `deleted ${b.name || 'a booking'}`); });
  });
}

function creditSheet(t, c){
  const isNew = !c.id;
  openSheet(isNew ? 'Add a credit or refund' : 'Edit credit', `<label class="l" for="cw">What</label><input class="f" id="cw" value="${esc(c.what || '')}" placeholder="e.g. Qantas flight credit">
    <div class="grid2"><div><label class="l" for="ca">Credit amount</label><input class="f" id="ca" inputmode="decimal" value="${num(c.credit) ? esc(c.credit) : ''}"></div><div><label class="l" for="cu">Amount used</label><input class="f" id="cu" inputmode="decimal" value="${num(c.used) ? esc(c.used) : ''}"></div></div>
    <div class="grid2"><div><label class="l" for="cv">Valid until</label><input class="f" id="cv" type="date" value="${esc(c.validUntil || '')}"></div><div><label class="l" for="crf">Reference number</label><input class="f" id="crf" value="${esc(c.ref || '')}"></div></div>
    <label class="l" for="cno">Notes</label><textarea class="f" id="cno">${esc(c.note || '')}</textarea>
    <button class="btn wide" type="button" id="cgo">${isNew ? 'Add' : 'Save'}</button>${isNew ? '' : '<button class="btn soft wide" type="button" id="cdel">Delete</button>'}`, body => {
    const v = id => body.querySelector(id).value;
    body.querySelector('#cgo').onclick = () => { const what = v('#cw').trim(); if(!what) return toast('What is the credit for?');
      put('trip_credits', {...c, id:c.id || F.uid('r'), trip:t.id, what, credit:v('#ca'), used:v('#cu'), validUntil:v('#cv'), ref:v('#crf').trim(), note:v('#cno').trim()});
      logIt(t.id, `${isNew ? 'added' : 'updated'} a credit: ${what}`); closeSheet(); };
    const d = body.querySelector('#cdel'); if(d) d.onclick = () => { del('trip_credits', c.id); closeSheet(); };
  });
}

function toOurList(t, it){
  const L = [['groceries','🥦 Groceries'],['home','🏠 Home'],['kids','🧸 Kids'],['clothes','👕 Clothes']];
  openSheet('Send to Our List', `<p class="note" style="margin-top:0">“${esc(it.text)}” goes on this list in Our List:</p><div class="chips">${L.map(([k, l]) => `<button class="chip" type="button" data-ol="${k}">${l}</button>`).join('')}</div>`, body => {
    body.querySelectorAll('[data-ol]').forEach(b => b.onclick = () => {
      put('shop_items', {id:F.uid('i'), text:it.text, qty:'', list:b.dataset.ol, aisle:'Other', done:false, need:'now', at:Date.now(), by:me, note:`For ${t.name}`});
      patch('trip_items', it.id, {sent:b.dataset.ol, done:true}); closeSheet(); toast('Added to Our List ✓'); });
  });
}

function copyPackSheet(t){
  const others = D.trips.filter(o => o.id !== t.id && ofTrip(D.items, o.id).some(i => i.list === 'pack'));
  if(!others.length) return toast('No other trip has a packing list yet');
  openSheet('Copy a packing list', `<p class="note" style="margin-top:0">Adds every item (unticked) for each person. Items already on this list are skipped.</p><div class="chips">${others.map(o => `<button class="chip" type="button" data-cp="${esc(o.id)}">${esc(o.name)}</button>`).join('')}</div>`, body => {
    body.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => {
      const have = new Set(ofTrip(D.items, t.id).filter(i => i.list === 'pack').map(i => (i.who || 'Everyone') + '|' + i.text.toLowerCase()));
      const add = ofTrip(D.items, b.dataset.cp).filter(i => i.list === 'pack' && !have.has((i.who || 'Everyone') + '|' + i.text.toLowerCase()));
      add.forEach(i => put('trip_items', {...i, id:F.uid('i'), trip:t.id, done:false, at:Date.now()}));
      logIt(t.id, `copied ${add.length} packing items`); closeSheet(); toast(`${add.length} items added`); });
  });
}


/* ---------- Packing lists (any occasion, with or without a trip) ----------
   Saved in trip_packlists as one document per list: the answers (opts) and the items,
   so both of us can tick things off as we pack. A list can be kept as a template
   (tpl:true) to start from next time, or copied into a trip's Packing tab. */
const whoE = w => (WHO.find(x => x[0] === w) || [, w === 'Kids' ? '🧒' : w === 'Adults' ? '🧑' : '🧺'])[1];
const packDone = l => (l.items || []).filter(i => i.done).length;
function packHome(){
  const lists = D.packs.filter(l => !l.tpl).sort((a, b) => (b.at || 0) - (a.at || 0)), tpls = D.packs.filter(l => l.tpl);
  const card = l => { const n = (l.items || []).length, d = packDone(l);
    return `<a class="pk" href="#pack/${esc(l.id)}"><span class="pke">${esc(l.e || '🧳')}</span><span class="grow"><b>${esc(l.name)}</b><span class="s">${esc(packNights(l.opts && l.opts.nights || 0))}${n ? ` · ${d} of ${n} packed` : ''}</span><span class="bar" style="margin-top:6px"><i style="width:${n ? d / n * 100 : 0}%"></i></span></span></a>`; };
  return `<a class="back" href="#">← All getaways</a><p class="mono" style="margin-top:12px">Pack once, tick together</p><h1 class="big" style="color:var(--hot);margin-bottom:4px">Packing lists</h1>
    <p class="note" style="margin-top:0">Pick an occasion, tweak who’s coming and how long, and get a list that fits. Tick things off as you pack, and keep your favourites as templates.</p>
    <h2 class="mono" style="margin:22px 0 10px">Start a new list</h2>
    <div class="occ">${OCCASIONS.map(o => `<button class="oc" type="button" data-occ="${o.id}"><span aria-hidden="true">${o.e}</span><b>${esc(o.name)}</b><span class="s">${esc(packNights(o.nights))}${o.mode === 'fly' ? ' · flying' : ''}</span></button>`).join('')}
      <button class="oc dash" type="button" data-occ="custom"><span aria-hidden="true">✏️</span><b>Something else</b><span class="s">Choose it all</span></button></div>
    ${tpls.length ? `<h2 class="mono" style="margin:26px 0 10px">⭐ My templates</h2><div class="pks">${tpls.map(l => `<div class="pk"><span class="pke">${esc(l.e || '⭐')}</span><span class="grow"><b>${esc(l.name)}</b><span class="s">${(l.items || []).length} things · ${esc(packNights(l.opts && l.opts.nights || 0))}</span></span>
        <button class="btn sm" type="button" data-fromtpl="${esc(l.id)}">Use</button><a class="btn soft sm" href="#pack/${esc(l.id)}" aria-label="Edit ${esc(l.name)}">✏️ Edit</a></div>`).join('')}</div>
      <p class="note"><b>Use</b> starts a fresh list with everything unticked. <b>Edit</b> changes the template itself: add or remove things, rename it, or duplicate it.</p>` : ''}
    <h2 class="mono" style="margin:26px 0 10px">Our lists</h2>
    ${lists.length ? `<div class="pks">${lists.map(card).join('')}</div>` : '<p class="note">Your packing lists will show here.</p>'}
`;
}
function packSheet(pre, trip){
  const o = {nights:0, mode:'drive', intl:false, where:[], weather:'mild', who:['Thea','Nathan','Thomas','Isabel'], name:'', e:'🧳', ...pre};
  const chip = (attr, v, on, label) => `<button class="chip" type="button" ${attr}="${v}" aria-pressed="${on}">${label}</button>`;
  const draw = () => openSheet(trip ? `Packing for ${trip.name}` : `${o.e} New packing list`, `
    ${trip ? '' : `<label class="l" for="pkName">Name</label><input class="f" id="pkName" value="${esc(o.name)}" placeholder="e.g. Victor Harbor beach day">`}
    <label class="l" for="pkN">How many nights?</label><div class="chips" style="align-items:center"><button class="chip" type="button" data-pn="-1" aria-label="One less night">−</button><input class="f" id="pkN" inputmode="numeric" value="${o.nights}" style="width:70px;text-align:center"><button class="chip" type="button" data-pn="1" aria-label="One more night">+</button><span class="note">${o.nights == 0 ? 'Day trip' : ''}</span></div>
    <p class="l">Getting there</p><div class="chips">${PMODES.map(([v, e, l]) => chip('data-pmode', v, o.mode === v, e + ' ' + l)).join('')}</div>
    ${o.mode === 'fly' ? `<label class="tick" style="margin-top:8px"><input type="checkbox" id="pkIntl" ${o.intl ? 'checked' : ''}> Overseas (passports, adapters…)</label>` : ''}
    <p class="l">Where</p><div class="chips">${WHERE.map(([v, e, l]) => chip('data-pwhere', v, o.where.includes(v), e + ' ' + l)).join('')}</div>
    <p class="l">Weather</p><div class="chips">${WEATHER.map(([v, e, l]) => chip('data-pwx', v, o.weather === v, e + ' ' + l)).join('')}</div>
    <p class="l">Who’s coming</p><div class="chips">${WHO.map(([v, e]) => chip('data-pwho', v, o.who.includes(v), e + ' ' + v)).join('')}</div>
    <button class="btn wide" type="button" id="pkGo">${trip ? '✨ Add to this trip’s packing' : '✨ Make my list'}</button>`, b => {
      const read = () => { const n = b.querySelector('#pkName'); if(n) o.name = n.value; o.nights = Math.max(0, Math.min(60, parseInt(b.querySelector('#pkN').value) || 0)); const i = b.querySelector('#pkIntl'); if(i) o.intl = i.checked; };
      b.querySelectorAll('[data-pn]').forEach(x => x.onclick = () => { read(); o.nights = Math.max(0, o.nights + +x.dataset.pn); draw(); });
      b.querySelectorAll('[data-pmode]').forEach(x => x.onclick = () => { read(); o.mode = x.dataset.pmode; draw(); });
      b.querySelectorAll('[data-pwhere]').forEach(x => x.onclick = () => { read(); const v = x.dataset.pwhere; o.where = o.where.includes(v) ? o.where.filter(w => w !== v) : [...o.where, v]; draw(); });
      b.querySelectorAll('[data-pwx]').forEach(x => x.onclick = () => { read(); o.weather = x.dataset.pwx; draw(); });
      b.querySelectorAll('[data-pwho]').forEach(x => x.onclick = () => { read(); const v = x.dataset.pwho; o.who = o.who.includes(v) ? o.who.filter(w => w !== v) : [...o.who, v]; draw(); });
      b.querySelector('#pkGo').onclick = () => { read();
        if(!o.who.filter(w => w !== 'Dog').length) return toast('Pick who’s coming');
        const items = buildList(o);
        if(trip){ const n = packIntoTrip(trip, items); closeSheet(); toast(`${n} things added to the packing lists ✓`); return; }
        const id = F.uid('pk'), name = o.name.trim() || `${o.e} ${o.label || 'Packing list'} · ${nice(TODAY())}`;
        const {label, ...opts} = o;
        put('trip_packlists', {id, name, e:o.e, opts, items, at:Date.now(), by:me}); D.packs = [...D.packs, {id, name, e:o.e, opts, items}];
        closeSheet(); location.hash = 'pack/' + id; };
    });
  draw();
}
// Trip packing lists are per person: kids' lines go to each child, shared things to Everyone
function packIntoTrip(trip, items){
  const have = new Set(ofTrip(D.items, trip.id).filter(i => i.list === 'pack').map(i => (i.who || 'Everyone') + '|' + i.text.toLowerCase()));
  let n = 0;
  items.forEach(it => {
    const text = (it.who === 'Dog' ? '🐕 ' : '') + it.t + (it.q ? ' ' + it.q : '');
    const whos = it.who === 'Kids' ? PKIDS : ['Thea','Nathan','Thomas','Isabel'].includes(it.who) ? [it.who] : ['Everyone'];
    whos.forEach(w => { if(have.has(w + '|' + text.toLowerCase())) return; have.add(w + '|' + text.toLowerCase());
      put('trip_items', {id:F.uid('i'), trip:trip.id, list:'pack', who:w, text, done:false, at:Date.now() + n, by:me}); n++; });
  });
  logIt(trip.id, `added ${n} packing items from a template`);
  return n;
}
function packView(l){
  if(!l) return loaded ? '<p class="empty">That packing list has gone. <a href="#pack">Back to packing lists</a></p>' : '<p class="empty">Loading…</p>';
  const items = l.items || [], o = l.opts || {}, F2 = route.pwho, whos = [...new Set(items.map(i => i.who))];
  const shown = F2 ? items.filter(i => i.who === F2) : items, d = packDone(l);
  const row = i => `<div class="row ${i.done ? 'done' : ''}"><input type="checkbox" class="chk" id="pi-${esc(i.id)}" data-ptick="${esc(i.id)}" ${i.done ? 'checked' : ''}>
      <label class="grow" for="pi-${esc(i.id)}"><b style="font-weight:500">${esc(i.t)}</b>${i.q ? ` <span class="q">${esc(i.q)}</span>` : ''}</label>
      <span class="who" title="${esc(i.who)}">${whoE(i.who)} ${esc(i.who)}</span>
      <button class="x" type="button" data-pdel="${esc(i.id)}" aria-label="Remove ${esc(i.t)}" style="width:34px;height:34px;font-size:16px">×</button></div>`;
  const groups = PCATS.map(([c, e, n]) => { const r = shown.filter(i => i.cat === c); if(!r.length) return '';
    return `<div class="card pkc"><div style="display:flex;justify-content:space-between;align-items:baseline"><b>${e} ${esc(n)}</b><span class="s">${r.filter(i => i.done).length} / ${r.length}</span></div>${r.map(row).join('')}</div>`; }).join('');
  const tags = [packNights(o.nights || 0), (PMODES.find(m => m[0] === o.mode) || [])[2], o.intl ? 'Overseas' : '', ...(o.where || []).map(w => (WHERE.find(x => x[0] === w) || [])[2]), (WEATHER.find(x => x[0] === o.weather) || [])[2]].filter(Boolean);
  return `<a class="back" href="#pack">← Packing lists</a>
    <div class="pkhead"><span class="pke big2">${esc(l.e || '🧳')}</span><div class="grow"><h1 class="big" style="margin:0">${esc(l.name)}</h1>
      <div class="chips" style="margin-top:6px">${l.tpl ? '<span class="chip">⭐ Template</span>' : ''}${tags.map(t => `<span class="chip">${esc(t)}</span>`).join('')}${(o.who || []).map(w => `<span class="chip">${whoE(w)} ${esc(w)}</span>`).join('')}</div></div></div>
    ${l.tpl ? `<div class="card lilac" style="margin-top:14px"><b>⭐ You’re editing a template</b><p class="note" style="margin:4px 0 0">Anything you add or remove here is kept for next time. Ticks don’t matter on a template: tap <b>Use this template</b> to start a fresh list to pack from.</p><button class="btn sm" type="button" data-fromtpl="${esc(l.id)}" style="margin-top:8px">▶ Use this template</button></div>` : ''}
    <div class="card butter" style="margin-top:14px"><div style="display:flex;justify-content:space-between;font-weight:700"><span>${d} of ${items.length} packed</span><span>${items.length ? Math.round(d / items.length * 100) : 0}%</span></div><div class="bar" style="margin-top:6px"><i style="width:${items.length ? d / items.length * 100 : 0}%"></i></div>
      ${d === items.length && items.length ? '<p style="margin:8px 0 0;font-weight:700">All packed! Have the best time 🎉</p>' : ''}</div>
    <div class="chips" style="margin:14px 0" role="group" aria-label="Show packing for"><button class="chip" type="button" data-pfilter="" aria-pressed="${!F2}">Everything</button>${whos.map(w => `<button class="chip" type="button" data-pfilter="${esc(w)}" aria-pressed="${F2 === w}">${whoE(w)} ${esc(w)}</button>`).join('')}</div>
    <div class="pkgrid">${groups || '<p class="note">Nothing here yet.</p>'}</div>
    <form class="addrow card" id="pkAdd" style="margin-top:14px"><label class="sr" for="pkText">Add something</label><input class="f" id="pkText" name="text" placeholder="Add something…" autocomplete="off">
      <label class="sr" for="pkWho">For</label><select class="f" id="pkWho" style="flex:0 0 130px">${[...new Set([...(o.who || []), 'Everyone'])].map(w => `<option ${w === (F2 || 'Everyone') ? 'selected' : ''}>${esc(w)}</option>`).join('')}</select>
      <label class="sr" for="pkCat">Section</label><select class="f" id="pkCat" style="flex:0 0 150px">${PCATS.map(([c, e, n]) => `<option value="${c}">${e} ${esc(n)}</option>`).join('')}</select><button class="btn sm" type="submit">Add</button></form>
    <div class="chips" style="margin-top:16px"><button class="btn soft sm" type="button" data-preset="1">↺ Untick everything</button>
      ${D.trips.some(t => !t.to || t.to >= TODAY()) ? '<button class="btn soft sm" type="button" data-ptotrip="1">✈️ Add to a trip</button>' : ''}
      <button class="btn soft sm" type="button" data-ptpl="1">${l.tpl ? '☆ Stop using as a template' : '⭐ Keep as a template'}</button>
      <button class="btn soft sm" type="button" data-pdup="1">⧉ ${l.tpl ? 'Duplicate template' : 'Copy this list'}</button><button class="btn soft sm" type="button" data-pren="1">✏️ Rename</button>
      <button class="btn soft sm" type="button" data-pkill="1">🗑 Delete list</button></div>`;
}
const savePack = (l, items) => { l.items = items; patch('trip_packlists', l.id, {items}); render(); };

/* ---------- Toast ---------- */
let toastT = null;
let undoFn = null;
function toast(msg, undo){ const el = $('#toast'); el.textContent = msg; undoFn = undo || null; el.classList.toggle('act', !!undo);
  if(undo){ const b = document.createElement('button'); b.type = 'button'; b.dataset.undo = ''; b.textContent = 'Undo'; el.appendChild(b); }
  el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => { el.classList.remove('show', 'act'); undoFn = null; }, undo ? 9000 : 2600); }

/* ---------- Events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); if(!t || t.closest('#sheet') && !t.matches('[data-close],[data-openfile],[data-attachto]')) return;
  const d = t.dataset, trip = route.trip && tripById(route.trip);
  if(t.id === 'newTrip') return newTripSheet();
  if(t.id === 'out'){ F.logOut(); return; }
  if(d.stylePick){ F.saveStyle(user && user.email, d.stylePick); return render(); }
  if(d.tab && trip){ return go(trip.id, d.tab); }
  if(d.dates){ const tt = tripById(d.dates); if(tt) datesSheet(tt); return; }
  if(d.tset){ const tt = tripById(d.tset); if(tt) tripSettings(tt); return; }
  if(d.list){ route.list = d.list; return render(); }
  if(d.occ){ const oc = OCCASIONS.find(o => o.id === d.occ); return packSheet(oc ? {nights:oc.nights, mode:oc.mode, where:[...oc.where], weather:oc.weather, e:oc.e, label:oc.name} : {e:'🧳'}); }
  if(d.fromtpl){ const tp = D.packs.find(x => x.id === d.fromtpl); if(!tp) return; const id = F.uid('pk'), name = tp.name.replace(/ · .*$/, '') + ' · ' + nice(TODAY());
    const items = (tp.items || []).map(i => ({...i, done:false})); put('trip_packlists', {id, name, e:tp.e, opts:tp.opts || {}, items, at:Date.now(), by:me, from:tp.id}); D.packs = [...D.packs, {id, name, e:tp.e, opts:tp.opts, items}]; location.hash = 'pack/' + id; return; }
  const pk = route.pack && D.packs.find(x => x.id === route.pack);
  if(pk){
    if(d.pfilter != null){ route.pwho = d.pfilter; return render(); }
    if(d.pdel){ const gone = pk.items.find(i => i.id === d.pdel), before = pk.items; savePack(pk, pk.items.filter(i => i.id !== d.pdel)); return toast(`Removed ${gone ? gone.t : ''}`, () => savePack(pk, before)); }
    if(d.preset){ const before = pk.items; savePack(pk, pk.items.map(i => ({...i, done:false}))); return toast('Everything unticked: ready to pack again', () => savePack(pk, before)); }
    if(d.ptpl){ pk.tpl = !pk.tpl; patch('trip_packlists', pk.id, {tpl:pk.tpl}); render(); return toast(pk.tpl ? '⭐ Saved as a template' : 'No longer a template'); }
    if(d.pdup){ const id = F.uid('pk'), name = pk.name + ' (copy)', items = pk.items.map(i => ({...i, id:F.uid('p'), done:false})), tpl = !!pk.tpl;
      put('trip_packlists', {id, name, e:pk.e, opts:pk.opts || {}, items, at:Date.now(), by:me, ...(tpl ? {tpl:true} : {})}); D.packs = [...D.packs, {id, name, e:pk.e, opts:pk.opts, items, tpl}];
      location.hash = 'pack/' + id; toast(tpl ? 'Template duplicated: rename it and make it your own ✏️' : 'List copied'); return; }
    if(d.pren){ return openSheet('Rename', `<label class="l" for="rnName">Name</label><input class="f" id="rnName" value="${esc(pk.name)}"><label class="l">Icon</label><div class="chips">${['🧳','🏖️','🌳','🏊','🌙','🏡','🌏','⛺','❄️','✈️','🚗','⛪','🎄','🎂','🏕️','🐕'].map(e => `<button class="chip" type="button" data-rne="${e}" aria-pressed="${pk.e === e}">${e}</button>`).join('')}</div><button class="btn wide" type="button" id="rnGo">Save</button>`, b => {
      let e2 = pk.e || '🧳'; b.querySelectorAll('[data-rne]').forEach(x => x.onclick = () => { e2 = x.dataset.rne; b.querySelectorAll('[data-rne]').forEach(y => y.setAttribute('aria-pressed', y === x)); });
      b.querySelector('#rnGo').onclick = () => { const name = b.querySelector('#rnName').value.trim() || pk.name; pk.name = name; pk.e = e2; patch('trip_packlists', pk.id, {name, e:e2}); closeSheet(); render(); }; }); }
    if(d.pkill) return confirmSheet('Delete this packing list?', `“${pk.name}” will be gone for both of you.`, 'Delete', () => { del('trip_packlists', pk.id); D.packs = D.packs.filter(x => x.id !== pk.id); location.hash = 'pack'; });
    if(d.ptotrip){ const ups = D.trips.filter(t => !t.to || t.to >= TODAY());
      return openSheet('Add to a trip', `<p class="note" style="margin-top:0">Copies these into the trip’s Packing tab, sorted by person. Things already there are skipped.</p><div class="chips">${ups.map(t => `<button class="chip" type="button" data-pto="${esc(t.id)}">${esc(t.name)}</button>`).join('')}</div>`, b => {
        b.querySelectorAll('[data-pto]').forEach(x => x.onclick = () => { const t = tripById(x.dataset.pto); const n = packIntoTrip(t, pk.items); closeSheet(); toast(`${n} things added to ${t.name} ✓`); }); }); }
  }
  if(!trip) return;
  if(d.packfill){ const n = trip.from && trip.to ? Math.max(0, daysBetween(trip.from, trip.to)) : 2, fly = ofTrip(D.bookings, trip.id).some(b => b.kind === 'flight');
    return packSheet({nights:n, mode:fly ? 'fly' : 'drive', intl:fly && /zealand|nz|bali|fiji|overseas/i.test(trip.name + ' ' + (trip.places || []).join(' '))}, trip); }
  if(d.packcopy){ return openSheet('Add a saved packing list', `<p class="note" style="margin-top:0">Copies it into this trip, sorted by person.</p><div class="chips">${D.packs.map(l => `<button class="chip" type="button" data-pcp="${esc(l.id)}">${esc(l.e || '🧳')} ${esc(l.name)}</button>`).join('')}</div>`, b => {
      b.querySelectorAll('[data-pcp]').forEach(x => x.onclick = () => { const l = D.packs.find(y => y.id === x.dataset.pcp); const n = packIntoTrip(trip, l.items || []); closeSheet(); toast(`${n} things added ✓`); }); }); }
  if(d.newbook != null){ const [kind, date] = d.newbook.split('|'); return bookingSheet(trip, {kind, from:date || '', to:date ? addDays(date, 1) : ''}); }
  if(d.book){ const b = D.bookings.find(x => x.id === d.book); if(b) bookingSheet(trip, b); return; }
  if(d.credit != null){ return creditSheet(trip, D.credits.find(x => x.id === d.credit) || {}); }
  if(d.tolist){ const it = D.items.find(x => x.id === d.tolist); if(it) toOurList(trip, it); return; }
  if(d.travel){ travelOpen.add(d.travel); render(); const to = document.getElementById(`c-${d.travel}-whereTo`); if(to) to.focus(); return; }
  if(d.estimate){ return estimateDrive(trip, d.estimate); }
  if(d.moveday){ return moveSheet(trip, d.moveday); }
  if(d.mode){ const [day, m] = d.mode.split('|'), id = trip.id + '_' + day; D.days[id] = {...(D.days[id] || {}), id, trip:trip.id, date:day, mode:m}; put('trip_days', D.days[id]);
    logIt(trip.id, `marked ${nice(day)} as ${{drive:'a driving day', fly:'a flying day', other:'travel by other means'}[m]}`); return render(); }
  if(d.undo != null){ const u = undoFn; undoFn = null; $('#toast').classList.remove('show', 'act'); if(u) u(); return; }
  if(d.copypack) return copyPackSheet(trip);
  if(d.openfile){ const f = D.files.find(x => x.id === d.openfile); if(f) fileSheet(trip, f); return; }
  if(d.attachto != null){ return pickFiles(trip, d.attachto); }
  if(d.addlink != null){ return linkSheet(trip, d.addlink); }
  if(d.suggest){ const [name, cat] = d.suggest.split('|'); put('trip_costs', {id:F.uid('c'), trip:trip.id, name, cat, amount:'', cur:'AUD', paid:false, at:Date.now()}); logIt(trip.id, `added ${name} to the budget`); return; }
  if(d.del){ const [c, id] = d.del.split('|'); const row = (c === 'trip_days' ? Object.values(D.days) : D[{trip_items:'items', trip_costs:'costs'}[c]] || []).find(x => x.id === id);
    del(c, id); if(row && c !== 'trip_days') logIt(trip.id, `removed ${row.text || row.name || 'an item'}`); return; }
});
document.addEventListener('change', e => {
  const el = e.target, trip = route.trip && tripById(route.trip);
  if(el.dataset.ptick){ const pk = D.packs.find(x => x.id === route.pack); if(pk) savePack(pk, pk.items.map(i => i.id === el.dataset.ptick ? {...i, done:el.checked} : i)); return; }
  if(!trip || el.closest('#sheet')) return;
  if(el.dataset.day && (el.dataset.f === 'where' || el.dataset.f === 'whereTo')){ const d = el.dataset.day, id = trip.id + '_' + d, cur = D.days[id] || {};
    const fromEl = document.getElementById(`c-${d}-where`), toEl = document.getElementById(`c-${d}-whereTo`), w = whereOf(cur);
    let from = fromEl ? fromEl.value.trim() : w.from; const to = toEl ? toEl.value.trim() : w.to;
    if(to && !from) from = startPlace(trip, d);   // a travel day starts where the day before ended
    if(from === (cur.where || '') && to === (cur.whereTo || '')) return;
    D.days[id] = {...cur, id, trip:trip.id, date:d, where:from, whereTo:to}; put('trip_days', D.days[id]);
    const newPlaces = [from, to].filter(p => p && !(trip.places || []).includes(p)); if(newPlaces.length) patch('trip_trips', trip.id, {places:[...(trip.places || []), ...newPlaces]});
    if(!to) travelOpen.delete(d);
    if(from || to) logIt(trip.id, `${to ? 'set a travel day' : 'set where you’ll be'} on ${nice(d)}: ${to ? (from || startPlace(trip, d) || '…') + ' → ' + to : from}`);
    return; }
  if(el.dataset.day){ const d = el.dataset.day, f = el.dataset.f, id = trip.id + '_' + d, val = f === 'cost' ? (el.value.trim() ? String(num(el.value)) : '') : el.value.trim();
    const cur = D.days[id] || {}; if((cur[f] || '') === val) return;
    D.days[id] = {...cur, id, trip:trip.id, date:d, [f]:val};
    put('trip_days', D.days[id]);
    if(f === 'where' && val && !(trip.places || []).includes(val)) patch('trip_trips', trip.id, {places:[...(trip.places || []), val]});
    if(val) logIt(trip.id, `${{where:'set where you’ll be', travel:'added travel', doing:'added plans', food:'added food', cost:'added a cost', notes:'added a note', km:'set the distance', drive:'set the drive time'}[f]} on ${nice(d)}${f === 'cost' ? '' : ': ' + val.slice(0, 40)}${f === 'km' ? ' km' : ''}`);
    return; }
  if(el.dataset.cost){ const c = D.costs.find(x => x.id === el.dataset.cost); if(!c) return; const f = el.dataset.f, val = f === 'amount' ? (el.value.trim() ? String(num(el.value)) : '') : el.value;
    patch('trip_costs', c.id, {[f]:val}); if(f === 'amount' && val) logIt(trip.id, `priced ${c.name}: ${money(aud(val, c.cur, trip))}`); return; }
  if(el.dataset.costpaid){ const c = D.costs.find(x => x.id === el.dataset.costpaid); patch('trip_costs', el.dataset.costpaid, {paid:el.checked}); if(c && el.checked) logIt(trip.id, `paid ${c.name}`); return; }
  if(el.dataset.tick){ const it = D.items.find(x => x.id === el.dataset.tick); patch('trip_items', el.dataset.tick, {done:el.checked}); if(it && el.checked && it.list === 'todo') logIt(trip.id, `ticked off ${it.text}`); return; }
  if(el.dataset.ideaday){ const it = D.items.find(x => x.id === el.dataset.ideaday), d = el.value; if(!it || !d) return;
    const id = trip.id + '_' + d, cur = D.days[id] || {}, doing = [cur.doing, it.text].filter(Boolean).join(', ');
    D.days[id] = {...cur, id, trip:trip.id, date:d, doing}; put('trip_days', D.days[id]); del('trip_items', it.id); logIt(trip.id, `added ${it.text} to ${nice(d)}`); toast(`Added to ${nice(d)} ✓`); el.blur(); return; }
});
document.addEventListener('submit', e => {
  const f = e.target, trip = route.trip && tripById(route.trip);
  if(f.id === 'pkAdd'){ e.preventDefault(); const pk = D.packs.find(x => x.id === route.pack), text = f.elements.text.value.trim(); if(!pk || !text) return;
    savePack(pk, [...pk.items, {id:F.uid('p'), t:text, who:f.querySelector('#pkWho').value, cat:f.querySelector('#pkCat').value, q:'', done:false}]); const inp = $('#pkText'); if(inp) inp.focus(); return; }
  if(!trip) return; e.preventDefault();
  const text = (f.elements.text && f.elements.text.value || '').trim(); if(!text) return;
  if(f.dataset.addcost){ put('trip_costs', {id:F.uid('c'), trip:trip.id, name:text, cat:'other', amount:'', cur:'AUD', paid:false, at:Date.now()}); logIt(trip.id, `added ${text} to the budget`); }
  else if(f.dataset.add){ const list = f.dataset.add; put('trip_items', {id:F.uid('i'), trip:trip.id, list, text, done:false, at:Date.now(), by:me, ...(f.dataset.who ? {who:f.dataset.who} : {}), ...(f.elements.due && f.elements.due.value ? {due:f.elements.due.value} : {})});
    if(list !== 'pack') logIt(trip.id, `added “${text}” to ${{todo:'to do', buy:'to buy', remember:'remember', ideas:'ideas'}[list] || 'a list'}`); }
  f.reset(); const inp = f.querySelector('input[name="text"]'); if(inp) inp.focus();
});

/* ---------- Start ---------- */
let loaded = false, renderSoon = null;
const soon = () => { clearTimeout(renderSoon); renderSoon = setTimeout(render, 40); };
function start(){
  $('#signin').onclick = () => F.signIn().catch(() => $('#gatemsg').textContent = 'Sign-in didn’t work. Please try again.');
  F.watchUser(async (u, why) => {
    user = u;
    if(!u){ $('#gate').hidden = false; $('#shell').hidden = true; if(why === 'noConfig') $('#gatemsg').textContent = 'This app isn’t connected yet.'; return; }
    me = F.DEMO ? 'You' : (String(u.displayName || u.email || 'Someone').split(/[ @]/)[0] || 'Someone');
    $('#gate').hidden = true; $('#shell').hidden = false; F.setOwner(u.email); F.loadStyle(u.email).then(render);
    readHash();
    try{ await F.seedOnce('getaways-past-1', PAST_WRITES); }catch(e){ /* tries again next time */ }
    const L = (c, k, map) => F.listen(c, rows => { D[k] = map ? map(rows) : rows; if(c === 'trip_trips') loaded = true; soon(); }, () => { if(c.startsWith('trip_')) toast('Couldn’t load your getaways. Check you’re signed in.'); });
    L('trip_trips', 'trips'); L('trip_days', 'days', rows => Object.fromEntries(rows.map(r => [r.id, r]))); L('trip_bookings', 'bookings'); L('trip_costs', 'costs');
    L('trip_items', 'items'); L('trip_credits', 'credits'); L('trip_log', 'log'); L('trip_files', 'files');
    L('budget_goals', 'goals'); L('budget_goallog', 'goallog'); L('trip_packlists', 'packs');
    render();
  });
}
start();
