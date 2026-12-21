/* Goals & Grace (asked for 19 Dec 2026).
   My year: private to whoever is signed in ("~" collections), so Thea's and Nathan's spaces never mix.
   Us: shared couple goals, set each December, with the 5- and 10-year scorecards.
   Then & now: goals that keep coming back, finally got done, or get ticked every year. */
import * as F from '../family.js';
import { MY_YEARS, MY_EXTRA, US_PLANS, THEMES } from './data.js';

const $ = s => document.querySelector(s), esc = F.esc;
const S = { me:null, years:[], us:[], reflect:{}, usReflect:{}, tab:'me', loaded:{}, review:false, reflectWho:'me', reflectYear:null, pastOpen:{} };
const TABS = [['me','My year'],['us','Us'],['then','Then & now'],['reflect','Reflect'],['past','Past years']];
// [main colour, background, stripe] for each person's choice
const COLOURS = { crimson:['#D2294A','#FCD5E0','#F5A3B9'], tangerine:['#E8481C','#FDDCCB','#F7A889'], blue:['#4F68B8','#DCE3F6','#A3B3E3'], olive:['#5E6B24','#EEF0CF','#C9D86B'] };
const QUESTIONS = ['What am I most thankful for this year?','Where did I grow?','What surprised me?','What am I leaving behind?','What do I want more of next year?','A verse that carried me'];
const US_QUESTIONS = ['What are we most thankful for this year?','Our favourite memories','Where did we grow as a couple and family?','What do we want to leave behind?','What do we want more of next year?'];

/* ---------- Turning the written notes into goals ---------- */
function parse(id, text){
  const sections = []; let sec = null, grp = null, n = 0;
  const newGroup = (name, type='list') => { grp = {name, type, items:[]}; sec.groups.push(grp); };
  for(const raw of text.split('\n')){
    const line = raw.trim(); if(!line) continue;
    if(line.startsWith('## ')){ const [name, type] = line.slice(3).split(' | '); if(!sec){ sec = {name:'', groups:[]}; sections.push(sec); } newGroup(name.trim(), (type||'list').trim()); }
    else if(line.startsWith('# ')){ sec = {name:line.slice(2).trim(), groups:[]}; sections.push(sec); grp = null; }
    else if(line.startsWith('> ')){ if(grp) grp.note = line.slice(2); }
    else if(line.startsWith('- ')){
      let t = line.slice(2).trim(), s = '';
      if(t.endsWith('✓')){ s = 'y'; t = t.slice(0,-1).trim(); } else if(t.endsWith('✗')){ s = 'x'; t = t.slice(0,-1).trim(); }
      if(!grp) newGroup(sec.name);
      grp.items.push({id:`${id}-${++n}`, t, s});
    }
  }
  return sections;
}
const planFromSeed = (p, kind) => { const {text, ...rest} = p; return {...rest, kind, sections:parse(p.id, text)}; };

/* ---------- Helpers ---------- */
const allItems = p => (p.sections||[]).flatMap(s => s.groups.flatMap(g => g.items.map(i => ({...i, g, s}))));
const findItem = (p, iid) => { for(const s of p.sections||[]) for(const g of s.groups) for(const i of g.items) if(i.id === iid) return {s, g, i}; return null; };
const cur = () => S.years.filter(y => y.current).sort((a,b) => b.order-a.order)[0] || null;
const latestUs = (h, range) => S.us.filter(p => p.horizon === h && (!range || p.range === range)).sort((a,b) => b.year-a.year)[0];
const savePlan = (col, p) => F.put(col, p).catch(() => toast('Couldn’t save that. Check you’re signed in.'));
const colOf = p => p.kind === 'us' ? 'goals_us' : '~goals_years';
const planById = id => S.years.find(p => p.id === id) || S.us.find(p => p.id === id);
const ladderTop = g => { let top = null; g.items.forEach(i => { if(i.s === 'y' && /\d/.test(i.t)) top = i.t; }); return top; };
let toastT; function toast(m){ const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600); }

