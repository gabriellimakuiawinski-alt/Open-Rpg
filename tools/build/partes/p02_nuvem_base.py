"""Troca do armazenamento local pela nuvem: cofre do Obsidian, ids uuid, salvar, trocar de cena, preferências locais.

Gerado em partes pelo tools/build/build.py (ordem fixa, ver ORDEM lá). Não mude a ordem sem rodar os testes."""

def aplicar(b):
    # ---- cofre do Obsidian: o tx() do IndexedDB saiu com a nuvem; usa o vtx() do nuvem.js ----
    b.rep("await tx('readwrite',s=>s.put({id:'vault',k:'vault',h}))", "await vtx('readwrite',s=>s.put({id:'vault',k:'vault',h}))")
    b.rep("await tx('readonly',s=>s.get('vault'))", "await vtx('readonly',s=>s.get('vault'))")

    # ---- ids reais (uuid) ----
    b.rep("const uid=()=>Math.random().toString(36).slice(2,9),esc=",
        "const uid=()=>(crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c=='x'?r:r&3|8).toString(16)})),esc=")

    # ---- salvar / cena / preferências locais ----
    b.rep("s.nt=S.nt;s.dl=S.dl}WV++;const j=snapJ();", "s.nt=S.nt;s.dl=S.dl;s.gs=S.gs;s.gm=S.gm;s.grid=S.grid;s.fcol=S.fcol;s.fa=S.fa}WV++;const j=snapJ();")
    b.rep("PR=1;if(!pt)pt=setTimeout(persist,600);sync()};", "PR=1;if(!pt)pt=setTimeout(persist,600);cloudQ();sync()};")
    b.rep("S.cur=id;S.tok=s.tok;S.fg=s.fg;S.maps=s.maps;S.walls=s.walls||(s.walls=[]);S.nt=s.nt||0;S.dl=s.dl??.92;WV++;sel=selM=null;fit();",
        "applyScene(s);sel=selM=null;try{if(GER)localStorage['mesa_cena_'+MESA.id]=id}catch(e){}fit();pedeFit();")
    b.rep("const{tok,fg,maps,sc,mid,walls,nt,dl,lg,...r}=S;try{localStorage.mesa3=JSON.stringify(r)}",
        "const r={q:S.q,mp:S.mp};try{localStorage.mesa3=JSON.stringify(r)}")
