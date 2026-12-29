// Página da versão Play Store. Os dados ficam no telemóvel e são separados por roleta.
{
const $=i=>document.getElementById(i), R=window.Roleta, I=window.Idiomas, BASE=120, CHAVE='roleta120-dados';
const T=(k,v)=>I.t(k,v);
const RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const col=n=>n===0?'z':RED.has(n)?'r':'b';
const pct=(v,d=1)=>v.toLocaleString(I.data(),{style:'percent',minimumFractionDigits:d,maximumFractionDigits:d});
const pad2=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())};
const up=t=>t.charAt(0).toLocaleUpperCase(I.data())+t.slice(1);
const dayName=(s,o={weekday:'long',day:'numeric',month:'long',year:'numeric'})=>{const[y,m,d]=s.split('-').map(Number);return up(new Date(y,m-1,d).toLocaleDateString(I.data(),o))};
const store={get(k){try{return window.Cofre?Cofre.ler(k):localStorage.getItem(k)}catch{return null}},
  set(k,v){try{if(window.Cofre)return Cofre.guardar(k,v);localStorage.setItem(k,v);return true}catch{return false}}};
const newId=(p,t=Date.now())=>p+t.toString(36)+Math.random().toString(36).slice(2,6);
const ID=/^[\w-]{1,60}$/;

/* dados: roletas {id,nome,criada} e sessões {id,roleta,dia,criada,passada,nums} */
const S=new Map();let rous=[], rid=null, ativas={}, visto=false, ok=true;
const cleanS=(id,d,roleta)=>{if(!ID.test(id)||!d||!/^\d{4}-\d\d-\d\d$/.test(d.dia)||!Array.isArray(d.nums))return null;
  return{id,roleta,dia:d.dia,criada:Number(d.criada)||0,passada:d.passada===true,nums:d.nums.filter(n=>Number.isInteger(n)&&n>=0&&n<37).slice(0,R.MAX)}};
const cleanR=r=>r&&typeof r.id==='string'&&ID.test(r.id)?{id:r.id,nome:typeof r.nome==='string'?r.nome.trim().slice(0,40):'',criada:Number(r.criada)||0}:null;
function addRou(nome){const r={id:newId('r'),nome:nome.trim().slice(0,40),criada:Date.now()};rous.push(r);rid=r.id;return r}
const pack=()=>({roletas:rous,sessoes:[...S.values()].filter(s=>s.nums.length)});
function save(){ok=store.set(CHAVE,JSON.stringify({...pack(),ativa:rid,ativas,visto}))}
(function load(){
  let d=null;try{d=JSON.parse(store.get(CHAVE))}catch{}
  if(d){rous=(d.roletas||[]).map(cleanR).filter(Boolean);visto=d.visto===true;ativas=d.ativas||{};
    const has=new Set(rous.map(r=>r.id));
    for(const x of d.sessoes||[])if(x&&has.has(x.roleta)){const c=cleanS(x.id,x,x.roleta);if(c)S.set(c.id,c)}
    rid=has.has(d.ativa)?d.ativa:rous[0]?.id}
  if(!rous.length)addRou('');
})();
const rouName=r=>r.nome||T('roulette')+' '+(rous.indexOf(r)+1);

let open=null, sel=-1, inserting=false, adding=false, note='', day=null, cy=0, cm=0, res=null, flash='';
const mine=()=>[...S.values()].filter(s=>s.roleta===rid).sort((a,b)=>a.dia<b.dia?-1:a.dia>b.dia?1:a.criada-b.criada);
const cur=()=>S.get(ativas[rid]);
const cont=id=>{let q=0;for(const s of S.values())if(s.roleta===id)q+=s.nums.length;return q};
function compute(){
  const l=mine(),a=cur();
  if(!a||a.roleta!==rid){const b=l.filter(s=>!s.passada).sort((x,y)=>y.criada-x.criada)[0];if(b)ativas[rid]=b.id;else delete ativas[rid]}
  const c=cur(),o=l.filter(s=>s!==c);o.push(c||{id:'',nums:[]});res=R.replay(o); // só as jogadas desta roleta
}
const put=l=>{for(const s of l)S.set(s.id,s);compute();save();render()};
const change=(s,nums)=>put([{...s,nums}]);
const drop=id=>{S.delete(id);compute();save()};