/* ---------- My year ---------- */
function tick(i){ return `<span class="tk ${i.s==='y'?'on':i.s==='x'?'no':''}" aria-hidden="true">${i.s==='y'?'✓':i.s==='x'?'✕':''}</span>`; }
function groupCard(p, g, editable){
  const done = g.items.filter(i => i.s === 'y').length;
  const add = editable ? `<button class="mini" data-additem="${p.id}" data-group="${esc(g.name)}" aria-label="Add a goal to ${esc(g.name)}">＋</button>` : '';
  if(g.type === 'ladder' || g.type === 'months'){
    const top = ladderTop(g);
    return `<article class="gcard"><div class="ghead"><span class="tag">${esc(g.name)}</span><span class="count">${done} / ${g.items.length}</span>${add}</div>
      ${g.note ? `<p class="gnote">${esc(g.note)}</p>` : ''}
      <div class="steps ${g.type}">${g.items.map(i => `<button class="step ${i.s==='y'?'on':''}" data-tick="${p.id}|${i.id}" aria-pressed="${i.s==='y'}" data-edit-hold="${p.id}|${i.id}">${esc(i.t)}</button>`).join('')}</div>
      ${g.type==='ladder' && top ? `<p class="hand sm">reached ${esc(top)} 🎉</p>` : ''}</article>`;
  }
  return `<article class="gcard"><div class="ghead"><span class="tag">${esc(g.name)}</span><span class="count">${done} / ${g.items.length}</span>${add}</div>
    <ul class="ilist">${g.items.map(i => `<li><button class="ib" data-tick="${p.id}|${i.id}" aria-pressed="${i.s==='y'}">${tick(i)}<span>${esc(i.t)}</span></button>${editable?`<button class="dots" data-edit="${p.id}|${i.id}" aria-label="Edit ${esc(i.t)}">⋯</button>`:''}</li>`).join('')}</ul></article>`;
}
function planBody(p, editable){
  return (p.sections||[]).map(s => `${s.name && !(s.groups.length===1 && s.groups[0].name===s.name) ? `<h3 class="sech">${esc(s.name)}</h3>` : ''}
    <div class="ggrid">${s.groups.map(g => groupCard(p, g, editable)).join('')}</div>`).join('');
}
function viewMe(){
  const m = S.me;
  if(!m || !m.who) return `<section class="card welcome"><p class="eyebrow">Welcome to Goals &amp; Grace</p><h2 class="big">Whose goals live here?</h2>
    <p>This space is private to the person signed in. Nobody else sees it, not even on the same family account.</p>
    <div class="row"><button class="btn" data-who="thea">I’m Thea: bring in my goals</button><button class="btn line" data-who="nathan">I’m Nathan: start fresh</button></div>
    <p class="small">Thea’s 30th to 33rd years come in exactly as written, with every tick.</p></section>`;
  const p = cur();
  const vdone = Object.values(m.verses||{}).filter(Boolean).length;
  const words = m.who === 'thea' ? 'Goals. Grace. Growth. Gratitude.' : (m.tagline || 'Goals. Grace. Growth. Gratitude.');
  return `<section class="hero">
    <div class="htext"><p class="eyebrow">Birthday to birthday · just for me</p>
      <h1 class="display">${esc(p ? p.title : 'My year')}</h1><p class="tagline">${esc(words)}</p>
      <div class="row"><button class="btn" data-addgoal="${p?p.id:''}">＋ Add a goal</button><button class="btn line" data-tab="then">🔁 Then &amp; now</button></div></div>
    <button class="wordwrap" data-word aria-label="Edit my word and verse for the year"><div class="badge">
      <svg viewBox="0 0 200 200" aria-hidden="true"><defs><path id="ring" d="M100,100 m-82,0 a82,82 0 1,1 164,0 a82,82 0 1,1 -164,0"/></defs>
      <text><textPath href="#ring">MY WORD FOR THE YEAR ✦ MY WORD FOR THE YEAR ✦ </textPath></text></svg>
      <div class="word"><div class="spark">✦</div><p class="wbig">${esc(m.word || 'Tap to choose')}</p>
      <p class="hand">${esc(m.verse || 'and a verse to carry it…')}</p></div></div></button></section>
  <div class="layout"><section class="mainc">
    ${m.who==='thea' || m.verseGoal ? `<article class="gcard verse"><div class="ghead"><span class="tag lime">Faith</span><span class="count big">${vdone}<small> / 52</small></span></div>
      <h3 class="gtitle">${esc(m.verseGoal || MY_EXTRA.verseGoal)}</h3><p class="small">Tap a square once you can say that week’s verse without looking.</p>
      <div class="sq52">${Array.from({length:52}, (_,k) => `<button class="sq ${m.verses&&m.verses[k+1]?'on':''}" data-verse="${k+1}" aria-pressed="${!!(m.verses&&m.verses[k+1])}" aria-label="Week ${k+1}"></button>`).join('')}</div></article>` : ''}
    <div class="h2row"><h2>This year’s goals</h2><span class="hand">mostly about who I’m becoming</span></div>
    ${p ? planBody(p, true) : `<p>No year started yet.</p>`}
    ${p ? `<p class="small" style="margin-top:18px">Tap ⋯ to edit, move to Then &amp; now, or delete a goal. Hold a ladder step to rename it.</p>` : ''}
  </section>
  <aside class="side">
    <section class="card mood"><div class="pal"><i style="background:var(--acc)"></i><i style="background:var(--accL2)"></i><i style="background:var(--acc)"></i><i style="background:var(--accL2)"></i><i style="background:var(--acc)"></i><i style="background:var(--accL2)"></i></div>
      <div class="pad"><h2>Mood board</h2><p class="small">My Pinterest board, a tap away.</p>
      ${m.pin ? `<a class="btn" href="${esc(m.pin)}" target="_blank" rel="noopener">Open on Pinterest ↗</a> ` : ''}<button class="link" data-pin>${m.pin?'Change link':'Add a Pinterest link'}</button></div></section>
    <section class="card pinkc"><h2>Before my birthday</h2><p class="hand">little jobs to get ready for next year</p>
      ${(m.before||[]).map((b,k) => `<label class="bb"><input type="checkbox" data-before="${k}" ${b.done?'checked':''}><span>${esc(b.t)}</span><button class="x" data-delbefore="${k}" aria-label="Remove ${esc(b.t)}">✕</button></label>`).join('')}
      <form class="addb" data-addbefore><input placeholder="Add a little job" aria-label="Add a little job"><button class="mini light" aria-label="Add">＋</button></form>
      <button class="btn dark" data-newyear style="margin-top:12px">Start my next year →</button></section>
    <section class="card"><h2>Check-in</h2><p class="small">Weekly habits and the monthly check-in live in their own app.</p><a class="btn line" href="../checkin/">Open Check-in →</a></section>
    <section class="card"><h2>My colour</h2><div class="row">${Object.entries(COLOURS).map(([k,c]) => `<button class="swatch" data-colour="${k}" aria-pressed="${(m.colour||'crimson')===k}" style="background:${c[0]}" aria-label="${k}"></button>`).join('')}</div></section>
  </aside></div>`;
}

