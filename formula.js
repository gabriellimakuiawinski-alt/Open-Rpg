/* formula.js — interpretador seguro de fórmulas e rolagens (Fase 4, 04/12/2026)
   Sem eval/Function: lê o texto, monta uma árvore e calcula. Usado pelo editor de sistemas e pela ficha "Sistema próprio".
   Aceita: números (vírgula ou ponto), + - * / ( ), variáveis (siglas: FOR, AGI, PV_MAX, nivel…),
           funções min max piso teto arred abs (também floor ceil round),
           dados NdM (só em rolagens): 1d20, 2d6+FOR, 4d6k3 (fica com os 3 maiores), 2d20b1 (fica com o menor).
   Limites: 200 letras, 100 dados por rolagem, 1000 faces, profundidade 40. Erros viram mensagem em português. */
(function(){
'use strict';
const FUN={min:Math.min,max:Math.max,piso:Math.floor,teto:Math.ceil,arred:Math.round,abs:Math.abs,floor:Math.floor,ceil:Math.ceil,round:Math.round};
class Erro extends Error{}
function lexer(s){
  if(typeof s!='string')throw new Erro('A fórmula precisa ser um texto.');
  if(s.length>200)throw new Erro('Fórmula longa demais (máximo 200 letras).');
  const T=[];let i=0;
  while(i<s.length){const c=s[i];
    if(/\s/.test(c)){i++;continue}
    if(/[0-9]/.test(c)||c=='.'&&/[0-9]/.test(s[i+1]||'')){let j=i;while(j<s.length&&/[0-9]/.test(s[j]))j++;if((s[j]=='.'||s[j]==',')&&/[0-9]/.test(s[j+1]||'')){j++;while(j<s.length&&/[0-9]/.test(s[j]))j++}
      // NdM: número seguido de d/D e número
      if(/[dD]/.test(s[j]||'')&&/[0-9]/.test(s[j+1]||'')){const n=+s.slice(i,j);let k=j+1;while(k<s.length&&/[0-9]/.test(s[k]))k++;const f=+s.slice(j+1,k);
        let kh=null,kl=null;if(/[kK]/.test(s[k]||'')&&/[0-9]/.test(s[k+1]||'')){let m=k+1;while(m<s.length&&/[0-9]/.test(s[m]))m++;kh=+s.slice(k+1,m);k=m}
        else if(/[bB]/.test(s[k]||'')&&/[0-9]/.test(s[k+1]||'')){let m=k+1;while(m<s.length&&/[0-9]/.test(s[m]))m++;kl=+s.slice(k+1,m);k=m}
        T.push({t:'d',n,f,kh,kl});i=k;continue}
      const v=+s.slice(i,j).replace(',','.');if(!isFinite(v))throw new Erro('Número inválido: '+s.slice(i,j));T.push({t:'n',v});i=j;continue}
    if(/[dD]/.test(c)&&/[0-9]/.test(s[i+1]||'')&&!/[A-Za-zÀ-ÿ_0-9]/.test(s[i-1]||'')){ // d20 = 1d20
      let k=i+1;while(k<s.length&&/[0-9]/.test(s[k]))k++;T.push({t:'d',n:1,f:+s.slice(i+1,k),kh:null,kl:null});i=k;continue}
    if(/[A-Za-zÀ-ÿ_]/.test(c)){let j=i;while(j<s.length&&/[A-Za-zÀ-ÿ_0-9]/.test(s[j]))j++;T.push({t:'id',v:s.slice(i,j)});i=j;continue}
    if('+-*/(),;'.includes(c)){T.push({t:c==';'?',':c});i++;continue}
    throw new Erro('Símbolo não aceito: '+c)}
  return T}
function parse(T){let p=0,prof=0;
  const ve=()=>T[p],tira=t=>{if(!T[p]||T[p].t!==t)throw new Erro(t==')'?'Faltou fechar um parêntese.':'Esperava '+t);p++};
  function expr(){if(++prof>40)throw new Erro('Fórmula complicada demais.');let a=termo();while(ve()&&(ve().t=='+'||ve().t=='-')){const o=T[p++].t;a={o,a,b:termo()}}prof--;return a}
  function termo(){let a=fator();while(ve()&&(ve().t=='*'||ve().t=='/')){const o=T[p++].t;a={o,a,b:fator()}}return a}
  function fator(){const k=ve();if(!k)throw new Erro('A fórmula terminou no meio.');
    if(k.t=='-'){p++;return{o:'neg',a:fator()}}if(k.t=='+'){p++;return fator()}
    if(k.t=='n'){p++;return{o:'n',v:k.v}}
    if(k.t=='d'){p++;return{o:'d',...k}}
    if(k.t=='('){p++;const e=expr();tira(')');return e}
    if(k.t=='id'){p++;const nome=k.v;
      if(ve()&&ve().t=='('){const fn=FUN[nome.toLowerCase()];if(!fn)throw new Erro('Função desconhecida: '+nome);p++;const args=[];
        if(ve()&&ve().t!==')'){args.push(expr());while(ve()&&ve().t==','){p++;args.push(expr())}}tira(')');if(!args.length)throw new Erro(nome+'() precisa de um valor.');return{o:'f',fn:nome.toLowerCase(),args}}
      return{o:'v',nome}}
    throw new Erro('Não entendi "'+(k.v??k.t)+'".')}
  const r=expr();if(p<T.length)throw new Erro('Sobrou algo no fim: "'+(T[p].v??T[p].t)+'".');return r}
const cacheA=new Map;
function arvore(s){let a=cacheA.get(s);if(!a){a=parse(lexer(s));if(cacheA.size>500)cacheA.clear();cacheA.set(s,a)}return a}
function avalia(n,vars,ctx){
  switch(n.o){
    case'n':return n.v;
    case'neg':return-avalia(n.a,vars,ctx);
    case'+':return avalia(n.a,vars,ctx)+avalia(n.b,vars,ctx);
    case'-':return avalia(n.a,vars,ctx)-avalia(n.b,vars,ctx);
    case'*':return avalia(n.a,vars,ctx)*avalia(n.b,vars,ctx);
    case'/':{const b=avalia(n.b,vars,ctx);if(b===0)return 0;return avalia(n.a,vars,ctx)/b}
    case'f':return FUN[n.fn](...n.args.map(x=>avalia(x,vars,ctx)));
    case'v':{const k=Object.keys(vars).find(k=>k.toLowerCase()===n.nome.toLowerCase());if(k===undefined)throw new Erro('Não conheço "'+n.nome+'".');const v=+vars[k];return isFinite(v)?v:0}
    case'd':{if(!ctx.dados)throw new Erro('Dados (como 1d20) só valem em rolagens.');
      if(n.n<1||n.n>100)throw new Erro('Entre 1 e 100 dados por vez.');if(n.f<2||n.f>1000)throw new Erro('Dado precisa ter de 2 a 1000 faces.');
      ctx.total=(ctx.total||0)+n.n;if(ctx.total>100)throw new Erro('No máximo 100 dados por rolagem.');
      const r=Array.from({length:n.n},()=>1+Math.floor(ctx.rnd()*n.f));let us=r.slice();
      if(n.kh!=null)us=r.slice().sort((a,b)=>b-a).slice(0,Math.max(1,Math.min(n.n,n.kh)));
      if(n.kl!=null)us=r.slice().sort((a,b)=>a-b).slice(0,Math.max(1,Math.min(n.n,n.kl)));
      ctx.det.push({d:`${n.n}d${n.f}${n.kh!=null?'k'+n.kh:''}${n.kl!=null?'b'+n.kl:''}`,r,usados:us});return us.reduce((a,b)=>a+b,0)}}
  throw new Erro('Fórmula inválida.')}
const limpaNum=v=>Math.round(v*1000)/1000;
window.FORMULA={
  Erro,
  /* fórmula sem dados (máximo de PV, Defesa…) */
  calcula(s,vars){return limpaNum(avalia(arvore(String(s)),vars||{},{dados:false}))},
  /* rolagem com dados: {total, detalhes:[{d,r,usados}], texto} */
  rola(s,vars,rnd){const ctx={dados:true,det:[],rnd:rnd||Math.random};const total=limpaNum(avalia(arvore(String(s)),vars||{},ctx));
    return{total,detalhes:ctx.det,texto:ctx.det.map(x=>x.d+' ['+x.r.join(', ')+']'+(x.usados.length!==x.r.length?' → '+x.usados.join(', '):'')).join(' · ')}},
  /* confere sem calcular: {ok:true} ou {ok:false, erro} */
  confere(s,vars,dados){try{avalia(arvore(String(s)),vars||{},{dados:!!dados,det:[],rnd:()=>.5});return{ok:true}}catch(e){return{ok:false,erro:e instanceof Erro?e.message:'Fórmula inválida.'}}},
  variaveis(s){const L=new Set;try{(function anda(n){if(!n)return;if(n.o=='v')L.add(n.nome);if(n.a)anda(n.a);if(n.b)anda(n.b);(n.args||[]).forEach(anda)})(arvore(String(s)))}catch(e){}return[...L]}
};
})();
