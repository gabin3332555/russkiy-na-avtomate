const $=id=>document.getElementById(id);
const ids=[...Array.from({length:18},(_,i)=>'А'+(i+1)),...Array.from({length:22},(_,i)=>'В'+(i+1))];
let doc,docTask,bookHash=null,lockedKey=null,keys=null,type=0,variant=0,page=0,onKey=false,renderTask=null,renderSeq=0,loadSeq=0,state={};
const stateKey='rus-2023-physical-book-answers-v1';
try { state=JSON.parse(localStorage.getItem(stateKey)||'{}')||{}; } catch {}
const from64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
const pg=()=>onKey?(type===0?22:44):(type===0?2:24)+4*variant+page;
const cacheKey=()=>type+'-'+variant;
const save=()=>{try{localStorage.setItem(stateKey,JSON.stringify(state));}catch{}};
const status=t=>{$('status').textContent=t};
const label=(t,active,cb)=>{const e=document.createElement('button');e.type='button';e.textContent=t;e.setAttribute('aria-pressed',String(active));if(active)e.className='primary'; e.addEventListener('click',cb);return e;};
async function unlock() {
  if(!bookHash||!lockedKey)return null;
  const k=await crypto.subtle.importKey('raw',bookHash,'AES-GCM',false,['decrypt']);
  try{return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(lockedKey.iv)},k,from64(lockedKey.data))));}
  catch{return null}
}
function normalize(value,target) {
  let v=String(value).normalize('NFKC').toLowerCase().replace(/ё/g,'е').trim();
  if (/^\d+$/.test(target))return v.replace(/[\s,;]+/g,'').split('').sort().join('');
  if (/^А\dБ\dВ\dГ\d$/.test(target))v=v.replace(/[abcd]/g,x=>({a:'а',b:'б',c:'в',d:'г'}[x]));
  return v.replace(/[\s,;\-–—]+/g,'');
}
function tabs(answer){$('question-view').hidden=answer;$('answer-view').hidden=!answer;$('qtab').classList.toggle('primary',!answer);$('atab').classList.toggle('primary',answer);}
async function scan(){
  const mine=++renderSeq; if(renderTask)try{renderTask.cancel();await renderTask.promise}catch{}
  if(mine!==renderSeq)return;
  $('prev').disabled=onKey||page===0;$('next').disabled=onKey||page===3;
  $('show-key').textContent=onKey?'Вернуться к заданиям':'Таблица из сборника';
  $('page-label').textContent=onKey?'Ключ · PDF '+pg():'Страница '+(page+1)+' из 4';
  try {
   const p=await doc.getPage(pg());if(mine!==renderSeq)return;
   const box=p.getViewport({scale:1});const vp=p.getViewport({scale:Math.min(3,1800/box.width)});
   const c=$('scan');c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);
   const cx=c.getContext('2d',{alpha:false});
   renderTask=p.render({canvas:c,canvasContext:cx,viewport:vp});
   await renderTask.promise;
  }catch(e){if(mine===renderSeq&&e?.name!=='RenderingCancelledException')status('Не получилось открыть страницу. Попробуй выбрать PDF заново.');}
}
function inputs(){
  const root=$('inputs');root.replaceChildren();$('results').textContent='';
  $('answer-instructions').textContent=keys?'Для части А введи номера (например, 135), для части В — слово, цифры или сочетание букв и цифр.':'Для автопроверки добавь отдельный файл с ключами. Можно также свериться с таблицей на вкладке «Задания».';
  for(let i=0;i<ids.length;i++){
    const box=document.createElement('div');box.className='replybox';
    const l=document.createElement('label');l.textContent=ids[i];l.htmlFor='ans'+i;
    const e=document.createElement('input');e.id=l.htmlFor;e.className='field';e.autocomplete='off';e.spellcheck=false;e.maxLength=80;
    if(i<18||[25,30,35].includes(i))e.inputMode='numeric';
    e.value=state[cacheKey()]?.[i]||'';
    const m=document.createElement('small');box.append(l,e,m);
    e.addEventListener('input',()=>{(state[cacheKey()] ||= {})[i]=e.value;box.classList.remove('ok','bad');m.textContent='';$('results').textContent='';save();});
    root.append(box);
  }
}
function select(group,n){
  type=group;variant=n;page=0;onKey=false;tabs(false);
  $('types').replaceChildren(...['ЦЭ','ЦТ'].map((x,i)=>label(x,type===i,()=>select(i,0))));
  $('variants').replaceChildren(...Array.from({length:5},(_,i)=>label('Вариант '+(i+1),variant===i,()=>select(type,i))));
  $('variant-info').textContent=(type===0?'ЦЭ':'ЦТ')+' · вариант '+(variant+1)+' · А1–А18 и В1–В22';
  inputs();scan();
}
$('book').addEventListener('change',async e=>{
 const f=e.target.files?.[0];if(!f)return;
 if(f.size>20*1024*1024){status('Файл слишком большой для этого режима. Выбери сборник из чата.');return;}
 const mine=++loadSeq;++renderSeq;
 if(renderTask)try{renderTask.cancel();await renderTask.promise}catch{}
 if(docTask)try{await docTask.destroy()}catch{}
 doc=null;docTask=null;keys=null;bookHash=null;$('controls').hidden=true;status('Открываю PDF на устройстве…');
 try{
  const bytes=new Uint8Array(await f.arrayBuffer());
  const pdfjs=await import('./pdf-lib.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc=new URL('./pdf-worker.min.mjs',import.meta.url).href;
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  const task=pdfjs.getDocument({data:bytes,wasmUrl:new URL('./',import.meta.url).href,isEvalSupported:false,useSystemFonts:true,enableXfa:false});
  const opened=await task.promise;
  if(mine!==loadSeq){await task.destroy();return;}
  if(opened.numPages!==44){await task.destroy();status('Нужен присланный сборник на 44 страницы: сначала ЦЭ, затем ЦТ.');return;}
  doc=opened;docTask=task;bookHash=hash;keys=await unlock();$('controls').hidden=false;
  status(keys?'Все 10 вариантов доступны. Автопроверка включена.':'Все 10 вариантов доступны. Для автопроверки добавь отдельный файл с ключами.');
  select(0,0);
 }catch{if(mine===loadSeq)status('Браузер не открыл этот PDF. Попробуй исходный файл из чата в Safari или Chrome.');}
});
$('answer-key-file').addEventListener('change',async e=>{
 const f=e.target.files?.[0];if(!f)return;
 try {
  if(f.size>100000)throw Error();
  const data=JSON.parse(await f.text());
  if(typeof data.iv!=='string'||typeof data.data!=='string'||from64(data.iv).length!==12)throw Error();
  lockedKey=data;keys=await unlock();
  if(doc){inputs();status(keys?'Ключи открылись. Автопроверка включена.':'Ключи не подходят к этому PDF. Выбери исходный сборник из чата.');}
  else status('Файл с ключами выбран. Теперь открой исходный PDF.');
 }catch{status('Не получилось прочитать ключи. Выбери файл «Ключи ЦЭ и ЦТ 2023.json» из чата.');}
});
$('prev').addEventListener('click',()=>{if(page>0&&!onKey){page--;scan()}});
$('next').addEventListener('click',()=>{if(page<3&&!onKey){page++;scan()}});
$('show-key').addEventListener('click',()=>{onKey=!onKey;scan()});
$('zoom').addEventListener('click',()=>{const v=$('paper').classList.toggle('zoom');$('zoom').setAttribute('aria-pressed',String(v));$('zoom').textContent=v?'Уменьшить':'Увеличить';});
for(const k of ['atab','to-answers'])$(k).addEventListener('click',()=>tabs(true));
for(const k of ['qtab','back-to-scan'])$(k).addEventListener('click',()=>tabs(false));
$('answer-form').addEventListener('submit',e=>{
 e.preventDefault();if(!keys){$('results').textContent='Добавь файл с ключами или сверь ответы с таблицей.';return;}
 let filled=0,right=0;
 for(let i=0;i<ids.length;i++){
  const input=$('ans'+i),box=input.parentElement,m=box.querySelector('small'),answers=keys[type][i][variant].split('/');
  box.classList.remove('ok','bad');m.textContent=''; if(!input.value.trim())continue;filled++;
  const ok=answers.some(a=>normalize(input.value,a)===normalize(a,a));
  if(ok)right++;box.classList.add(ok?'ok':'bad');m.textContent=ok?'✓ Верно':'Ответ: '+answers.join(' / ');
 }
 $('results').textContent=filled?'Верно: '+right+' из '+filled+' заполненных. Всего заданий: 40.':'Сначала заполни хотя бы один ответ.';$('results').focus();
});
