// Só na versão da Play Store: junta ao separador Conta a compra sem publicidade e os apoios.
{
const L=window.Loja, $=i=>document.getElementById(i);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const AVISOS={
  comprada:'Obrigado! A publicidade foi retirada para sempre.',
  obrigado:'Muito obrigado pelo teu apoio!',
  pendente:'O pagamento está à espera de confirmação. Quando for aceite, abre a app nos 3 dias seguintes para a compra ficar concluída. Se não abrires, a Google devolve-te o dinheiro.',
  restaurada:'Compra encontrada. Estás sem publicidade.',
  nada:'Esta conta Google não tem a compra sem publicidade.',
  semloja:'Não consegui falar com a Google Play. Confirma a internet e tenta outra vez.',
  erro:'A compra não foi feita. Tenta outra vez.'};
const btn=(t,c,f)=>{const b=el('button',c,t);b.type='button';b.onclick=f;return b};

const box=el('div','box');box.style.maxWidth='560px';
const tit=el('h3'),txt=el('p','small');txt.style.margin='6px 0 12px';
const tirar=btn('','btn',()=>comprar('sem_publicidade'));
const rest=btn('Já comprei','btn line',()=>{aviso.textContent='A procurar...';L.restaurar()});
const linha=el('div','row');linha.append(tirar,rest);
const apoio=el('div');apoio.style.marginTop='20px';
const atxt=el('p','small','Se gostas da app, podes dar um apoio, as vezes que quiseres. É só um agradecimento: não tira a publicidade nem desbloqueia nada.');atxt.style.margin='6px 0 12px';
const valores=el('div','row');apoio.append(el('h3','','Apoiar a app'),atxt,valores);
const aviso=el('p');aviso.setAttribute('role','status');aviso.style.marginTop='10px';
box.append(tit,txt,linha,apoio,aviso);
$('cform').after(box);

const priv=el('div','row');priv.style.margin='14px 0';
const mudar=btn('Escolhas de publicidade','btn line',()=>L.privacidade());mudar.hidden=true;
priv.append(mudar,btn('Política de privacidade','btn line',()=>L.politica()));
$('vn').parentElement.after(priv);
$('vn').textContent=`Versão ${L.versao()}. As atualizações chegam pela Play Store.`;$('vn').style.marginBottom='0';

function comprar(id){aviso.textContent='';L.comprar(id)}
window.aoMudarLoja=(e,a)=>{
  const p=e.precos.sem_publicidade;
  tit.textContent=e.semPub?'Sem publicidade':'Tirar a publicidade';
  txt.textContent=e.semPub?'Já compraste. Fica para sempre na tua conta Google, também noutro telemóvel.'
    :e.pendente?'O pagamento está à espera de confirmação. Quando for aceite, abre a app nos 3 dias seguintes.'
    :'Pagas uma só vez e o anúncio desaparece para sempre, também noutro telemóvel com a mesma conta Google.';
  linha.hidden=e.semPub;tirar.disabled=!p||e.pendente;
  tirar.textContent=p?`Tirar por ${p}`:'Loja indisponível';
  valores.replaceChildren(...['apoio_1','apoio_3','apoio_5'].filter(i=>e.precos[i]).map(i=>btn(e.precos[i],'btn line',()=>comprar(i))));
  apoio.hidden=!valores.children.length;
  mudar.hidden=!e.mudarPrivacidade;
  if(a)aviso.textContent=AVISOS[a]||'';
};
aoMudarLoja({semPub:false,pendente:false,precos:{},mudarPrivacidade:false},'');
L.pedirEstado();
}
