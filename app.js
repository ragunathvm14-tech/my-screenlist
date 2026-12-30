const $=s=>document.querySelector(s),KEY='msl3';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let db={items:{},cols:{},set:{key:'',lang:'ta',region:'IN',url:'',anon:''}};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s)db={...db,...s}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch{alert('Storage full or blocked. Export a backup.')}};
db.profiles??=[{id:'main',name:'Me',icon:'🎬',pin:'',items:db.items,cols:db.cols,lang:db.set.lang,region:db.set.region}];
db.profiles.forEach(p=>{p.items??={};p.cols??={};p.completedEpisodes??={};p.lang??='ta';p.region??='IN';p.country??='India';p.state??='';p.dob??='';p.uiLang??='en';});
delete db.items;delete db.cols;
let P=db.profiles.find(p=>p.id==db.active)||db.profiles[0],locked=!!P.pin;
const owner=()=>P.id=='main';
async function hash(id,pin){return[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id+':'+pin)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
function use(p){P=p;db.active=p.id;locked=!!p.pin;f={type:'movie',q:'',lang:null,cat:'',sort:'popularity.desc',year:''};lf={type:'movie',view:'',q:''};save();location.hash='explore';route()}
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
let f={type:'movie',q:'',lang:null,cat:'',sort:'popularity.desc',year:''},run=0;
const CATS={'':'All genres',g28:'Action',g35:'Comedy',g27:'Horror',g53:'Thriller',g9648:'Mystery',g10749:'Romance',g14:'Fantasy',g878:'Science fiction',g80:'Crime',g18:'Drama',g16:'Animation',g99:'Documentary',k:'Feel good'};
const TVCATS={'':'All genres',g10759:'Action & adventure',g35:'Comedy',g9648:'Mystery',g80:'Crime',g18:'Drama',g16:'Animation',g10765:'Sci-fi & fantasy',g99:'Documentary',g10751:'Family'};

async function explore(){
  const me=++run;f.lang??=P.lang;
  $('#app').innerHTML=`<form class="row" id="sf"><select id="searchMode"><option value="title">Title</option><option value="person">Actor / Director</option></select><input id="q" placeholder="Search movies or series" value="${esc(f.q)}"><button>Search</button></form>
  <div class="row"><select id="type">${opts({movie:'Movies',tv:'TV series',collection:'Franchises'},f.type)}</select><select id="lang">${opts(LANG,f.lang)}</select><select id="cat">${opts(f.type=='tv'?TVCATS:CATS,f.cat)}</select>
  <select id="sort">${opts({'popularity.desc':'Popular','vote_average.desc':'Highest rated',new:'Latest',old:'Oldest',gem:'Underrated'},f.sort)}</select><input id="year" type="number" placeholder="Year" value="${esc(f.year)}"></div><div id="out">Loading…</div>`;
  $('#sf').onsubmit=e=>{e.preventDefault();f.q=$('#q').value.trim();explore()};
  for(const k of['type','lang','cat','sort','year'])$('#'+k).onchange=e=>{f[k]=e.target.value;if(k=='type')f.cat='';explore()};
  try{
    let d;
    if(f.type=='collection'){
      d=f.q?await api('/search/collection',{query:f.q}):{results:[]};
      if(me==run)$('#out').innerHTML=grid(d.results.map(c=>`<a href="#franchise/${c.id}"><img src="${img(c.poster_path)}" alt="">${esc(c.name)}</a>`).join(''))+(f.q?'':'<p>Search a franchise, such as Harry Potter.</p>');return;
    }
    if(f.q){const mode=$('#searchMode')?.value||'title';if(mode=='person'){const people=await api('/search/person',{query:f.q});const person=people.results?.[0];if(!person){d={results:[]}}else{const credits=await api('/person/'+person.id+'/combined_credits');d={results:(credits.cast||[]).filter(x=>x.media_type==f.type).sort((a,b)=>(b.popularity||0)-(a.popularity||0))};}}else d=await api('/search/'+f.type,{query:f.q});}
    else{
      const date=f.type=='movie'?'primary_release_date':'first_air_date',p={sort_by:f.sort};
      if(f.sort=='new'){p.sort_by=date+'.desc';p[date+'.lte']=new Date().toISOString().slice(0,10)}
      if(f.sort=='old')p.sort_by=date+'.asc';
      if(f.sort=='vote_average.desc')p['vote_count.gte']=100;
      if(f.sort=='gem')Object.assign(p,{sort_by:'vote_average.desc','vote_count.gte':30,'vote_count.lte':500});
      if(f.lang)p.with_original_language=f.lang;
      if(f.cat=='k')p.with_genres='35|10751';else if(f.cat)p.with_genres=f.cat.slice(1);
      if(f.year)p[f.type=='movie'?'primary_release_year':'first_air_date_year']=f.year;
      d=await api('/discover/'+f.type,p);
    }
    if(me==run)$('#out').innerHTML=(f.q?'<small>Filters apply when the search box is empty.</small>':'')+grid(d.results.map(m=>card(m,f.type)).join(''));
  }catch(e){if(me==run)fail(e,'#out')}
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
    const loadEpisodes=async()=>{const season=Number($('#episodeSeason').value),box=$('#episodeList');box.textContent='Loading episodes…';try{const data=await api(`/${type}/${id}/season/${season}`);const done=new Set(it.completedEpisodes?.[season]||[]);box.innerHTML=(data.episodes||[]).map(ep=>`<label class="episode-row"><input type="checkbox" data-ep="${ep.episode_number}" ${done.has(ep.episode_number)?'checked':''}><span><b>${ep.episode_number}. ${esc(ep.name)}</b><small>${esc(ep.air_date||'Air date unknown')} · ${ep.runtime||'?'} min</small><small>${esc(ep.overview||'No episode summary available.')}</small></span></label>`).join('')||'<p>No episode list available.</p>';const saveEpisodes=document.createElement('button');saveEpisodes.textContent='Save episode progress';saveEpisodes.onclick=()=>{it.completedEpisodes??={};it.completedEpisodes[season]=[...box.querySelectorAll('[data-ep]:checked')].map(x=>Number(x.dataset.ep));it.season=season;it.episode=Math.max(0,...it.completedEpisodes[season]);P.items[k]={...P.items[k],...it};save();saveEpisodes.textContent='Progress saved'};box.append(saveEpisodes)}catch(e){box.textContent='Could not load episodes: '+e.message}};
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
      if(!p)db.profiles.push(p={id:x.id,name:x.name,icon:String(x.icon||'🎬'),pin:String(x.pin||''),lang:String(x.lang||''),region:String(x.region||'IN'),items:{},cols:{}});
      added+=mergeInto(p,x);
    }
  }else added=mergeInto(P,d);
  save();return added;
}
let sb;
function cloud(){if(!db.set.url||!db.set.anon||!window.supabase)throw Error('Add the Supabase URL and anon key, then save.');return sb??=supabase.createClient(db.set.url,db.set.anon)}
function settings(){
  const s=db.set,inp=(i,l,v,t='text')=>`<label>${l}<input id="${i}" type="${t}" value="${esc(v)}"></label>`;
  $('#app').innerHTML=`<h3>Profiles</h3><div class="row">${db.profiles.map(p=>`<button data-p="${esc(p.id)}">${esc(p.icon)} ${esc(p.name)}${p==P?' ✓':''}</button>`).join('')}</div>
  <div class="row">${owner()?'<button id="padd">Add profile</button>':''}<button id="pedit">Edit this profile</button><button id="ppin">Set or remove PIN</button>${owner()?'':'<button id="pdel">Delete this profile</button>'}${P.pin?'<button id="plock">Lock</button>':''}</div>
  ${inp('key','TMDB API key (v3)',s.key,'password')}${inp('region','Country code (IN, US, GB)',P.region)}${inp('country','Country',P.country||'India')}${inp('state','State / region',P.state||'')}${inp('dob','Date of birth (for age filtering)',P.dob||'','date')}<p><label>Website language <select id="uiLang">${opts({en:'English',ta:'தமிழ்'},P.uiLang||'en')}</select></label></p><p><label>Preferred language <select id="lang">${opts(LANG,P.lang)}</select></label></p><button id="sv">Save settings</button>
  <h3>Backup</h3><div class="row"><button id="exp">Export JSON</button><input id="imp" type="file" accept=".json"></div>
  <h3>Cloud account (optional)</h3>${inp('url','Supabase project URL',s.url)}${inp('anon','Supabase anon key',s.anon)}${inp('em','Email','','email')}${inp('pw','Password','','password')}${inp('otp','Email code (new accounts only)','')}
  <div class="row"><button data-a="up">Create account</button><button data-a="otp">Verify code</button><button data-a="in">Log in</button><button data-a="reset">Send password reset</button><button data-a="change">Change password</button><button data-a="push">Upload library</button><button data-a="pull">Download and merge</button><button data-a="out">Log out</button></div><p id="msg"></p>`;
  pick();
  const ask=p=>{const n=prompt('Profile name',p.name)?.trim();if(!n)return false;p.name=n;p.icon=prompt('Picture (one emoji)',p.icon)?.trim()||p.icon;return true};
  if($('#padd'))$('#padd').onclick=()=>{const p={id:'p'+Date.now(),name:'',icon:'🙂',pin:'',items:{},cols:{},completedEpisodes:{},lang:P.lang,region:P.region,country:P.country||'India',state:'',dob:'',uiLang:P.uiLang||'en'};if(ask(p)){db.profiles.push(p);save();settings()}};
  $('#pedit').onclick=()=>{if(ask(P)){save();settings()}};
  $('#ppin').onclick=async()=>{const n=prompt('New PIN, 4 to 8 digits (leave empty to remove)');if(n===null)return;if(n&&!/^\d{4,8}$/.test(n))return alert('Use 4 to 8 digits.');P.pin=n?await hash(P.id,n):'';save();settings()};
  if($('#pdel'))$('#pdel').onclick=()=>{if(!confirm('Delete this profile and its library?'))return;db.profiles=db.profiles.filter(p=>p!=P);use(db.profiles[0])};
  if($('#plock'))$('#plock').onclick=()=>{locked=true;route()};
  const v=i=>$('#'+i).value.trim(),say=t=>$('#msg').textContent=t;
  $('#sv').onclick=()=>{Object.assign(s,{key:v('key'),url:v('url'),anon:v('anon')});P.region=v('region').toUpperCase();P.country=v('country');P.state=v('state');P.dob=v('dob');P.uiLang=$('#uiLang').value;P.lang=v('lang');sb=null;f.lang=null;save();$('#sv').textContent='Saved'};
  $('#exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(backup())],{type:'application/json'}));a.download='screenlist-backup.json';a.click()};
  $('#imp').onchange=async e=>{try{alert(merge(JSON.parse(await e.target.files[0].text()))+' titles added. Existing ones were kept.')}catch(x){alert(x.message)}};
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
    if(r?.error)throw r.error;say('Done');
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
