const $=s=>document.querySelector(s),KEY='msl3';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let db={items:{},cols:{},set:{key:'',lang:'ta',region:'IN',url:'',anon:''}};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s)db={...db,...s}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch{alert('Storage full or blocked. Export a backup.')}};
db.profiles??=[{id:'main',name:'Me',icon:'🎬',pin:'',items:db.items,cols:db.cols,lang:db.set.lang,region:db.set.region}];
db.profiles.forEach(p=>{p.items??={};p.cols??={};p.completedEpisodes??={};p.lang??='ta';p.region??='IN';p.country??='India';p.state??='';p.dob??='';p.uiLang??='en';p.mlangs??=[p.lang].filter(Boolean);p.slangs??=[p.lang].filter(Boolean);});
delete db.items;delete db.cols;
let P=db.profiles.find(p=>p.id==db.active)||db.profiles[0],locked=!!P.pin;
const owner=()=>P.id=='main';
async function hash(id,pin){return[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id+':'+pin)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
function use(p){P=p;db.active=p.id;locked=!!p.pin;f=fresh();lf={type:'movie',view:'',q:''};save();location.hash='explore';route()}
function lock(){
  $('#app').innerHTML=`<h2>${esc(P.icon)} ${esc(P.name)}</h2><form class="row" id="lf"><input id="pin" type="password" inputmode="numeric" placeholder="PIN"><button>Unlock</button></form><p id="msg"></p><h3>Switch profile</h3><div class="row">${db.profiles.map(p=>`<button data-p="${esc(p.id)}">${esc(p.icon)} ${esc(p.name)}</button>`).join('')}</div>`;
  $('#lf').onsubmit=async e=>{e.preventDefault();if(await hash(P.id,$('#pin').value)==P.pin){locked=false;route()}else $('#msg').textContent='Wrong PIN'};
  pick();
}
const pick=()=>document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>use(db.profiles.find(p=>p.id==b.dataset.p)));
const backup=()=>owner()?{profiles:db.profiles}:{items:P.items,cols:P.cols};
const LANG={'':'All languages',ta:'Tamil',te:'Telugu',ml:'Malayalam',kn:'Kannada',hi:'Hindi',en:'English',ko:'Korean',es:'Spanish',bn:'Bengali'};
const opts=(o,v)=>Object.entries(o).map(([k,n])=>`<option value="${k}" ${k==v?'selected':''}>${n}</option>`).join('');
async function api(path,p={}){
  if(!db.set.key)throw Error('Add your TMDB API key in Settings.');
  const r=await fetch('https://api.themoviedb.org/3'+path+'?'+new URLSearchParams({api_key:db.set.key,include_adult:false,...p}));
  if(!r.ok)throw Error(r.status==401?'TMDB key is not valid.':'TMDB error '+r.status);
  return r.json();
}
const img=(p,w=342)=>p?`https://image.tmdb.org/t/p/w${w}${p}`:'';
const card=(m,t,note='')=>`<a href="#title/${m.media_type||m.type||t}/${m.id}"><img loading="lazy" src="${img(m.poster_path||m.poster)}" alt="">${esc(m.title||m.name)}<br><small>${esc(note||(m.release_date||m.first_air_date||m.year||'').slice(0,4))}</small></a>`;
const grid=h=>`<div class="grid">${h||'<p>Nothing here yet.</p>'}</div>`;
const fresh=()=>({type:'movie',q:'',by:'title',lang:'',cat:'',sort:'popularity.desc',year:'',country:'',ott:'',min:'',rel:''});
let f=fresh(),run=0;
const CATS={'':'All genres',g28:'Action',g35:'Comedy',g27:'Horror',g53:'Thriller',g9648:'Mystery',g10749:'Romance',g14:'Fantasy',g878:'Science fiction',g80:'Crime',g18:'Drama',g16:'Animation',g99:'Documentary',k:'Feel good'};
const TVCATS={'':'All genres',g10759:'Action & adventure',g35:'Comedy',g9648:'Mystery',g80:'Crime',g18:'Drama',g16:'Animation',g10765:'Sci-fi & fantasy',g99:'Documentary',g10751:'Family'};