/* ---------- Us ---------- */
const R = { done:['✅','Achieved'], going:['🔄','Still going'], changed:['🌿','Changed direction'] };
const rOf = i => i.r || (i.s === 'y' ? 'done' : '');
function scorecard(p, title, due){
  if(!p) return '';
  const secs = p.sections.map(s => { const its = s.groups.flatMap(g => g.items); return {s, its, done:its.filter(i => rOf(i)==='done').length}; });
  const all = p.sections.flatMap(s => s.groups.flatMap(g => g.items));
  const c = k => all.filter(i => rOf(i)===k).length, todo = all.filter(i => !rOf(i)).length;
  return `<article class="card score"><div class="ghead"><span class="tag ${due?'pink':''}">${due?'Due this December':`${p.horizon}-year plan`}</span><span class="small">${esc(p.range)}</span></div>
    <h3 class="gtitle">${esc(title)}</h3>
    <p class="scoreline"><b>${c('done')}</b> achieved · <b>${c('going')}</b> still going · <b>${c('changed')}</b> changed direction · <b>${todo}</b> to review</p>
    ${secs.map(({s, its, done}) => `<div class="srow"><span>${esc(s.name)}</span><div class="bar"><i style="width:${its.length?Math.round(done/its.length*100):0}%"></i></div><b>${done}/${its.length}</b></div>`).join('')}
    <details ${S.pastOpen['sc'+p.id]?'open':''} data-keep="sc${p.id}"><summary>Review together</summary>
      ${p.sections.map(s => `<h4>${esc(s.name)}</h4>${s.groups.flatMap(g => g.items).map(i => `<div class="rv"><p>${esc(i.t)}</p><div class="tri">${Object.entries(R).map(([k,[e,l]]) => `<button data-review="${p.id}|${i.id}|${k}" aria-pressed="${rOf(i)===k}">${e} ${l}</button>`).join('')}</div></div>`).join('')}`).join('')}
    </details></article>`;
}
function viewUs(){
  const now = S.us.filter(p => p.current).sort((a,b) => b.year-a.year)[0];
  const five = latestUs(5, 'December 2021 – December 2026'), ten = latestUs(10, 'December 2021 – December 2031');
  const five19 = latestUs(5, 'December 2019 – December 2024'), ten19 = latestUs(10, 'December 2019 – December 2029');
  return `<section class="hero us"><div class="htext"><p class="eyebrow">Thea &amp; Nathan · set each December</p><h1 class="display">Us</h1><p class="tagline">Goals for our marriage, family and home.</p>
    <div class="row"><button class="btn" data-newus>Plan our next year →</button><button class="btn line" data-tab="then">🔁 Then &amp; now</button></div></div></section>
  ${now ? `<article class="card"><div class="ghead"><span class="tag">This year</span><span class="small">${esc(now.range)}</span></div>
    <h3 class="gtitle">${esc(now.head.replace('✅ ',''))}</h3>${planBody(now, true)}
    ${now.sayings?.length ? `<div class="sayings">${now.sayings.map(s => `<p>${esc(s)}</p>`).join('')}</div>` : ''}</article>` : ''}
  <div class="h2row"><h2>5-year scorecard</h2><span class="hand">what we’ve achieved so far</span></div>
  ${scorecard(five, 'Five Year Goals', true)}
  ${scorecard(five19, 'Our first five-year plan', false)}
  <div class="h2row"><h2>10-year plans</h2></div>
  ${scorecard(ten, 'Ten Year Goals', false)}
  ${scorecard(ten19, 'Our first ten-year plan', false)}
  <p class="small">Each December’s notes are kept as they were in Past years. The scorecard uses the latest copy of each plan.</p>`;
}