/* jogar */
function newSession(){
  const e=mine().find(s=>!s.nums.length&&!s.passada),t=Date.now(),s=e?{...e,dia:today(),criada:t}:{id:newId('s',t),roleta:rid,dia:today(),criada:t,passada:false,nums:[]};
  S.set(s.id,s);ativas[rid]=s.id;flash='';compute();save();render();go('jogar');
}
function spin(n){
  if(!cur())newSession();
  const s=cur();if(s.nums.length>=R.MAX)return;
  const had=res.next.map(x=>x.n),k=had.indexOf(n)+1;
  flash=T(!had.length?'out':k?'outIn':'outNot',{n,k});change(s,[...s.nums,n]);
}
function undo(){const s=cur();if(!s||!s.nums.length)return;flash=T('undone',{n:s.nums.at(-1)});change(s,s.nums.slice(0,-1))}
function fix(n){
  const s=S.get(open);if(!s||sel<0)return;const a=[...s.nums];
  if(inserting){if(a.length>=R.MAX)return;a.splice(sel,0,n)}else a[sel]=n;
  sel=-1;inserting=false;flash='';change(s,a);
}

/* rodadas de dias passados */
const past=(dia,t=Date.now())=>({id:newId('s',t),roleta:rid,dia,criada:t,passada:true,nums:[]});
function show(id,add){open=id;sel=-1;inserting=false;adding=add;note='';$('rmbox').hidden=true;$('ptext').value='';$('perr').textContent='';$('pdet').open=false;render();scrollTo(0,0)}
function closeDetail(){const s=S.get(open);if(s){setDay(s.dia);if(s.passada&&!s.nums.length)drop(s.id)}open=null;adding=false;sel=-1;inserting=false}
// Junta à sessão aberta; o que passar das 120 segue para novas sessões do mesmo dia.
function append(list){
  let s=S.get(open),t=Date.now();if(!s)return;const out=[];
  while(list.length){const room=R.MAX-s.nums.length;s={...s,nums:[...s.nums,...list.slice(0,room)]};out.push(s);note=T('added',{n:out.reduce((q,x)=>q+x.nums.length-(S.get(x.id)?.nums.length||0),0)});list=list.slice(room);if(list.length)s=past(s.dia,++t)}
  open=s.id;flash='';put(out);
}
function paste(){
  const tk=$('ptext').value.match(/\d+/g)||[],bad=tk.filter(x=>+x>36);
  if(!tk.length||bad.length){$('perr').textContent=bad.length?T('badNums',{x:bad.slice(0,5).join(', ')}):T('needNum');return}
  const l=tk.map(Number);if($('pord').value==='d')l.reverse();
  $('ptext').value='';$('perr').textContent='';$('pdet').open=false;append(l);
}
function setDay(d){day=d;[cy,cm]=d.split('-').map(Number)}
setDay(today());

/* desenho */
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(t,c,f)=>{const b=el('button',c,t);b.type='button';b.onclick=f;return b};
function makePad(box,fn){for(let n=0;n<37;n++)box.append(btn(n,col(n),()=>fn(n)))}
const lock=(box,v)=>{for(const b of box.children)b.disabled=v};
const stats=id=>{const t=(res.rounds[id]||[]).filter(x=>x!==null);return{n:t.length,h:t.filter(Boolean).length}};
const nth=s=>mine().filter(x=>x.dia===s.dia).indexOf(s)+1;
const hits=st=>st.n?T('hitsPct',{h:st.h,n:st.n,p:pct(st.h/st.n)}):'';
const join=(...a)=>a.filter(Boolean).join(' · ');

