(()=>{
'use strict';
const KEY='fermer-data-v1',VERSION='0.4.0';
const LOC={uk:'uk-UA',en:'en-GB',de:'de-DE',pl:'pl-PL',ru:'ru-RU'},LI={uk:0,en:1,de:2,pl:3,ru:4};
const CUR={EUR:'€',UAH:'₴',PLN:'zł',USD:'$'};
const CROPS={
  wheat:{c:'#d9a93f',y:6,p:200,u:[28,11,20],fix:0,leave:0,fam:'cer',br:1},
  barley:{c:'#b9c25a',y:4.5,p:180,u:[25,10,20],fix:0,leave:0,fam:'cer',br:1},
  corn:{c:'#e08a2e',y:9,p:190,u:[24,10,22],fix:0,leave:0,fam:'cer',br:1},
  sun:{c:'#f0c419',y:3,p:420,u:[55,24,120],fix:0,leave:0,fam:'sun',br:4},
  rape:{c:'#8fbf3a',y:3.2,p:480,u:[55,25,45],fix:0,leave:20,fam:'cru',br:4},
  soy:{c:'#5aa469',y:2.8,p:430,u:[65,15,30],fix:.65,leave:30,fam:'leg',br:3},
  pea:{c:'#6fb5a0',y:3,p:330,u:[40,12,20],fix:.6,leave:30,fam:'leg',br:4},
  fallow:{c:'#9aa097',y:0,p:0,u:[0,0,0],fix:0,leave:20,fam:'fal',br:0}
};
const OPS={plow:'own',disk:'own',cult:'own',harrow:'own',sow:'own',fertop:'own',spray:'own',harvest:'out',transp:'out',dry:'out',bseed:'seed',bfert:'fert',bppp:'ppp',fuel:'fuel',other:'other'};
const CATS=['own','out','fuel','ppp','fert','seed','other'];
const NOZ=[['01','#f28c28',.4],['015','#3f9b3f',.6],['02','#f2d12e',.8],['03','#2f80d0',1.2],['04','#d03a2f',1.6],['05','#8a5a3a',2],['06','#8c8f94',2.4],['08','#f5f5f5',3.2]];
const FERT={N:[['an',34.4,420],['kas',32,330],['urea',46,450]],P:[['ssp',19,300],['dsp',46,580]],K:[['mop',60,480],['sop',50,600]]};
const SUPPLY={low:.2,mid:.4,high:.6};
const MICRO=['B','Zn','Mn','Cu','Mo','S','Mg'];
const MBASE={B:.4,Zn:.6,Mn:.8,Cu:.3,Mo:.05,S:25,Mg:20};
const MSENS={wheat:[0,1,2,2,0,1,0],barley:[0,1,2,1,0,1,0],corn:[1,2,1,1,0,1,1],sun:[2,1,1,0,0,1,1],rape:[2,1,2,1,1,2,1],soy:[1,1,2,0,2,1,0],pea:[1,1,1,0,2,1,0],fallow:[0,0,0,0,0,0,0]};
const ZONES=['ua_pol','ua_fs','ua_st','eu_c','eu_s'];
/* rate: тис. схожих насінин/га по зонах; win: вікно сівби MM-DD по зонах; індикативні дані */
const SOW={
 wheat:{tkw:42,depth:[4,6],row:[12.5,15],temp:[12,14],rate:[5000,4800,4500,4200,4000],win:[['09-05','09-20'],['09-15','10-01'],['09-25','10-10'],['09-25','10-20'],['10-25','12-10']]},
 barley:{tkw:42,depth:[3,5],row:[12.5,15],temp:[4,6],rate:[4500,4500,4200,4000,3500],win:[['03-25','04-15'],['03-20','04-10'],['03-10','03-30'],['03-10','04-10'],['01-15','03-01']]},
 corn:{tkw:300,depth:[5,6],row:[70,75],temp:[8,10],rate:[60,65,55,80,75],win:[['04-25','05-10'],['04-20','05-05'],['04-15','04-30'],['04-20','05-10'],['03-25','04-25']]},
 sun:{tkw:60,depth:[5,7],row:[70,70],temp:[8,10],rate:[55,52,45,50,45],win:[['04-25','05-10'],['04-20','05-05'],['04-12','04-30'],['04-15','05-05'],['03-20','04-20']]},
 rape:{tkw:5,depth:[2,3],row:[15,45],temp:[15,18],rate:[500,500,450,500,400],win:[['08-15','08-30'],['08-20','09-05'],['08-25','09-10'],['08-20','09-10'],['09-10','10-10']]},
 soy:{tkw:170,depth:[4,5],row:[45,45],temp:[10,12],rate:[600,600,550,500,500],win:[['04-28','05-12'],['04-25','05-10'],['04-20','05-05'],['04-25','05-15'],['04-10','05-10']]},
 pea:{tkw:200,depth:[5,6],row:[15,15],temp:[4,6],rate:[1000,1000,900,1000,900],win:[['03-30','04-15'],['03-25','04-10'],['03-15','04-01'],['03-10','04-10'],['02-01','03-15']]}
};
function zoneOf(f){let la,lo;if(f&&f.poly&&f.poly.length>=3){la=f.poly.reduce((a,p)=>a+p[0],0)/f.poly.length;lo=f.poly.reduce((a,p)=>a+p[1],0)/f.poly.length}else if(lastFix){la=lastFix[0];lo=lastFix[1]}else return null;
  if(lo>=22&&lo<=41&&la>=44&&la<=52.6)return la>=50.6?'ua_pol':la>=48.4?'ua_fs':'ua_st';return la>=45?'eu_c':'eu_s'}
const TABS=[['fields','🗺️'],['plan','🔄'],['costs','💶'],['tools','🧮'],['journal','📒'],['reports','📄']];
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,10);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const num=v=>{if(typeof v==='number')return isFinite(v)?v:0;let s=String(v??'').replace(/[\s\u00a0\u202f]/g,'');const c=s.lastIndexOf(','),d=s.lastIndexOf('.');s=c>d?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');const n=parseFloat(s);return isFinite(n)?n:0};
function detect(){const n=(navigator.language||'uk').slice(0,2);return LOC[n]?n:'uk'}
const sid=v=>String(v??'').replace(/[^\w-]/g,'').slice(0,40)||uid();
const cn=v=>(v===''||v==null)?v:num(v);
const okDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v))?String(v):today();
const objOf=v=>(v&&typeof v==='object'&&!Array.isArray(v))?v:{};
const arrOf=v=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[];
function defaults(){return{v:1,lang:detect(),tab:'fields',cur:'EUR',operator:'',base:'osm',ctab:'costs',ttab:'spray',year:new Date().getFullYear(),fields:[],costs:[],spray:[],assets:[],tasks:[]}}
/* Приводить будь-які дані (з localStorage, імпорту, хмари) до безпечної форми: ідентифікатори без спецсимволів, числа — числа, дати — дати. */
function sanitize(d){
  const o=Object.assign(defaults(),objOf(d));o.v=1;
  if(!LOC[o.lang])o.lang=detect();
  o.year=Math.round(num(o.year))||new Date().getFullYear();
  o.fields=arrOf(o.fields).map(f=>Object.assign({},f,{id:sid(f.id),name:String(f.name??''),ha:num(f.ha),soil:String(f.soil??''),
    poly:Array.isArray(f.poly)?f.poly.filter(p=>Array.isArray(p)&&isFinite(p[0])&&isFinite(p[1])).map(p=>[+p[0],+p[1]]):[],
    plan:objOf(f.plan),exp:objOf(f.exp),nutr:objOf(f.nutr)}));
  o.costs=arrOf(o.costs).map(x=>Object.assign({},x,{id:sid(x.id),fid:x.fid?sid(x.fid):'',date:okDate(x.date),amount:num(x.amount),litres:num(x.litres)}));
  o.spray=arrOf(o.spray).map(x=>{const r=Object.assign({},x,{id:sid(x.id),fid:x.fid?sid(x.fid):'',date:okDate(x.date),product:String(x.product??'')});
    ['dose','area','water','temp','wind','phi'].forEach(k=>{if(k in r)r[k]=cn(r[k])});return r});
  o.assets=arrOf(o.assets).map(x=>{const r=Object.assign({},x,{id:sid(x.id)});['price','year','life'].forEach(k=>{if(k in r)r[k]=cn(r[k])});return r});
  o.tasks=arrOf(o.tasks).map(x=>Object.assign({},x,{id:sid(x.id),fid:x.fid?sid(x.fid):'',date:okDate(x.date)}));
  return o;
}
function load(){
  let raw=null;try{raw=localStorage.getItem(KEY)}catch(e){}
  try{const d=JSON.parse(raw);if(d&&d.v===1)return sanitize(d)}catch(e){}
  if(raw){try{localStorage.setItem(KEY+'-corrupt',raw)}catch(e){}}   // не губимо пошкоджені дані: лишаємо копію
  return defaults();
}
let S=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch(e){toast(t('saveErr'));return false}}
function t(k,...a){const e=window.TR&&TR[k];let s=e?(e[LI[S.lang]]||e[0]):k;a.forEach((v,i)=>{s=s.split('{'+i+'}').join(v)});return s}
let NF,NF1,NF2;
function fmts(){const l=LOC[S.lang];NF=new Intl.NumberFormat(l,{maximumFractionDigits:0});NF1=new Intl.NumberFormat(l,{maximumFractionDigits:1});NF2=new Intl.NumberFormat(l,{maximumFractionDigits:2})}
const money=v=>NF.format(v)+' '+CUR[S.cur];
const dfmt=d=>{if(!d)return'';const x=new Date(d+'T12:00:00');return isNaN(x)?d:x.toLocaleDateString(LOC[S.lang])};
const cname=k=>t('crop_'+k);
function toast(m){const e=$('#toast');e.textContent=m;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2600)}
const field=id=>S.fields.find(f=>f.id===id);
const fname=id=>{const f=field(id);return f?f.name:t('general')};
const yrOf=d=>+(d||'').slice(0,4);
function planOf(f,y){return(f.plan||{})[y]||''}
function expOf(f,y){const c=planOf(f,y),d=CROPS[c];const o=(f.exp||{})[y]||{};return{y:o.y!=null?o.y:(d?d.y:0),p:o.p!=null?o.p:(d?d.p:0)}}