/* ---------- Then & now ---------- */
function themeStats(){
  const plans = [...S.years.map(p => ({...p, who:'me'})), ...S.us.filter(p => p.horizon === 1).map(p => ({...p, who:'us'}))].sort((a,b) => a.order-b.order);
  const map = {};
  const add = (key, def, p, entry) => { const t = map[key] = map[key] || {...def, hits:{}}; const h = t.hits[p.id] = t.hits[p.id] || {p, items:[]}; h.items.push(entry); };
  const loose = {};
  plans.forEach(p => (p.sections||[]).forEach(s => s.groups.forEach(g => {
    if(g.type !== 'list'){
      const th = THEMES.find(t => t.group && t.group.test(g.name.toLowerCase()));
      if(th){ const top = ladderTop(g), done = g.items.filter(i => i.s==='y').length;
        add(th.id, th, p, {t:g.type==='months' ? `${g.note||g.name}: ${done} of ${g.items.length} months` : (top ? `${g.name}: reached ${top}` : `${g.name}: not started`), s: done===g.items.length ? 'y' : done ? 'p' : ''}); }
      return;
    }
    g.items.forEach(i => {
      const key = `${g.name} · ${i.t}`.toLowerCase();
      const th = i.theme ? THEMES.find(t => t.id === i.theme) : THEMES.find(t => t.re && t.re.test(key));
      if(i.theme === 'none') return;
      if(th) add(th.id, th, p, i);
      else { const k = i.t.toLowerCase().replace(/\(.*?\)/g,'').replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim(); (loose[k] = loose[k] || []).push([p, i]); }
    });
  })));
  Object.entries(loose).forEach(([k, arr]) => { if(new Set(arr.map(([p]) => p.id)).size < 2) return;
    arr.forEach(([p, i]) => add('auto:'+k, {id:'auto:'+k, e:'🔗', name:arr[arr.length-1][1].t.replace(/\s*\(.*?\)/g,'')}, p, i)); });
  return Object.values(map).map(t => {
    const hits = Object.values(t.hits).sort((a,b) => a.p.order-b.p.order).map(h => ({...h, s: h.items.some(i => i.s==='y') ? 'y' : h.items.some(i => i.s==='p') ? 'p' : h.items.every(i => i.s==='x') ? 'x' : ''}));
    const ys = hits.filter(h => h.s==='y').length, last = hits[hits.length-1];
    let kind = null;
    if((hits.length >= 3 && ys/hits.length >= .75) || ys === hits.length) kind = 'wins';
    else if(last.s === 'y' && hits.slice(0,-1).some(h => h.s !== 'y')) kind = 'done';
    else if(hits.length >= 2) kind = 'still';
    return {...t, hits, ys, kind};
  }).filter(t => t.kind && t.hits.length >= 2);
}
function viewThen(){
  const st = themeStats();
  const box = (kind, title, sub) => { const list = st.filter(t => t.kind===kind).sort((a,b) => b.hits.length-a.hits.length);
    return `<section class="tn"><div class="h2row"><h2>${title}</h2><span class="hand">${sub}</span></div>
    ${list.length ? `<div class="tgrid">${list.map(t => `<button class="tcard" data-theme="${esc(t.id)}"><span class="te">${t.e}</span><b>${esc(t.name)}</b>
      <span class="tdots">${t.hits.map(h => `<i class="d ${h.s}" title="${esc(h.p.short)}">${esc(h.p.short)}</i>`).join('')}</span></button>`).join('')}</div>` : '<p class="small">Nothing here yet.</p>'}</section>`; };
  return `<section class="hero then"><div class="htext"><p class="eyebrow">Every year, side by side</p><h1 class="display">Then &amp; now</h1>
    <p class="tagline">Look how far grace has carried you.</p></div></section>
    <p class="small legend"><i class="d y">✓</i> ticked <i class="d p">½</i> part way <i class="d x">✕</i> marked not done <i class="d">·</i> not ticked · birthday years show as 30th, 31st…, couple years as ’19, ’20…</p>
    ${box('done','🎉 Finally done','took a few goes, but you got there')}
    ${box('wins','⭐ Every-year wins','the things you keep ticking')}
    ${box('still','🔄 Still on the list','keep coming back, and that’s okay')}
    <p class="small">Linked by matching words. If one’s missing, tap ⋯ on the goal and choose where it belongs.</p>`;
}
function themeSheet(id){
  const t = themeStats().find(x => x.id === id); if(!t) return;
  sheet(`<h2>${t.e} ${esc(t.name)}</h2><p class="small">On ${t.hits.length} lists · ticked ${t.ys} time${t.ys===1?'':'s'}</p>
    <ol class="tl">${t.hits.map(h => `<li><span class="d ${h.s}">${h.s==='y'?'✓':h.s==='x'?'✕':h.s==='p'?'½':''}</span><div><b>${esc(h.p.who==='us' ? h.p.head.replace('✅ ','') : h.p.title)}</b>
      ${h.items.map(i => `<p>${esc(i.t)}</p>`).join('')}</div></li>`).join('')}</ol>`);
}

