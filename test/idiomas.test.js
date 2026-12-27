const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const P=path.join(__dirname,'../playstore'),I=require('../playstore/pagina/idiomas.js'),ler=f=>fs.readFileSync(path.join(P,f),'utf8');
const vars=s=>[...s.matchAll(/\{\w+\}/g)].map(m=>m[0]).sort().join();
test('10 idiomas com os mesmos textos e as mesmas variáveis',()=>{
  assert.equal(I.lista.length,10);const pt=I.textos.pt;
  for(const[k]of I.lista){assert.deepEqual(Object.keys(I.textos[k]).sort(),Object.keys(pt).sort(),k);
    for(const c in pt){const x=I.textos[k][c];assert.ok(x.trim(),k+' '+c);assert.equal(vars(x),vars(pt[c]),k+' '+c);assert.equal(x.split('|').length,pt[c].split('|').length,k+' '+c)}}
});
test('todos os textos usados pela página existem',()=>{
  const s=ler('pagina/app.js')+ler('pagina/loja.js'),u=new Set([...ler('pagina/index.html').matchAll(/data-ta?="(\w+)"/g)].map(m=>m[1]));
  for(const m of s.matchAll(/T\(([^()]*?)[,)]/g))for(const q of m[1].matchAll(/'(\w+)'/g))if(!/^m_$/.test(q[1]))u.add(q[1]);
  for(const k of u)assert.ok(k in I.textos.pt,k);
  for(const m of require('../engine.js').METHODS)assert.ok('m_'+m.id in I.textos.pt,m.id);
});
test('ficha da loja em 10 idiomas, dentro dos limites da Play Console',()=>{
  const d=fs.readdirSync(path.join(P,'loja'));assert.equal(d.length,10);
  for(const l of d)for(const[f,m]of[['titulo',30],['curta',80],['completa',4000]]){const n=[...ler(`loja/${l}/${f}.txt`).trim()].length;assert.ok(n>0&&n<=m,`${l}/${f}: ${n}`)}
});