/* ---------- geometry ---------- */
function areaHa(pts){if(!pts||pts.length<3)return 0;const la0=pts.reduce((s,p)=>s+p[0],0)/pts.length,lo0=pts.reduce((s,p)=>s+p[1],0)/pts.length,k=Math.cos(la0*Math.PI/180);
  const xy=pts.map(p=>[(p[1]-lo0)*k*111320,(p[0]-la0)*110540]);let a=0;for(let i=0;i<xy.length;i++){const j=(i+1)%xy.length;a+=xy[i][0]*xy[j][1]-xy[j][0]*xy[i][1]}return Math.abs(a)/2/10000}

/* ---------- sheet ---------- */
let formHandler=null;
function sheet(html,onSubmit){const s=$('#sheet');s.innerHTML='<div class="sh-bg" data-act="close"></div><div class="sh-box">'+html+'</div>';s.hidden=false;document.body.classList.add('noscroll');formHandler=onSubmit||null}
function closeSheet(){const s=$('#sheet');s.hidden=true;s.innerHTML='';document.body.classList.remove('noscroll');formHandler=null}
const opt=(v,l,sel)=>`<option value="${esc(v)}"${sel==v?' selected':''}>${esc(l)}</option>`;
const cropOpts=(sel,blank)=>(blank?opt('','—',sel):'')+Object.keys(CROPS).map(k=>opt(k,cname(k),sel)).join('');
const fieldOpts=(sel,gen)=>(gen?opt('',t('general'),sel):'')+S.fields.map(f=>opt(f.id,f.name,sel)).join('');

/* ---------- map ---------- */
let lastFert=null;
let map=null,layerGroup=null,baseLayers={},me=null,meC=null,watchId=null,lastFix=null,draw=null;
const LASTC='fermer-lastview';
function destroyMap(){stopWatch();if(map){map.remove();map=null}draw=null;layerGroup=null;me=null;meC=null}
function tileLayer(k){return k==='sat'?L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,crossOrigin:true,attribution:'Esri World Imagery'}):L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,crossOrigin:true,attribution:'© OpenStreetMap'})}
function mountMap(){
  const el=$('#map');if(!el)return;
  if(!window.L){el.innerHTML='<div class="alert b">Map library not loaded</div>';return}
  let c=[49,31],z=6;try{const v=JSON.parse(localStorage.getItem(LASTC));if(v){c=v.c;z=v.z}}catch(e){}
  map=L.map(el,{zoomControl:true}).setView(c,z);
  baseLayers.cur=tileLayer(S.base).addTo(map);
  layerGroup=L.layerGroup().addTo(map);
  map.on('moveend',()=>{try{localStorage.setItem(LASTC,JSON.stringify({c:[map.getCenter().lat,map.getCenter().lng],z:map.getZoom()}))}catch(e){}});
  map.on('click',e=>{if(draw)addDrawPt([e.latlng.lat,e.latlng.lng])});
  drawFields(true);
}
function drawFields(fit){
  if(!map)return;layerGroup.clearLayers();const bs=[];
  S.fields.forEach(f=>{if(!f.poly||f.poly.length<3)return;const cr=CROPS[planOf(f,S.year)];
    const pg=L.polygon(f.poly,{color:cr?cr.c:'#2f6b3a',weight:3,fillOpacity:.35}).addTo(layerGroup);
    pg.bindTooltip(f.name+' · '+NF1.format(f.ha)+' '+t('ha'),{permanent:false});pg.on('click',e=>{if(draw)return;L.DomEvent.stop(e);fieldSheet(f.id)});bs.push(pg.getBounds())});
  if(fit&&bs.length){let b=bs[0];bs.forEach(x=>b=b.extend(x));map.fitBounds(b,{padding:[24,24],maxZoom:17})}
}
function switchBase(){S.base=S.base==='osm'?'sat':'osm';save();if(map){map.removeLayer(baseLayers.cur);baseLayers.cur=tileLayer(S.base).addTo(map);baseLayers.cur.bringToBack()}}
function geoErr(e){toast(e&&e.code===1?t('gpsDenied'):t('gpsFail'))}
function showMe(p){lastFix=[p.coords.latitude,p.coords.longitude,p.coords.accuracy];if(!map)return;const ll=[lastFix[0],lastFix[1]];
  if(!me){me=L.circleMarker(ll,{radius:8,color:'#fff',weight:3,fillColor:'#1976d2',fillOpacity:1}).addTo(map);meC=L.circle(ll,{radius:lastFix[2],color:'#1976d2',weight:1,fillOpacity:.1}).addTo(map)}
  else{me.setLatLng(ll);meC.setLatLng(ll).setRadius(lastFix[2])}}
function stopWatch(){if(watchId!=null){navigator.geolocation.clearWatch(watchId);watchId=null}}
function locate(){
  if(!navigator.geolocation){toast(t('gpsFail'));return}
  if(watchId!=null){stopWatch();if(me){map.removeLayer(me);map.removeLayer(meC);me=meC=null}toast(t('gpsOff'));return}
  toast(t('gpsOn'));let first=true;
  watchId=navigator.geolocation.watchPosition(p=>{showMe(p);if(first){first=false;map.setView([p.coords.latitude,p.coords.longitude],Math.max(map.getZoom(),16))}},e=>{geoErr(e);stopWatch()},{enableHighAccuracy:true,maximumAge:2000,timeout:20000});
}
function startDraw(fid){
  draw={fid,pts:[],pg:null,mk:[]};closeSheet();
  const w=$('#mapwrap');const bar=document.createElement('div');bar.className='drawbar';bar.id='drawbar';
  bar.innerHTML=`<button class="btn sm" data-act="draw-here">📍 ${esc(t('pointHere'))}</button><button class="btn sm sec" data-act="draw-undo">↩ ${esc(t('undo'))}</button><button class="btn sm" data-act="draw-done">✓ ${esc(t('done'))}</button><button class="btn sm sec" data-act="draw-cancel">✕</button><span class="mut grow" id="drawinfo"></span>`;
  w.appendChild(bar);updDraw();toast(t('drawHint'));$('#view').scrollTo?.(0,0);window.scrollTo(0,0);
}
function updDraw(){if(!draw)return;const ll=draw.pts;if(draw.pg){map.removeLayer(draw.pg);draw.pg=null}draw.mk.forEach(m=>map.removeLayer(m));draw.mk=ll.map(p=>L.circleMarker(p,{radius:5,color:'#d03a2f',fillOpacity:1}).addTo(map));
  if(ll.length>=2)draw.pg=(ll.length>=3?L.polygon(ll,{color:'#d03a2f',weight:2,dashArray:'5 4'}):L.polyline(ll,{color:'#d03a2f',weight:2})).addTo(map);
  const i=$('#drawinfo');if(i)i.textContent=t('points',ll.length)+(ll.length>=3?' · '+NF2.format(areaHa(ll))+' '+t('ha'):'')}
function addDrawPt(p){draw.pts.push(p);updDraw()}
function endDraw(){if(draw){draw.mk.forEach(m=>map.removeLayer(m));if(draw.pg)map.removeLayer(draw.pg)}draw=null;const b=$('#drawbar');if(b)b.remove()}