/* ---------- Reflect ---------- */
function viewReflect(){
  const us = S.reflectWho === 'us';
  const years = us ? [...S.us.filter(p => p.horizon===1)].sort((a,b) => b.year-a.year) : [...S.years].sort((a,b) => b.order-a.order);
  const yid = years.find(y => y.id === S.reflectYear) ? S.reflectYear : years[0]?.id;
  const store = us ? S.usReflect : S.reflect, ans = (store[yid] && store[yid].a) || {};
  const qs = us ? US_QUESTIONS : QUESTIONS;
  return `<section class="hero"><div class="htext"><p class="eyebrow">${us?'Together, at our anniversary':'Just for me, at my birthday'}</p><h1 class="display">Reflect</h1><p class="tagline">Look back before you plan ahead.</p></div></section>
  <div class="seg"><button data-rwho="me" aria-pressed="${!us}">Just me</button><button data-rwho="us" aria-pressed="${us}">Us together</button></div>
  <label class="small">Which year? <select data-ryear>${years.map(y => `<option value="${y.id}" ${y.id===yid?'selected':''}>${esc(us ? y.head.replace('✅ ','') : y.title)}</option>`).join('')}</select></label>
  ${qs.map((q,k) => `<div class="card q"><label for="rq${k}"><b>${esc(q)}</b></label><textarea id="rq${k}" data-rq="${k}" data-yid="${yid}" rows="3" placeholder="write it down here…">${esc(ans[k]||'')}</textarea></div>`).join('')}
  <p class="small">${us?'Shared with Nathan.':'Private to you.'} Saves as you go.</p>`;
}

/* ---------- Past years ---------- */
function pastCard(p, label, sub){
  const its = allItems(p), done = its.filter(i => i.s==='y').length, open = S.pastOpen[p.id];
  return `<article class="card past"><button class="phead" data-past="${p.id}" aria-expanded="${!!open}"><span><b>${esc(label)}</b><small>${esc(sub||'')}</small></span><span class="count">${done} / ${its.length}</span></button>
    ${open ? `<div class="pbody">${planBody(p, false)}${p.footnote?`<p class="foot">${esc(p.footnote)}</p>`:''}${p.sayings?.length?`<div class="sayings">${p.sayings.map(s=>`<p>${esc(s)}</p>`).join('')}</div>`:''}</div>` : ''}</article>`;
}
function viewPast(){
  const mine = S.years.filter(p => !p.current).sort((a,b) => b.order-a.order);
  const yrs = [...new Set(S.us.map(p => p.year))].sort((a,b) => b-a);
  return `<section class="hero"><div class="htext"><p class="eyebrow">Kept just as you wrote them</p><h1 class="display">Past years</h1></div></section>
  ${mine.length ? `<div class="h2row"><h2>🌻 My birthday years</h2></div>${mine.map(p => pastCard(p, p.title, '')).join('')}` : ''}
  <div class="h2row"><h2>💞 Our couple goals</h2></div>
  ${yrs.map(y => { const ps = S.us.filter(p => p.year===y).sort((a,b) => a.horizon-b.horizon);
    return `<h3 class="sech">${esc(ps[0].head)}</h3>${ps.map(p => pastCard(p, p.horizon===1?'One Year Goals':p.horizon===5?'Five Year Goals':'Ten Year Goals', p.range)).join('')}`; }).join('')}`;
}