function renderPlay(){
  const s=cur(),len=s?s.nums.length:0,full=len>=R.MAX,st=s?stats(s.id):{n:0,h:0};
  $('count').textContent=join(s&&dayName(s.dia,{day:'numeric',month:'short'}),s&&T('session',{n:nth(s)}),full?T('full'):T('spinOf',{n:len+1,m:R.MAX}),st.n&&T('hits',st));
  $('prog').style.width=len/R.MAX*100+'%';
  $('new1').hidden=!s||!(full||(len&&s.dia!==today()));
  $('base').textContent=T(res.spins<BASE?'base1':'base2',{n:res.spins});
  const box=$('top');box.replaceChildren();
  if(res.next.length){const ol=el('ol','top');ol.setAttribute('aria-label',T('topLabel'));
    res.next.forEach(({n,p},i)=>{const li=el('li');li.append(el('div','num '+col(n),n),el('span','',`${i+1}. ${pct(p)}`));ol.append(li)});box.append(ol)}
  else box.append(el('p','blank',T('first')));
  $('last').textContent=full?T('startNew'):flash||T('which');
  lock($('pad'),full);$('undo').disabled=!len;
  const strip=$('strip');strip.replaceChildren();
  if(s){const r=res.rounds[s.id];for(let i=len-1;i>=Math.max(0,len-14);i--)strip.append(el('span','chip '+col(s.nums[i])+(r[i]?' hit':''),s.nums[i]))}
}
function renderSessions(){
  const o=S.get(open);$('list').hidden=!!o;$('detail').hidden=!o;
  if(o)return renderDetail(o);
  renderCal();
  const box=$('days');box.replaceChildren();
  const l=mine().filter(s=>s.dia===day&&s.nums.length),g=el('div','day');g.append(el('h3','',dayName(day)));
  for(const s of l){const b=btn(null,'ses',()=>show(s.id,false));
    b.append(el('b','',T('session',{n:nth(s)})),el('span','',`${s.nums.length}/${R.MAX}`),el('span','small',hits(stats(s.id))));g.append(b)}
  if(!l.length){const p=el('p','small',T('noDay'));p.style.marginTop='10px';g.append(p)}
  const add=btn(T('addDay'),'btn',()=>{const s=past(day);S.set(s.id,s);compute();show(s.id,true)});add.id='addday';add.style.marginTop='14px';g.append(add);box.append(g);
}
function renderCal(){
  const t=today(),ym=cy+'-'+pad2(cm),n=new Date(cy,cm,0).getDate(),off=(new Date(cy,cm-1,1).getDay()+6)%7,c=$('cal');
  $('mon').textContent=dayName(ym+'-01',{month:'long',year:'numeric'});$('next').disabled=ym>=t.slice(0,7);
  const count={};for(const s of mine())count[s.dia]=(count[s.dia]||0)+s.nums.length;
  const f=c.contains(document.activeElement)&&document.activeElement.dataset.d;
  c.replaceChildren(...[1,2,3,4,5,6,7].map(x=>el('span','',new Date(2024,0,x).toLocaleDateString(I.data(),{weekday:'short'}))));
  for(let d=1;d<=n;d++){const k=ym+'-'+pad2(d),q=count[k]||0,b=btn(d,(q?'has':'')+(k===t?' now':''),()=>{day=k;render()});b.dataset.d=k;
    if(d===1)b.style.gridColumnStart=off+1;if(q)b.append(el('small','',q));
    b.disabled=k>t;b.setAttribute('aria-pressed',k===day);b.setAttribute('aria-label',dayName(k)+(q?', '+T('spinsN',{n:q}):''));
    c.append(b);if(k===f)b.focus({preventScroll:true})}
}
function renderDetail(s){
  const r=res.rounds[s.id]||[],full=s.nums.length>=R.MAX;
  $('dt').textContent=T('session',{n:nth(s)});
  $('ds').textContent=join(dayName(s.dia),`${s.nums.length}/${R.MAX}`,hits(stats(s.id)));
  if(sel>=s.nums.length)sel=-1;
  $('addopen').hidden=adding||full;$('add').hidden=!adding;
  $('at').textContent=full?join(note,T('full')):note||T('whichAt',{n:s.nums.length+1});
  lock($('pad3'),full);$('undo3').disabled=!s.nums.length;$('pdet').hidden=full;$('rm').hidden=!s.nums.length;
  $('cells').replaceChildren(...s.nums.map((n,i)=>{const b=btn(n,'chip '+col(n)+(r[i]?' hit':'')+(i===sel?' sel':''),()=>{sel=i;inserting=false;adding=false;renderDetail(s);$('edit').scrollIntoView({block:'nearest'})});
    b.setAttribute('aria-label',`${i+1}: ${n}`);return b}));
  $('tip').hidden=!s.nums.length;$('edit').hidden=sel<0;
  if(sel>=0)$('et').textContent=T(inserting?'insT':'fixT',{k:sel+1,n:s.nums[sel]});
  $('ins').setAttribute('aria-pressed',inserting);$('ins').textContent=T(inserting?'fixInstead':'ins');$('ins').disabled=!inserting&&full;
  if(document.activeElement!==$('date'))$('date').value=s.dia;
  $('date').max=today();$('cont').hidden=full||s.passada;$('cont').textContent=T(s.id===ativas[rid]?'backPlay':'cont');
}
function renderLearn(){
  const{tested:n,hits:h}=res,e=n*R.CHANCE,z=n?(h-e)/Math.sqrt(n*R.CHANCE*(1-R.CHANCE)):0;
  $('lt').textContent=n?T('hits',{h,n}):T('learn0');
  $('lp').textContent=T(!n?'learnP0':res.spins<BASE?'learnFew':Math.abs(z)<2?'learnIn':z>0?'learnUp':'learnDown');
  const cmp=$('cmp');cmp.replaceChildren();
  const track=(v,c='track')=>{const k=el('span',c),i=el('i');i.style.width=Math.min(100,v)+'%';k.append(i);return k};
  if(n)for(const[t,v,c]of[['app9',h/n,'track h'],['luck9',R.CHANCE,'track']]){const d=el('div');d.append(el('span','',T(t)),el('strong','',pct(v)),track(v/.7*100,c));cmp.append(d)}
  $('mets').replaceChildren(...[...res.methods].sort((a,b)=>b.weight-a.weight).map(x=>{const d=el('div','met'),[nome,desc]=T('m_'+x.id).split('|');
    d.append(el('b','',nome),el('b','',pct(x.weight,0)),track(x.weight*100),el('span','small',desc+(n&&x.id!=='acaso'?' '+T('alone',{p:pct(x.hits/n)}):'')));return d}));
  const mx=Math.max(1,...res.total),A=2*Math.PI/37,F='font-family="Barlow Condensed,Arial Narrow,sans-serif"';let g='';
  R.WHEEL.forEach((v,i)=>{const c=res.total[v],L=c/mx*62,w=2*Math.PI*102/37-3,s=Math.sin(A/2),k=Math.cos(A/2),fill={r:'#c4122f',b:'#141414',z:'#12a05f'}[col(v)];
    g+=`<g transform="rotate(${i*A*180/Math.PI})"><path d="M${-100*s} ${-100*k}A100 100 0 0 1 ${100*s} ${-100*k}L${72*s} ${-72*k}A72 72 0 0 0 ${-72*s} ${-72*k}Z" fill="${fill}" stroke="#f8f3e4"/><text y="-81" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" ${F}>${v}</text>`+
    (c?`<rect x="${-w/2}" y="${-106-L}" width="${w}" height="${L}" fill="#f8f3e4"/><text y="${-112-L}" text-anchor="middle" font-size="13" fill="#f8f3e4" ${F}>${c}</text>`:'')+'</g>'});
  $('wheel').innerHTML=g+`<text y="14" text-anchor="middle" font-size="40" font-weight="700" fill="#f8f3e4" ${F}>${res.spins}</text>`;
  $('wheel').setAttribute('aria-label',res.total.map((c,i)=>`${i}: ${c}`).join(', '));
}
let mexer=null; // roleta com o nome ou a eliminação abertos: {id,modo}
function renderRous(){
  $('rlist').replaceChildren(...rous.map(r=>{
    const d=el('div','rou'),a=el('div','row'),on=r.id===rid,q=cont(r.id);
    d.append(el('b','',rouName(r)),el('p','small',join(on&&T('inUse'),T(q<BASE?'base1':'base2',{n:q}))));a.style.marginTop='8px';
    if(!on)a.append(btn(T('use'),'btn',()=>{usar(r.id);go('jogar')}));
    a.append(btn(T('rename'),'btn line',()=>{mexer={id:r.id,modo:'nome'};render()}),btn(T('delRou'),'btn line',()=>{mexer={id:r.id,modo:'apagar'};render()}));
    d.append(a);
    if(mexer&&mexer.id===r.id){const b=el('div','box'),l=el('div','row'),fim=()=>{mexer=null;render()};l.style.marginTop='10px';
      if(mexer.modo==='nome'){const i=el('input');i.type='text';i.maxLength=40;i.value=r.nome;i.setAttribute('aria-label',T('rName'));
        b.append(i);l.append(btn(T('saveBtn'),'btn',()=>{r.nome=i.value.trim();save();fim()}),btn(T('close'),'btn line',fim))}
      else{b.append(el('p','',T('delRouQ')));l.append(btn(T('delRou'),'btn',()=>{apagar(r.id);fim()}),btn(T('keep'),'btn line',fim))}
      b.append(l);d.append(b)}
    return d}));
}
function usar(id){closeDetail();rid=id;flash='';setDay(today());compute();save()}
function apagar(id){
  closeDetail();for(const s of[...S.values()])if(s.roleta===id)S.delete(s.id);
  delete ativas[id];rous=rous.filter(r=>r.id!==id);if(!rous.length)addRou('');if(rid===id)rid=rous[0].id;flash='';compute();save();
}