/* ---------- views ---------- */
function setTab(k){if(S.tab!==k){destroyMap();S.tab=k;save()}render()}
function render(){
  fmts();document.documentElement.lang=S.lang;$('#title').textContent=t('app');document.title=t('app');
  const ys=[];for(let y=new Date().getFullYear()-2;y<=new Date().getFullYear()+4;y++)ys.push(y);if(!ys.includes(S.year))ys.push(S.year);
  $('#year').innerHTML=ys.sort().map(y=>opt(y,y,S.year)).join('');
  $('#tabs').innerHTML=TABS.map(([k,i])=>`<button class="${S.tab===k?'on':''}" data-act="tab" data-k="${esc(k)}"><span>${i}</span>${esc(t('tab_'+k))}</button>`).join('');
  const v=$('#view');
  const had=!!map;if(S.tab!=='fields'&&map)destroyMap();
  if(S.tab==='fields'){if(had&&!draw){const c=map.getCenter(),z=map.getZoom();destroyMap();v.innerHTML=vFields();mountMap();map.setView(c,z);drawFields(false)}else if(!had){v.innerHTML=vFields();mountMap()}else{updFieldList()}}
  else v.innerHTML=({plan:vPlan,costs:vCosts,tools:vTools,journal:vJournal,reports:()=>window.__reports?window.__reports.view():''})[S.tab]();
  if(S.tab==='tools')toolsCalc();
}
function vFields(){
  return `<div class="mapwrap" id="mapwrap"><div id="map"></div></div>
  <div class="mapbar"><button class="btn sm" data-act="locate">◎ ${esc(t('myPos'))}</button><button class="btn sm sec" data-act="base">🛰️ ${esc(t('layer'))}</button><button class="btn sm sec" data-act="fit">⤢ ${esc(t('fitAll'))}</button><span class="grow"></span><button class="btn sm" data-act="field-new">＋ ${esc(t('newField'))}</button></div>
  <div id="flist">${fieldList()}</div>`}
function fieldList(){
  if(!S.fields.length)return `<div class="card mut">${esc(t('noFields'))}</div>`;
  const tot=S.fields.reduce((s,f)=>s+(f.ha||0),0);
  return `<div class="mut">${esc(t('totalArea'))}: <b>${NF1.format(tot)} ${esc(t('ha'))}</b></div>`+S.fields.map(f=>{const c=planOf(f,S.year);
    return `<div class="card" data-act="field-open" data-id="${esc(f.id)}"><div class="row sb"><b>${esc(f.name)}</b><span class="badge">${NF1.format(f.ha||0)} ${esc(t('ha'))}</span></div><div class="mut">${c?`<i class="sw" style="background:${CROPS[c].c}"></i>${esc(cname(c))} (${S.year})`:esc(t('noCrop',S.year))}${f.poly&&f.poly.length>=3?' · 🗺️':''}</div></div>`}).join('')}
function updFieldList(){const e=$('#flist');if(e)e.innerHTML=fieldList();drawFields(false)}

function fieldForm(f){
  f=f||{name:'',ha:'',soil:''};
  sheet(`<h2>${esc(f.id?t('editField'):t('newField'))}</h2><form id="ff">
  <label>${esc(t('name'))}</label><input name="name" required value="${esc(f.name)}">
  <label>${esc(t('area'))} (${esc(t('ha'))})${f.poly&&f.poly.length>=3?' — '+esc(t('autoArea')):''}</label><input name="ha" inputmode="decimal" value="${f.ha?esc(f.ha):''}">
  <label>${esc(t('notes'))}</label><input name="soil" value="${esc(f.soil||'')}">
  <div class="row" style="margin-top:12px"><button class="btn grow" type="submit">${esc(t('save'))}</button><button class="btn sec" type="button" data-act="close">${esc(t('cancel'))}</button></div>
  <div class="row" style="margin-top:10px"><button class="btn sec grow" type="button" data-act="field-draw" data-id="${esc(f.id||'')}">🗺️ ${esc(f.poly&&f.poly.length>=3?t('redraw'):t('drawBorder'))}</button></div>
  </form>`,fd=>{
    const name=fd.get('name').trim();if(!name)return;let rec=f.id?field(f.id):{id:uid(),plan:{},exp:{},poly:[]};
    rec.name=name;rec.soil=fd.get('soil');const ha=num(fd.get('ha'));rec.ha=rec.poly&&rec.poly.length>=3?areaHa(rec.poly):ha;if(rec.poly&&rec.poly.length>=3&&ha&&!f.id)rec.ha=ha;
    if(!f.id)S.fields.push(rec);save();closeSheet();render()});
}
function fieldSheet(id){
  const f=field(id);if(!f)return;const y=S.year;const c=planOf(f,y);const cs=S.costs.filter(x=>x.fid===id&&yrOf(x.date)===y).reduce((s,x)=>s+x.amount,0);
  const sp=S.spray.filter(x=>x.fid===id&&yrOf(x.date)===y).length;
  sheet(`<h2>${esc(f.name)}</h2><div class="kpi"><div><b>${NF1.format(f.ha||0)} ${esc(t('ha'))}</b><span>${esc(t('area'))}</span></div><div><b>${c?esc(cname(c)):'—'}</b><span>${y}</span></div><div><b>${money(cs)}</b><span>${esc(t('costs'))} ${y}</span></div><div><b>${sp}</b><span>${esc(t('sprays'))} ${y}</span></div></div>
  ${f.soil?`<div class="mut">${esc(f.soil)}</div>`:''}
  <div class="row" style="margin-top:10px"><button class="btn grow" data-act="cost-new" data-id="${esc(id)}">＋ ${esc(t('addCost'))}</button><button class="btn grow" data-act="spray-new" data-id="${esc(id)}">＋ ${esc(t('addSpray'))}</button></div>
  <div class="row" style="margin-top:8px"><button class="btn sec grow" data-act="field-edit" data-id="${esc(id)}">✎ ${esc(t('edit'))}</button>${f.poly&&f.poly.length>=3?`<button class="btn sec grow" data-act="field-zoom" data-id="${esc(id)}">⌖ ${esc(t('zoom'))}</button>`:''}<button class="btn bad" data-act="field-del" data-id="${esc(id)}">🗑</button></div>`);
}

/* rotation */
function rotationWarns(f){
  const w=[];const Y=S.year;
  for(let y=Y-1;y<=Y+3;y++){const c=planOf(f,y);if(!c)continue;const d=CROPS[c];
    if(c!=='fallow'){const br=Math.max(d.br,1);for(let k=1;k<=br;k++){if(planOf(f,y-k)===c){w.push(['w',t('rotRepeat',y,cname(c),br)]);break}}}
    if(d.fam==='cer'&&['cer'].includes((CROPS[planOf(f,y-1)]||{}).fam)&&['cer'].includes((CROPS[planOf(f,y-2)]||{}).fam))w.push(['w',t('rotCereal',y)]);
    const pc=CROPS[planOf(f,y-1)];if(pc&&pc.fam==='leg'&&d.fam!=='leg')w.push(['i',t('rotLeg',y,pc.leave)]);
  }
  return w;
}
function vPlan(){
  const Y=S.year,ys=[Y-1,Y,Y+1,Y+2,Y+3];
  if(!S.fields.length)return `<div class="card mut">${esc(t('noFields'))}</div>`;
  let h=`<h2>${esc(t('rotation'))}</h2><div class="mut">${esc(t('rotHint'))}</div>`;
  h+=S.fields.map(f=>{const ws=rotationWarns(f);
    return `<div class="card"><div class="row sb"><b>${esc(f.name)}</b><span class="mut">${NF1.format(f.ha||0)} ${esc(t('ha'))}</span></div>
    <div class="g2" style="margin-top:6px">${ys.map(y=>`<div><label>${y}${y===Y?' ●':''}</label><select data-bind="plan" data-id="${esc(f.id)}" data-y="${esc(y)}">${cropOpts(planOf(f,y),true)}</select></div>`).join('')}</div>
    ${ws.map(([k,m])=>`<div class="alert ${k==='i'?'i':''}">${k==='w'?'⚠ ':'ℹ '}${esc(m)}</div>`).join('')}</div>`}).join('');
  // area by crop
  const by={};S.fields.forEach(f=>{const c=planOf(f,Y);if(c)by[c]=(by[c]||0)+(f.ha||0)});const tot=Object.values(by).reduce((a,b)=>a+b,0);
  if(tot)h+=`<h2>${esc(t('structure'))} ${Y}</h2><div class="card">${Object.entries(by).map(([c,a])=>`<div class="row sb"><span><i class="sw" style="background:${CROPS[c].c}"></i>${esc(cname(c))}</span><b>${NF1.format(a)} ${esc(t('ha'))} · ${NF.format(a/tot*100)}%</b></div><div class="bar"><i style="width:${a/tot*100}%;background:${CROPS[c].c}"></i></div>`).join('')}</div>`;
  return h;
}

