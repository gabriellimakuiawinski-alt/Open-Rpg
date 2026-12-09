"""09/12/2026: confirmações do tabletop na janela própria (pergunta() do comum.js), no lugar do confirm() do navegador."""

def aplicar(b):
    # névoa: apagar toda
    b.rep("if(t.o=='clr'&&confirm('Apagar toda a névoa?'))S.fg=[];cur=null;opts();draw();save()};",
          "if(t.o=='clr'){pergunta({titulo:'Névoa',texto:'Apagar toda a névoa desta cena?',sim:'Apagar'}).then(ok=>{if(ok){S.fg=[];draw();save()}})}cur=null;opts();draw();save()};")
    # excluir cena / arquivo da biblioteca
    b.rep("else if(a=='e_del'){if(ED.sc){if(S.scenes.length<2)return toast('Precisa existir ao menos uma cena.');if(!confirm('Excluir esta cena com seus tokens e névoa?'))return;S.scenes=S.scenes.filter(s=>s.id!=ED.id);if(S.cur==ED.id)loadScene(S.scenes[0].id);else save()}\nelse if(confirm('Excluir? Esta ação não pode ser desfeita.')){if(ED.isF){",
          "else if(a=='e_del'){if(ED.sc){if(S.scenes.length<2)return toast('Precisa existir ao menos uma cena.');const ED0=ED;pergunta({titulo:'Excluir cena',texto:'Excluir esta cena com seus tokens e névoa?',sim:'Excluir'}).then(ok=>{if(!ok)return;S.scenes=S.scenes.filter(s=>s.id!=ED0.id);if(S.cur==ED0.id)loadScene(S.scenes[0].id);else save();$('ed').classList.add('hid');draw();mgrid2()});return}\nelse{pergunta({titulo:'Excluir',texto:'Excluir? Esta ação não pode ser desfeita.',sim:'Excluir'}).then(ok=>{if(!ok)return;if(ED.isF){")
    b.rep("Object.keys(cf).forEach(k=>{if(cf[k]==ED.id)cf[k]=null});save()}else{del(ED.id);LIB.delete(ED.id)}}\n$('ed').classList.add('hid');draw();mgrid2()}}",
          "Object.keys(cf).forEach(k=>{if(cf[k]==ED.id)cf[k]=null});save()}else{del(ED.id);LIB.delete(ED.id)}$('ed').classList.add('hid');draw();mgrid2()});return}\n$('ed').classList.add('hid');draw();mgrid2()}}")
    # nota do caderno que não existe
    b.rep("else if(confirm('A nota \"'+name+'\" não existe. Criar?'))obCreate(name)}",
          "else pergunta({titulo:'Caderno',texto:'A nota \"'+name+'\" não existe. Criar?',sim:'Criar'}).then(ok=>{if(ok)obCreate(name)})}")
    # música
    b.rep("function mdelTrack(id){if(!confirm('Excluir esta faixa da biblioteca e de todas as playlists?'))return;",
          "async function mdelTrack(id){if(!await pergunta({titulo:'Música',texto:'Excluir esta faixa da biblioteca e de todas as playlists?',sim:'Excluir'}))return;")
    b.rep("else if(a=='dpl'&&p){if(confirm('Excluir a playlist \"'+p.n+'\"? As músicas continuam na biblioteca.')){S.pls=S.pls.filter(q=>q!=p);S.mp.pl=S.pls.length?S.pls[0].id:null;save();mpr()}}",
          "else if(a=='dpl'&&p){pergunta({titulo:'Playlist',texto:'Excluir a playlist \"'+p.n+'\"? As músicas continuam na biblioteca.',sim:'Excluir'}).then(ok=>{if(ok){S.pls=S.pls.filter(q=>q!=p);S.mp.pl=S.pls.length?S.pls[0].id:null;save();mpr()}})}")