/* passar dados: texto com todas as roletas, para copiar e colar */
async function copyData(){
  const p=pack();if(!p.sessoes.length){$('bok').textContent=T('noneCopy');return}
  const o=$('bout');o.value=JSON.stringify({roleta120:2,...p});o.hidden=false;
  let c=false;try{await navigator.clipboard.writeText(o.value);c=true}catch{o.select();try{c=document.execCommand('copy')}catch{}}
  $('bok').textContent=T(c?'copied':'copyFail');
}
// Junta por id: fica a sessão com mais rodadas. Os dados da app antiga (1) entram na roleta em uso.
function joinData(){
  let d=null;try{d=JSON.parse($('bin').value.trim())}catch{}
  if(!d||![1,2].includes(d.roleta120)||!Array.isArray(d.sessoes)){$('bok').textContent=T('badData');return}
  if(d.roleta120===2)for(const x of d.roletas||[]){const r=cleanR(x);if(!r)continue;const h=rous.find(y=>y.id===r.id);if(!h)rous.push(r);else if(!h.nome)h.nome=r.nome}
  const has=new Set(rous.map(r=>r.id)),out=[];
  for(const x of d.sessoes){if(!x||typeof x.id!=='string')continue;const h=S.get(x.id),r=d.roleta120===1?h?h.roleta:rid:x.roleta;
    if(!has.has(r))continue;const c=cleanS(x.id,x,r);if(c&&c.nums.length&&(!h||c.nums.length>h.nums.length))out.push(c)}
  // Uma roleta vazia criada ao instalar deixa de fazer falta.
  const v=rous.find(r=>r.id===rid);if(out.length&&!v.nome&&!cont(rid)&&!out.some(s=>s.roleta===rid)){rous=rous.filter(r=>r!==v);delete ativas[rid];rid=out[0].roleta}
  if(!cur()?.nums.length)delete ativas[rid];
  flash='';put(out);$('bin').value='';$('bok').textContent=out.length?T('joined',{n:out.length}):T('joinedNone');
}

