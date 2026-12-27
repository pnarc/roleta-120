// Compra sem publicidade, apoios e privacidade, no separador Conta. Fala com Ponte.java (window.Loja).
{
const L=window.Loja, $=i=>document.getElementById(i), T=(k,v)=>window.Idiomas.t(k,v);
const el=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e};
const btn=(c,f)=>{const b=el('button',c);b.type='button';b.onclick=f;return b};
const AVISOS=['comprada','obrigado','pendente','restaurada','nada','semloja','erro'];
let estado={semPub:false,pendente:false,precos:{},mudarPrivacidade:false}, msg='';

const box=el('div','box'),tit=el('h3'),txt=el('p','small'),linha=el('div','row'),apoio=el('div'),ah=el('h3'),atxt=el('p','small'),valores=el('div','row'),aviso=el('p');
box.style.maxWidth='560px';txt.style.margin=atxt.style.margin='6px 0 12px';apoio.style.marginTop='20px';aviso.style.marginTop='10px';aviso.setAttribute('role','status');
const tirar=btn('btn',()=>comprar('sem_publicidade')),rest=btn('btn line',()=>{msg='searching';desenhar();L.restaurar()});
const mudar=btn('btn line',()=>L.privacidade()),politica=btn('btn line',()=>L.politica(window.Idiomas.atual()));
linha.append(tirar,rest);apoio.append(ah,atxt,valores);box.append(tit,txt,linha,apoio,aviso);
$('privado').append(mudar,politica);
if(L)$('loja').append(box);else $('privado').hidden=true;

function comprar(id){msg='';desenhar();L.comprar(id)}
function desenhar(){
  const e=estado,p=e.precos.sem_publicidade;
  tit.textContent=T(e.semPub?'noAds':'rmAds');txt.textContent=T(e.semPub?'noAdsP':e.pendente?'pend':'rmAdsP');
  linha.hidden=e.semPub;tirar.disabled=!p||e.pendente;tirar.textContent=p?T('rmFor',{p}):T('noStore');rest.textContent=T('had');
  ah.textContent=T('sup');atxt.textContent=T('supP');
  valores.replaceChildren(...['apoio_1','apoio_3','apoio_5'].filter(i=>e.precos[i]).map(i=>{const b=btn('btn line',()=>comprar(i));b.textContent=e.precos[i];return b}));
  apoio.hidden=!valores.children.length;
  mudar.textContent=T('adChoices');mudar.hidden=!e.mudarPrivacidade;politica.textContent=T('policy');
  aviso.textContent=msg?T(msg):'';$('vn').textContent=L?T('version',{v:L.versao()}):'';
}
window.aoMudarLoja=(e,a)=>{estado=e;if(a)msg=AVISOS.includes(a)?'a_'+a:'';desenhar()};
window.aoMudarIdioma=desenhar;
desenhar();if(L)L.pedirEstado();
}