/* ---------- Sheets (pop-ups) ---------- */
function sheet(html){ $('#sheet .inner').innerHTML = html + `<button class="btn line close" data-close>Done</button>`; $('#sheet').hidden = false; $('#sheet .inner').focus(); }
function closeSheet(){ $('#sheet').hidden = true; }
function addGoalSheet(pid, group){
  const p = planById(pid); if(!p) return;
  const groups = p.sections.flatMap(s => s.groups.map(g => [s.name, g.name]));
  sheet(`<h2>Add a goal</h2><form data-goalform="${pid}">
    <label>Goal<input name="t" required placeholder="e.g. Read the Psalms" autocomplete="off"></label>
    <label>Where it goes<select name="g">${groups.map(([s,g]) => `<option value="${esc(g)}" ${g===group?'selected':''}>${esc(g)}${s&&s!==g?` (${esc(s)})`:''}</option>`).join('')}<option value="__new">A new area…</option></select></label>
    <label class="newg" hidden>New area name<input name="ng" placeholder="e.g. Home"></label>
    <button class="btn">Add goal</button></form>`);
}
function editSheet(pid, iid){
  const p = planById(pid), f = p && findItem(p, iid); if(!f) return;
  sheet(`<h2>Edit goal</h2><form data-editform="${pid}|${iid}"><label>Goal<input name="t" value="${esc(f.i.t)}" required></label>
    ${f.g.type==='list' ? `<label>Show in Then &amp; now with<select name="th"><option value="">Match it automatically</option>${THEMES.map(t => `<option value="${t.id}" ${f.i.theme===t.id?'selected':''}>${t.e} ${esc(t.name)}</option>`).join('')}<option value="none" ${f.i.theme==='none'?'selected':''}>Leave it out</option></select></label>` : ''}
    <div class="row"><button class="btn">Save</button><button type="button" class="btn line danger" data-delitem="${pid}|${iid}">Delete</button></div></form>`);
}

/* ---------- Draw ---------- */
function applyColour(){ const c = COLOURS[(S.me && S.me.colour) || 'crimson'] || COLOURS.crimson; const r = document.documentElement.style;
  r.setProperty('--acc', c[0]); r.setProperty('--accL', c[1]); r.setProperty('--bg', c[1]); r.setProperty('--accL2', c[2]); }
function draw(){
  applyColour();
  $('#nav').innerHTML = TABS.map(([k,l]) => `<button data-tab="${k}" aria-current="${S.tab===k?'page':'false'}">${l}</button>`).join('');
  const v = {me:viewMe, us:viewUs, then:viewThen, reflect:viewReflect, past:viewPast}[S.tab];
  const y = scrollY; $('#main').innerHTML = v(); scrollTo(0, y);
}
let soonT; const soon = () => { clearTimeout(soonT); soonT = setTimeout(draw, 30); };

/* ---------- Actions ---------- */
async function setTick(pid, iid){
  const p = planById(pid), f = p && findItem(p, iid); if(!f) return;
  f.i.s = f.i.s === 'y' ? '' : 'y'; draw(); await savePlan(colOf(p), p);
}
async function startThea(){
  const years = MY_YEARS.map(y => planFromSeed(y, 'me'));
  await Promise.all(years.map(y => F.put('~goals_years', y)));
  S.me = {id:'me', who:'thea', colour:'crimson', word:MY_EXTRA.word, verse:MY_EXTRA.verse, pin:MY_EXTRA.pin, verseGoal:MY_EXTRA.verseGoal, verses:{}, before:MY_EXTRA.before.map(t => ({t, done:false}))};
  await F.put('~goals_meta', S.me); toast('Your goals are in 🌻');
}
async function startNathan(){
  const y = {id:F.uid('me-'), kind:'me', title:'My goals this year', short:String(new Date().getFullYear()), order:new Date().getFullYear()+(new Date().getMonth()/12), current:true,
    sections:[{name:'', groups:[{name:'Faith', type:'list', items:[]},{name:'Health', type:'list', items:[]},{name:'Family', type:'list', items:[]},{name:'Work', type:'list', items:[]}]}]};
  await F.put('~goals_years', y);
  S.me = {id:'me', who:'nathan', colour:'blue', word:'', verse:'', pin:'', verses:{}, before:[]};
  await F.put('~goals_meta', S.me);
}
const saveMe = () => F.put('~goals_meta', S.me).catch(() => toast('Couldn’t save that.'));
function nextYear(){
  const p = cur(); if(!p) return;
  const m = (p.title.match(/(\d+)(st|nd|rd|th)/)||[])[1], n = m ? +m+1 : null;
  const sfx = n => n%10===1&&n%100!==11?'st':n%10===2&&n%100!==12?'nd':n%10===3&&n%100!==13?'rd':'th';
  sheet(`<h2>Start my next year</h2><form data-nyform><label>Name it<input name="t" value="${n?`My ${n}${sfx(n)} year`:'My goals this year'}" required></label>
    <label class="chkl"><input type="checkbox" name="carry" checked> Bring over goals I haven’t ticked yet</label>
    <p class="small">${esc(p.title)} moves to Past years with every tick kept.</p><button class="btn">Start it</button></form>`);
}
function newUsSheet(){
  const now = S.us.filter(p => p.current).sort((a,b) => b.year-a.year)[0], y = now ? now.year+1 : new Date().getFullYear();
  sheet(`<h2>Plan our ${y} goals</h2><form data-nuform="${y}"><label class="chkl"><input type="checkbox" name="carry" checked> Bring over this year’s goals that aren’t ticked yet</label>
    <p class="small">This year’s list moves to Past years with every tick kept. Your 5- and 10-year plans stay on the Us page.</p><button class="btn">Start our ${y} goals</button></form>`);
}