/* costs & assets */
function vCosts(){
  const seg=`<div class="seg"><button class="${S.ctab==='costs'?'on':''}" data-act="ctab" data-k="costs">${esc(t('costs'))}</button><button class="${S.ctab==='assets'?'on':''}" data-act="ctab" data-k="assets">${esc(t('assets'))}</button></div>`;
  return seg+(S.ctab==='assets'?vAssets():vCostList());
}
function vCostList(){
  const Y=S.year,cs=S.costs.filter(x=>yrOf(x.date)===Y);const tot=cs.reduce((s,x)=>s+x.amount,0);
  const byc={};cs.forEach(x=>byc[x.cat]=(byc[x.cat]||0)+x.amount);
  let rev=0,ha=0;const rows=S.fields.map(f=>{const e=expOf(f,Y),c=planOf(f,Y),r=(f.ha||0)*e.y*e.p,cost=cs.filter(x=>x.fid===f.id).reduce((s,x)=>s+x.amount,0);rev+=r;ha+=f.ha||0;return{f,e,c,r,cost}});
  const gen=cs.filter(x=>!x.fid||!field(x.fid)).reduce((s,x)=>s+x.amount,0);
  let h=`<div class="row sb"><h2 style="margin:0">${esc(t('costs'))} ${Y}</h2><button class="btn sm" data-act="cost-new" data-id="">＋ ${esc(t('addCost'))}</button></div>
  <div class="kpi"><div><b>${money(tot)}</b><span>${esc(t('totalCosts'))}</span></div><div><b>${money(rev)}</b><span>${esc(t('plannedRev'))}</span></div><div><b>${money(rev-tot)}</b><span>${esc(t('margin'))}</span></div><div><b>${ha?money(tot/ha):'—'}</b><span>${esc(t('costPerHa'))}</span></div></div>`;
  if(tot)h+=`<div class="card">${CATS.filter(c=>byc[c]).map(c=>`<div class="row sb"><span>${esc(t('cat_'+c))}</span><b>${money(byc[c])}</b></div><div class="bar"><i style="width:${byc[c]/tot*100}%"></i></div>`).join('')}</div>`;
  if(rows.length){h+=`<h3>${esc(t('perField'))}</h3>`+rows.map(r=>`<div class="card"><div class="row sb"><b>${esc(r.f.name)}</b><span class="mut">${r.c?esc(cname(r.c)):esc(t('noCrop',Y))} · ${NF1.format(r.f.ha||0)} ${esc(t('ha'))}</span></div>
    <div class="g2"><div><label>${esc(t('yield'))} (t/${esc(t('ha'))})</label><input inputmode="decimal" data-bind="exp" data-id="${esc(r.f.id)}" data-k="y" value="${esc(r.e.y)}"></div><div><label>${esc(t('price'))} (${CUR[S.cur]}/t)</label><input inputmode="decimal" data-bind="exp" data-id="${esc(r.f.id)}" data-k="p" value="${esc(r.e.p)}"></div></div>
    <div class="row sb" style="margin-top:6px"><span class="mut">${esc(t('costs'))}: ${money(r.cost)} (${r.f.ha?money(r.cost/r.f.ha):'—'}/${esc(t('ha'))})</span><b style="color:${r.r-r.cost>=0?'var(--ok)':'var(--bad)'}">${money(r.r-r.cost)}</b></div></div>`).join('');
    if(gen)h+=`<div class="mut">${esc(t('general'))}: ${money(gen)}</div>`}
  h+=`<h3>${esc(t('entries'))}</h3>`+(cs.length?cs.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(x=>`<div class="card" data-act="cost-edit" data-id="${esc(x.id)}"><div class="row sb"><b>${esc(x.op?t('op_'+x.op):t('cat_'+x.cat))}</b><b>${money(x.amount)}</b></div><div class="mut">${dfmt(x.date)} · ${esc(fname(x.fid))} · ${esc(t('cat_'+x.cat))}${x.litres?' · '+NF1.format(x.litres)+' l':''}${x.note?' · '+esc(x.note):''}</div></div>`).join(''):`<div class="mut">${esc(t('noEntries'))}</div>`);
  return h;
}
function costForm(fid,id){
  const x=id?S.costs.find(c=>c.id===id):{id:'',fid:fid||'',date:today(),op:'',cat:'own',amount:'',litres:'',note:''};
  sheet(`<h2>${esc(id?t('edit'):t('addCost'))}</h2><form id="cf">
  <div class="g2"><div><label>${esc(t('date'))}</label><input type="date" name="date" value="${esc(x.date)}" required></div><div><label>${esc(t('field'))}</label><select name="fid">${fieldOpts(x.fid,true)}</select></div></div>
  <label>${esc(t('operation'))}</label><select name="op" id="cop">${opt('','—',x.op)}${Object.keys(OPS).map(k=>opt(k,t('op_'+k),x.op)).join('')}</select>
  <label>${esc(t('category'))}</label><select name="cat" id="ccat">${CATS.map(c=>opt(c,t('cat_'+c),x.cat)).join('')}</select>
  <div class="g2"><div><label>${esc(t('amount'))} (${CUR[S.cur]})</label><input name="amount" inputmode="decimal" value="${esc(x.amount)}" required></div><div><label>${esc(t('litres'))}</label><input name="litres" inputmode="decimal" value="${esc(x.litres||'')}"></div></div>
  <label>${esc(t('notes'))}</label><input name="note" value="${esc(x.note||'')}">
  <div class="row" style="margin-top:12px"><button class="btn grow" type="submit">${esc(t('save'))}</button>${id?`<button class="btn bad" type="button" data-act="cost-del" data-id="${esc(id)}">🗑</button>`:''}<button class="btn sec" type="button" data-act="close">${esc(t('cancel'))}</button></div></form>`,fd=>{
    const r={id:x.id||uid(),fid:fd.get('fid'),date:fd.get('date'),op:fd.get('op'),cat:fd.get('cat'),amount:num(fd.get('amount')),litres:num(fd.get('litres')),note:fd.get('note')};
    if(x.id){Object.assign(S.costs.find(c=>c.id===x.id),r)}else S.costs.push(r);save();closeSheet();render()});
}
function vAssets(){
  let h=`<div class="row sb"><h2 style="margin:0">${esc(t('assets'))}</h2><button class="btn sm" data-act="asset-new">＋ ${esc(t('addAsset'))}</button></div>`;
  if(!S.assets.length)return h+`<div class="card mut">${esc(t('noAssets'))}</div>`;
  const Y=S.year;
  h+=S.assets.map(a=>{const ev=a.events||[],rep=ev.filter(e=>e.type==='repair').reduce((s,e)=>s+e.amount,0),up=ev.filter(e=>e.type==='upgrade').reduce((s,e)=>s+e.amount,0),repY=ev.filter(e=>e.type==='repair'&&yrOf(e.date)===Y).reduce((s,e)=>s+e.amount,0);
    const dep=a.life>0?(a.price+up)/a.life:0;
    return `<div class="card"><div class="row sb"><b>${esc(a.name)}</b><span class="mut">${a.year||''}</span></div>
    <div class="kpi"><div><b>${money(a.price)}</b><span>${esc(t('purchase'))}</span></div><div><b>${money(rep)}</b><span>${esc(t('repairs'))} (${money(repY)} / ${Y})</span></div><div><b>${money(up)}</b><span>${esc(t('upgrades'))}</span></div><div><b>${money(dep)}</b><span>${esc(t('deprYear'))}</span></div></div>
    <div class="mut">${esc(t('totalOwn'))}: <b>${money(a.price+rep+up)}</b></div>
    ${ev.slice().sort((p,q)=>q.date.localeCompare(p.date)).map(e=>`<div class="row sb mut"><span>${dfmt(e.date)} · ${esc(t(e.type==='repair'?'repair':'upgrade'))}${e.desc?' · '+esc(e.desc):''}</span><span>${money(e.amount)}</span></div>`).join('')}
    <div class="row" style="margin-top:8px"><button class="btn sm sec grow" data-act="asset-ev" data-id="${esc(a.id)}">＋ ${esc(t('repairUpgrade'))}</button><button class="btn sm sec" data-act="asset-edit" data-id="${esc(a.id)}">✎</button><button class="btn sm bad" data-act="asset-del" data-id="${esc(a.id)}">🗑</button></div></div>`}).join('');
  return h;
}
function assetForm(id){
  const a=id?S.assets.find(x=>x.id===id):{name:'',price:'',year:new Date().getFullYear(),life:10};
  sheet(`<h2>${esc(id?t('edit'):t('addAsset'))}</h2><form>
  <label>${esc(t('name'))}</label><input name="name" required value="${esc(a.name)}">
  <div class="g3"><div><label>${esc(t('purchase'))} (${CUR[S.cur]})</label><input name="price" inputmode="decimal" value="${esc(a.price)}"></div><div><label>${esc(t('year'))}</label><input name="year" inputmode="numeric" value="${esc(a.year||'')}"></div><div><label>${esc(t('life'))}</label><input name="life" inputmode="numeric" value="${esc(a.life||'')}"></div></div>
  <div class="row" style="margin-top:12px"><button class="btn grow" type="submit">${esc(t('save'))}</button><button class="btn sec" type="button" data-act="close">${esc(t('cancel'))}</button></div></form>`,fd=>{
    const r={name:fd.get('name').trim(),price:num(fd.get('price')),year:num(fd.get('year')),life:num(fd.get('life'))};
    if(id)Object.assign(a,r);else S.assets.push(Object.assign({id:uid(),events:[]},r));save();closeSheet();render()});
}
function assetEvForm(id){
  const a=S.assets.find(x=>x.id===id);
  sheet(`<h2>${esc(a.name)}</h2><form>
  <div class="g2"><div><label>${esc(t('date'))}</label><input type="date" name="date" value="${esc(today())}" required></div><div><label>${esc(t('type'))}</label><select name="type">${opt('repair',t('repair'))}${opt('upgrade',t('upgrade'))}</select></div></div>
  <label>${esc(t('amount'))} (${CUR[S.cur]})</label><input name="amount" inputmode="decimal" required>
  <label>${esc(t('notes'))}</label><input name="desc">
  <div class="row" style="margin-top:12px"><button class="btn grow" type="submit">${esc(t('save'))}</button><button class="btn sec" type="button" data-act="close">${esc(t('cancel'))}</button></div></form>`,fd=>{
    (a.events=a.events||[]).push({id:uid(),date:fd.get('date'),type:fd.get('type'),amount:num(fd.get('amount')),desc:fd.get('desc')});save();closeSheet();render()});
}

