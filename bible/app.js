/* Through the Bible 2027 (asked 22 Dec 2026).
   Nathan's chronological plan, one reading each weekday, weekends for catch-up.
   Ticks are private to whoever is signed in ("~" collection), so Thea can follow it too. */
import * as F from '../family.js';
import { DAYS, ERAS, PLAN_NAME } from './plan.js';

const $ = s => document.querySelector(s), esc = F.esc;
const MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const WD = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const VERSIONS = ['NIV','ESV','NLT','CSB','KJV','NKJV','NASB'];
const S = { st:{ticks:{}, version:'NIV'}, open:{}, loaded:false, filter:'all' };

const todayISO = () => F.isoDate(new Date());
const parse = iso => { const [y,m,d] = iso.split('-').map(Number); return new Date(y, m-1, d); };
const nice = iso => { const d = parse(iso); return `${WD[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()].slice(0,3)}`; };
const done = n => !!(S.st.ticks||{})[n];
const eraOf = n => { let e = ERAS[0][1]; ERAS.forEach(([s,name]) => { if(n >= s) e = name; }); return e; };
const link = ref => `https://www.biblegateway.com/passage/?search=${encodeURIComponent(ref.replace(/–/g,'-'))}&version=${encodeURIComponent(S.st.version||'NIV')}`;
const doneCount = () => DAYS.filter(d => done(d[0])).length;
// Readings dated today or earlier that aren't ticked yet
const behind = () => DAYS.filter(d => d[1] < todayISO() && !done(d[0]));
const todays = () => DAYS.find(d => d[1] === todayISO());
const nextUp = () => DAYS.find(d => !done(d[0]));

let saveT;
function save(){ clearTimeout(saveT); saveT = setTimeout(() => F.put('~bible', {id:'state', ...S.st}).catch(() => toast('Couldn’t save. Check you’re signed in.')), 250); }
let toastT; function toast(m){ const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2400); }

function refs(d){
  return `<a href="${link(d[2])}" target="_blank" rel="noopener">${esc(d[2])}</a><span class="extra"><a href="${link(d[3])}" target="_blank" rel="noopener">${esc(d[3])}</a> · <a href="${link(d[4])}" target="_blank" rel="noopener">${esc(d[4])}</a></span>`;
}

function heroCard(){
  const t = todayISO(), first = DAYS[0][1], last = DAYS[DAYS.length-1][1], b = behind(), td = todays(), nx = nextUp();
  if(doneCount() === DAYS.length) return `<div class="card big"><p class="eyebrow">All done</p><h2 class="title">The whole Bible, cover to cover. 🙌</h2><p class="muted">261 readings finished. Well done.</p></div>`;
  if(t < first) return `<div class="card big"><p class="eyebrow">Starts ${nice(first)} 2027</p><h2 class="title">${esc(nx[2])}</h2><p class="muted">${esc(nx[3])} · ${esc(nx[4])}</p><div class="row"><a class="btn" href="${link(nx[2])}" target="_blank" rel="noopener">Read ahead ↗</a></div></div>`;
  const d = td && !done(td[0]) ? td : nx, weekend = [0,6].includes(new Date().getDay());
  const label = td && d === td ? `Today · ${nice(t)}` : weekend ? `Weekend · catch-up` : t > last ? 'Still to read' : 'Up next';
  return `<div class="card big"><div class="cardtop"><p class="eyebrow">${label}</p><span class="era">${esc(eraOf(d[0]))}</span></div>
    <h2 class="title"><a href="${link(d[2])}" target="_blank" rel="noopener">${esc(d[2])}</a></h2>
    <p class="muted"><a href="${link(d[3])}" target="_blank" rel="noopener">${esc(d[3])}</a> · <a href="${link(d[4])}" target="_blank" rel="noopener">${esc(d[4])}</a></p>
    <div class="row"><button class="btn" data-tick="${d[0]}">✓ Mark day ${d[0]} read</button><a class="btn line" href="${link(d[2] + '; ' + d[3] + '; ' + d[4])}" target="_blank" rel="noopener">Open all three ↗</a></div>
    ${b.length > 1 ? `<p class="note">${b.length} readings to catch up on${weekend ? ', and the weekend’s made for it' : ''}. <button class="link" data-jump="${b[0][0]}">Show the first</button></p>` : b.length === 1 && b[0] !== d ? `<p class="note">One reading to catch up on. <button class="link" data-jump="${b[0][0]}">Show it</button></p>` : ''}</div>`;
}

