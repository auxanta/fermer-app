/* Акаунти, підписки, промокоди, хмарна копія. Працює лише коли заповнено config.js. */
(()=>{
'use strict';
const F=window.__F;if(!F)return;
const C=window.FERMER_CFG||{};
const ON=!!(C.supabaseUrl&&C.supabaseAnonKey);
const BASE=(C.supabaseUrl||'').replace(/\/$/,'');
const AK='fermer-auth-v1',EK='fermer-ent-v1',GRACE=14*864e5;
const PLANS={start:{m:9,y:90,fields:5,users:1,cloud:false},farm:{m:19,y:190,fields:30,users:3,cloud:true},pro:{m:39,y:390,fields:null,users:10,cloud:true}};
const t=(...a)=>F.t(...a),esc=F.esc,$=(s,r=document)=>r.querySelector(s);
const rd=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const wr=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let sess=rd(AK),ent=rd(EK),period='month',mode='login',gateMsg='',busy=false,cloudInfo=null;

/* ---------- HTTP ---------- */
class ApiErr extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
function errCode(j,status){return (j&&(j.message||j.msg||j.error_description||j.error||j.error_code))||('http_'+status)}
async function api(path,o={}){
  const auth=o.auth!==false;
  if(auth&&sess&&sess.expires_at&&sess.expires_at*1000-Date.now()<60000&&!o.noRefresh)await refresh();
  const h=Object.assign({apikey:C.supabaseAnonKey,'content-type':'application/json'},o.headers||{});
  h.authorization='Bearer '+(auth&&sess?sess.access_token:C.supabaseAnonKey);
  let r;try{r=await fetch(BASE+path,{method:o.method||'POST',headers:h,body:o.body===undefined?undefined:JSON.stringify(o.body)})}catch(e){throw new ApiErr('network',0)}
  const txt=await r.text();let j=null;try{j=txt?JSON.parse(txt):null}catch(e){}
  if(!r.ok)throw new ApiErr(errCode(j,r.status),r.status);
  return j;
}
function setSession(j){
  if(!j||!j.access_token)return false;
  sess={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600),user:j.user?{id:j.user.id,email:j.user.email}:(sess&&sess.user)};
  wr(AK,sess);return true;
}
let rp=null;
function refresh(){
  if(rp)return rp;
  rp=(async()=>{
    if(!sess||!sess.refresh_token)return;
    try{setSession(await api('/auth/v1/token?grant_type=refresh_token',{auth:false,body:{refresh_token:sess.refresh_token}}))}
    catch(e){if(e.status===400||e.status===401){sess=null;wr(AK,null)}}
  })().finally(()=>{rp=null});
  return rp;
}
const msg=e=>{
  const c=String(e&&e.code||e);
  if(c==='network')return t('acc_err_net');
  if(/invalid_credentials|Invalid login|invalid_grant/i.test(c))return t('acc_err_creds');
  const m={promo_invalid:'acc_promo_invalid',rate_limited:'acc_rate_limited',already_subscribed:'acc_already'}[c];
  return m?t(m):(/weak_password|at least/i.test(c)?t('acc_pass_hint'):t('acc_err_generic'));
};

/* ---------- entitlement ---------- */
function cachedOk(){return !!(active()&&Date.now()-(ent.checked||0)<GRACE)}
async function refreshEnt(){
  if(!sess)return null;
  try{const e=await api('/rest/v1/rpc/my_entitlement',{body:{}});ent=Object.assign({},e,{checked:Date.now()});wr(EK,ent);return ent}
  catch(e){
    if(e.code==='network')return undefined;                 // немає зв'язку: діє кеш (з перевіркою until і GRACE)
    if(e.status===401){sess=null;wr(AK,null)}
    ent=null;wr(EK,null);return null                          // помилка сервера: кешу не вірити
  }
}
const active=()=>!!(ON&&ent&&ent.active&&ent.until&&new Date(ent.until)>new Date());

/* ---------- UI ---------- */
function gateEl(){let g=$('#gate');if(!g){g=document.createElement('div');g.id='gate';g.hidden=true;document.body.appendChild(g)}return g}
function langSel(){return `<select id="acc-lang">${['uk','en','de','pl','ru'].map(k=>F.opt(k,t('lang_'+k),F.S().lang)).join('')}</select>`}
function authHtml(){
  const reg=mode==='register';
  return `<div class="g-box"><div class="row sb"><h2>🌾 ${esc(t('app'))}</h2>${langSel()}</div>
  <h3>${esc(reg?t('acc_register'):t('acc_login'))}</h3>
  <label>${esc(t('acc_email'))}</label><input id="acc-e" type="email" autocomplete="email" inputmode="email">
  <label>${esc(t('acc_pass'))}</label><input id="acc-p" type="password" autocomplete="${reg?'new-password':'current-password'}">
  ${reg?`<div class="mut">${esc(t('acc_pass_hint'))}</div>`:''}
  ${gateMsg?`<div class="g-msg">${esc(gateMsg)}</div>`:''}
  <div class="row" style="margin-top:12px"><button class="btn grow" data-act="acc-${reg?'register':'login'}" ${busy?'disabled':''}>${esc(reg?t('acc_register'):t('acc_login'))}</button></div>
  <div class="row sb" style="margin-top:10px"><a href="#" data-act="acc-mode" class="mut">${esc(reg?t('acc_have'):t('acc_new'))}</a>${reg?'':`<a href="#" data-act="acc-forgot" class="mut">${esc(t('acc_forgot'))}</a>`}</div></div>`;
}
const priceOf=k=>PLANS[k][period==='year'?'y':'m'];
function limitLine(k){const p=PLANS[k];return `${p.fields==null?t('acc_unlimited'):p.fields} ${t('acc_fields_n')} · ${p.users} ${t('acc_users')}${p.cloud?' · '+t('acc_cloud'):''}`}
function paywallHtml(closable){
  const trialOk=!(ent&&ent.trial_used);
  const st=!ent?'':ent.active?'':(ent.reason==='expired'?t('acc_status_expired'):t('acc_status_none'));
  return `<div class="g-box"><div class="row sb"><h2>🌾 ${esc(t('acc_choose'))}</h2>${closable?`<button class="btn sec sm" data-act="acc-close">✕</button>`:langSel()}</div>
  ${st?`<div class="mut">${esc(st)}</div>`:''}
  <div class="seg"><button class="${period==='month'?'on':''}" data-act="acc-period" data-p="month">${esc(t('acc_monthly'))}</button><button class="${period==='year'?'on':''}" data-act="acc-period" data-p="year">${esc(t('acc_yearly'))}</button></div>
  ${Object.keys(PLANS).map(k=>`<div class="plan${ent&&ent.active&&ent.tier===k?' cur':''}"><div class="row sb"><b>${esc(t('tier_'+k))}</b><span><b>${priceOf(k)} €</b> <small>${esc(period==='year'?t('acc_year'):t('acc_month'))}</small></span></div>
    <div class="mut">${esc(limitLine(k))}</div>
    <button class="btn ${k==='farm'?'':'sec'} grow" style="margin-top:8px;width:100%" data-act="acc-buy" data-tier="${k}" ${busy?'disabled':''}>${esc(trialOk?t('acc_trial_btn'):t('acc_buy_btn'))}</button></div>`).join('')}
  ${trialOk?`<div class="mut">${esc(t('acc_trial_note'))}</div>`:''}
  ${gateMsg?`<div class="g-msg">${esc(gateMsg)}</div>`:''}
  <h3>${esc(t('acc_promo'))}</h3><div class="row"><input id="acc-code" class="grow" autocapitalize="characters" autocomplete="off"><button class="btn sec" data-act="acc-redeem" ${busy?'disabled':''}>${esc(t('acc_promo_apply'))}</button></div>
  <div class="mut">${esc(t('acc_promo_stripe'))}</div>
  <div class="row sb" style="margin-top:12px"><span class="mut">${esc(sess&&sess.user?sess.user.email:'')}</span><a href="#" data-act="acc-logout" class="mut">${esc(t('acc_logout'))}</a></div></div>`;
}
let closable=false;
function renderGate(){
  const g=gateEl();let html='';
  const keepE=$('#acc-e')?$('#acc-e').value:'',keepC=$('#acc-code')?$('#acc-code').value:'';
  if(!ON){html=''}
  else if(!sess)html=authHtml();
  else if(!ent)html=`<div class="g-box"><h2>🌾 ${esc(t('app'))}</h2><div class="mut">${esc(t('acc_wait_pay'))}</div></div>`;
  else if(!ent.active||closable)html=paywallHtml(closable&&ent.active);
  if(html){g.innerHTML=html;g.hidden=false;document.body.classList.add('gated');if(keepE&&$('#acc-e'))$('#acc-e').value=keepE;if(keepC&&$('#acc-code'))$('#acc-code').value=keepC}
  else{g.hidden=true;g.innerHTML='';document.body.classList.remove('gated')}
}
function showPaywall(){closable=active();gateMsg='';renderGate()}
function setBusy(b){busy=b;renderGate()}

async function afterLogin(){
  gateMsg='';ent=ent&&ent.user===sess.user.id?ent:null;
  setBusy(true);const e=await refreshEnt();busy=false;
  if(e===undefined&&cachedOk()){F.toast(t('acc_offline_cached'))}
  renderGate();
}
async function doAuth(kind){
  if(busy)return;
  const email=(($('#acc-e')||{}).value||'').trim(),pw=($('#acc-p')||{}).value||'';
  if(!email||!pw){return}
  if(kind==='register'&&pw.length<8){gateMsg=t('acc_pass_hint');renderGate();return}
  setBusy(true);gateMsg='';
  try{
    const j=kind==='register'?await api('/auth/v1/signup',{auth:false,body:{email,password:pw}}):await api('/auth/v1/token?grant_type=password',{auth:false,body:{email,password:pw}});
    if(setSession(j)){ent=null;wr(EK,null);busy=false;await afterLogin();return}
    mode='login';gateMsg=t('acc_confirm_mail');
  }catch(e){gateMsg=msg(e)}
  busy=false;renderGate();
}
async function checkout(tier){
  if(busy)return;
  setBusy(true);gateMsg='';
  try{const j=await api('/functions/v1/checkout',{body:{tier,period,locale:F.S().lang}});if(!j||!j.url)throw new ApiErr('no_url');location.href=j.url;return}
  catch(e){gateMsg=msg(e)}
  busy=false;renderGate();
}
async function redeem(){
  if(busy)return;
  const code=(($('#acc-code')||{}).value||'').trim();if(!code)return;
  setBusy(true);gateMsg='';
  try{const e=await api('/rest/v1/rpc/redeem_promo',{body:{p_code:code}});if(e&&e.error)throw new ApiErr(e.error,400);ent=Object.assign({},e,{checked:Date.now()});wr(EK,ent);busy=false;closable=false;renderGate();F.toast(t('acc_promo_ok'));F.render();return}
  catch(e){gateMsg=msg(e)}
  busy=false;renderGate();
}
async function portal(){
  try{const j=await api('/functions/v1/portal',{body:{}});if(j&&j.url)location.href=j.url}catch(e){F.toast(msg(e))}
}
let cbusy=false;
async function cloudUp(){
  if(cbusy)return;cbusy=true;
  try{await api('/rest/v1/user_backups?on_conflict=user_id',{headers:{prefer:'resolution=merge-duplicates'},body:{user_id:sess.user.id,data:F.S(),updated_at:new Date().toISOString()}});cloudInfo=new Date().toISOString();F.toast(t('acc_cloud_saved'));if(!$('#sheet').hidden)F.ACT.settings()}
  catch(e){F.toast(msg(e))}
  finally{cbusy=false}
}
async function cloudDown(el){
  if(cbusy)return;
  try{
    const r=await api('/rest/v1/user_backups?select=data,updated_at',{method:'GET'});
    if(!r||!r.length){F.toast(t('acc_cloud_none'));return}
    if(!el.dataset.sure){el.dataset.sure=1;el.textContent=t('sure');return}
    const d=r[0].data;
    if(!d||d.v!==1||!Array.isArray(d.fields)){F.toast(t('badJson'));return}
    const s=F.S(),clean=F.sanitize(d);
    try{localStorage.setItem('fermer-data-v1-before-restore',JSON.stringify(s))}catch(e){}   // страховка: попередній стан лишається
    Object.keys(s).forEach(k=>delete s[k]);Object.assign(s,clean);F.fixPlans();if(!F.save())return;location.reload();
  }catch(e){F.toast(msg(e))}
}

/* ---------- Налаштування (розділ у вікні ⚙︎) ---------- */
function settingsHtml(){
  if(!ON)return `<h3>${esc(t('acc_title'))}</h3><div class="mut">${esc(t('acc_demo'))}</div>`;
  if(!sess)return `<h3>${esc(t('acc_title'))}</h3><button class="btn sec" data-act="acc-open">${esc(t('acc_login'))}</button>`;
  let st=t('acc_status_none');
  if(ent&&ent.active)st=`${t('tier_'+ent.tier)} · ${ent.trial?t('acc_status_trial'):t('acc_status_active')} ${F.dfmt(String(ent.until).slice(0,10))}${ent.cancel_at_period_end?' · '+t('acc_cancel_note'):''}`;
  else if(ent&&ent.reason==='expired')st=t('acc_status_expired');
  const cloud=ent&&ent.active&&ent.limits&&ent.limits.cloud;
  return `<h3>${esc(t('acc_title'))}</h3><div><b>${esc(sess.user.email)}</b></div><div class="mut">${esc(st)}</div>
  <div class="row" style="margin-top:8px"><button class="btn sec sm" data-act="acc-open">${esc(t('acc_plan'))}</button>${ent&&ent.source==='subscription'?`<button class="btn sec sm" data-act="acc-portal">${esc(t('acc_manage'))}</button>`:''}<button class="btn sec sm" data-act="acc-logout">${esc(t('acc_logout'))}</button></div>
  <h3>${esc(t('acc_cloud'))}</h3>${cloud?`<div class="row"><button class="btn sec grow" data-act="acc-cloud-up">⤓ ${esc(t('acc_cloud_up'))}</button><button class="btn sec grow" data-act="acc-cloud-down">⤒ ${esc(t('acc_cloud_down'))}</button></div>`:`<div class="mut">${esc(t('acc_cloud_na'))}</div>`}`;
}

/* ---------- Події ---------- */
Object.assign(F.ACT,{
  'acc-mode':(el,e)=>{e&&e.preventDefault();mode=mode==='login'?'register':'login';gateMsg='';renderGate()},
  'acc-login':()=>doAuth('login'),'acc-register':()=>doAuth('register'),
  'acc-forgot':async(el,e)=>{e&&e.preventDefault();const em=(($('#acc-e')||{}).value||'').trim();if(!em)return;try{await api('/auth/v1/recover',{auth:false,body:{email:em}});gateMsg=t('acc_reset_sent')}catch(x){gateMsg=msg(x)}renderGate()},
  'acc-logout':async(el,e)=>{e&&e.preventDefault();try{await api('/auth/v1/logout',{body:{}})}catch(x){}sess=null;ent=null;wr(AK,null);wr(EK,null);closable=false;mode='login';F.closeSheet();renderGate()},
  'acc-period':el=>{period=el.dataset.p;renderGate()},
  'acc-buy':el=>checkout(el.dataset.tier),
  'acc-redeem':redeem,'acc-portal':portal,'acc-cloud-up':cloudUp,'acc-cloud-down':cloudDown,
  'acc-open':()=>{F.closeSheet();showPaywall()},
  'acc-close':()=>{closable=false;renderGate()}
});
['field-new','field-draw'].forEach(name=>{
  const o=F.ACT[name];if(!o)return;
  F.ACT[name]=(el,e)=>{
    const lim=ent&&ent.limits&&ent.limits.fields;
    const creating=name==='field-new'||!el.dataset.id;
    if(ON&&creating&&lim!=null&&F.S().fields.length>=lim){F.toast(t('acc_limit_fields',lim));F.closeSheet();showPaywall();return}
    o(el,e)};
});
window.addEventListener('pageshow',e=>{if(e.persisted){busy=false;renderGate()}});
document.addEventListener('change',e=>{if(e.target.id==='acc-lang'){const s=F.S();s.lang=e.target.value;F.save();F.render();renderGate()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.closest&&e.target.closest('#gate')){const b=$('#gate [data-act="acc-login"],#gate [data-act="acc-register"],#gate [data-act="acc-redeem"]');if(b)b.click()}});
document.addEventListener('visibilitychange',async()=>{if(ON&&sess&&!document.hidden&&(!active()||!$('#gate').hidden)){await refreshEnt();renderGate()}});

/* ---------- Старт ---------- */
async function boot(){
  if(!ON){renderGate();return}
  const q=new URLSearchParams(location.search),pay=q.get('pay');
  if(pay){try{history.replaceState(null,'',location.pathname)}catch(e){}}
  if(sess){
    if(!cachedOk())ent=ent&&ent.active?Object.assign({},ent,{active:false}):ent;
    renderGate();
    let e=await refreshEnt();
    if(pay==='ok'&&!active()){for(let i=0;i<10&&!active();i++){await new Promise(r=>setTimeout(r,2000));e=await refreshEnt()}}
    if(e===undefined&&!cachedOk())ent=Object.assign({},ent||{},{active:false});
    if(e===undefined&&cachedOk())F.toast(t('acc_offline_cached'));
  }
  renderGate();
}
window.__account={ON,settingsHtml,active:()=>active(),ent:()=>ent,session:()=>sess,api,refreshEnt,boot};
renderGate();boot();
})();