document.addEventListener('click', async e => {
  const t = e.target.closest('button, [data-word]'); if(!t) return;
  const d = t.dataset;
  if(d.tab){ S.tab = d.tab; draw(); scrollTo(0,0); return; }
  if(d.close !== undefined){ closeSheet(); return; }
  if(d.who){ t.disabled = true; d.who === 'thea' ? await startThea() : await startNathan(); return; }
  if(d.tick){ const [p,i] = d.tick.split('|'); setTick(p, i); return; }
  if(d.edit){ const [p,i] = d.edit.split('|'); editSheet(p, i); return; }
  if(d.additem){ addGoalSheet(d.additem, d.group); return; }
  if(d.addgoal !== undefined){ if(d.addgoal) addGoalSheet(d.addgoal); return; }
  if(d.verse){ S.me.verses = {...(S.me.verses||{}), [d.verse]: !(S.me.verses||{})[d.verse]}; draw(); saveMe(); return; }
  if(d.word !== undefined){ sheet(`<h2>My word &amp; verse</h2><form data-wordform><label>Word for the year<input name="w" value="${esc(S.me.word)}" placeholder="e.g. Abide"></label>
    <label>A verse to carry it<textarea name="v" rows="3" placeholder="e.g. John 15:4">${esc(S.me.verse)}</textarea></label><button class="btn">Save</button></form>`); return; }
  if(d.pin !== undefined){ sheet(`<h2>Mood board link</h2><form data-pinform><label>Pinterest link<input name="u" type="url" value="${esc(S.me.pin)}" placeholder="https://pin.it/…"></label><button class="btn">Save</button></form>`); return; }
  if(d.delbefore){ e.preventDefault(); S.me.before.splice(+d.delbefore, 1); draw(); saveMe(); return; }
  if(d.colour){ S.me.colour = d.colour; draw(); saveMe(); return; }
  if(d.newyear !== undefined){ nextYear(); return; }
  if(d.newus !== undefined){ newUsSheet(); return; }
  if(d.theme){ themeSheet(d.theme); return; }
  if(d.past){ S.pastOpen[d.past] = !S.pastOpen[d.past]; draw(); return; }
  if(d.rwho){ S.reflectWho = d.rwho; S.reflectYear = null; draw(); return; }
  if(d.review){ const [pid, iid, k] = d.review.split('|'), p = planById(pid), f = findItem(p, iid);
    if(rOf(f.i) === k){ f.i.r = ''; f.i.s = ''; } else { f.i.r = k; f.i.s = k === 'done' ? 'y' : ''; } draw(); savePlan('goals_us', p); return; }
  if(d.delitem){ const [pid, iid] = d.delitem.split('|'), p = planById(pid), f = findItem(p, iid);
    if(!confirmDel(t)) return; f.g.items = f.g.items.filter(i => i.id !== iid); closeSheet(); draw(); savePlan(colOf(p), p); toast('Goal deleted'); return; }
});
function confirmDel(btn){ if(btn.dataset.sure) return true; btn.dataset.sure = 1; btn.textContent = 'Tap again to delete'; return false; }
document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.keep; if(k) S.pastOpen[k] = e.target.open; }, true);
document.addEventListener('change', e => {
  const t = e.target;
  if(t.dataset.before){ S.me.before[+t.dataset.before].done = t.checked; saveMe(); }
  if(t.dataset.ryear !== undefined){ S.reflectYear = t.value; draw(); }
  if(t.name === 'g' && t.closest('[data-goalform]')){ t.closest('form').querySelector('.newg').hidden = t.value !== '__new'; }
});
document.addEventListener('focusout', e => {
  const t = e.target; if(!t.dataset || t.dataset.rq === undefined) return;
  const us = S.reflectWho === 'us', col = us ? 'goals_us_reflect' : '~goals_reflect', store = us ? S.usReflect : S.reflect, yid = t.dataset.yid;
  const doc = store[yid] = store[yid] || {id:yid, a:{}}; if((doc.a[t.dataset.rq]||'') === t.value) return;
  doc.a = {...doc.a, [t.dataset.rq]: t.value}; F.put(col, doc).then(() => toast('Saved')).catch(() => toast('Couldn’t save that.'));
});
// Hold a ladder step to rename it
let holdT; document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-edit-hold]'); if(!b) return;
  holdT = setTimeout(() => { const [p,i] = b.dataset.editHold.split('|'); b.dataset.held = 1; editSheet(p, i); }, 550); });
['pointerup','pointerleave','pointercancel'].forEach(ev => document.addEventListener(ev, () => clearTimeout(holdT)));
document.addEventListener('click', e => { const b = e.target.closest('[data-held]'); if(b){ e.stopImmediatePropagation(); delete b.dataset.held; } }, true);