/* tools */
function vTools(){
  const tabs=['spray','nozzle','fert','sow'];
  let h=`<div class="seg">${tabs.map(k=>`<button class="${S.ttab===k?'on':''}" data-act="ttab" data-k="${esc(k)}">${esc(t('calc_'+k))}</button>`).join('')}</div>`;
  if(S.ttab==='spray')h+=`<div class="card"><div class="g2">
    <div><label>${esc(t('area'))} (${esc(t('ha'))})</label><input id="s-a" inputmode="decimal" value="10"></div>
    <div><label>${esc(t('tank'))} (l)</label><input id="s-t" inputmode="decimal" value="1000"></div>
    <div><label>${esc(t('water'))} (l/${esc(t('ha'))})</label><input id="s-w" inputmode="decimal" value="200"></div>
    <div><label>${esc(t('dose'))} (l|kg/${esc(t('ha'))})</label><input id="s-d" inputmode="decimal" value="1"></div>
    <div><label>${esc(t('conc'))} (g/l|g/kg)</label><input id="s-c" inputmode="decimal" value="480"></div>
    <div><label>${esc(t('priceUnit'))} (${CUR[S.cur]})</label><input id="s-p" inputmode="decimal" value="0"></div></div></div><div id="calc-out"></div>`;
  if(S.ttab==='nozzle')h+=`<div class="card"><div class="g2">
    <div><label>${esc(t('water'))} (l/${esc(t('ha'))})</label><input id="n-r" inputmode="decimal" value="200"></div>
    <div><label>${esc(t('speed'))} (km/h)</label><input id="n-v" inputmode="decimal" value="6"></div>
    <div><label>${esc(t('spacing'))} (cm)</label><input id="n-s" inputmode="decimal" value="50"></div>
    <div><label>${esc(t('pressure'))} (bar)</label><input id="n-p" inputmode="decimal" value="3"></div></div></div><div id="calc-out"></div>`;
  if(S.ttab==='fert'){
    const lv=(id,sel)=>`<select id="${id}">${opt('low',t('low'),sel)}${opt('mid',t('mid'),sel)}${opt('high',t('high'),sel)}</select>`;
    h+=`<div class="card"><label>${esc(t('field'))}</label><select id="f-f">${opt('','— '+t('manual'),'')}${S.fields.map(f=>opt(f.id,f.name,'')).join('')}</select>
    <div class="g2"><div><label>${esc(t('crop'))}</label><select id="f-c">${cropOpts('wheat')}</select></div><div><label>${esc(t('predecessor'))}</label><select id="f-pr">${opt('none',t('noPred'),'')}${cropOpts('fallow')}</select></div>
    <div><label>${esc(t('area'))} (${esc(t('ha'))})</label><input id="f-a" inputmode="decimal" value="1"></div><div><label>${esc(t('plannedYield'))} (t/${esc(t('ha'))})</label><input id="f-y" inputmode="decimal" value="6"></div></div>
    <details id="f-soil" open><summary style="margin:10px 0 4px;font-weight:600">${esc(t('soilQuality'))}</summary><div class="mut">${esc(t('soilHint'))}</div>
    <div class="g2"><div><label>${esc(t('humus'))} (%)</label><input id="f-hu" inputmode="decimal" value="3"></div><div><label>pH</label><input id="f-ph" inputmode="decimal" value="6.5"></div>
    <div><label>${esc(t('soilN'))} (kg N/${esc(t('ha'))})</label><input id="f-sn" inputmode="decimal" value="50"></div><div><label>${esc(t('nEff'))} (%)</label><input id="f-ne" inputmode="decimal" value="70"></div>
    <div><label>${esc(t('soilP'))}</label>${lv('f-sp','mid')}</div><div><label>${esc(t('soilK'))}</label>${lv('f-sk','mid')}</div></div>
    <h3>${esc(t('microTitle'))}</h3><div class="g3">${MICRO.map(m=>`<div><label>${esc(t('mn_'+m))}</label>${lv('f-m-'+m,'mid')}</div>`).join('')}</div></details>
    <div class="g3" style="margin-top:10px"><div><label>N</label><select id="f-pn">${FERT.N.map((x,i)=>opt(i,t('fert_'+x[0]))).join('')}</select></div><div><label>P₂O₅</label><select id="f-pp">${FERT.P.map((x,i)=>opt(i,t('fert_'+x[0]))).join('')}</select></div><div><label>K₂O</label><select id="f-pk">${FERT.K.map((x,i)=>opt(i,t('fert_'+x[0]))).join('')}</select></div></div>
    <h3>${esc(t('appliedTitle'))}</h3><div class="g3"><div><label>N</label><input id="f-an" inputmode="decimal"></div><div><label>P₂O₅</label><input id="f-ap" inputmode="decimal"></div><div><label>K₂O</label><input id="f-ak" inputmode="decimal"></div></div>
    <div class="row" style="margin-top:6px"><button class="btn sm sec" data-act="fert-reset">↺ ${esc(t('resetRec'))}</button><span class="mut grow">${esc(t('appliedHint'))}</span></div></div><div id="calc-out"></div>`;}
  if(S.ttab==='sow'){
    const zs=S.zone||(S.lang==='uk'||S.lang==='ru'?'ua_fs':'eu_c');
    h+=`<div class="card"><label>${esc(t('field'))}</label><select id="sw-f">${opt('','— '+t('manual'),'')}${S.fields.map(f=>opt(f.id,f.name,'')).join('')}</select>
    <div class="g2"><div><label>${esc(t('zone'))}</label><select id="sw-z">${ZONES.map(z=>opt(z,t('zone_'+z),zs)).join('')}</select></div><div><label>${esc(t('crop'))}</label><select id="sw-c">${Object.keys(SOW).map(k=>opt(k,cname(k),'wheat')).join('')}</select></div>
    <div><label>${esc(t('area'))} (${esc(t('ha'))})</label><input id="sw-a" inputmode="decimal" value="1"></div><div><label>${esc(t('seedDensity'))}</label><input id="sw-d" inputmode="decimal"></div>
    <div><label>${esc(t('tkw'))}</label><input id="sw-t" inputmode="decimal"></div><div><label>${esc(t('priceKg'))} (${CUR[S.cur]})</label><input id="sw-p" inputmode="decimal" value="0"></div>
    <div><label>${esc(t('germ'))} (%)</label><input id="sw-g" inputmode="decimal" value="95"></div><div><label>${esc(t('purity'))} (%)</label><input id="sw-u" inputmode="decimal" value="98"></div></div><div id="sw-note" class="mut"></div></div><div id="calc-out"></div>`;}
  return h;
}
function toolsCalc(){
  const o=$('#calc-out');if(!o)return;const v=id=>num(($('#'+id)||{}).value);
  if(S.ttab==='spray'){const A=v('s-a'),T=v('s-t'),W=v('s-w'),D=v('s-d'),C=v('s-c'),P=v('s-p');
    if(!(W>0&&T>0)){o.innerHTML='';return}const perTank=T/W,loads=A/perTank,full=Math.floor(loads),rest=(loads-full)*perTank,prodTank=D*perTank,tot=D*A;
    o.innerHTML=`<div class="kpi"><div><b>${NF1.format(perTank)} ${esc(t('ha'))}</b><span>${esc(t('perTank'))}</span></div><div><b>${NF1.format(loads)}</b><span>${esc(t('loads'))}</span></div><div><b>${NF2.format(prodTank)}</b><span>${esc(t('prodTank'))}</span></div><div><b>${NF1.format(tot)}</b><span>${esc(t('prodTotal'))}</span></div><div><b>${NF.format(W*A)} l</b><span>${esc(t('waterTotal'))}</span></div><div><b>${NF.format(D*C)} g/${esc(t('ha'))}</b><span>${esc(t('aiHa'))}</span></div>${P?`<div><b>${money(tot*P)}</b><span>${esc(t('prodCost'))}</span></div><div><b>${money(D*P)}/${esc(t('ha'))}</b><span>${esc(t('costPerHa'))}</span></div>`:''}</div>
    ${full>0&&rest>0.05?`<div class="alert i">${esc(t('lastLoad',full,NF.format(rest),NF2.format(D*rest/W)))}</div>`:''}`}
  if(S.ttab==='nozzle'){const R=v('n-r'),V=v('n-v'),Sp=v('n-s'),P=v('n-p');if(!(R>0&&V>0&&Sp>0&&P>0)){o.innerHTML='';return}
    const need=R*V*(Sp/100)/600;const rows=NOZ.map(n=>{const fl=n[2]*Math.sqrt(P/3),rate=fl*600/(V*(Sp/100));return{n,fl,rate,d:Math.abs(rate-R)}});const best=rows.reduce((a,b)=>b.d<a.d?b:a);
    o.innerHTML=`<div class="alert i">${esc(t('needFlow'))}: <b>${NF2.format(need)} l/min</b></div><div class="scroll"><table class="tbl"><thead><tr><th>ISO</th><th>${esc(t('flow'))}</th><th>l/${esc(t('ha'))}</th></tr></thead><tbody>${rows.map(x=>`<tr class="${x.n===best.n?'hl':''}"><td><i class="sw" style="background:${x.n[1]};border:1px solid #888"></i>${x.n[0]}</td><td>${NF2.format(x.fl)}</td><td>${NF.format(x.rate)}</td></tr>`).join('')}</tbody></table></div><div class="mut">${esc(t('nozHint'))}</div>${P<1.5||P>5?`<div class="alert">${esc(t('pressWarn'))}</div>`:''}`}
  if(S.ttab==='fert'){const c=CROPS[$('#f-c').value],none=$('#f-pr').value==='none',pr=none?{leave:0}:CROPS[$('#f-pr').value],A=v('f-a'),Yd=v('f-y'),sn=v('f-sn'),ne=Math.max(v('f-ne'),1)/100;
    const upN=Yd*c.u[0],upP=Yd*c.u[1],upK=Yd*c.u[2];
    const credit=pr.leave,fixed=upN*c.fix;const nNeed=Math.max(0,upN-sn-credit-fixed),nRate=nNeed/ne;
    const shP=SUPPLY[$('#f-sp').value],shK=SUPPLY[$('#f-sk').value];const pNeed=upP*(1-shP),kNeed=upK*(1-shK);
    [['f-an',nRate],['f-ap',pNeed],['f-ak',kNeed]].forEach(([id,r])=>{const e=$('#'+id);if(!e.dataset.touched)e.value=Math.round(r)});
    const aN=v('f-an'),aP=v('f-ap'),aK=v('f-ak');
    const pn=FERT.N[+$('#f-pn').value],pp=FERT.P[+$('#f-pp').value],pk=FERT.K[+$('#f-pk').value];
    const kg=(n,fe)=>n/(fe[1]/100),rows=[['N',nRate,pn],['P₂O₅',pNeed,pp],['K₂O',kNeed,pk]];
    let cost=0;const lines=rows.map(r=>{const k=kg(r[1],r[2]),c1=k*r[2][2]/1000;cost+=c1;return`<tr><td>${r[0]}</td><td>${NF.format(r[1])}</td><td>${esc(t('fert_'+r[2][0]))}</td><td>${NF.format(k)}</td><td>${NF.format(k*A)}</td></tr>`}).join('');
    const bal=(lab,sup,up)=>{const d=sup-up,tol=Math.max(2,up*.05),k=up<=0||Math.abs(d)<=tol?'y':d>0?'g':'r';
      return`<div class="tile ${k}"><span>${lab}</span><b>${d>0&&k!=='y'?'+':''}${NF.format(d)} kg/${esc(t('ha'))}</b><small>${esc(t(k==='g'?'gain':k==='r'?'loss':'neutral'))}</small></div>`};
    const sN=aN*ne+credit+fixed+sn,sP=aP+shP*upP,sK=aK+shK*upK;const tN=bal('N',sN,upN),tP=bal('P₂O₅',sP,upP),tK=bal('K₂O',sK,upK);
    const mr={},mcl={};const mi=MICRO.map((m,i)=>{const cl=$('#f-m-'+m).value,sv=MSENS[$('#f-c').value][i];let r=0;if(cl==='low')r=sv===2?1:sv===1?.7:.4;else if(cl==='mid'&&sv===2)r=.5;r*=MBASE[m];mr[m]=r;mcl[m]=cl;
      const k=cl==='high'?'g':cl==='mid'?'y':'r';const un=(m==='S'||m==='Mg')?'kg':'kg';
      return`<div class="tile ${k}"><span>${esc(t('mn_'+m))}</span><b>${r?NF2.format(r):'—'}</b><small>${r?esc(t(m==='S'||m==='Mg'?'soilApp':'foliar')):esc(t(k==='g'?'microOk':'microWatch'))}</small></div>`}).join('');
    const ph=v('f-ph'),hu=v('f-hu');const warns=[];if(ph>0&&ph<5.5)warns.push(t('phLow'));if(ph>7.5)warns.push(t('phHigh'));if(hu>0&&hu<2)warns.push(t('humusLow'));if(none)warns.push(t('noPredHint'));
    lastFert={crop:$('#f-c').value,pred:$('#f-pr').value,yield:Yd,area:A,up:[upN,upP,upK],sup:[sN,sP,sK],app:[aN,aP,aK],rec:[nRate,pNeed,kNeed],soil:{hu:v('f-hu'),ph:v('f-ph'),sn:sn,sp:$('#f-sp').value,sk:$('#f-sk').value},micro:mcl,microRec:mr};
    o.innerHTML=`<h3>${esc(t('balance'))}</h3><div class="g3">${tN}${tP}${tK}</div><div class="mut">${esc(t('balLegend'))}</div><div class="row" style="margin-top:6px"><button class="btn sm sec" data-act="fert-save">💾 ${esc(t('saveCalc'))}</button></div>
    <h3>${esc(t('recommended'))}</h3><div class="scroll"><table class="tbl"><thead><tr><th></th><th>kg/${esc(t('ha'))}</th><th>${esc(t('product'))}</th><th>kg/${esc(t('ha'))}</th><th>${esc(t('total'))} kg</th></tr></thead><tbody>${lines}</tbody></table></div>
    <div class="kpi"><div><b>${NF.format(upN)}/${NF.format(upP)}/${NF.format(upK)}</b><span>${esc(t('uptake'))} N/P₂O₅/K₂O</span></div><div><b>${NF.format(credit+fixed)} kg N</b><span>${esc(t('nCredit'))}</span></div><div><b>${money(cost)}/${esc(t('ha'))}</b><span>${esc(t('fertCost'))}</span></div><div><b>${money(cost*A)}</b><span>${esc(t('total'))}</span></div></div>
    <h3>${esc(t('microRec'))} <span class="mut">(kg/${esc(t('ha'))})</span></h3><div class="g3">${mi}</div>${warns.map(w=>`<div class="alert">⚠ ${esc(w)}</div>`).join('')}<div class="mut">${esc(t('fertHint'))}</div>`}
  if(S.ttab==='sow'){
    const cr=$('#sw-c').value,z=$('#sw-z').value,zi=ZONES.indexOf(z),d=SOW[cr];
    if(!$('#sw-d').dataset.init){sowDefaults();$('#sw-d').dataset.init=1}
    const A=v('sw-a'),dens=v('sw-d'),tk=v('sw-t'),ge=v('sw-g')/100,pu=v('sw-u')/100,P=v('sw-p');
    if(!(dens>0&&tk>0&&ge>0&&pu>0)){o.innerHTML='';return}
    const kgha=dens*tk/1000/ge/pu,tot=kgha*A,cost=tot*P,w=d.win[zi];
    const y=S.year,dt=m=>y+'-'+m,nowS=today(),isNow=yrOf(nowS)===y;
    const st=!isNow?'':nowS<dt(w[0])?'w':nowS>dt(w[1])?'r':'g';
    o.innerHTML=`<div class="tile ${st==='w'?'y':st||'y'}" style="margin:8px 0"><span>${esc(t('sowWindow'))}</span><b>${dfmt(dt(w[0]))} – ${dfmt(dt(w[1]))}</b><small>${st==='g'?esc(t('winOpen')):st==='w'?esc(t('winNot')):st==='r'?esc(t('winClosed')):esc(cname(cr))+' · '+esc(t('zone_'+z))}</small></div>
    <div class="kpi"><div><b>${NF1.format(kgha)} kg/${esc(t('ha'))}</b><span>${esc(t('seedRate'))}</span></div><div><b>${NF.format(tot)} kg</b><span>${esc(t('seedTotal'))}</span></div>
    <div><b>${NF1.format(d.depth[0])}–${NF1.format(d.depth[1])} cm</b><span>${esc(t('sowDepth'))}</span></div><div><b>${NF1.format(d.row[0])}${d.row[1]!==d.row[0]?'–'+NF1.format(d.row[1]):''} cm</b><span>${esc(t('rowSp'))}</span></div>
    <div><b>${d.temp[0]}–${d.temp[1]} °C</b><span>${esc(t('soilTemp'))}</span></div>${P?`<div><b>${money(cost)}</b><span>${esc(t('seedCost'))}</span></div>`:''}</div>
    ${cost>0?`<div class="row"><button class="btn sm sec" data-act="sow-cost" data-amount="${cost.toFixed(2)}" data-note="${esc(cname(cr)+' '+NF.format(tot)+' kg')}" data-fid="${esc($('#sw-f').value)}">＋ ${esc(t('toCosts'))}</button></div>`:''}
    <div class="mut" style="margin-top:8px">${esc(t('sowHint'))}</div>`}
}
function sowDefaults(){const cr=$('#sw-c').value,zi=ZONES.indexOf($('#sw-z').value),d=SOW[cr];$('#sw-d').value=d.rate[zi];$('#sw-t').value=d.tkw}
function fertFill(){['f-an','f-ap','f-ak'].forEach(id=>{delete $('#'+id).dataset.touched});const f=field($('#f-f').value);if(!f)return;const c=planOf(f,S.year),p=planOf(f,S.year-1);if(c){$('#f-c').value=c;$('#f-y').value=expOf(f,S.year).y}$('#f-pr').value=p||'none';$('#f-a').value=f.ha||1}

