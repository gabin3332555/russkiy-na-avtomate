const stage=document.getElementById('stage');
const STORE='russian-auto-2027-v1';
let memory={last:{},orders:{},scores:{},bags:{}};try{const loaded=JSON.parse(localStorage.getItem(STORE)||'null');if(loaded&&loaded.last&&loaded.orders&&loaded.scores)memory=loaded}catch{};memory.bags ||= {};
const save=()=>{try{localStorage.setItem(STORE,JSON.stringify(memory))}catch{}};
let part='',id='',current=null,variant=0,order=[],chosen=new Set(),locked=false,oldMode=false;
const activeBank=()=>oldMode?archive23:bank;
const dataKey=q=>oldMode?'2023:'+q:q;
const make=(tag,cls='',str='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(str)e.textContent=str;return e};
function button(str,action,cls=''){const b=make('button',cls,str);b.type='button';b.addEventListener('click',action);return b}
function focusTitle(el){el.tabIndex=-1;requestAnimationFrame(()=>el.focus({preventScroll:true}));window.scrollTo(0,0)}
const shuffled=(length)=>{const a=Array.from({length},(_,i)=>i);for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function chooseNext(key,length){let b=memory.bags[key];if(!Array.isArray(b)||!b.length||b.some(i=>!Number.isInteger(i)||i<0||i>=length)){b=shuffled(length);if(length>1&&b.at(-1)===memory.last[key])[b[length-1],b[length-2]]=[b[length-2],b[length-1]];memory.bags[key]=b}return b.pop()}
const range=(p)=>Array.from({length:p==='А'?18:22},(_,i)=>p+(i+1));
function home(){oldMode=false;part='';id='';stage.replaceChildren();const hero=make('section','hero'),title=make('h1','','Разложи русский по полочкам');
hero.append(make('p','eyebrow','Практика по номерам'),title,make('p','muted','Выбирай номер, проверяй себя и открывай новый пример. Внутри 2 000 авторских упражнений по формату РИКЗ 2027: 50 на каждый номер.'));
const menu=make('div','home-grid');for(const p of ['А','В']){const b=button('',()=>section(p),'homebtn');b.append(make('span','chip',p==='А'?'18 номеров':'22 номера'),make('strong','','Часть '+p),make('small','',p==='А'?'Выбор нескольких ответов':'Краткий ответ'));menu.append(b)}const old=button('',archiveHome,'homebtn');old.append(make('span','chip','АРХИВНЫЙ ФОРМАТ'),make('strong','','ЦЭ и ЦТ 2023'),make('small','','40 заданий по образцу сборника'));menu.append(old);stage.append(hero,menu);focusTitle(title)}
function section(p){part=p;id='';stage.replaceChildren();const nav=make('div','nav');nav.append(button('← На главную',home),button('Часть '+(p==='А'?'В':'А'),()=>section(p==='А'?'В':'А')));
const pane=make('section','card'),title=make('h2','','Часть '+p);pane.append(title,make('p','muted',p==='А'?'Выбери номер. В каждом задании пять вариантов.':'Выбери номер. Ответ запиши словом, цифрами или сочетанием букв и цифр.'));
const grid=make('div','grid');for(const q of range(p)){const b=button(q,()=>openQuestion(q),'num');if(memory.scores[dataKey(q)]?.correct)b.append(make('small','','✓'));grid.append(b)}pane.append(grid);stage.append(nav,pane);focusTitle(title)}
function normalize(s,kind){const v=s.normalize('NFKC').toLowerCase().trim();if(kind==='digits')return v.replace(/[\s,;]+/g,'').split('').sort().join('');if(kind==='match')return v.replace(/[\s,;–—-]+/g,'').replace(/[abcd]/g,x=>({a:'а',b:'б',c:'в',d:'г'}[x]));return v.replace(/ё/g,'е').replace(/\s+/g,'')}
function startNew(q){id=q;part=q[0];const k=dataKey(q), rows=activeBank()[q];variant=chooseNext(k,rows.length);current=rows[variant];memory.last[k]=variant;order=current.opts?shuffled(current.opts.length):[];const last=memory.orders[k];if(order.length&&order.join(',')===last){[order[0],order[1]]=[order[1],order[0]]}memory.orders[k]=order.join(',');save();chosen=new Set();locked=false}
function openQuestion(q){startNew(q);render()}
function render(){
 stage.replaceChildren();const nav=make('div','nav');nav.append(button('← К номерам',()=>oldMode?archiveHome():section(part)),button('На главную',home));
 const pane=make('section','card');pane.append(make('p','eyebrow',oldMode?'2023 · '+id:id+' · в текущем круге '+(activeBank()[id].length-memory.bags[dataKey(id)].length)+' / '+activeBank()[id].length));
 const title=make('h2','',current.t);pane.append(title);
 if(current.passage){const details=make('details');details.open=true;details.append(make('summary','','Текст к заданию'),make('p','passage',current.passage));pane.append(details)}
 pane.append(make('p','prompt',current.p));
 const form=make('form'),controls=make('div','choices'),feedback=make('div','feedback');feedback.hidden=true;feedback.setAttribute('aria-live','polite');
 const actions=make('div','actions'),check=make('button','primary','Проверить');check.type='submit';check.disabled=true;
 let input=null;const opts=[];
 if(current.opts){for(let i=0;i<order.length;i++){const original=order[i];const b=button('',()=>{if(locked)return;if(chosen.has(original))chosen.delete(original);else chosen.add(original);b.setAttribute('aria-pressed',String(chosen.has(original)));check.disabled=chosen.size===0},'choice');b.setAttribute('aria-pressed','false');b.append(make('span','',String(i+1)),make('strong','',current.opts[original]));controls.append(b);opts.push([b,original])}}
 else{const label=make('label','muted','Твой ответ');label.htmlFor='short-answer';input=make('input','field');input.id=label.htmlFor;input.type='text';input.autocomplete='off';input.spellcheck=false;input.maxLength=80;if(current.kind==='digits')input.inputMode='numeric';input.placeholder=current.kind==='match'?'Например, А2Б1В4Г3':current.kind==='digits'?'Цифры без пробелов':'Напиши ответ';input.addEventListener('input',()=>{check.disabled=!input.value.trim()});controls.append(label,input)}
 const alternate=button('Другой пример',()=>openQuestion(id));const next=button('Следующий номер →',()=>{const n=oldMode?[...range('А'),...range('В')]:range(part);const i=n.indexOf(id);if(i+1<n.length)openQuestion(n[i+1]);else if(oldMode)archiveHome();else section(part)});
 actions.append(check);if(!oldMode)actions.append(alternate);actions.append(next);form.append(controls,actions,feedback);
 form.addEventListener('submit',e=>{e.preventDefault();if(locked||check.disabled)return;locked=true;check.hidden=true;
  const ok=current.opts?chosen.size===current.right.length&&current.right.every(x=>chosen.has(x)):normalize(input.value,current.kind)===normalize(current.answer,current.kind);
  for(const [b,index] of opts){b.disabled=true;if(current.right.includes(index))b.classList.add('correct');else if(chosen.has(index))b.classList.add('wrong')}
  if(input)input.readOnly=true;
  feedback.hidden=false;feedback.classList.add(ok?'ok':'bad');const solution=current.opts?order.map((n,i)=>current.right.includes(n)?i+1:null).filter(Boolean).join(', '):current.answer;
  feedback.append(make('strong','',ok?'Верно!':'Пока не совсем.'),make('div','','Ответ: '+solution+'\n'+current.why));
  const k=dataKey(id);memory.scores[k] ||= {attempts:0,correct:0};memory.scores[k].attempts++;if(ok)memory.scores[k].correct++;save();
 });
 pane.append(form);stage.append(nav,pane);focusTitle(title);
}
function archiveHome(){
 oldMode=true;id='';const nav=make('div','nav');nav.append(button('← На главную',home));
 const pane=make('section','card'),title=make('h2','','ЦЭ и ЦТ 2023');
 pane.append(make('p','eyebrow','Архивный формат'),title,make('p','muted','Один авторский вариант по формату присланного сборника. Это не копия официального экзамена.'));
 const bar=make('div','actions');bar.append(button('Начать авторский вариант',()=>openQuestion('А1'),'primary'));const original=make('a','', 'Открыть свой сборник (PDF)');original.href='book-2023.html';bar.append(original);pane.append(bar);
 for(const p of ['А','В']){pane.append(make('p','eyebrow','Часть '+p));const grid=make('div','grid');for(const q of range(p)){const b=button(q,()=>openQuestion(q),'num');if(memory.scores[dataKey(q)]?.correct)b.append(make('small','','✓'));grid.append(b)}pane.append(grid)}
 stage.replaceChildren(nav,pane);focusTitle(title);
}
home();