document.addEventListener('submit', async e => {
  const f = e.target; e.preventDefault(); const v = Object.fromEntries(new FormData(f));
  if(f.dataset.goalform){ const p = planById(f.dataset.goalform); let gname = v.g;
    if(gname === '__new'){ gname = (v.ng||'').trim() || 'More goals'; p.sections[p.sections.length-1].groups.push({name:gname, type:'list', items:[]}); }
    const g = p.sections.flatMap(s => s.groups).find(x => x.name === gname); g.items.push({id:F.uid(p.id+'-'), t:v.t.trim(), s:''});
    closeSheet(); draw(); savePlan(colOf(p), p); toast('Goal added'); }
  if(f.dataset.editform){ const [pid, iid] = f.dataset.editform.split('|'), p = planById(pid), x = findItem(p, iid);
    x.i.t = v.t.trim(); if('th' in v){ if(v.th) x.i.theme = v.th; else delete x.i.theme; } closeSheet(); draw(); savePlan(colOf(p), p); }
  if(f.dataset.wordform !== undefined){ S.me.word = v.w.trim(); S.me.verse = v.v.trim(); closeSheet(); draw(); saveMe(); }
  if(f.dataset.pinform !== undefined){ S.me.pin = v.u.trim(); closeSheet(); draw(); saveMe(); }
  if(f.dataset.addbefore !== undefined){ const i = f.querySelector('input'); if(i.value.trim()){ (S.me.before = S.me.before||[]).push({t:i.value.trim(), done:false}); draw(); saveMe(); } }
  if(f.dataset.nyform !== undefined){ const p = cur();
    const sections = p.sections.map(s => ({name:s.name, groups:s.groups.map(g => ({...g, items: v.carry ? g.items.filter(i => i.s !== 'y').map(i => ({id:F.uid('me-'), t:i.t, s:''})) : []}))}));
    const n = {id:F.uid('me-'), kind:'me', title:v.t.trim(), short:(v.t.match(/\d+\w\w/)||[String(new Date().getFullYear())])[0], order:Math.max(p.order+1, new Date().getFullYear()+new Date().getMonth()/12), current:true, sections};
    p.current = false; await Promise.all([F.put('~goals_years', p), F.put('~goals_years', n)]);
    S.me.before = (S.me.before||[]).map(b => ({...b, done:false})); S.me.verses = {}; S.me.word = ''; S.me.verse = ''; saveMe(); closeSheet(); toast('Happy new year of goals 🌻'); }
  if(f.dataset.nuform){ const y = +f.dataset.nuform, now = S.us.filter(p => p.current).sort((a,b) => b.year-a.year)[0];
    const sections = now ? now.sections.map(s => ({name:s.name, groups:s.groups.map(g => ({...g, items: v.carry ? g.items.filter(i => i.s !== 'y').map(i => ({id:F.uid('us-'), t:i.t, s:''})) : []}))})) : [{name:'Our goals', groups:[{name:'Our goals', type:'list', items:[]}]}];
    const n = {id:`us-${y}-1`, kind:'us', year:y, horizon:1, range:`December ${y} – December ${y+1}`, order:y+0.95, short:`’${String(y).slice(2)}`, head:`✅ COUPLE GOALS – ${y}`, current:true, sections};
    if(now){ now.current = false; await F.put('goals_us', now); } await F.put('goals_us', n); closeSheet(); toast(`Our ${y} goals are ready 💞`); }
});
document.addEventListener('keydown', e => { if(e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });

/* ---------- Start ---------- */
F.watchUser(u => {
  if(!u){ $('#gate').hidden = false; $('#shell').hidden = true; return; }
  $('#gate').hidden = true; $('#shell').hidden = false; F.setOwner(u.email);
  F.seedOnce('goals-us-v1', [['goals_us', US_PLANS.map(p => planFromSeed(p, 'us'))]]).catch(() => {});
  const err = () => toast('Couldn’t load your goals. Check you’re signed in.');
  F.listen('~goals_meta', rows => { S.me = rows.find(r => r.id === 'me') || {}; soon(); }, err);
  F.listen('~goals_years', rows => { S.years = rows.map(r => ({...r, kind:'me'})); soon(); }, err);
  F.listen('goals_us', rows => { S.us = rows.map(r => ({...r, kind:'us'})); soon(); }, err);
  F.listen('~goals_reflect', rows => { S.reflect = Object.fromEntries(rows.map(r => [r.id, r])); }, () => {});
  F.listen('goals_us_reflect', rows => { S.usReflect = Object.fromEntries(rows.map(r => [r.id, r])); }, () => {});
});
document.addEventListener('click', e => { if(e.target.id === 'sheet') closeSheet(); if(e.target.id === 'signin') F.signIn().catch(() => toast('Sign-in didn’t work. Try again.')); });