const views=['jogar','sessoes','aprender','conta','roletas','ajuda'];
const view=()=>!visto?'ajuda':views.includes(location.hash.slice(1))?location.hash.slice(1):'jogar';
function go(v){if(location.hash.slice(1)!==v)location.hash=v;else render()}
function render(){
  const v=view();for(const x of views)$('v-'+x).hidden=x!==v;
  $('rbar').hidden=!['jogar','sessoes','aprender'].includes(v);$('rname').textContent=rouName(rous.find(r=>r.id===rid));
  document.querySelector('nav').hidden=!visto;
  for(const a of document.querySelectorAll('nav a'))a.hash==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
  ({jogar:renderPlay,sessoes:renderSessions,aprender:renderLearn,roletas:renderRous})[v]?.();
  $('msg').textContent=ok?'':T('notSaved');$('msg').hidden=ok;
}
function texts(){
  document.documentElement.lang=I.atual();document.documentElement.dir=I.atual()==='ar'?'rtl':'ltr';
  for(const e of document.querySelectorAll('[data-t]'))e.textContent=T(e.dataset.t);
  for(const e of document.querySelectorAll('[data-ta]'))e.setAttribute('aria-label',T(e.dataset.ta));
  flash='';note='';$('bok').textContent='';if(window.App)$('vn').textContent=T('version',{v:App.versao()});render();
}

