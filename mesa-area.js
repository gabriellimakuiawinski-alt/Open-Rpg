/* mesa-area.js — áreas de efeito na ferramenta Régua (tecla R), pelas regras de área do Ordem Paranormal (livro p.120):
     Régua  — mede a distância (como antes)
     Linha  — sai do ponto inicial e avança reto; 1,5 m (1 quadrado) de largura
     Esfera — centro na interseção de quatro quadrados mais próxima; raio = distância arrastada
     Cone   — sai do ponto inicial na direção arrastada; a largura no fim é igual ao alcance
     Cubo   — começa no canto do quadrado tocado; lado = distância arrastada (em quadrados inteiros)
   Pinta os quadrados atingidos (centro do quadrado dentro da área) e lista os tokens atingidos.
   "Mostrar a todos": envia a área enquanto arrasta (evento 'area' no canal privado da mesa); quem recebe
   vê por 6 s depois de soltar. Tudo que chega pelo canal é conferido (números, modo, cena) e o nome é texto. */
(function(){
if(typeof S==='undefined')return;
const MODOS=[['r','Régua'],['l','Linha'],['e','Esfera'],['c','Cone'],['q','Cubo']];
const NOME={l:'Linha',e:'Esfera',c:'Cone',q:'Cubo'};
let modo='r',todos=true;
try{modo=localStorage.getItem('area_modo')||'r';todos=localStorage.getItem('area_todos')!=='0'}catch(e){}
if(!MODOS.some(m=>m[0]==modo))modo='r';
const outras=new Map(); // id da conta -> {m,a,b,n,t}
let ultEnvio=0,nomeEu=null,tm=0;
const fin=n=>typeof n==='number'&&isFinite(n)&&Math.abs(n)<1e7;

// ---------- geometria (coordenadas do mundo, em pixels do mapa) ----------
function forma(m,a,b){
  const g=S.gs||50,dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
  if(m=='e'){ // esfera: centro na interseção mais próxima, raio em quadrados inteiros
    const c={x:Math.round(a.x/g)*g,y:Math.round(a.y/g)*g},rq=Math.max(1,Math.round(Math.hypot(b.x-c.x,b.y-c.y)/g));
    return{m,c,r:rq*g,q:rq,den:p=>Math.hypot(p.x-c.x,p.y-c.y)<=rq*g+1e-6}}
  if(m=='q'){ // cubo: canto do quadrado tocado, lado em quadrados inteiros, cresce para o lado arrastado
    const o={x:Math.floor(a.x/g)*g,y:Math.floor(a.y/g)*g},nq=Math.max(1,Math.round(Math.max(Math.abs(dx),Math.abs(dy))/g)),sx=dx<0?-1:1,sy=dy<0?-1:1;
    const x0=sx>0?o.x:o.x+g-nq*g,y0=sy>0?o.y:o.y+g-nq*g;
    return{m,x0,y0,s:nq*g,q:nq,den:p=>p.x>=x0&&p.x<=x0+nq*g&&p.y>=y0&&p.y<=y0+nq*g}}
  const L=Math.max(g/2,d),ux=d?dx/d:1,uy=d?dy/d:0,q=L/g;
  if(m=='l'){ // linha: 1 quadrado de largura
    const h=g/2;
    return{m,a,ux,uy,L,q,h,den:p=>{const t=(p.x-a.x)*ux+(p.y-a.y)*uy,s=Math.abs(-(p.x-a.x)*uy+(p.y-a.y)*ux);return t>1e-6&&t<=L+1e-6&&s<=h}}} // começa adjacente: o quadrado do ponto inicial não conta
  if(m=='c'){ // cone: largura final = alcance, então meia-abertura = atan(1/2)
    const tg=.5;
    return{m,a,ux,uy,L,q,den:p=>{const t=(p.x-a.x)*ux+(p.y-a.y)*uy,s=Math.abs(-(p.x-a.x)*uy+(p.y-a.y)*ux);return t>0&&t<=L&&s<=t*tg+1e-6}}}
  return null}
function celulas(f){
  const g=S.gs||50;let x0,y0,x1,y1;
  if(f.m=='e'){x0=f.c.x-f.r;y0=f.c.y-f.r;x1=f.c.x+f.r;y1=f.c.y+f.r}
  else if(f.m=='q'){x0=f.x0;y0=f.y0;x1=f.x0+f.s;y1=f.y0+f.s}
  else{const w=f.m=='l'?f.h:f.L*.5,px=-f.uy,py=f.ux,P=[[f.a.x+px*w,f.a.y+py*w],[f.a.x-px*w,f.a.y-py*w],[f.a.x+f.ux*f.L+px*w,f.a.y+f.uy*f.L+py*w],[f.a.x+f.ux*f.L-px*w,f.a.y+f.uy*f.L-py*w]];
    x0=Math.min(...P.map(p=>p[0]));x1=Math.max(...P.map(p=>p[0]));y0=Math.min(...P.map(p=>p[1]));y1=Math.max(...P.map(p=>p[1]))}
  const out=[],i0=Math.floor(x0/g),i1=Math.ceil(x1/g),j0=Math.floor(y0/g),j1=Math.ceil(y1/g);
  if((i1-i0)*(j1-j0)>6000)return out; // área enorme: não pinta quadrado por quadrado
  for(let i=i0;i<i1;i++)for(let j=j0;j<j1;j++)if(f.den({x:(i+.5)*g,y:(j+.5)*g}))out.push([i,j]);
  return out}
function atingidos(cel){
  const g=S.gs||50,set=new Set(cel.map(c=>c[0]+','+c[1])),out=[];
  for(const t of (S.tok||[])){
    const z=Math.max(1,Math.round(t.z||1)),i0=Math.round(t.x/g),j0=Math.round(t.y/g);let hit=false;
    for(let i=0;i<z&&!hit;i++)for(let j=0;j<z&&!hit;j++)if(set.has((i0+i)+','+(j0+j)))hit=true;
    if(hit)out.push(t.n||'Token')}
  return out}
function rot(f,n){
  const gm=S.gm==null?1.5:S.gm,m=v=>(Math.round(v*gm*10)/10).toString().replace('.',',')+' m';
  if(f.m=='e')return `Esfera de ${m(f.q)} de raio`;
  if(f.m=='q')return `Cubo de ${m(f.q)}`;
  if(f.m=='l')return `Linha de ${m(Math.round(f.q*2)/2)}`;
  return `Cone de ${m(Math.round(f.q*2)/2)}`}

// ---------- desenho ----------
function pinta(x,v,f,cor,label,meu){
  const g=S.gs||50;x.save();
  const cel=celulas(f);x.fillStyle=cor;x.globalAlpha=meu?.28:.2;for(const[i,j]of cel)x.fillRect(i*g,j*g,g,g);
  x.globalAlpha=.9;x.strokeStyle=cor;x.lineWidth=2.5/v.z;x.setLineDash(meu?[]:[8/v.z,6/v.z]);x.beginPath();
  if(f.m=='e'){x.arc(f.c.x,f.c.y,f.r,0,Math.PI*2)}
  else if(f.m=='q'){x.rect(f.x0,f.y0,f.s,f.s)}
  else{const w=f.m=='l'?f.h:f.L*.5,px=-f.uy,py=f.ux,e={x:f.a.x+f.ux*f.L,y:f.a.y+f.uy*f.L};
    if(f.m=='l'){x.moveTo(f.a.x+px*w,f.a.y+py*w);x.lineTo(e.x+px*w,e.y+py*w);x.lineTo(e.x-px*w,e.y-py*w);x.lineTo(f.a.x-px*w,f.a.y-py*w);x.closePath()}
    else{x.moveTo(f.a.x,f.a.y);x.lineTo(e.x+px*w,e.y+py*w);x.lineTo(e.x-px*w,e.y-py*w);x.closePath()}}
  x.stroke();x.setLineDash([]);
  const tk=atingidos(cel),pt=f.m=='e'?{x:f.c.x+f.r,y:f.c.y}:f.m=='q'?{x:f.x0+f.s,y:f.y0}:{x:f.a.x+f.ux*f.L,y:f.a.y+f.uy*f.L};
  const linhas=[label,`${cel.length} quadrado${cel.length==1?'':'s'}`+(tk.length?` · atinge: ${tk.slice(0,6).join(', ')}${tk.length>6?` e mais ${tk.length-6}`:''}`:'')];
  x.font=`bold ${16/v.z}px sans-serif`;x.textAlign='left';x.lineWidth=4/v.z;x.strokeStyle='#000a';x.fillStyle=cor;
  linhas.forEach((t,k)=>{const yy=pt.y-10/v.z+k*19/v.z;x.strokeText(t,pt.x+10/v.z,yy);x.fillText(t,pt.x+10/v.z,yy)});
  x.restore();return{cel,tk}}

window.AREA={
  get modo(){return modo},
  opts(){
    const B=(k,l)=>`<button data-area=${k} class="${modo==k?'on':''}">${l}</button>`;
    return `<h5>Régua e áreas</h5><div class=g2>${MODOS.map(([k,l])=>B(k,l)).join('')}</div>`+
      `<p class=m>${modo=='r'?`Arraste no mapa para medir. Cada quadrado vale ${S.gm} m (mude em Ajustes).`:
        modo=='e'?'Arraste do centro para fora. O centro fica no cruzamento de quadrados mais próximo.':
        modo=='q'?'Arraste a partir de um quadrado. O lado conta em quadrados inteiros.':
        modo=='c'?'Arraste a partir de você na direção do cone. No fim, a largura é igual ao alcance.':
        'Arraste a partir de você. A linha tem 1 quadrado de largura.'}</p>`+
      `<label class=mrow><input type=checkbox data-area-todos ${todos?'checked':''}> <span>Mostrar a todos na mesa</span></label>`},
  // chamado pelo render: true = desenhei (não desenhar a régua simples)
  desenha(x,v,g,ruler){
    if(!ruler||modo=='r')return false;
    const f=forma(modo,ruler.a,ruler.b);if(!f)return false;
    AREA.ultima=pinta(x,v,f,'#ffd23f',rot(f),true);return true},
  outras(x,v){
    const ag=Date.now();
    for(const[id,o]of outras){
      if(o.cena!==S.cur||(o.fim&&ag-o.t>6000)||ag-o.t>60000){if(ag-o.t>6000)outras.delete(id);continue}
      if(o.m=='r'){x.save();x.strokeStyle='#7fd1ff';x.lineWidth=3/v.z;x.setLineDash([8/v.z,6/v.z]);x.beginPath();x.moveTo(o.a.x,o.a.y);x.lineTo(o.b.x,o.b.y);x.stroke();
        const q=Math.hypot(o.b.x-o.a.x,o.b.y-o.a.y)/(S.gs||50);x.setLineDash([]);x.font=`bold ${16/v.z}px sans-serif`;x.fillStyle='#7fd1ff';x.lineWidth=4/v.z;x.strokeStyle='#000a';
        const t=`${o.n}: ${(q*(S.gm==null?1.5:S.gm)).toFixed(1).replace('.',',')} m`;x.strokeText(t,o.b.x+10/v.z,o.b.y-10/v.z);x.fillText(t,o.b.x+10/v.z,o.b.y-10/v.z);x.restore();continue}
      const f=forma(o.m,o.a,o.b);if(f)pinta(x,v,f,'#7fd1ff',`${o.n}: ${rot(f)}`,false)}
    if(outras.size&&!tm)tm=setTimeout(()=>{tm=0;typeof draw=='function'&&draw()},500)},
  // enviar enquanto arrasta / ao soltar
  async envia(ruler,fim){
    if(!todos||!ruler||!window.CHM||(typeof VIEW!=='undefined'&&VIEW))return;
    const ag=Date.now();if(!fim&&ag-ultEnvio<120)return;ultEnvio=ag;
    if(!nomeEu){nomeEu='Alguém';try{const{data}=await sb.from('profiles').select('nome').eq('id',ME.id).maybeSingle();nomeEu=(data&&data.nome)||nomeEu}catch(e){}}
    const r=n=>Math.round(n*10)/10;
    try{CHM.send({type:'broadcast',event:'area',payload:{u:String(ME.id),n:String(nomeEu).slice(0,40),m:modo,c:S.cur,a:[r(ruler.a.x),r(ruler.a.y)],b:[r(ruler.b.x),r(ruler.b.y)],fim:fim?1:0}})}catch(e){}},
  rx(p){
    if(!p||typeof p!=='object')return;
    const m=MODOS.some(k=>k[0]==p.m)?p.m:null,a=Array.isArray(p.a)?p.a:[],b=Array.isArray(p.b)?p.b:[];
    if(!m||!fin(a[0])||!fin(a[1])||!fin(b[0])||!fin(b[1]))return;
    const u=String(p.u||'').slice(0,40);if(!u||(typeof ME!=='undefined'&&u==String(ME.id)))return;
    outras.set(u,{m,a:{x:a[0],y:a[1]},b:{x:b[0],y:b[1]},n:String(p.n||'Alguém').slice(0,40),cena:String(p.c||''),fim:!!p.fim,t:Date.now()});
    typeof draw=='function'&&draw()},
  _outras:outras};

// botões do painel de opções (o painel é redesenhado pelo opts() do tabletop)
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-area]');if(!b)return;
  modo=b.dataset.area;try{localStorage.setItem('area_modo',modo)}catch(_){}
  if(typeof opts==='function')opts();if(typeof draw==='function')draw()});
document.addEventListener('change',e=>{
  if(!e.target.matches||!e.target.matches('[data-area-todos]'))return;
  todos=e.target.checked;try{localStorage.setItem('area_todos',todos?'1':'0')}catch(_){}});
// ao soltar o dedo/mouse com a régua: envia a área final
addEventListener('pointerup',()=>{if(typeof tool!=='undefined'&&tool=='rul'&&typeof ruler!=='undefined'&&ruler)AREA.envia(ruler,1)},true);
})();