/* journal */
function phiDate(date,days){if(!date||!(days>0))return'';const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+Math.round(days));return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function vJournal(){
  const Y=S.year,L=S.spray.filter(x=>yrOf(x.date)===Y).sort((a,b)=>b.date.localeCompare(a.date));
  let h=`<div class="row sb"><h2 style="margin:0">${esc(t('journal'))} ${Y}</h2><button class="btn sm" data-act="spray-new" data-id="">＋ ${esc(t('addSpray'))}</button></div><div class="mut">${esc(t('journalHint'))}</div>
  <div class="row" style="margin:8px 0"><button class="btn sm sec" data-act="spray-export">⤓ CSV</button></div>`;
  if(!L.length)return h+`<div class="card mut">${esc(t('noEntries'))}</div>`;
  return h+L.map(x=>{const ph=phiDate(x.date,x.phi),late=ph&&ph>today();
    return `<div class="card" data-act="spray-edit" data-id="${esc(x.id)}"><div class="row sb"><b>${esc(x.product)}</b><span class="badge">${dfmt(x.date)}</span></div>
    <div class="mut">${[esc(fname(x.fid)),x.crop?esc(cname(x.crop)):'',NF2.format(x.dose)+' '+esc(x.unit),NF1.format(x.area)+' '+esc(t('ha')),x.ai?esc(x.ai):''].filter(Boolean).join(' · ')}</div>
    ${x.target?`<div class="mut">${esc(t('target'))}: ${esc(x.target)}</div>`:''}${ph?`<div class="badge ${late?'w':''}" style="margin-top:4px">${esc(t('harvestFrom'))}: ${dfmt(ph)}</div>`:''}</div>`}).join('');
}
function sprayForm(fid,id){
  const f0=field(fid);const x=id?S.spray.find(s=>s.id===id):{fid:fid||'',date:today(),crop:f0?planOf(f0,S.year):'',bbch:'',product:'',reg:'',ai:'',dose:'',unit:'l/ha',area:f0?f0.ha:'',water:'',target:'',temp:'',wind:'',operator:S.operator,equip:'',phi:'',note:''};
  sheet(`<h2>${esc(id?t('edit'):t('addSpray'))}</h2><form id="sf">
  <div class="g2"><div><label>${esc(t('date'))} *</label><input type="date" name="date" value="${esc(x.date)}" required></div><div><label>${esc(t('field'))} *</label><select name="fid" id="sf-f" required>${fieldOpts(x.fid)}</select></div>
  <div><label>${esc(t('crop'))} *</label><select name="crop" id="sf-c">${cropOpts(x.crop,true)}</select></div><div><label>BBCH</label><input name="bbch" inputmode="numeric" value="${esc(x.bbch)}"></div></div>
  <label>${esc(t('product'))} *</label><input name="product" required value="${esc(x.product)}">
  <div class="g2"><div><label>${esc(t('activeSub'))}</label><input name="ai" value="${esc(x.ai)}"></div><div><label>${esc(t('regNo'))}</label><input name="reg" value="${esc(x.reg)}"></div>
  <div><label>${esc(t('dose'))} *</label><input name="dose" inputmode="decimal" required value="${esc(x.dose)}"></div><div><label>${esc(t('unit'))}</label><select name="unit">${['l/ha','kg/ha','g/ha','ml/ha'].map(u=>opt(u,u,x.unit)).join('')}</select></div>
  <div><label>${esc(t('areaTreated'))} (${esc(t('ha'))}) *</label><input name="area" id="sf-a" inputmode="decimal" required value="${esc(x.area)}"></div><div><label>${esc(t('water'))} (l/${esc(t('ha'))})</label><input name="water" inputmode="decimal" value="${esc(x.water)}"></div></div>
  <label>${esc(t('target'))}</label><input name="target" value="${esc(x.target)}">
  <div class="g3"><div><label>°C</label><input name="temp" inputmode="decimal" value="${esc(x.temp)}"></div><div><label>${esc(t('wind'))} (m/s)</label><input name="wind" inputmode="decimal" value="${esc(x.wind)}"></div><div><label>${esc(t('phi'))}</label><input name="phi" inputmode="numeric" value="${esc(x.phi)}"></div></div>
  <div class="g2"><div><label>${esc(t('operator'))} *</label><input name="operator" required value="${esc(x.operator)}"></div><div><label>${esc(t('equipment'))}</label><input name="equip" value="${esc(x.equip)}"></div></div>
  <label>${esc(t('notes'))}</label><input name="note" value="${esc(x.note||'')}">
  <div id="sf-warn"></div>
  <div class="row" style="margin-top:12px"><button class="btn grow" type="submit">${esc(t('save'))}</button>${id?`<button class="btn bad" type="button" data-act="spray-del" data-id="${esc(id)}">🗑</button>`:''}<button class="btn sec" type="button" data-act="close">${esc(t('cancel'))}</button></div></form>`,fd=>{
    const r={fid:fd.get('fid'),date:fd.get('date'),crop:fd.get('crop'),bbch:fd.get('bbch'),product:fd.get('product').trim(),ai:fd.get('ai'),reg:fd.get('reg'),dose:num(fd.get('dose')),unit:fd.get('unit'),area:num(fd.get('area')),water:fd.get('water'),target:fd.get('target'),temp:fd.get('temp'),wind:fd.get('wind'),phi:num(fd.get('phi')),operator:fd.get('operator').trim(),equip:fd.get('equip'),note:fd.get('note')};
    if(r.operator)S.operator=r.operator;if(id)Object.assign(x,r);else S.spray.push(Object.assign({id:uid()},r));save();closeSheet();render()});
  sprayWarn();
}
function sprayWarn(){const f=$('#sf');if(!f)return;const w=num(f.wind.value),tm=num(f.temp.value),e=$('#sf-warn');const m=[];if(f.wind.value!==''&&w>5)m.push(t('windWarn'));if(f.temp.value!==''&&tm>25)m.push(t('tempWarn'));e.innerHTML=m.map(x=>`<div class="alert">⚠ ${esc(x)}</div>`).join('')}
function csvEsc(v){v=String(v??'');return /[",;\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function exportSpray(){
  const cols=[['date','date'],['field','fid'],['crop','crop'],['BBCH','bbch'],['product','product'],['activeSub','ai'],['regNo','reg'],['dose','dose'],['unit','unit'],['areaTreated','area'],['water','water'],['target','target'],['temp','temp'],['wind','wind'],['phi','phi'],['operator','operator'],['equipment','equip'],['notes','note']];
  const L=S.spray.slice().sort((a,b)=>a.date.localeCompare(b.date));
  const rows=[cols.map(c=>c[0]==='BBCH'?'BBCH':t(c[0]==='temp'?'temp':c[0]))].concat(L.map(x=>cols.map(c=>c[1]==='fid'?fname(x.fid):c[1]==='crop'&&x.crop?cname(x.crop):x[c[1]])));
  exportSheet('fermer-spray-journal.csv','﻿'+rows.map(r=>r.map(csvEsc).join(';')).join('\n'),'text/csv');
}
function exportSheet(name,text,mime){
  sheet(`<h2>${esc(name)}</h2><textarea id="exp" readonly>${esc(text)}</textarea><div class="row" style="margin-top:10px"><button class="btn grow" data-act="exp-share" data-n="${esc(name)}" data-m="${esc(mime)}">⤓ ${esc(t('shareSave'))}</button><button class="btn sec" data-act="exp-copy">⧉ ${esc(t('copy'))}</button><button class="btn sec" data-act="close">${esc(t('close'))}</button></div>`);
}
async function doShare(name,mime){
  const text=$('#exp').value;
  try{const file=new File([text],name,{type:mime});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name});return}}catch(e){if(e&&e.name==='AbortError')return}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);toast(t('saved'))}catch(e){toast(t('copyManual'))}
}