makePad($('pad'),spin);makePad($('pad2'),fix);makePad($('pad3'),n=>{note='';append([n])});
$('undo').onclick=undo;$('new1').onclick=$('new2').onclick=newSession;
$('back').onclick=$('adddone').onclick=()=>{closeDetail();render();scrollTo(0,0)};
$('padd').onclick=paste;
$('undo3').onclick=()=>{const s=S.get(open);if(s&&s.nums.length){note=T('undone',{n:s.nums.at(-1)});flash='';change(s,s.nums.slice(0,-1))}};
$('addopen').onclick=()=>{adding=true;sel=-1;note='';render()};
const month=k=>{const d=new Date(cy,cm-1+k,1);cy=d.getFullYear();cm=d.getMonth()+1;render()};
$('prev').onclick=()=>month(-1);$('next').onclick=()=>month(1);
$('ins').onclick=()=>{inserting=!inserting;render()};
$('esc').onclick=()=>{sel=-1;inserting=false;render()};
$('del').onclick=()=>{const s=S.get(open);if(s&&sel>=0){const a=[...s.nums];a.splice(sel,1);sel=-1;flash='';change(s,a)}};
$('date').onchange=e=>{const s=S.get(open);if(s&&/^\d{4}-\d\d-\d\d$/.test(e.target.value)&&e.target.value!==s.dia&&e.target.value<=today())put([{...s,dia:e.target.value}])};
$('cont').onclick=()=>{ativas[rid]=open;flash='';open=null;compute();save();render();go('jogar')};
$('rm').onclick=()=>{$('rmbox').hidden=false};$('rmno').onclick=()=>{$('rmbox').hidden=true};
$('rmyes').onclick=()=>{const id=open;setDay(S.get(id).dia);open=null;adding=false;flash='';$('rmbox').hidden=true;drop(id);render()};
$('rform').onsubmit=e=>{e.preventDefault();closeDetail();addRou($('rnew').value);$('rnew').value='';flash='';setDay(today());compute();save();go('jogar')};
$('start').onclick=()=>{visto=true;save();go('jogar');scrollTo(0,0)};$('how').onclick=()=>go('ajuda');
if(window.App){$('privado').hidden=false;$('politica').onclick=()=>App.politica(I.atual())}
$('bcopy').onclick=copyData;$('bjoin').onclick=joinData;
for(const[k,n]of I.lista){const o=el('option','',n);o.value=k;$('lang').append(o)}
$('lang').value=I.escolher(store.get('roleta120-idioma'));
$('lang').onchange=e=>{I.escolher(e.target.value);store.set('roleta120-idioma',e.target.value);texts()};
addEventListener('hashchange',()=>{closeDetail();mexer=null;render();scrollTo(0,0)});
compute();texts();
}
