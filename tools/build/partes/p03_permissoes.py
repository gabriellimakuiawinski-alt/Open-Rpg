"""Permissões de mestre, admin e jogador: desenho, toque, teclado, painel do token, biblioteca, diálogos, ajustes e envio de imagens.

Gerado em partes pelo tools/build/build.py (ordem fixa, ver ORDEM lá). Não mude a ordem sem rodar os testes."""

def aplicar(b):
    # ---- desenho: barras de vida e alças só para quem pode editar ----
    b.rep("if(!VIEW&&t.bar){bar(t.x,by,bw,t.hp/t.pv,'#e44');bar(t.x,by+7,bw,t.mn/t.mm,'#4af')}else if(VIEW&&t.sv)bar(t.x,by,bw,t.hp/t.pv,'#e44');",
        "if(!VIEW&&t.bar&&(GER||canEditTok(t))){bar(t.x,by,bw,t.hp/t.pv,'#e44');bar(t.x,by+7,bw,t.mn/t.mm,'#4af')}else if((VIEW||!GER)&&t.sv)bar(t.x,by,bw,t.hp/t.pv,'#e44');")
    b.rep("if(!VIEW){const o=sel||selM;if(o){const r=RC(o),hs=HZ/v.z;", "if(!VIEW){const o=(sel&&!canEditTok(sel))?null:(sel||selM);if(o){const r=RC(o),hs=HZ/v.z;")
    b.rep("if(!o||tool!='sel'||!tmOpen||(drag&&drag.k!='rs'&&drag.k!='pan')){", "if(!o||tool!='sel'||!tmOpen||(sel&&!canEditTok(sel))||(drag&&drag.k!='rs'&&drag.k!='pan')){")

    # ---- toque no tablado: mover != editar ----
    b.rep("if(sel){const q=rotH(sel);if(Math.hypot(p.x-q.x,p.y-q.y)<HZ/S.v.z){drag={k:'rot'};draw();return}}const o=sel||(selM&&!selM.l?selM:null);",
        "if(sel&&canEditTok(sel)){const q=rotH(sel);if(Math.hypot(p.x-q.x,p.y-q.y)<HZ/S.v.z){drag={k:'rot'};draw();return}}const o=sel?(canEditTok(sel)?sel:null):(selM&&GER&&!selM.l?selM:null);")
    b.rep("tmOpen=!!(dbl&&sel===t);sel=t;selM=null;drag={k:'tok',dx:p.x-t.x,dy:p.y-t.y};if(!HINT){HINT=1;toast('Dois toques rápidos no token abrem as configurações dele.')}}",
        "tmOpen=!!(dbl&&sel===t&&canEditTok(t));sel=t;selM=null;if(canMove(t))drag={k:'tok',dx:p.x-t.x,dy:p.y-t.y};else{drag=null;toast(t.lk?'Token travado pelo mestre.':'O mestre travou o movimento dos jogadores.')}if(!HINT&&canEditTok(t)){HINT=1;toast('Dois toques rápidos no token abrem as configurações dele.')}}")
    b.rep("else{const m=[...S.maps].reverse().find(m=>hit(mrect(m),p));if(m&&dbl)", "else{const m=GER?[...S.maps].reverse().find(m=>hit(mrect(m),p)):null;if(m&&dbl)")

    b.rep("cv.onpointerdown=e=>{PT.set(e.pointerId,e);", "cv.onpointerdown=e=>{FITQ=false;PT.set(e.pointerId,e);")
    b.rep("cv.onwheel=e=>{e.preventDefault();", "cv.onwheel=e=>{FITQ=false;e.preventDefault();")
    # ---- teclado ----
    b.rep("if(e.ctrlKey||e.metaKey){if(k=='z')e.shiftKey?redo():undo();", "if(e.ctrlKey||e.metaKey){if(!GER)return;if(k=='z')e.shiftKey?redo():undo();")
    b.rep("else if(k=='delete'&&sel){S.tok=S.tok.filter(t=>t!=sel);", "else if(k=='delete'&&sel&&canDelTok(sel)){S.tok=S.tok.filter(t=>t!=sel);")
    b.rep("function setTool(t){tool=t;cur=null;", "function setTool(t){if(!GER&&(t=='fog'||t=='wall'))return;tool=t;cur=null;")

    # ---- painel do token ----
    b.rep("function ui(){const sn=(scene(S.cur)||{}).n||'Cena';$('rmb').innerHTML=I('cube')+`<span>${esc(sn)}</span>`;",
        "function ui(){const sn=(scene(S.cur)||{}).n||'Cena';$('rmb').innerHTML=I('cube')+`<span>${esc(sn)}</span>`+(GER&&MESA&&S.cur&&S.cur!==MESA.cena_ativa?' <small class=m>(oculta)</small>':'');")
    b.rep("if(!t){m.classList.add('hid');return}", "if(!t||!canEditTok(t)){m.classList.add('hid');return}")
    b.rep("else body=R('hid','','Invisível na mesa')+", "else body=(GER?R('hid','','Invisível na mesa')+R('lk','','Travado para os jogadores')+fichaSel(t):'')+")
    b.rep("<div class=q><button data-k=dup>⎘ Duplicar</button><button data-k=del>Excluir</button></div>`;",
        "<div class=q>${GER||MESA.jogadores_adicionam?'<button data-k=dup>⎘ Duplicar</button>':''}${canDelTok(t)?'<button data-k=del>Excluir</button>':''}</div>`;")
    b.rep("const c={...sel,id:uid(),x:sel.x+S.gs,", "const c={...sel,id:uid(),cb:ME.id,pj:GER?sel.pj:null,lk:GER?sel.lk:0,hid:GER?sel.hid:0,x:sel.x+S.gs,")
    b.rep("sel[k]=k=='n'?v:+v}save();draw()}", "sel[k]=k=='n'?v:k=='pj'?(v||null):+v}save();draw()}")

    # ---- adicionar mapa / token ----
    b.rep("function addMap(id,px,py){const first=", "function addMap(id,px,py){if(!GER)return;const first=")
    b.rep("function addTok(id,px,py){const i=LIB.get(id),g=S.gs,v=S.v;", "function addTok(id,px,py){if(!GER&&!MESA.jogadores_adicionam)return toast('O mestre não permitiu adicionar tokens.');const i=LIB.get(id),g=S.gs,v=S.v;")
    b.rep("const t={id:uid(),i:id,k:i.k,n:i.n,z:1,", "const t={id:uid(),cb:ME.id,i:id,k:i.k,n:i.n,z:1,")

    # ---- biblioteca / dock ----
    b.rep("return{id:s.id,n:s.n,url:im&&(im.th||im.url),sc:1}", "return{id:s.id,n:(s.id==MESA.cena_ativa?'':'')+s.n,url:im&&(im.th||im.url),sc:1}")
    b.rep("filter(i=>i.k==k&&(q?i.n.toLowerCase().includes(q):(!c||i.fid==c))).sort(srt)}", "filter(i=>i.k==k&&(GER||i.by===ME.id)&&(q?i.n.toLowerCase().includes(q):(!c||i.fid==c))).sort(srt)}")
    b.rep("const chips=(k,c)=>{if(k=='scn')return''", "const chips=(k,c)=>{if(k=='scn'||!GER)return''")
    b.rep("function act(a,inM){\nif(a=='add'){if(mk=='scn')sedit(null);else{fk=mk;$('fi').click()}}else if(a=='nscn')sedit(null)",
        "function act(a,inM){\nif(a=='ativar')return ativarCena(S.cur);if(a=='trocar'){localStorage.removeItem('mesa_atual');location.href=location.pathname;return}if(a=='sair'){MX.sair();return}\nif(a=='add'){if(mk=='scn')sedit(null);else{if(!GER&&!MESA.jogadores_adicionam)return toast('O mestre não permitiu enviar imagens.');fk=mk;$('fi').click()}}else if(a=='nscn')sedit(null)")

    # ---- diálogos de edição ----
    b.rep("(isF?'':`<label>Categoria <select id=e_k>${C.slice(1).map(([k,l])=>`<option value=${k} ${o.k==k?'selected':''}>${l}</option>`).join('')}</select></label><label>Pasta <select id=e_f></select></label>`)",
        "(isF?'':`${['chr','prop','mnt'].includes(o.k)?`<label>Categoria <select id=e_k>${[['chr','Personagens'],['prop','Props'],['mnt','Montarias']].map(([k,l])=>`<option value=${k} ${o.k==k?'selected':''}>${l}</option>`).join('')}</select></label>`:''}${GER?'<label>Pasta <select id=e_f></select></label>':''}`)")
    b.rep("if(!isF)fopt(o.k,o.fid)}", "if(!isF&&GER)fopt(o.k,o.fid)}")
    b.rep("$('ew').onchange=e=>{if(e.target.id=='e_k')fopt(e.target.value,null)};", "$('ew').onchange=e=>{if(e.target.id=='e_k'&&$('e_f'))fopt(e.target.value,null)};")
    b.rep("o.k=$('e_k').value;o.fid=$('e_f').value||null;sv(o)", "if($('e_k'))o.k=$('e_k').value;if($('e_f'))o.fid=$('e_f').value||null;sv(o)")
    b.rep("s=nw?{id:uid(),n:'',maps:[],tok:[],fg:[]}:scene(ED.id);", "s=nw?{id:uid(),n:'',maps:[],tok:[],fg:[],walls:[],nt:0,dl:.92,gs:50,gm:1.5,grid:true,fcol:'#000000',fa:.6}:scene(ED.id);")
    b.rep("else if(S.cur==s.id){S.maps=s.maps;fit();save();draw()}}", "else if(S.cur==s.id){S.maps=s.maps;fit();save();draw()}else cloudQ()}")

    # ---- ajustes ----
    b.rep("<h5>Grade</h5><label>Pixels por quadrado", "<div class=gonly><h5>Grade</h5><label>Pixels por quadrado")
    b.rep("Mostrar grade</label><h5>Desempenho</h5>", "Mostrar grade</label></div><h5>Desempenho</h5>")
    b.rep("""<h5>Backup</h5><p class=m style="font-size:12px">Salva num arquivo tudo que está na mesa: cenas, mapas, tokens, névoa, paredes, pastas, playlists e as imagens e músicas importadas.</p><label><input type=checkbox id=bk_a checked> Incluir músicas e efeitos</label><div class=q2 style="margin-top:6px"><button data-a=bk_exp>Exportar backup</button><button data-a=bk_imp>Importar backup</button></div>""",
        """<h5>Nuvem</h5><p class=m style="font-size:12px">Tudo é salvo automaticamente na nuvem, na sua conta. Não precisa baixar nem importar backup.</p>""")
    b.rep("if(a=='bk_exp')backupExport();else if(a=='bk_imp')$('fbk').click();\nelse if(a=='ob_link')", "if(a=='ob_link')")

    # ---- importar imagens e áudios ----
    b.rep("""$('fi').onchange=async e=>{const L=[...e.target.files];e.target.value='';for(const q of L){const r={id:uid(),k:fk,n:q.name.replace(/\\.[^.]+$/,''),fid:cf[fk],b:q};addLib(r);await sv(r)}mgrid2();if(noDB)toast(NODB)};""",
        """$('fi').onchange=async e=>{const L=[...e.target.files];e.target.value='';if(!GER&&(fk=='map'||!MESA.jogadores_adicionam))return toast('O mestre não permitiu enviar imagens.');for(const q of L){const b=await paraImagemOk(q);if(!b){toast('Formato não aceito: '+q.name);continue}const r={id:uid(),k:fk,n:q.name.replace(/\\.[^.]+$/,''),fid:cf[fk],b,_pend:1};addLib(r);enviar(r);mgrid2()}};""")
    b.rep("addLib(r);ids.push(r.id);await sv(r)}", "r._pend=1;addLib(r);ids.push(r.id);enviar(r)}")
