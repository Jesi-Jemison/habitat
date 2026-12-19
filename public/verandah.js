import {regionalCandidates,eligible} from './core.js';
const paths = {
  "home": "M3 10L12 3L21 10V21H15V14H9V21H3Z",
  "search": "M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21",
  "heart": "M12 21C8 17 2 13 2 8C2 2 9 1 12 6C15 1 22 2 22 8C22 13 16 17 12 21Z",
  "calendar": "M3 6Q3 4 5 4H19Q21 4 21 6V19Q21 21 19 21H5Q3 21 3 19ZM7 2V6M17 2V6M3 9H21M7 14H10M14 14H17",
  "more": "M4 6H20M4 12H20M4 18H20",
  "bell": "M4 17H20L18 13V9A6 6 0 0 0 6 9V13ZM10 20Q12 23 14 20M12 2V3",
  "bed": "M2 20V6M2 16H22V20M2 11H7Q10 11 10 16M10 16V9H18Q22 9 22 13V16",
  "bath": "M2 12H22M4 12Q4 20 9 20H15Q20 20 20 12M5 12V5Q5 1 9 4L10 5M8 7L12 3M7 20V22M17 20V22",
  "car": "M3 18V12L6 5H18L21 12V18ZM3 11H21M6 14H8M16 14H18M5 18V20M19 18V20",
  "map": "M2 6L9 3L15 6L22 3V18L15 21L9 18L2 21ZM9 3V18M15 6V21",
  "pin": "M12 22Q4 14 4 10A8 8 0 1 1 20 10Q20 14 12 22ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10",
  "agency": "M3 21H21M5 21V3H15V21M15 10H20V21M9 7H11M9 11H11M9 15H11",
  "filter": "M3 7H7M11 7H21M7 5H11V9H7ZM3 17H13M17 17H21M13 15H17V19H13Z",
  "auto": "M4 11A8 8 0 0 1 18 6L20 9M20 4V9H15M20 13A8 8 0 0 1 6 18L4 15M4 20V15H9",
  "compare": "M3 5H9V19H3ZM15 5H21V19H15Z",
  "mail": "M2 5H22V19H2ZM2 6L12 13L22 6",
  "file": "M5 3H14L19 8V21H5ZM14 3V8H19M9 12H15M9 16H13",
  "user": "M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 21A8 7 0 0 1 20 21",
  "check": "M4 12L10 18L20 6",
  "next": "M9 5L16 12L9 19",
  "add": "M4 12H20M12 4V20",
  "close": "M5 5L19 19M19 5L5 19",
  "moon": "M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z",
  "warning": "M12 3L22 21H2ZM12 10V14M12 17V17.5",
  "chart": "M4 19V13M12 19V5M20 19V9",
  "clock": "M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7V12L16 14"
};
export const dismissed=new Set();
const routes = {
  overview:['Today','home'], discover:['Discover','search'], favourites:['Saved','heart'],
  planner:['Plan','calendar'], more:['More','more'], regions:['Regions','map'],
  compare:['Compare','compare'], applications:['Applications','file'],
  inspections:['Inspections','clock'], data:['Sources & imports','mail'], settings:['Preferences','filter']
};
const primary = Object.keys(routes).slice(0,5);
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`;
function link(key,active=false,label=routes[key][0]){
  return `<a href="#${key}" title="${label}" aria-label="${label}" ${active?'aria-current="page"':''}>${icon(routes[key][1])}<span>${label}</span></a>`;
}
export function navigation(mode,page){
  const nav=document.getElementById('nav');
  const locked=mode==='locked';
  document.body.classList.toggle('locked',locked);
  if(locked){dismissed.clear();filtersOpen=false;}
  nav.hidden=locked;
  const current=({compare:'favourites',applications:'favourites',inspections:'planner'})[page]||page;
  nav.innerHTML=locked?'':primary.map(k=>link(k,k===(primary.includes(current)?current:'more'))).join('')+
    '<div class="workspace">'+['regions','applications','data','settings'].map(k=>link(k,k===page)).join('')+'</div>';
}
export function more(){
  return '<h1>More</h1><div class="menu panel">'+Object.keys(routes).slice(5).map(k=>link(k)).join('')+
    '</div><button data-action="lock">Close workspace</button>';
}
export function nextSession(properties,now=new Date()){
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]));
  const stamp=parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute;
  return properties.flatMap(p=>p.inspections.map(i=>({...i,address:p.address})))
    .filter(i=>i.intention==='Going'&&i.availability!=='Cancelled'&&i.date+'T'+i.end>stamp)
    .sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))[0];
}
export function today({properties,settings},card,esc){
  const next=nextSession(properties);
  const fresh=properties.filter(p=>!dismissed.has(p.id)&&eligible(p,settings)).sort((a,b)=>b.created.localeCompare(a.created));
  const date=new Intl.DateTimeFormat('en-AU',{weekday:'long',day:'numeric',month:'long',timeZone:'Australia/Sydney'}).format(new Date());
  const first=!properties.length;
  const hero=next?`<h2>${esc(next.start)} · ${esc(next.address)}</h2><p>${esc(next.date)} · Registration: ${esc(next.registration||'Unknown')}</p><a class="button" href="#inspections">View inspections →</a>`:
    first?'<h2>Find a place to call home</h2><p>Add a rental or import your first shortlist.</p><button data-action="add">Add a home</button> <button data-action="import">Import list</button>':
    '<h2>Plan your next inspection</h2><p>Mark a session Going to see it here.</p><a class="button" href="#inspections">View sessions →</a>';
  return `<h1>Today</h1><p class="muted">${date} · Sydney</p>
    <section class="panel hero"><strong>${icon(next?'calendar':'home')} ${next?'Next inspection':'Your search'}</strong>${hero}</section>
    ${first?'':`<div class="sectionTitle"><h2>Fresh matches</h2><a href="#discover">See all →</a></div>
    ${fresh.length?'<div class="grid">'+fresh.slice(0,3).map(card).join('')+'</div>':'<p>No matches in your current search. <a href="#settings">Review preferences</a></p>'}
    <div class="summary">${link('discover',false,fresh.length+' matches')}${link('favourites',false,properties.filter(p=>p.favourite).length+' saved')}${link('applications',false,properties.filter(p=>p.application!=='Not started').length+' applications')}</div>`}
    <section class="panel"><h2>Search profile</h2><p>$${esc(settings.min)}–${esc(settings.max)} per week · ${esc(settings.beds)}+ bedrooms</p>
    <a href="#regions">${esc(Object.keys(settings.regions).join(' · '))}</a>
    <div class="actions"><a class="button" href="#settings">Edit preferences</a><a class="button" href="#data">Sources & imports</a></div></section>`;
}
const normal=s=>String(s||'').trim().toLowerCase();
export function regionIndex(suburb,regions){
  return Object.values(regions).findIndex(list=>normal(suburb)&&String(list).split(/[,\n]/).some(x=>normal(x)===normal(suburb)));
}
import {mapPanel,bindMap} from './atlas.js';
export function regionsPage({settings,properties},card,esc){
  const names=Object.keys(settings.regions);
  return '<h1>Regions</h1><p>Up to 50 ranked candidates per configured region, based on recorded availability. Check original listings before applying.</p>'+
    [...names,'Other or unknown'].map((name,j)=>{
      const rows=properties.filter(p=>regionIndex(p.suburb,settings.regions)===(j===names.length?-1:j));
      const ranked=j<names.length?regionalCandidates(rows,name,settings):null;
      const shown=ranked?.candidates??[];
      const remaining=rows.filter(p=>!shown.some(q=>q.id===p.id));
      return `<details class="panel district"><summary>${esc(name)} · ${rows.length}</summary>${mapPanel(rows)}${ranked?`<p>${shown.length} / 50 candidates with recorded availability and known eligibility · ${ranked.unverified} need verification${ranked.recordedAvailable>50?' · '+(ranked.recordedAvailable-50)+' additional recorded matches':''}</p><div class="grid">${shown.map(card).join('')||'<p>No qualifying recorded-available candidates yet.</p>'}</div>`:''}${remaining.length?`<details><summary>${ranked?'Other recorded homes':'Homes needing region review'} · ${remaining.length}</summary><div class="grid">${remaining.map(card).join('')}</div></details>`:''}</details>`;
    }).join('');
}
let filtersOpen=false;
export function finishPage(page,all,selected,esc,regions){
  const main=document.getElementById('main');
  const panel=main.querySelector('[data-filter]')?.closest('.panel');
  if(panel){
    const details=document.createElement('details');
    details.className='panel filters';
    const count=[...panel.querySelectorAll('[data-filter]')].filter(input=>input.value).length;
    details.innerHTML='<summary>Filters'+(count?' · '+count+' active':'')+'</summary>';
    details.open=filtersOpen;
    details.ontoggle=()=>{if(details.isConnected)filtersOpen=details.open};
    details.append(...panel.childNodes);
    panel.replaceWith(details);
  }
  if(page==='regions'){
    main.querySelectorAll('.district').forEach((d,j)=>{
      const index=j===Object.keys(regions).length?-1:j;
      bindMap(d.querySelector('.atlas'),all.filter(p=>regionIndex(p.suburb,regions)===index),esc);
    });
  }
  const title=main.querySelector('h1');
  if(!title)return;
  if(['favourites','settings','data'].includes(page))title.textContent=routes[page][0];
  if(dismissed.size&&['overview','discover'].includes(page)){
    const hidden=all.filter(p=>dismissed.has(p.id));
    title.insertAdjacentHTML('afterend','<details class="panel filters"><summary>Hidden this session · '+hidden.length+'</summary>'+
      hidden.map(p=>'<p>'+esc(p.address)+' <button data-restore="'+esc(p.id)+'">Restore</button></p>').join('')+'</details>');
  }
  const tabs=['planner','inspections'].includes(page)?['planner','inspections']:
    ['favourites','compare','applications'].includes(page)?['favourites','compare','applications']:[];
  if(tabs.length)title.insertAdjacentHTML('afterend','<div class="tabs">'+tabs.map(k=>link(k,k===page,k==='planner'?'Going':k==='inspections'?'All sessions':routes[k][0])).join('')+'</div>');
  if(page==='discover'&&selected.size)title.insertAdjacentHTML('afterend','<a class="button" href="#compare">Compare ('+selected.size+')</a>');
  if(page==='compare'&&selected.size){
    const rows=all.filter(p=>selected.has(p.id));
    main.querySelector('.grid')?.insertAdjacentHTML('beforebegin','<section class="panel comparison">'+
      Object.entries({rent:'Weekly rent',beds:'Bedrooms',baths:'Bathrooms',parking:'Parking',air:'Air conditioning'}).map(([key,label])=>
        '<h3>'+label+'</h3>'+rows.map(p=>'<div><span>'+esc(p.address)+'</span><b>'+(p[key]==null?'Unknown':(key==='rent'?'$':'')+esc(p[key]))+'</b></div>').join('')).join('')+'</section>');
  }
  if(['planner','inspections','applications'].includes(page)&&!main.querySelector('.stack .card')){
    main.querySelector('.stack')?.insertAdjacentHTML('beforeend','<div class="panel empty">'+
      (page==='planner'?'No planned visits on this date. <a href="#inspections">Browse sessions</a>':
       page==='inspections'?'Add a session from a home’s details. <a href="#discover">Browse homes</a>':
       'No homes yet. <a href="#discover">Add a home</a>')+'</div>');
  }
  const empty=main.querySelector('.empty');
  if(empty&&['discover','favourites'].includes(page)){
    if(!all.length)empty.innerHTML='<h2>No homes yet</h2><p>Add a home or import a list to get started.</p>';
    else if(page==='favourites'&&!all.some(p=>p.favourite))empty.innerHTML='<h2>No saved homes yet</h2><p>Use the heart to save a home.</p><a href="#discover">Browse homes</a>';
    else empty.innerHTML=page==='discover'?'<h2>No matches</h2>Try changing your search or showing homes outside your criteria.':'<h2>No saved homes in this view</h2><a href="#discover">Browse homes</a>';
  }
  for(const b of main.querySelectorAll('[data-action="fav"]')){
    const saved=b.textContent.includes('♥');
    b.innerHTML=icon('heart')+(saved?' Saved':' Save');
    b.setAttribute('aria-pressed',String(saved));
  }
  const byId=new Map(all.map(p=>[p.id,p]));
  for(const card of main.querySelectorAll('.property')){
    const links=card.querySelector('.actions:not(:last-child)');
    if(links&&links.querySelector('a')){
      const group=document.createElement('details');
      group.innerHTML='<summary>Listing links & directions</summary>';
      links.replaceWith(group);
      group.append(links);
    }
    const property=byId.get(card.querySelector('[data-action="detail"]')?.dataset.id);
    card.dataset.region=regionIndex(property?.suburb,regions);
    if(property&&['overview','discover'].includes(page)){
      card.querySelector('.actions:last-child')?.insertAdjacentHTML('beforeend','<button data-dismiss="'+esc(property.id)+'" aria-label="Hide this session · '+esc(property.address)+'">Hide</button>');
    }
    const name=card.querySelector('h2').textContent;
    card.querySelectorAll('[data-action]').forEach(b=>b.setAttribute('aria-label',b.textContent.trim()+' · '+name));
    ['bed','bath','car'].forEach((k,i)=>{
      const chip=card.querySelectorAll('.chip')[i];
      chip?.insertAdjacentHTML('afterbegin',icon(k));
    });
  }
}
if(typeof document!=='undefined'){
  const theme=document.getElementById('theme');
  function apply(dark){
    document.documentElement.classList.toggle('dark',dark);
    theme.innerHTML=icon('moon');
    theme.setAttribute('aria-pressed',String(dark));
    theme.title=dark?'Use light mode':'Use dark mode';
  }
  let choice;
  try{choice=localStorage.getItem('habitat.theme')}catch{}
  apply(choice?choice==='dark':!!window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  theme.onclick=()=>{
    const dark=!document.documentElement.classList.contains('dark');
    apply(dark);
    try{localStorage.setItem('habitat.theme',dark?'dark':'light')}catch{}
  };
  window.addEventListener('hashchange',()=>queueMicrotask(()=>{
    document.getElementById('main').focus({preventScroll:true});
    window.scrollTo(0,0);
  }));
}