function draw(){
  const n = doneCount(), pct = Math.round(n / DAYS.length * 100), t = todayISO();
  const months = MON.map((m, i) => ({m, i, days: DAYS.filter(d => +d[1].slice(5,7) === i+1)}));
  const curM = t.startsWith('2027') ? +t.slice(5,7) - 1 : 0;
  let html = `<section class="mast"><div class="mtop"><a href="../">← The Johnston Home</a><span>${esc(PLAN_NAME)} · 2027</span></div>
    <h1>Through the<br>Bible</h1>
    ${document.documentElement.dataset.style==='green' ? '' : ''}<svg class="mark" viewBox="0 0 100 160" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3"><rect x="4" y="4" width="92" height="152" rx="46"/><rect x="16" y="16" width="68" height="128" rx="34" stroke-width="1.5"/><path d="M50 36v88M30 62h40" stroke-width="6"/></svg>
    <div class="prog"><div class="bar"><i style="width:${pct}%"></i></div><p><b>${n}</b> of ${DAYS.length} readings · ${pct}%</p></div></section>
  <div class="band" aria-hidden="true">${'IN THE BEGINNING · THE WORD · LAMP UNTO MY FEET · '.repeat(4)}</div>
  ${heroCard()}
  <div class="tools"><div class="seg" role="group" aria-label="Show"><button data-filter="all" aria-pressed="${S.filter==='all'}">All</button><button data-filter="todo" aria-pressed="${S.filter==='todo'}">Not read</button></div>
    <label class="ver">Bible <select data-version>${VERSIONS.map(v => `<option ${v===(S.st.version||'NIV')?'selected':''}>${v}</option>`).join('')}</select></label></div>
  <p class="small">Tap a reading to open it. Weekends are for catch-up, so there’s nothing set on Saturdays and Sundays.</p>`;
  html += months.map(({m, i, days}) => {
    const dn = days.filter(d => done(d[0])).length, open = S.open[i] ?? (i === curM);
    const list = S.filter === 'todo' ? days.filter(d => !done(d[0])) : days;
    let lastEra = null;
    return `<section class="month"><button class="mhead" data-month="${i}" aria-expanded="${open}"><span class="mname">${m}</span><span class="mcount">${dn} / ${days.length}</span><span class="mbar"><i style="width:${Math.round(dn/days.length*100)}%"></i></span></button>
      ${open ? `<ol class="days">${list.length ? list.map(d => { const era = eraOf(d[0]), head = era !== lastEra ? `<li class="erah">${esc(era)}</li>` : ''; lastEra = era;
        const late = d[1] < t && !done(d[0]), isT = d[1] === t;
        return head + `<li class="day ${done(d[0])?'on':''} ${isT?'today':''}" id="d${d[0]}"><button class="tk" data-tick="${d[0]}" aria-pressed="${done(d[0])}" aria-label="Day ${d[0]}: ${esc(d[2])}. ${done(d[0])?'Read':'Not read'}">${done(d[0])?'✓':''}</button>
          <div class="dt"><b>${d[0]}</b><span>${nice(d[1])}${isT?' · today':late?' · catch up':''}</span></div><div class="rd">${refs(d)}</div></li>`; }).join('') : '<li class="erah">All read this month ✓</li>'}</ol>` : ''}</section>`;
  }).join('');
  $('#main').innerHTML = html;
}

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return; const d = b.dataset;
  if(d.tick){ const k = +d.tick, ticks = {...(S.st.ticks||{})}; if(ticks[k]) delete ticks[k]; else ticks[k] = todayISO();
    S.st.ticks = ticks; draw(); save(); if(ticks[k]) toast(doneCount() % 10 === 0 ? `${doneCount()} readings done 🙌` : `Day ${k} read ✓`); return; }
  if(d.month){ const i = +d.month; S.open[i] = !(S.open[i] ?? (todayISO().startsWith('2027') ? +todayISO().slice(5,7)-1 === i : i === 0)); draw(); return; }
  if(d.filter){ S.filter = d.filter; draw(); return; }
  if(d.jump){ const n = +d.jump, day = DAYS[n-1], i = +day[1].slice(5,7)-1; S.open[i] = true; draw(); const el = $('#d'+n); if(el){ el.scrollIntoView({behavior:'smooth', block:'center'}); el.classList.add('flash'); } return; }
  if(b.id === 'signin') F.signIn && F.signIn().catch(() => toast('Sign-in didn’t work. Try again.'));
});
document.addEventListener('change', e => { if(e.target.dataset.version !== undefined){ S.st.version = e.target.value; draw(); save(); } });

F.watchUser(u => {
  if(!u){ $('#gate').hidden = false; $('#shell').hidden = true; return; }
  $('#gate').hidden = true; $('#shell').hidden = false; F.setOwner(u.email); F.loadStyle(u.email);
  F.listen('~bible', rows => { const r = rows.find(x => x.id === 'state'); S.st = {ticks:{}, version:'NIV', ...(r||{})}; S.loaded = true; draw(); }, () => toast('Couldn’t load your ticks. Check you’re signed in.'));
  draw();
});