const prefs=t=>(t=='tv'?P.slangs:P.mlangs)||[];
const rank=(l,t)=>{const i=prefs(t).indexOf(l);return i<0?99:i};
async function find(){
  const t=f.type;
  if(f.q){
    if(f.by=='person'){
      const person=(await api('/search/person',{query:f.q})).results[0];if(!person)return[];
      const c=await api('/person/'+person.id+'/combined_credits');
      const all=[...c.cast,...c.crew.filter(x=>x.job=='Director')].filter(x=>x.media_type==t);
      return[...new Map(all.map(x=>[x.id,x])).values()].sort((x,y)=>rank(x.original_language,t)-rank(y.original_language,t)||y.popularity-x.popularity);
    }
    return(await api('/search/'+t,{query:f.q})).results.sort((x,y)=>rank(x.original_language,t)-rank(y.original_language,t));
  }
  const date=t=='movie'?'primary_release_date':'first_air_date',p={sort_by:f.sort};
  if(f.sort=='new'){p.sort_by=date+'.desc';p[date+'.lte']=new Date().toISOString().slice(0,10)}
  if(f.sort=='old')p.sort_by=date+'.asc';
  if(f.sort=='vote_average.desc')p['vote_count.gte']=100;
  if(f.sort=='gem')Object.assign(p,{sort_by:'vote_average.desc','vote_count.gte':30,'vote_count.lte':500});
  if(f.cat=='k')p.with_genres='35|10751';else if(f.cat)p.with_genres=f.cat.slice(1);
  if(f.year)p[t=='movie'?'primary_release_year':'first_air_date_year']=f.year;
  if(f.country)p.with_origin_country=f.country.toUpperCase();
  if(f.min)Object.assign(p,{'vote_average.gte':f.min,'vote_count.gte':p['vote_count.gte']||30});
  if(f.ott)Object.assign(p,{with_watch_providers:f.ott,watch_region:P.region});
  if(f.rel&&t=='movie')Object.assign(p,{with_release_type:f.rel,region:P.region});
  const get=async l=>(await api('/discover/'+t,l?{...p,with_original_language:l}:p)).results;
  if(f.lang)return get(f.lang);
  const groups=await Promise.all([...prefs(t),''].map(get));
  return[...new Map(groups.flat().map(x=>[x.id,x])).values()];
}
async function explore(){
  const me=++run;
  $('#app').innerHTML=`<section class="welcome"><div class="eyebrow">YOUR PERSONAL CINEMA</div><h2>Find your next<br><span class="gradient-text">great watch.</span></h2><p>Discover films and series, then keep every watch in one place.</p></section>
  <form class="search" id="sf"><input id="q" type="search" aria-label="Search movies and series" placeholder="Search movies, series, people…" value="${esc(f.q)}"><button class="primary">Search</button><button type="button" id="open" class="icon-button" aria-label="Open filters" title="Filters">☷</button></form>
  <div class="chips">${Object.entries({movie:'Movies',tv:'TV series',collection:'Franchises'}).map(([k,n])=>`<button data-t="${k}" class="${k==f.type?'on':''}">${n}</button>`).join('')}</div>
  <div class="section-heading"><div><span class="eyebrow">EXPLORE</span><h3>${f.q?'Search results':f.type=='tv'?'Series discovery':f.type=='collection'?'Franchise finder':'Movie discovery'}</h3></div><span class="muted">${P.country||'Worldwide'}</span></div><div id="out">${db.set.key?'Loading titles…':`<section class="setup-card"><div class="setup-icon">✦</div><div><h3>Connect your movie catalogue</h3><p>Add your free TMDB API key to unlock live movie and series search, posters, details and recommendations.</p><button id="goSettings" class="primary">Set up TMDB</button></div></section>`}</div><dialog id="sheet"></dialog>`;
  $('#sf').onsubmit=e=>{e.preventDefault();f.q=$('#q').value.trim();explore()};
  document.querySelectorAll('[data-t]').forEach(x=>x.onclick=()=>{f.type=x.dataset.t;f.cat=f.ott='';explore()});
  $('#open').onclick=filters;
  if($('#goSettings'))$('#goSettings').onclick=()=>location.hash='settings';
  if(!db.set.key)return;
  try{
    if(f.type=='collection'){
      const list=f.q?(await api('/search/collection',{query:f.q})).results:[];
      if(me==run)$('#out').innerHTML=f.q?grid(list.map(c=>`<a href="#franchise/${c.id}"><img loading="lazy" src="${img(c.poster_path)}" alt="">${esc(c.name)}</a>`).join('')):'<p class="empty-state">Search a franchise, such as Harry Potter or Star Wars.</p>';
      return;
    }
    const list=await find();
    if(me==run)$('#out').innerHTML=list.length?grid(list.map(m=>card(m,f.type)).join('')):'<p class="empty-state">No titles found. Try a different search or clear some filters.</p>';
  }catch(e){if(me==run)fail(e,'#out')}
}
function filters(){
  const d=$('#sheet'),sel=(i,l,o)=>`<label>${l}<select id="${i}">${opts(o,f[i])}</select></label>`,inp=(i,l)=>`<label>${l}<input id="${i}" value="${esc(f[i])}"></label>`;
  d.innerHTML=`<h3>Filters</h3>${sel('by','Search by',{title:'Title',person:'Actor or director'})}${sel('lang','Original language',{...LANG,'':'My languages first'})}${sel('cat','Genre',f.type=='tv'?TVCATS:CATS)}${inp('year','Release year')}${inp('country','Country of origin (code, such as IN)')}${sel('ott','OTT platform ('+esc(P.region)+')',{'':'Any'})}${sel('min','Minimum rating',{'':'Any',6:'6+',7:'7+',8:'8+'})}${sel('sort','Sort by',{'popularity.desc':'Popular','vote_average.desc':'Highest rated',new:'Latest release',old:'Oldest release',gem:'Underrated'})}${f.type=='movie'?sel('rel','Release type',{'':'Any','2|3':'Theatrical',4:'Digital / OTT'}):''}<p><small>Filters work when the search box is empty. Dubbed audio and subtitle filters aren’t available from TMDB.</small></p><div class="row"><button id="apply">Apply</button><button id="clear">Clear</button><button id="close">Close</button></div>`;
  d.showModal();
  if(f.type!='collection')api('/watch/providers/'+f.type,{watch_region:P.region}).then(r=>{$('#ott').innerHTML=opts(Object.fromEntries([['','Any'],...r.results.map(x=>[x.provider_id,esc(x.provider_name)])]),f.ott)}).catch(()=>{});
  $('#apply').onclick=()=>{for(const k of['by','lang','cat','year','country','ott','min','sort','rel'])if($('#'+k))f[k]=$('#'+k).value.trim();if(!['by'].some(k=>f[k]=='person'))f.q=$('#q').value.trim();d.close();explore()};
  $('#clear').onclick=()=>{f={...fresh(),type:f.type};d.close();explore()};
  $('#close').onclick=()=>d.close();
}
function fail(e,sel='#app'){$(sel).innerHTML=`<p>${esc(e.message)}</p><button onclick="route()">Retry</button>`}
const slim=(m,type)=>({id:m.id,type,title:m.title||m.name,poster:m.poster_path,year:(m.release_date||m.first_air_date||'').slice(0,4)});