/* settings */
function settingsSheet(){
  sheet(`<h2>⚙︎ ${esc(t('settings'))}</h2>
  <label>${esc(t('language'))}</label><select id="set-l">${Object.keys(LOC).map(k=>opt(k,t('lang_'+k),S.lang)).join('')}</select>
  <label>${esc(t('farm'))}</label><input id="set-fm" value="${esc(S.farm||'')}">
  <div class="g2"><div><label>${esc(t('currency'))}</label><select id="set-c">${Object.keys(CUR).map(k=>opt(k,k+' '+CUR[k],S.cur)).join('')}</select></div><div><label>${esc(t('operator'))}</label><input id="set-o" value="${esc(S.operator)}"></div></div>
  ${window.__account?window.__account.settingsHtml():''}
  <h3>${esc(t('backup'))}</h3><div class="row"><button class="btn sec grow" data-act="backup">⤓ ${esc(t('export'))}</button><button class="btn sec grow" data-act="restore">⤒ ${esc(t('import'))}</button></div>
  <h3>${esc(t('install'))}</h3><div class="mut">${esc(t('installHint'))}</div>
  <div class="mut" style="margin-top:10px">${esc(t('dataLocal'))}</div>
  <div class="row" style="margin-top:12px"><button class="btn bad sm" data-act="wipe">${esc(t('wipe'))}</button><span class="grow"></span><span class="mut">v${VERSION}</span><button class="btn" data-act="close">${esc(t('close'))}</button></div>`);
}
function restoreSheet(){sheet(`<h2>${esc(t('import'))}</h2><textarea id="imp" placeholder="JSON"></textarea><div class="row" style="margin-top:10px"><button class="btn grow" data-act="imp-do">${esc(t('import'))}</button><button class="btn sec" data-act="close">${esc(t('cancel'))}</button></div>`)}

