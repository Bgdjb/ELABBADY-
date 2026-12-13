(()=>{'use strict';
const KEY='elabbady-demo-v1';
const request=(action,payload)=>new Promise((resolve,reject)=>{
 if(window.parent===window)return reject(new Error('open-in-academy'));
 const requestId='teacher-'+Date.now()+'-'+Math.random().toString(36).slice(2);
 const timer=setTimeout(()=>{removeEventListener('message',receive);reject(new Error('cloud-timeout'))},12000);
 function receive(event){if(event.origin!==location.origin||event.source!==window.parent)return;const m=event.data;if(!m||m.type!=='ADEL_APP_SYNC_RESULT'||m.requestId!==requestId)return;clearTimeout(timer);removeEventListener('message',receive);m.ok?resolve(m.payload):reject(new Error(m.error||'cloud-error'))}
 addEventListener('message',receive);
 window.parent.postMessage({type:'ADEL_APP_SYNC',appKey:'elabbady-teacher',action,requestId,payload},location.origin);
});
const parse=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}};
const merge=(cloud,local)=>{
 if(Array.isArray(cloud)&&Array.isArray(local)){
  const keyOf=x=>x&&typeof x==='object'?(x.id??x.code??x.studentCode??x.name??JSON.stringify(x)):String(x);
  const map=new Map(cloud.map(x=>[keyOf(x),x]));for(const row of local)map.set(keyOf(row),row);return [...map.values()];
 }
 if(cloud&&local&&typeof cloud==='object'&&typeof local==='object'){
  const out={...cloud};for(const [k,v] of Object.entries(local))out[k]=k in out?merge(out[k],v):v;return out;
 }
 return local===undefined?cloud:local;
};
let last='';
const save=async()=>{const data=parse();if(!data||typeof data!=='object')return;const payload={schema:1,data};const signature=JSON.stringify(payload);if(signature===last)return;try{await request('save',payload);last=signature;window.dispatchEvent(new CustomEvent('adel-academy-sync',{detail:{status:'saved'}}))}catch(e){console.info('Academy teacher sync unavailable:',e.message)}};
let timer=0;const schedule=()=>{clearTimeout(timer);timer=setTimeout(save,1300)};
async function init(){
 try{
  const remote=await request('load');const local=parse();
  if(remote&&remote.schema===1&&remote.data&&typeof remote.data==='object'){
   const combined=merge(remote.data,local||{});
   const before=JSON.stringify(local),after=JSON.stringify(combined);
   if(before!==after){localStorage.setItem(KEY,after);sessionStorage.setItem('adelTeacherCloudReload','1');location.reload();return}
   last=JSON.stringify({schema:1,data:combined});
  }else if(local)await save();
 }catch(e){console.info('Academy teacher sync not ready:',e.message)}
 const original=Storage.prototype.setItem;
 Storage.prototype.setItem=function(k,v){const result=original.call(this,k,v);if(this===localStorage&&k===KEY)schedule();return result};
}
if(sessionStorage.getItem('adelTeacherCloudReload'))sessionStorage.removeItem('adelTeacherCloudReload');
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