async function franchise(id){
  const c=await api('/collection/'+id),list=c.parts.sort((a,b)=>(a.release_date||'9').localeCompare(b.release_date||'9'));
  $('#app').innerHTML=`<h2>${esc(c.name)}</h2><p><small>In release order</small></p><button id="all">Add all to a collection</button>${grid(list.map(m=>card(m,'movie')).join(''))}`;
  $('#all').onclick=()=>{const n=prompt('Collection name',c.name)?.trim();if(!n)return;const set=new Set(P.cols[n]||[]);
    for(const m of list){const k='movie:'+m.id;P.items[k]??=slim(m,'movie');set.add(k)}P.cols[n]=[...set];save();alert('Added '+list.length+' movies')};
}
async function title(type,id){
  const m=await api(`/${type}/${id}`,{append_to_response:'credits,watch/providers,recommendations'});
  const k=type+':'+id,it=P.items[k]||{},name=m.title||m.name;
  const pv=m['watch/providers']?.results?.[P.region];
  const where=pv?['flatrate','free','rent','buy'].filter(x=>pv[x]).map(x=>`<p>${{flatrate:'Subscription',free:'Free',rent:'Rent',buy:'Buy'}[x]}: ${esc(pv[x].map(p=>p.provider_name).join(', '))}</p>`).join('')+`<a class="btn" target="_blank" rel="noopener" href="${esc(pv.link)}">Open watch options</a><p><small>Checked ${new Date().toLocaleDateString()}</small></p>`:'<p>Availability unknown</p>';
  const yt=q=>`<a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(q)}">`;
  const who=type=='movie'?m.credits.crew.filter(c=>c.job=='Director'):m.created_by;
  $('#app').innerHTML=`<img class="back" src="${img(m.backdrop_path,780)}" alt=""><h2>${esc(name)}</h2><small>${esc(m.original_title||m.original_name)}</small>
  <p>${esc(m.release_date||m.first_air_date)}, ${type=='movie'?(m.runtime||'?')+' min':m.number_of_seasons+' seasons, '+m.number_of_episodes+' episodes'}<br>${esc(m.genres.map(g=>g.name).join(', '))}<br>Original language: ${esc(m.original_language)}<br>Listed spoken languages: ${esc(m.spoken_languages.map(l=>l.english_name).join(', '))}<br>TMDB audience rating: ${m.vote_count?m.vote_average.toFixed(1)+'/10 from '+m.vote_count+' votes':'none'}</p>
  <p>${esc(m.overview)}</p><p>${type=='movie'?'Director':'Creator'}: ${esc(who.map(c=>c.name).join(', ')||'Unknown')}<br>Cast: ${esc(m.credits.cast.slice(0,8).map(c=>c.name).join(', '))}</p>
  <h3>Where to watch (${esc(P.region)})</h3>${where}
  <h3>Reviews on YouTube</h3><div class="row">${yt(name+' Mokka Commentary')}Search Mokka Commentary</a>${yt(name+' movie review Tamil')}Search Tamil reviews</a></div>
  <h3>My tracking</h3><div class="row"><select id="status">${opts({'':'Not set',plan:'Watchlist',watching:'Watching',watched:'Watched',dropped:'Dropped'},it.status)}</select><label><input type="checkbox" id="fav" style="width:auto" ${it.fav?'checked':''}> Favourite</label></div>
  <div class="row"><input id="rating" type="number" min="0" max="10" placeholder="My rating out of 10" value="${esc(it.rating)}"><input id="date" type="date" value="${esc(it.date)}">${type=='tv'?`<input id="season" type="number" placeholder="Season" value="${esc(it.season)}"><input id="episode" type="number" placeholder="Episode" value="${esc(it.episode)}">`:''}</div>
  <textarea id="notes" placeholder="Notes">${esc(it.notes)}</textarea><input id="col" list="cl" placeholder="Add to collection (name)"><datalist id="cl">${Object.keys(P.cols).map(c=>`<option value="${esc(c)}">`).join('')}</datalist>
  <div class="row"><button id="sv">Save</button><button id="rm">Remove from library</button></div>
  ${type=='tv'?`<section class="panel"><h3>Episode progress</h3><p>Choose a season to load its episode checklist.</p><div class="row"><select id="episodeSeason">${Array.from({length:m.number_of_seasons||0},(_,i)=>`<option value="${i+1}" ${(i+1)==(it.season||1)?'selected':''}>Season ${i+1}</option>`).join('')}</select><button id="loadEpisodes">Load episodes</button></div><div id="episodeList"></div></section>`:''}<h3>Similar titles</h3>${grid(m.recommendations.results.filter(x=>P.items[type+':'+x.id]?.status!='watched').slice(0,9).map(x=>card(x,type)).join(''))}`;
  $('#sv').onclick=()=>{const v=i=>$('#'+i)?.value;P.items[k]={...it,...slim(m,type),status:v('status'),fav:$('#fav').checked,rating:v('rating'),date:v('date'),season:v('season'),episode:v('episode'),notes:v('notes')};
    const c=v('col').trim();if(c)P.cols[c]=[...new Set([...(P.cols[c]||[]),k])];save();$('#sv').textContent='Saved'};
  if(type=='tv'){
    const loadEpisodes=async()=>{const season=Number($('#episodeSeason').value),box=$('#episodeList');box.textContent='Loading episodes…';try{const data=await api(`/${type}/${id}/season/${season}`);const done=new Set(it.completedEpisodes?.[season]||[]);box.innerHTML=(data.episodes||[]).map(ep=>`<label class="episode-row"><input type="checkbox" data-ep="${ep.episode_number}" ${done.has(ep.episode_number)?'checked':''}><span><b>${ep.episode_number}. ${esc(ep.name)}</b><small>${esc(ep.air_date||'Air date unknown')} · ${ep.runtime||'?'} min</small><small>${esc(ep.overview||'No episode summary available.')}</small></span></label>`).join('')||'<p>No episode list available.</p>';const saveEpisodes=document.createElement('button');saveEpisodes.textContent='Save episode progress';saveEpisodes.onclick=()=>{it.completedEpisodes??={};it.completedEpisodes[season]=[...box.querySelectorAll('[data-ep]:checked')].map(x=>Number(x.dataset.ep));it.season=season;it.episode=Math.max(0,...it.completedEpisodes[season]);P.items[k]={...slim(m,type),...P.items[k],...it};save();saveEpisodes.textContent='Progress saved'};box.append(saveEpisodes)}catch(e){box.textContent='Could not load episodes: '+e.message}};
    $('#loadEpisodes').onclick=loadEpisodes;loadEpisodes();
  }
  $('#rm').onclick=()=>{if(!confirm('Remove from library and all collections?'))return;delete P.items[k];for(const c in P.cols)P.cols[c]=P.cols[c].filter(x=>x!=k);save();route()};
}
let lf={type:'movie',view:'',q:''};
function library(){
  const views={'':'Everything saved',plan:'Watchlist',watching:'Watching',watched:'Watched',dropped:'Dropped',fav:'Favourites'};
  for(const c in P.cols)views['c:'+c]='Collection: '+esc(c);
  $('#app').innerHTML=`<div class="row"><select id="type">${opts({movie:'Movies',tv:'TV series'},lf.type)}</select><select id="view">${Object.entries(views).map(([k,n])=>`<option value="${esc(k)}" ${k==lf.view?'selected':''}>${n}</option>`).join('')}</select><input id="q" placeholder="Filter by title" value="${esc(lf.q)}"></div><div id="out"></div><div class="row"><button id="rec">Recommend for me</button><button id="new">New collection</button><button id="bulk">Manage titles</button>${lf.view.startsWith('c:')?'<button id="ren">Rename</button><button id="del">Delete collection</button>':''}</div><div id="recs"></div>`;
  const draw=()=>{const col=lf.view.startsWith('c:')&&P.cols[lf.view.slice(2)];
    $('#out').innerHTML=grid(Object.entries(P.items).filter(([k,i])=>i.type==lf.type&&i.title.toLowerCase().includes(lf.q.toLowerCase())&&(col?col.includes(k):lf.view=='fav'?i.fav:!lf.view||i.status==lf.view)).sort((a,b)=>a[1].title.localeCompare(b[1].title)).map(([,i])=>card(i,i.type)).join(''))};
  draw();
  $('#q').oninput=e=>{lf.q=e.target.value;draw()};
  for(const k of['type','view'])$('#'+k).onchange=e=>{lf[k]=e.target.value;library()};
  $('#new').onclick=()=>{const n=prompt('Collection name')?.trim();if(n){P.cols[n]??=[];save();library()}};
  if($('#ren')){const old=lf.view.slice(2);
    $('#ren').onclick=()=>{const n=prompt('New name',old)?.trim();if(n&&!P.cols[n]){P.cols[n]=P.cols[old];delete P.cols[old];lf.view='c:'+n;save();library()}};
    $('#del').onclick=()=>{if(confirm('Delete this collection? Titles stay in your library.')){delete P.cols[old];lf.view='';save();library()}}}
  $('#bulk').onclick=()=>{const col=lf.view.startsWith('c:')&&P.cols[lf.view.slice(2)];if(!col)return alert('Open a collection first to bulk-remove titles.');const chosen=prompt('Enter title numbers to remove, separated by commas:\n'+col.map((k,i)=>`${i+1}. ${P.items[k]?.title||k}`).join('\n'));if(!chosen)return;const ids=chosen.split(',').map(x=>Number(x.trim())-1).filter(x=>x>=0&&x<col.length);P.cols[lf.view.slice(2)]=col.filter((_,i)=>!ids.includes(i));save();library()};
  $('#rec').onclick=async()=>{try{
    const seeds=Object.values(P.items).filter(i=>i.type==lf.type&&(i.fav||i.rating>=7||i.status=='watched')).sort((a,b)=>(b.fav-a.fav)||(b.rating||0)-(a.rating||0)).slice(0,5);
    if(!seeds.length)return $('#recs').textContent='Mark some titles as watched or favourite first.';
    const found=new Map();
    for(const s of seeds)for(const x of(await api(`/${s.type}/${s.id}/recommendations`)).results){const i=P.items[s.type+':'+x.id];if(i?.status!='watched'&&!found.has(x.id))found.set(x.id,[x,'Because of '+s.title])}
    $('#recs').innerHTML=grid([...found.values()].sort((a,b)=>(b[0].original_language==P.lang)-(a[0].original_language==P.lang)).slice(0,18).map(([x,why])=>card(x,lf.type,why)).join(''));
  }catch(e){fail(e,'#recs')}};
}
function mergeInto(p,d){
  if(!d||typeof d.items!='object'||typeof d.cols!='object')throw Error('This is not a My Screenlist backup.');
  let added=0;
  for(const[k,i]of Object.entries(d.items))if(/^(movie|tv):\d+$/.test(k)&&typeof i?.title=='string'&&!p.items[k]){p.items[k]={...i,id:+k.split(':')[1],type:k.split(':')[0]};added++}
  for(const[c,l]of Object.entries(d.cols))if(Array.isArray(l))p.cols[c]=[...new Set([...(p.cols[c]||[]),...l])];
  return added;
}
function merge(d){
  let added=0;
  if(Array.isArray(d?.profiles)){
    if(!owner())throw Error('Only the owner profile can restore all profiles.');
    for(const x of d.profiles){
      if(typeof x?.id!='string'||typeof x.name!='string')continue;
      let p=db.profiles.find(q=>q.id==x.id);
      if(!p)db.profiles.push(p={id:x.id,name:x.name,icon:String(x.icon||'🎬'),pin:String(x.pin||''),lang:String(x.lang||''),region:String(x.region||'IN'),items:{},cols:{},completedEpisodes:{},country:String(x.country||'India'),state:String(x.state||''),dob:String(x.dob||''),uiLang:String(x.uiLang||'en'),mlangs:Array.isArray(x.mlangs)?x.mlangs:[x.lang||'ta'],slangs:Array.isArray(x.slangs)?x.slangs:[x.lang||'ta']});
      added+=mergeInto(p,x);
    }
  }else added=mergeInto(P,d);
  save();return added;
}
let sb;
function cloud(){if(!db.set.url||!db.set.anon||!window.supabase)throw Error('Add the Supabase URL and anon key, then save.');return sb??=supabase.createClient(db.set.url,db.set.anon)}
function settings(){
  const s=db.set,inp=(i,l,v,t='text',hint='')=>`<label class="field">${l}<input id="${i}" type="${t}" value="${esc(v)}" autocomplete="off" ${hint?`placeholder="${esc(hint)}"`:''}></label>`;
  $('#app').innerHTML=`<section class="page-intro"><span class="eyebrow">PERSONALIZE YOUR SPACE</span><h2>Settings</h2><p>Manage profiles, discovery preferences, backups and your optional cloud account.</p></section>
  <section class="settings-card profile-card"><div class="profile-avatar">${esc(P.icon)}</div><div class="profile-summary"><span class="eyebrow">ACTIVE PROFILE</span><h3>${esc(P.name)}</h3><p>${esc(P.country||'Country not set')}${P.state?' · '+esc(P.state):''}</p></div><span class="active-pill">Active</span></section>
  <section class="settings-card"><div class="card-heading"><div><span class="eyebrow">PEOPLE & PRIVACY</span><h3>Profiles</h3><p>Each profile has its own library and preferences.</p></div><span class="heading-icon">♙</span></div><div class="profile-list">${db.profiles.map(p=>`<button class="profile-chip ${p==P?'selected':''}" data-p="${esc(p.id)}">${esc(p.icon)} ${esc(p.name)} ${p==P?'✓':''}</button>`).join('')}</div><div class="action-row">${owner()?'<button id="padd" class="primary">＋ Add profile</button>':''}<button id="pedit" class="secondary">Edit profile</button><button id="ppin" class="secondary">${P.pin?'Change / remove PIN':'Set profile PIN'}</button>${owner()?'':'<button id="pdel" class="danger">Delete profile</button>'}${P.pin?'<button id="plock" class="secondary">Lock now</button>':''}</div><p class="fine-print">A profile PIN is a convenience screen lock on this device, not encrypted storage or secure account authentication.</p></section>
  <details class="settings-card" open><summary><span><span class="eyebrow">DISCOVERY</span><strong>Location & languages</strong><small>Choose what appears first in Explore.</small></span><span class="chevron">⌄</span></summary><div class="settings-fields">${inp('region','Country code (TMDB region)',P.region,'text','IN')}${inp('country','Country name',P.country||'India')}${inp('state','State / region',P.state||'')}${inp('dob','Date of birth',P.dob||'','date')}<label class="field">Website language<select id="uiLang">${opts({en:'English',ta:'தமிழ்'},P.uiLang||'en')}</select></label>${[['mlangs','Preferred movie languages'],['slangs','Preferred series languages']].map(([k,n])=>`<fieldset class="language-box"><legend>${n}</legend>${Object.entries(LANG).filter(([c])=>c).map(([c,l])=>`<label class="tick"><input type="checkbox" value="${c}" ${P[k].includes(c)?'checked':''}> ${l}</label>`).join('')}</fieldset>`).join('')}<p class="fine-print">Preferred languages are prioritized in discovery. Dubbed audio and subtitle availability is not verified by TMDB's basic title metadata.</p><button id="sv" class="primary">Save preferences</button></div></details>
  <details class="settings-card"><summary><span><span class="eyebrow">MOVIE DATA</span><strong>TMDB connection</strong><small>Required for live search and title information.</small></span><span class="chevron">⌄</span></summary><div class="settings-fields">${inp('key','TMDB API key (v3)',s.key,'password','Paste your API key') }<p class="fine-print">Your key is stored in this browser only. Do not share it or commit it to GitHub.</p><button id="sv" class="primary">Save preferences</button></div></details>
  <details class="settings-card"><summary><span><span class="eyebrow">YOUR DATA</span><strong>Backup & restore</strong><small>Export a copy or merge an existing backup.</small></span><span class="chevron">⌄</span></summary><div class="settings-fields"><div class="backup-actions"><button id="exp" class="primary">↓ Export JSON backup</button><label class="upload-control">Choose backup file<input id="imp" type="file" accept=".json,application/json"></label></div><p class="fine-print">Merge import keeps existing titles and combines collections. Export regularly before changing devices.</p></div></details>
  <details class="settings-card"><summary><span><span class="eyebrow">OPTIONAL SYNC</span><strong>Cloud account</strong><small>Supabase authentication and manual library sync.</small></span><span class="chevron">⌄</span></summary><div class="settings-fields">${inp('url','Supabase project URL',s.url,'url','https://your-project.supabase.co')}${inp('anon','Supabase anon / publishable key',s.anon,'password','Public anon key')}${inp('em','Email','','email','you@example.com')}${inp('pw','Password','','password','Account password')}${inp('otp','Email verification code (new accounts)','','text','Verification code')}<div class="action-row"><button data-a="up" class="primary">Create account</button><button data-a="otp" class="secondary">Verify email</button><button data-a="in" class="secondary">Log in</button><button data-a="reset" class="secondary">Reset password</button><button data-a="change" class="secondary">Change password</button></div><div class="action-row"><button data-a="push" class="primary">Upload library</button><button data-a="pull" class="secondary">Download & merge</button><button data-a="out" class="danger">Log out</button></div><p id="msg" class="status-message" aria-live="polite"></p><p class="fine-print">Use only your Supabase public anon key. Never enter a service-role key here. Cloud sync is manual and requires the database schema and access policies to be configured.</p></div></details>
  <section class="settings-card about-card"><span class="eyebrow">MY SCREENLIST 3.0</span><p>Made for your watch journey.</p><small>Movie and television metadata provided by TMDB. Streaming availability powered by JustWatch data.</small></section>`;
  pick();
  const ask=p=>{const n=prompt('Profile name',p.name)?.trim();if(!n)return false;p.name=n;p.icon=prompt('Picture (one emoji)',p.icon)?.trim()||p.icon;return true};
  if($('#padd'))$('#padd').onclick=()=>{const p={id:'p'+Date.now(),name:'',icon:'🙂',pin:'',items:{},cols:{},completedEpisodes:{},lang:P.lang,region:P.region,country:P.country||'India',state:'',dob:'',uiLang:P.uiLang||'en',mlangs:[...P.mlangs],slangs:[...P.slangs]};if(ask(p)){db.profiles.push(p);use(p);location.hash='settings'}};
  $('#pedit').onclick=()=>{if(ask(P)){save();settings()}};
  $('#ppin').onclick=async()=>{const n=prompt('New PIN, 4 to 8 digits (leave empty to remove)');if(n===null)return;if(n&&!/^\d{4,8}$/.test(n))return alert('Use 4 to 8 digits.');P.pin=n?await hash(P.id,n):'';save();settings()};
  if($('#pdel'))$('#pdel').onclick=()=>{if(!confirm('Delete this profile and its library? This cannot be undone unless you have a backup.'))return;db.profiles=db.profiles.filter(p=>p!=P);use(db.profiles[0])};
  if($('#plock'))$('#plock').onclick=()=>{locked=true;route()};
  const v=i=>$('#'+i)?.value.trim(),say=t=>{if($('#msg'))$('#msg').textContent=t};
  document.querySelectorAll('#sv').forEach(btn=>btn.onclick=()=>{Object.assign(s,{key:v('key')??s.key,url:v('url')??s.url,anon:v('anon')??s.anon});P.region=(v('region')||P.region).toUpperCase();P.country=v('country')??P.country;P.state=v('state')??P.state;P.dob=v('dob')??P.dob;P.uiLang=$('#uiLang')?.value||P.uiLang;for(const k of['mlangs','slangs']){const now=[...document.querySelectorAll('#'+k+' :checked')].map(x=>x.value);P[k]=now}P.lang=P.mlangs[0]||'';sb=null;f=fresh();save();btn.textContent='Saved ✓';setTimeout(()=>{if(btn.isConnected)btn.textContent='Save preferences'},1600)});
  $('#exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(backup(),null,2)],{type:'application/json'}));a.download='my-screenlist-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
  $('#imp').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;const data=JSON.parse(await file.text());if(!confirm('Merge this backup with the current profile? Existing title entries will be kept.'))return;alert(merge(data)+' new titles added. Existing entries were kept.');settings()}catch(x){alert('Import failed: '+x.message)}finally{e.target.value=''}};
  document.querySelectorAll('[data-a]').forEach(b=>b.onclick=async()=>{try{
    Object.assign(s,{url:v('url'),anon:v('anon')});save();
    const c=cloud(),email=v('em'),password=v('pw'),a=b.dataset.a;let r;
    if(a=='up')r=await c.auth.signUp({email,password});
    if(a=='otp')r=await c.auth.verifyOtp({email,token:v('otp'),type:'signup'});
    if(a=='in')r=await c.auth.signInWithPassword({email,password});
    if(a=='reset')r=await c.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
    if(a=='change')r=await c.auth.updateUser({password});
    if(a=='out')r=await c.auth.signOut();
    if(a=='push'||a=='pull'){const{data:{user}}=await c.auth.getUser();if(!user)throw Error('Log in first.');
      if(a=='push'){if(!confirm('Replace the cloud copy with this device’s library?'))return;r=await c.from('libraries').upsert({user_id:user.id,data:backup()})}
      else{r=await c.from('libraries').select('data').maybeSingle();if(r.data)merge(r.data.data)}}
    if(r?.error)throw r.error;say(a=='up'?'Account request submitted. Check your email if confirmation is enabled.':a=='reset'?'Password reset email requested.':'Done.');
  }catch(e){say(e.message)}});
}
async function route(){
  run++;const[p,a,b]=(location.hash.slice(1)||'explore').split('/');
  document.querySelectorAll('nav a').forEach(x=>x.classList.toggle('on',x.hash=='#'+p));
  if(locked)return lock();
  try{if(p=='title')await title(a,b);else if(p=='franchise')await franchise(a);else await({library,settings}[p]||explore)()}catch(e){fail(e)}
}
if(P.uiLang=='ta'){document.querySelector('nav a[href="#explore"]').textContent='தேடுக';document.querySelector('nav a[href="#library"]').textContent='என் தொகுப்பு';document.querySelector('nav a[href="#settings"]').textContent='அமைப்புகள்'}
onhashchange=route;route();