/* ---------- events ---------- */
const ACT={
  close:closeSheet,
  tab:el=>setTab(el.dataset.k),
  settings:settingsSheet,
  locate,base:switchBase,
  fit:()=>drawFields(true),
  'field-new':()=>fieldForm(),
  'field-open':el=>fieldSheet(el.dataset.id),
  'field-edit':el=>fieldForm(field(el.dataset.id)),
  'field-zoom':el=>{const f=field(el.dataset.id);closeSheet();if(map&&f)map.fitBounds(L.polygon(f.poly).getBounds(),{padding:[30,30]})},
  'field-del':el=>{if(el.dataset.sure){S.fields=S.fields.filter(f=>f.id!==el.dataset.id);save();closeSheet();render()}else{el.dataset.sure=1;el.textContent=t('sure')}},
  'field-draw':el=>{
    const fm=$('#ff');const fd=new FormData(fm);const name=fd.get('name').trim();if(!name){toast(t('nameFirst'));return}
    let f=el.dataset.id?field(el.dataset.id):null;if(!f){f={id:uid(),name,ha:num(fd.get('ha')),soil:fd.get('soil'),plan:{},exp:{},poly:[]};S.fields.push(f);save()}else{f.name=name;f.soil=fd.get('soil')}
    if(S.tab!=='fields'){S.tab='fields';render()}
    startDraw(f.id)},
  'draw-here':()=>{if(!navigator.geolocation){toast(t('gpsFail'));return}toast(t('gpsWait'));navigator.geolocation.getCurrentPosition(p=>{showMe(p);addDrawPt([p.coords.latitude,p.coords.longitude]);map.panTo([p.coords.latitude,p.coords.longitude])},geoErr,{enableHighAccuracy:true,timeout:25000,maximumAge:0})},
  'draw-undo':()=>{if(draw){draw.pts.pop();updDraw()}},
  'draw-done':()=>{if(!draw)return;if(draw.pts.length<3){toast(t('need3'));return}const f=field(draw.fid);f.poly=draw.pts.slice();f.ha=areaHa(f.poly);endDraw();save();render();fieldSheet(f.id)},
  'draw-cancel':()=>{endDraw();render()},
  'cost-new':el=>costForm(el.dataset.id),
  'cost-edit':el=>costForm('',el.dataset.id),
  'cost-del':el=>{S.costs=S.costs.filter(c=>c.id!==el.dataset.id);save();closeSheet();render()},
  ctab:el=>{S.ctab=el.dataset.k;save();render()},
  ttab:el=>{S.ttab=el.dataset.k;save();render()},
  'asset-new':()=>assetForm(),'asset-edit':el=>assetForm(el.dataset.id),'asset-ev':el=>assetEvForm(el.dataset.id),
  'asset-del':el=>{if(el.dataset.sure){S.assets=S.assets.filter(a=>a.id!==el.dataset.id);save();render()}else{el.dataset.sure=1;el.textContent=t('sure')}},
  'spray-new':el=>sprayForm(el.dataset.id),'spray-edit':el=>sprayForm('',el.dataset.id),
  'spray-del':el=>{S.spray=S.spray.filter(c=>c.id!==el.dataset.id);save();closeSheet();render()},
  'spray-export':exportSpray,
  'fert-save':()=>{const fid=$('#f-f').value;if(!fid){toast(t('selectField'));return}if(!lastFert)return;const f=field(fid);(f.nutr=f.nutr||{})[S.year]=Object.assign({date:today()},lastFert);save();toast(t('calcSaved'))},
  'fert-reset':()=>{['f-an','f-ap','f-ak'].forEach(id=>{delete $('#'+id).dataset.touched});toolsCalc()},
  'sow-cost':el=>{const am=num(el.dataset.amount);if(!(am>0))return;S.costs.push({id:uid(),fid:el.dataset.fid||'',date:today(),op:'bseed',cat:'seed',amount:am,litres:0,note:el.dataset.note});save();toast(t('saved'))},
  'exp-share':el=>doShare(el.dataset.n,el.dataset.m),
  'exp-copy':()=>{const e=$('#exp');e.select();try{navigator.clipboard.writeText(e.value).then(()=>toast(t('copied')),()=>document.execCommand('copy'))}catch(x){document.execCommand('copy')}},
  backup:()=>exportSheet('fermer-backup.json',JSON.stringify(S,null,1),'application/json'),
  restore:restoreSheet,
  'imp-do':()=>{try{const d=JSON.parse($('#imp').value);if(!d||d.v!==1||!Array.isArray(d.fields))throw 0;S=sanitize(d);fixPlans();save();closeSheet();destroyMap();render();toast(t('saved'))}catch(e){toast(t('badJson'))}},
  wipe:el=>{if(el.dataset.sure){try{localStorage.removeItem(KEY)}catch(e){}S=load();closeSheet();destroyMap();render()}else{el.dataset.sure=1;el.textContent=t('sure')}}
};
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;const f=ACT[el.dataset.act];if(f){if(el.dataset.act==='field-open'&&e.target.closest('button'))return;f(el,e)}});
document.addEventListener('submit',e=>{if(e.target.closest('#sheet')){e.preventDefault();if(formHandler)formHandler(new FormData(e.target))}});
document.addEventListener('change',e=>{const el=e.target;
  if(el.id==='year'){S.year=+el.value;save();render();return}
  if(el.dataset.bind==='plan'){const f=field(el.dataset.id);(f.plan=f.plan||{})[el.dataset.y]=el.value;save();render();return}
  if(el.dataset.bind==='exp'){const f=field(el.dataset.id);((f.exp=f.exp||{})[S.year]=f.exp[S.year]||{})[el.dataset.k]=num(el.value);save();const nx=document.activeElement,kk=nx&&nx!==el&&nx.dataset&&nx.dataset.bind==='exp'?[nx.dataset.id,nx.dataset.k]:null;render();if(kk){const n=document.querySelector('[data-bind="exp"][data-id="'+kk[0]+'"][data-k="'+kk[1]+'"]');if(n)n.focus()}return}
  if(el.id==='set-l'){S.lang=el.value;save();settingsSheet();render();return}
  if(el.id==='set-c'){S.cur=el.value;save();render();return}
  if(el.id==='set-o'){S.operator=el.value;save();return}
  if(el.id==='set-fm'||el.dataset.bind==='farm'){S.farm=el.value;save();return}
  if(el.id==='cop'&&OPS[el.value])$('#ccat').value=OPS[el.value];
  if(el.id==='f-f'){fertFill();toolsCalc();return}
  if(el.id==='sw-f'){const f=field(el.value);if(f){$('#sw-a').value=f.ha||1;const c=planOf(f,S.year);if(c&&SOW[c])$('#sw-c').value=c;const z=zoneOf(f);if(z){$('#sw-z').value=z;S.zone=z;save();$('#sw-note').textContent=t('zoneAuto')}}sowDefaults();toolsCalc();return}
  if(el.id==='sw-c'||el.id==='sw-z'){if(el.id==='sw-z'){S.zone=el.value;save()}sowDefaults();toolsCalc();return}
  if(el.id==='sf-f'){const f=field(el.value);if(f){$('#sf-a').value=f.ha||'';const c=planOf(f,S.year);if(c)$('#sf-c').value=c}}
});
document.addEventListener('input',e=>{const el=e.target;if(/^f-a[npk]$/.test(el.id))el.dataset.touched=1;if(S.tab==='tools'&&el.closest('#view'))toolsCalc();if(el.closest('#sf'))sprayWarn()});

/* ---------- boot ---------- */
function fixPlans(){S.fields.forEach(f=>{Object.keys(f.plan).forEach(y=>{if(f.plan[y]&&!CROPS[f.plan[y]])delete f.plan[y]})})}
fixPlans();
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){S=load();fixPlans();destroyMap();render()}});
render();
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){navigator.serviceWorker.register('sw.js').catch(()=>{})}
window.__F={S:()=>S,sanitize,fixPlans,save,t,esc,uid,num,today,toast,sheet,closeSheet,opt,fieldOpts,cropOpts,render,ACT,field,fname,cname,planOf,expOf,yrOf,dfmt,phiDate,rotationWarns,CROPS,CATS,OPS,SOW,ZONES,MICRO,CUR:()=>CUR[S.cur],LOC:()=>LOC[S.lang]};
window.__fermer={get S(){return S},render};
})();
