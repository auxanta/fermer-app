(()=>{
'use strict';
const F=window.__F;if(!F)return;
const $=(s,r=document)=>r.querySelector(s);
const S=()=>F.S(),t=(...a)=>F.t(...a),esc=F.esc;
const nfm=d=>new Intl.NumberFormat(F.LOC(),{maximumFractionDigits:d});
const n0=v=>nfm(0).format(v),n1=v=>nfm(1).format(v),n2=v=>nfm(2).format(v);
const money=v=>n0(v)+' '+F.CUR();
const farm=()=>S().farm||'';
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function weekRange(){const d=new Date();const dow=(d.getDay()+6)%7;const a=new Date(d);a.setDate(d.getDate()-dow);const b=new Date(a);b.setDate(a.getDate()+6);return[iso(a),iso(b)]}
const cn=k=>F.cname(k);
let cur=null;

/* ---------- tasks ---------- */
function tasks(){const s=S();return s.tasks=s.tasks||[]}
function taskForm(id){
  const x=id?tasks().find(k=>k.id===id):{date:F.today(),fid:'',op:'sow',note:''};
  F.sheet(`<h2>${esc(id?t('edit'):t('addTask'))}</h2><form>
  <div class="g2"><div><label>${esc(t('date'))}</label><input type="date" name="date" value="${x.date}" required></div><div><label>${esc(t('field'))}</label><select name="fid">${F.fieldOpts(x.fid,true)}</select></div></div>
  <label>${esc(t('operation'))}</label><select name="op">${Object.keys(F.OPS).map(k=>F.opt(k,t('op_'+k),x.op)).join('')}</select>
  <label>${esc(t('taskNote'))}</label><input name="note" value="${esc(x.note||'')}">
  <div class="row" style="margin-top:12px"><button class="btn grow" type="submit">${esc(t('save'))}</button>${id?`<button class="btn bad" type="button" data-act="task-del" data-id="${id}">🗑</button>`:''}<button class="btn sec" type="button" data-act="close">${esc(t('cancel'))}</button></div></form>`,fd=>{
    const r={date:fd.get('date'),fid:fd.get('fid'),op:fd.get('op'),note:fd.get('note')};
    if(id)Object.assign(x,r);else tasks().push(Object.assign({id:F.uid(),done:false},r));F.save();F.closeSheet();F.render()});
}

/* ---------- reports tab ---------- */
function card(k,ctl){return `<div class="card"><b>${esc(t(k.title))}</b><div class="mut">${esc(t('rpd_'+k.id))}</div>${ctl||''}<div class="row" style="margin-top:8px"><button class="btn sm" data-act="rep-open" data-r="${k.id}">${esc(t('open'))}</button></div></div>`}
const R=[{id:'spray',title:'journal'},{id:'field',title:'rp_field'},{id:'season',title:'rp_season'},{id:'rot',title:'rp_rot'},{id:'tasks',title:'rp_tasks'},{id:'nutr',title:'balance'},{id:'assets',title:'assets'}];
function view(){
  const s=S(),[w1,w2]=weekRange();const ts=tasks().slice().sort((a,b)=>a.date.localeCompare(b.date));
  const ctl={
    field:`<label>${esc(t('field'))}</label><select id="rp-field">${F.opt('',t('allFields'),'')}${s.fields.map(f=>F.opt(f.id,f.name,'')).join('')}</select>`,
    tasks:`<div class="g2"><div><label>${esc(t('from'))}</label><input type="date" id="rp-from" value="${w1}"></div><div><label>${esc(t('to'))}</label><input type="date" id="rp-to" value="${w2}"></div></div>`
  };
  return `<h2>${esc(t('tab_reports'))} ${s.year}</h2><div class="card"><label>${esc(t('farm'))}</label><input data-bind="farm" value="${esc(farm())}" placeholder="${esc(t('farm'))}"><div class="mut" style="margin-top:6px">${esc(t('repHint'))}</div></div>`
   +R.map(k=>card(k,ctl[k.id])).join('')
   +`<div class="row sb"><h2 style="margin:12px 0 6px">${esc(t('tasks'))}</h2><button class="btn sm" data-act="task-new">＋ ${esc(t('addTask'))}</button></div>`
   +(ts.length?ts.map(x=>`<div class="card"><div class="row"><input type="checkbox" data-act="task-toggle" data-id="${x.id}" ${x.done?'checked':''} style="width:20px;height:20px"><div class="grow" data-act="task-edit" data-id="${x.id}"><b style="${x.done?'text-decoration:line-through;opacity:.6':''}">${esc(t('op_'+x.op))}</b> · ${esc(F.fname(x.fid))}<div class="mut">${F.dfmt(x.date)}${x.note?' · '+esc(x.note):''}</div></div></div></div>`).join(''):`<div class="mut">${esc(t('noTasks'))}</div>`);
}

/* ---------- report builders ---------- */
function wrap(title,sub,body,land,file){
  const sig=`<div class="sign"><div>${esc(t('sigOperator'))}</div><div>${esc(t('sigManager'))}</div><div>${esc(t('date'))}</div></div>`;
  return{title,file,land,html:`<div class="rp-h"><div><h1>${esc(title)}</h1><div class="sub">${sub}</div></div><div class="rp-farm"><b>${esc(farm()||t('app'))}</b><br>${esc(t('generated'))}: ${new Date().toLocaleDateString(F.LOC())}</div></div>${body}${sig}<div class="foot">${esc(t('app'))} · v0</div>`}}
const fileName=(k)=>'fermer-'+k+'-'+S().year+'.pdf';

function rSpray(){
  const s=S(),y=s.year,L=s.spray.filter(x=>F.yrOf(x.date)===y).sort((a,b)=>a.date.localeCompare(b.date));
  const rows=L.map((x,i)=>{const ph=F.phiDate(x.date,x.phi);const w=[(x.temp!==''&&x.temp!=null?esc(x.temp)+'°C':''),(x.wind?esc(x.wind)+' m/s':'')].filter(Boolean).join(' / ');
    return `<tr><td>${i+1}</td><td>${F.dfmt(x.date)}</td><td>${esc(F.fname(x.fid))}</td><td>${esc(x.crop?cn(x.crop):'')}${x.bbch?' / '+esc(x.bbch):''}</td><td><b>${esc(x.product)}</b>${x.reg?'<br>'+esc(x.reg):''}</td><td>${esc(x.ai)}</td><td class="r">${n2(x.dose)} ${esc(x.unit)}</td><td class="r">${n1(x.area)}</td><td class="r">${esc(x.water)}</td><td>${esc(x.target)}</td><td>${w}</td><td>${ph?F.dfmt(ph):''}</td><td>${esc(x.operator)}${x.equip?'<br>'+esc(x.equip):''}</td></tr>`}).join('');
  const body=`<div class="note">${esc(t('journalHint'))}</div><table><thead><tr><th>${esc(t('colNo'))}</th><th>${esc(t('date'))}</th><th>${esc(t('field'))}</th><th>${esc(t('crop'))} / BBCH</th><th>${esc(t('product'))} / ${esc(t('regNo'))}</th><th>${esc(t('activeSub'))}</th><th>${esc(t('dose'))}</th><th>${esc(t('areaTreated'))}, ${esc(t('ha'))}</th><th>${esc(t('water'))}</th><th>${esc(t('target'))}</th><th>${esc(t('weather'))}</th><th>${esc(t('harvestFrom'))}</th><th>${esc(t('operator'))} / ${esc(t('equipment'))}</th></tr></thead><tbody>${rows||`<tr><td colspan="13">${esc(t('noEntries'))}</td></tr>`}</tbody></table><div>${esc(t('treatments'))}: <b>${L.length}</b></div>`;
  return wrap(t('journal')+' '+y,esc(t('period'))+': 01.01.'+y+' – 31.12.'+y,body,true,fileName('spray'));
}

function fieldSection(f,y){
  const s=S(),ys=[y-2,y-1,y,y+1,y+2];
  const crops=`<table><thead><tr><th></th>${ys.map(k=>`<th class="r">${k}</th>`).join('')}</tr></thead><tbody><tr><td>${esc(t('crop'))}</td>${ys.map(k=>`<td>${F.planOf(f,k)?esc(cn(F.planOf(f,k))):''}</td>`).join('')}</tr><tr><td>${esc(t('yield'))}, t/${esc(t('ha'))}</td>${ys.map(k=>`<td class="r">${F.planOf(f,k)?n1(F.expOf(f,k).y):''}</td>`).join('')}</tr></tbody></table>`;
  const cs=s.costs.filter(x=>x.fid===f.id&&F.yrOf(x.date)===y).sort((a,b)=>a.date.localeCompare(b.date)),tot=cs.reduce((a,x)=>a+x.amount,0);
  const costs=`<table><thead><tr><th>${esc(t('date'))}</th><th>${esc(t('operation'))}</th><th>${esc(t('category'))}</th><th>${esc(t('notes'))}</th><th class="r">${esc(t('amount'))}</th></tr></thead><tbody>${cs.map(x=>`<tr><td>${F.dfmt(x.date)}</td><td>${esc(x.op?t('op_'+x.op):'')}</td><td>${esc(t('cat_'+x.cat))}</td><td>${esc(x.note||'')}${x.litres?' ('+n0(x.litres)+' l)':''}</td><td class="r">${money(x.amount)}</td></tr>`).join('')||`<tr><td colspan="5">${esc(t('noEntries'))}</td></tr>`}<tr><td colspan="4"><b>${esc(t('total'))}</b>${f.ha?' · '+money(tot/f.ha)+'/'+esc(t('ha')):''}</td><td class="r"><b>${money(tot)}</b></td></tr></tbody></table>`;
  const sp=s.spray.filter(x=>x.fid===f.id&&F.yrOf(x.date)===y).sort((a,b)=>a.date.localeCompare(b.date));
  const sprays=sp.length?`<table><thead><tr><th>${esc(t('date'))}</th><th>${esc(t('product'))}</th><th>${esc(t('dose'))}</th><th>${esc(t('areaTreated'))}</th><th>${esc(t('operator'))}</th></tr></thead><tbody>${sp.map(x=>`<tr><td>${F.dfmt(x.date)}</td><td>${esc(x.product)}</td><td>${n2(x.dose)} ${esc(x.unit)}</td><td class="r">${n1(x.area)}</td><td>${esc(x.operator)}</td></tr>`).join('')}</tbody></table>`:`<div class="note">${esc(t('noEntries'))}</div>`;
  const nu=(f.nutr||{})[y];
  const nutr=nu?`<table><thead><tr><th></th><th class="r">N</th><th class="r">P₂O₅</th><th class="r">K₂O</th></tr></thead><tbody><tr><td>${esc(t('uptake'))}</td>${nu.up.map(v=>`<td class="r">${n0(v)}</td>`).join('')}</tr><tr><td>${esc(t('applied'))}</td>${nu.app.map(v=>`<td class="r">${n0(v)}</td>`).join('')}</tr><tr><td>${esc(t('balance'))}</td>${nu.sup.map((v,i)=>`<td class="r">${(Math.round(v-nu.up[i])>0?'+':'')+n0(v-nu.up[i])}</td>`).join('')}</tr></tbody></table>`:`<div class="note">${esc(t('noCalc'))}</div>`;
  return `<h2>${esc(f.name)} · ${n1(f.ha||0)} ${esc(t('ha'))}</h2>${f.soil?`<div class="note">${esc(f.soil)}</div>`:''}<h3>${esc(t('cropYears'))}</h3>${crops}<h3>${esc(t('ops'))} ${y}</h3>${costs}<h3>${esc(t('sprayList'))} ${y}</h3>${sprays}<h3>${esc(t('balance'))} ${y} (kg/${esc(t('ha'))})</h3>${nutr}`;
}
function rField(){
  const s=S(),y=s.year,id=($('#rp-field')||{}).value||'';const fl=id?[F.field(id)].filter(Boolean):s.fields;
  const body=fl.length?fl.map((f,i)=>fieldSection(f,y)+(i<fl.length-1?'<div class="pb"></div>':'')).join(''):`<div>${esc(t('noFields'))}</div>`;
  return wrap(t('rp_field')+' '+y,id&&fl[0]?esc(fl[0].name):esc(t('allFields')),body,false,fileName('field'));
}

function rSeason(){
  const s=S(),y=s.year,cs=s.costs.filter(x=>F.yrOf(x.date)===y),tot=cs.reduce((a,x)=>a+x.amount,0);
  const byc={};cs.forEach(x=>byc[x.cat]=(byc[x.cat]||0)+x.amount);
  let rev=0,ha=0;const rows=s.fields.map(f=>{const e=F.expOf(f,y),c=F.planOf(f,y),r=(f.ha||0)*e.y*e.p,cost=cs.filter(x=>x.fid===f.id).reduce((a,x)=>a+x.amount,0);rev+=r;ha+=f.ha||0;return{f,e,c,r,cost}});
  const gen=cs.filter(x=>!x.fid||!F.field(x.fid)).reduce((a,x)=>a+x.amount,0);
  const body=`<table><tbody><tr><td>${esc(t('totalArea'))}</td><td class="r"><b>${n1(ha)} ${esc(t('ha'))}</b></td><td>${esc(t('totalCosts'))}</td><td class="r"><b>${money(tot)}</b></td></tr><tr><td>${esc(t('plannedRev'))}</td><td class="r"><b>${money(rev)}</b></td><td>${esc(t('margin'))}</td><td class="r"><b>${money(rev-tot)}</b></td></tr><tr><td>${esc(t('costPerHa'))}</td><td class="r">${ha?money(tot/ha):'—'}</td><td>${esc(t('margin'))}/${esc(t('ha'))}</td><td class="r">${ha?money((rev-tot)/ha):'—'}</td></tr></tbody></table>
  <h2>${esc(t('costs'))}</h2><table><thead><tr><th>${esc(t('category'))}</th><th class="r">${esc(t('amount'))}</th><th class="r">%</th></tr></thead><tbody>${F.CATS.filter(c=>byc[c]).map(c=>`<tr><td>${esc(t('cat_'+c))}</td><td class="r">${money(byc[c])}</td><td class="r">${n0(byc[c]/tot*100)}</td></tr>`).join('')||`<tr><td colspan="3">${esc(t('noEntries'))}</td></tr>`}<tr><td><b>${esc(t('total'))}</b></td><td class="r"><b>${money(tot)}</b></td><td></td></tr></tbody></table>
  <h2>${esc(t('perField'))}</h2><table><thead><tr><th>${esc(t('field'))}</th><th>${esc(t('crop'))}</th><th class="r">${esc(t('ha'))}</th><th class="r">${esc(t('yield'))}</th><th class="r">${esc(t('price'))}</th><th class="r">${esc(t('plannedRev'))}</th><th class="r">${esc(t('costs'))}</th><th class="r">${esc(t('margin'))}</th><th class="r">${esc(t('margin'))}/${esc(t('ha'))}</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.f.name)}</td><td>${r.c?esc(cn(r.c)):''}</td><td class="r">${n1(r.f.ha||0)}</td><td class="r">${n1(r.e.y)}</td><td class="r">${n0(r.e.p)}</td><td class="r">${money(r.r)}</td><td class="r">${money(r.cost)}</td><td class="r ${r.r-r.cost>=0?'':''}"><b>${money(r.r-r.cost)}</b></td><td class="r">${r.f.ha?money((r.r-r.cost)/r.f.ha):''}</td></tr>`).join('')}${gen?`<tr><td colspan="6">${esc(t('general'))}</td><td class="r">${money(gen)}</td><td></td><td></td></tr>`:''}</tbody></table><div class="note">${esc(t('seasonNote'))}</div>`;
  return wrap(t('rp_season')+' '+y,esc(t('period'))+': 01.01.'+y+' – 31.12.'+y,body,false,fileName('season'));
}

const CROPBG={wheat:'#f3e3b3',barley:'#e6ebb8',corn:'#f6d3a8',sun:'#f9ec9a',rape:'#d6e9a8',soy:'#bfe0c6',pea:'#c3e4da',fallow:'#dddddd'};
function rRot(){
  const s=S(),y=s.year,ys=[y-1,y,y+1,y+2,y+3];
  const grid=`<table><thead><tr><th>${esc(t('field'))}</th><th class="r">${esc(t('ha'))}</th>${ys.map(k=>`<th>${k}</th>`).join('')}</tr></thead><tbody>${s.fields.map(f=>`<tr><td>${esc(f.name)}</td><td class="r">${n1(f.ha||0)}</td>${ys.map(k=>{const c=F.planOf(f,k);return`<td style="background:${c?CROPBG[c]:'#fff'}">${c?esc(cn(c)):''}</td>`}).join('')}</tr>`).join('')}</tbody></table>`;
  const crops=Object.keys(F.CROPS);
  const area=`<h2>${esc(t('areaByCrop'))}</h2><table><thead><tr><th>${esc(t('crop'))}</th>${ys.map(k=>`<th class="r">${k}, ${esc(t('ha'))}</th><th class="r">%</th>`).join('')}</tr></thead><tbody>${crops.map(c=>{const cells=ys.map(k=>{const a=s.fields.reduce((x,f)=>x+(F.planOf(f,k)===c?(f.ha||0):0),0),tot=s.fields.reduce((x,f)=>x+(F.planOf(f,k)?(f.ha||0):0),0);return{a,p:tot?a/tot*100:0}});if(!cells.some(z=>z.a))return'';return`<tr><td style="background:${CROPBG[c]}">${esc(cn(c))}</td>${cells.map(z=>`<td class="r">${z.a?n1(z.a):''}</td><td class="r">${z.a?n0(z.p):''}</td>`).join('')}</tr>`}).join('')}</tbody></table>`;
  const ws=s.fields.map(f=>({f,w:F.rotationWarns(f)})).filter(x=>x.w.length);
  const warn=ws.length?`<h2>${esc(t('rotWarnings'))}</h2>${ws.map(x=>`<div class="note"><b>${esc(x.f.name)}</b>: ${x.w.map(m=>(m[0]==='w'?'⚠ ':'ℹ ')+esc(m[1])).join(' ')}</div>`).join('')}`:'';
  return wrap(t('rp_rot'),y-1+' – '+(y+3),(s.fields.length?grid+area+warn:`<div>${esc(t('noFields'))}</div>`),false,fileName('rotation'));
}

function rTasks(){
  const s=S(),from=($('#rp-from')||{}).value||weekRange()[0],to=($('#rp-to')||{}).value||weekRange()[1];
  const L=tasks().filter(x=>x.date>=from&&x.date<=to).sort((a,b)=>a.date.localeCompare(b.date));
  const y=+from.slice(0,4);const auto=[];
  s.fields.forEach(f=>{const c=F.planOf(f,y);if(!c||!F.SOW[c])return;const zi=F.ZONES.indexOf(s.zone||(s.lang==='uk'||s.lang==='ru'?'ua_fs':'eu_c'));const w=F.SOW[c].win[zi<0?0:zi];const a=y+'-'+w[0],b=y+'-'+w[1];if(a<=to&&b>=from)auto.push({f,c,a,b})});
  const rows=L.map(x=>`<tr><td><span class="box"></span></td><td>${F.dfmt(x.date)}</td><td>${esc(F.fname(x.fid))}</td><td>${esc(t('op_'+x.op))}</td><td>${esc(x.note||'')}</td></tr>`).join('');
  const blank=Array.from({length:Math.max(3,8-L.length)},()=>'<tr><td><span class="box"></span></td><td>&nbsp;</td><td></td><td></td><td></td></tr>').join('');
  const body=`<table><thead><tr><th style="width:24px"></th><th>${esc(t('date'))}</th><th>${esc(t('field'))}</th><th>${esc(t('operation'))}</th><th>${esc(t('taskNote'))}</th></tr></thead><tbody>${rows}${blank}</tbody></table>
  ${auto.length?`<h2>${esc(t('sowAuto'))}</h2><table><thead><tr><th>${esc(t('field'))}</th><th>${esc(t('crop'))}</th><th>${esc(t('sowWindow'))}</th><th>${esc(t('zone'))}</th></tr></thead><tbody>${auto.map(x=>`<tr><td>${esc(x.f.name)} (${n1(x.f.ha||0)} ${esc(t('ha'))})</td><td>${esc(cn(x.c))}</td><td>${F.dfmt(x.a)} – ${F.dfmt(x.b)}</td><td>${esc(t('zone_'+(s.zone||(s.lang==='uk'||s.lang==='ru'?'ua_fs':'eu_c'))))}</td></tr>`).join('')}</tbody></table>`:''}`;
  return wrap(t('rp_tasks'),F.dfmt(from)+' – '+F.dfmt(to),body,false,'fermer-tasks-'+from+'.pdf');
}

function rNutr(){
  const s=S(),y=s.year;let miss=[];let totA=[0,0,0];
  const rows=s.fields.map(f=>{const n=(f.nutr||{})[y];if(!n){miss.push(f.name);return''}
    const d=n.sup.map((v,i)=>v-n.up[i]),cls=d.map((v,i)=>{const tol=Math.max(2,n.up[i]*.05);return n.up[i]<=0||Math.abs(v)<=tol?'y':v>0?'g':'rd'});
    n.app.forEach((v,i)=>totA[i]+=v*(f.ha||0));
    return `<tr><td>${esc(f.name)}</td><td>${esc(cn(n.crop))}</td><td class="r">${n1(f.ha||0)}</td><td class="r">${n1(n.yield)}</td>${n.up.map(v=>`<td class="r">${n0(v)}</td>`).join('')}${n.app.map(v=>`<td class="r">${n0(v)}</td>`).join('')}${d.map((v,i)=>`<td class="r ${cls[i]}"><b>${Math.round(v)>0?'+':''}${n0(v)}</b></td>`).join('')}<td>${esc(t(n.soil.sp))}/${esc(t(n.soil.sk))}, pH ${n1(n.soil.ph||0)}, ${esc(t('humus'))} ${n1(n.soil.hu||0)}%</td></tr>`}).join('');
  const micro=s.fields.map(f=>{const n=(f.nutr||{})[y];if(!n)return'';const m=F.MICRO.filter(k=>n.microRec&&n.microRec[k]>0).map(k=>esc(t('mn_'+k))+' '+n2(n.microRec[k])).join('; ');return m?`<tr><td>${esc(f.name)}</td><td>${m}</td></tr>`:''}).join('');
  const body=`<table><thead><tr><th rowspan="2">${esc(t('field'))}</th><th rowspan="2">${esc(t('crop'))}</th><th rowspan="2" class="r">${esc(t('ha'))}</th><th rowspan="2" class="r">${esc(t('yield'))}</th><th colspan="3" class="r">${esc(t('uptake'))}</th><th colspan="3" class="r">${esc(t('applied'))}</th><th colspan="3" class="r">${esc(t('balance'))}</th><th rowspan="2">${esc(t('soilShort'))}</th></tr><tr><th class="r">N</th><th class="r">P₂O₅</th><th class="r">K₂O</th><th class="r">N</th><th class="r">P₂O₅</th><th class="r">K₂O</th><th class="r">N</th><th class="r">P₂O₅</th><th class="r">K₂O</th></tr></thead><tbody>${rows||`<tr><td colspan="14">${esc(t('noCalc'))}</td></tr>`}</tbody></table>
  <div class="note">kg/${esc(t('ha'))}. ${esc(t('balLegend'))}</div>
  ${rows?`<div>${esc(t('totalApplied'))}: N <b>${n0(totA[0])}</b> kg, P₂O₅ <b>${n0(totA[1])}</b> kg, K₂O <b>${n0(totA[2])}</b> kg</div>`:''}
  ${micro?`<h2>${esc(t('microRec'))} (kg/${esc(t('ha'))})</h2><table><tbody>${micro}</tbody></table>`:''}
  ${miss.length?`<div class="note">⚠ ${esc(t('noCalc'))}: ${esc(miss.join(', '))}</div>`:''}`;
  return wrap(t('balance')+' '+y,esc(t('period'))+': 01.01.'+y+' – 31.12.'+y,body,true,fileName('nutrients'));
}

function rAssets(){
  const s=S(),y=s.year;let tp=0,tr=0,tu=0,td=0;
  const rows=s.assets.map(a=>{const ev=a.events||[],rep=ev.filter(e=>e.type==='repair').reduce((x,e)=>x+e.amount,0),up=ev.filter(e=>e.type==='upgrade').reduce((x,e)=>x+e.amount,0),dep=a.life>0?(a.price+up)/a.life:0;tp+=a.price;tr+=rep;tu+=up;td+=dep;
    return `<tr><td>${esc(a.name)}</td><td>${a.year||''}</td><td class="r">${money(a.price)}</td><td class="r">${money(rep)}</td><td class="r">${money(up)}</td><td class="r">${a.life||''}</td><td class="r">${money(dep)}</td><td class="r"><b>${money(a.price+rep+up)}</b></td></tr>`}).join('');
  const evs=[];s.assets.forEach(a=>(a.events||[]).forEach(e=>evs.push({a,e})));evs.sort((p,q)=>p.e.date.localeCompare(q.e.date));
  const body=`<table><thead><tr><th>${esc(t('name'))}</th><th>${esc(t('year'))}</th><th class="r">${esc(t('purchase'))}</th><th class="r">${esc(t('repairs'))}</th><th class="r">${esc(t('upgrades'))}</th><th class="r">${esc(t('life'))}</th><th class="r">${esc(t('deprYear'))}</th><th class="r">${esc(t('totalOwn'))}</th></tr></thead><tbody>${rows||`<tr><td colspan="8">${esc(t('noAssets'))}</td></tr>`}${rows?`<tr><td colspan="2"><b>${esc(t('total'))}</b></td><td class="r"><b>${money(tp)}</b></td><td class="r"><b>${money(tr)}</b></td><td class="r"><b>${money(tu)}</b></td><td></td><td class="r"><b>${money(td)}</b></td><td class="r"><b>${money(tp+tr+tu)}</b></td></tr>`:''}</tbody></table>
  ${evs.length?`<h2>${esc(t('repairUpgrade'))}</h2><table><thead><tr><th>${esc(t('date'))}</th><th>${esc(t('assets'))}</th><th>${esc(t('type'))}</th><th>${esc(t('notes'))}</th><th class="r">${esc(t('amount'))}</th></tr></thead><tbody>${evs.map(x=>`<tr><td>${F.dfmt(x.e.date)}</td><td>${esc(x.a.name)}</td><td>${esc(t(x.e.type==='repair'?'repair':'upgrade'))}</td><td>${esc(x.e.desc||'')}</td><td class="r">${money(x.e.amount)}</td></tr>`).join('')}</tbody></table>`:''}`;
  return wrap(t('assets'),new Date().toLocaleDateString(F.LOC()),body,false,fileName('assets'));
}
const BUILD={spray:rSpray,field:rField,season:rSeason,rot:rRot,tasks:rTasks,nutr:rNutr,assets:rAssets};

/* ---------- preview, print, PDF ---------- */
function fit(){if(!cur)return;const w=$('#rp-wrap'),p=$('#rp-paper');if(!w||!p)return;const pw=cur.land?1123:794;p.style.zoom=Math.min(1,(w.clientWidth-16)/pw)}
function show(r){
  cur=r;const p=$('#print');
  p.innerHTML=`<div class="rp-bar"><button class="btn sm sec" data-act="rp-close">✕ ${esc(t('close'))}</button><span class="grow"></span><button class="btn sm" data-act="rp-print">🖨 ${esc(t('printPdf'))}</button><button class="btn sm" data-act="rp-share">⤓ ${esc(t('sharePdf'))}</button></div><div class="rp-wrap" id="rp-wrap"><div class="paper${r.land?' land':''}" id="rp-paper">${r.html}</div></div>`;
  p.hidden=false;document.body.classList.add('noscroll');fit();p.scrollTop=0;
}
function close(){const p=$('#print');p.hidden=true;p.innerHTML='';cur=null;document.body.classList.remove('noscroll')}
function pageStyle(){let st=$('#rp-page');if(!st){st=document.createElement('style');st.id='rp-page';document.head.appendChild(st)}st.textContent='@page{size:A4 '+(cur.land?'landscape':'portrait')+';margin:10mm}'}
function doPrint(){if(!cur)return;pageStyle();try{window.print()}catch(e){F.toast(t('pdfFail'))}}
function loadLib(){return new Promise((res,rej)=>{if(window.html2pdf)return res();const s=document.createElement('script');s.src='vendor/html2pdf/html2pdf.bundle.min.js';s.onload=res;s.onerror=()=>rej(new Error('lib'));document.head.appendChild(s)})}
async function makePdf(r){
  await loadLib();
  const pw=r.land?1123:794,holder=document.createElement('div');holder.style.cssText='position:absolute;left:0;top:0;z-index:-9999;background:#fff;pointer-events:none';
  const clone=document.createElement('div');clone.className='paper'+(r.land?' land':'');clone.style.cssText='width:'+(r.land?1062:733)+'px;box-sizing:border-box;overflow:hidden;padding:0;margin:0;box-shadow:none;zoom:1';clone.innerHTML=r.html;holder.appendChild(clone);document.body.appendChild(holder);
  try{
    const o={margin:[8,8,10,8],filename:r.file,image:{type:'jpeg',quality:.95},html2canvas:{scale:(clone.scrollWidth*clone.scrollHeight*4>1.4e7?1:2),useCORS:true,backgroundColor:'#fff',scrollX:0,scrollY:0},jsPDF:{unit:'mm',format:'a4',orientation:r.land?'landscape':'portrait'},pagebreak:{mode:['css','legacy'],avoid:['tr','h2','h3']}};
    return await window.html2pdf().set(o).from(clone).outputPdf('blob');
  }finally{holder.remove()}
}
function b64(blob){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(',')[1]);fr.onerror=rej;fr.readAsDataURL(blob)})}
let pdfBusy=false;
async function sharePdf(){
  if(!cur||pdfBusy)return;const r=cur;F.toast(t('pdfWait'));
  let blob;pdfBusy=true;try{blob=await makePdf(r)}catch(e){F.toast(t('pdfFail'));return}finally{pdfBusy=false}
  const file=new File([blob],r.file,{type:'application/pdf'});
  const C=window.Capacitor;
  if(C&&C.isNativePlatform&&C.isNativePlatform()&&C.Plugins&&C.Plugins.Filesystem&&C.Plugins.Share){
    try{const w=await C.Plugins.Filesystem.writeFile({path:r.file,data:await b64(blob),directory:'CACHE'});await C.Plugins.Share.share({title:r.title,url:w.uri,dialogTitle:r.title});return}catch(e){if(e&&/cancel/i.test(String(e.message||e)))return}
  }
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:r.title});return}}catch(e){if(e&&e.name==='AbortError')return}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=r.file;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);F.toast(t('saved'))}catch(e){F.toast(t('pdfFail'))}
}

/* ---------- wiring ---------- */
Object.assign(F.ACT,{
  'rep-open':el=>{const b=BUILD[el.dataset.r];if(b)show(b())},
  'rp-close':close,'rp-print':doPrint,'rp-share':sharePdf,
  'task-new':()=>taskForm(),'task-edit':el=>taskForm(el.dataset.id),
  'task-del':el=>{const s=S();s.tasks=tasks().filter(x=>x.id!==el.dataset.id);F.save();F.closeSheet();F.render()},
  'task-toggle':el=>{const x=tasks().find(k=>k.id===el.dataset.id);if(x){x.done=el.checked;F.save();F.render()}}
});
window.addEventListener('resize',fit);
window.__reports={view,show,BUILD};
if(F.S().tab==='reports')F.render();
})();
