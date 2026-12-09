/* Ações do token em campanhas Search For Light. */
(function () {
  const regras = window.SIS.sfl;
  const regrasNumero = window.SIS.n0;
  function ficha(token) {
    const p = token && PERS.get(token.pj);
    if (!p?.dados || !(GER || p.user_id === ME.id)) return null;
    const f = structuredClone(p.dados);
    regras.aplicar(f);
    return f;
  }
  function iniciativa(token) {
    const f = ficha(token);
    return regras.teste(f ? regras.atr(f, 'ref') : Number(token.ini) || 0,
      f?.sfl.classe === 'batedor' ? 1 : 0, 0).total;
  }
  function painel(token) {
    if (SISM !== 'sfl') return '';
    const f = ficha(token);
    if (!f) return '';
    const opcoes = f.skills.map(k => '<option>'+esc(k.n)+'</option>').join('');
    const armas = [regras.PUNHOS(f), ...f.inv.items.filter(it => it.tipo === 'arma' && !it.quebrada && regras.qtdDe(it)>0)];
    return '<section data-sfl-token><h5>Search For Light</h5><p>'+f.stats.map(s => esc(s.n)+' '+regrasNumero(s.cur)+'/'+regrasNumero(s.max)).join(' · ')+'</p>'+
      '<select aria-label="Perícia">'+opcoes+'</select><button data-sfl-acao="pericia">Rolar perícia</button>'+
      armas.map((it,i)=>'<button data-sfl-acao="ataque" data-arma="'+i+'">Atacar · '+esc(it.n)+'</button>').join('')+
      (GER ? '<button data-sfl-acao="descontrole">Descontrole</button>' : '')+
      '<a href="ficha.html?id='+encodeURIComponent(token.pj)+'" target="_blank" rel="noopener">Abrir ficha completa</a></section>';
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sfl-acao]');
    if (!b || SISM !== 'sfl') return;
    const f = ficha(sel);
    if (!f) return;
    const d = regras.derivar(f), nome = esc(sel.n);
    let r, titulo;
    if (b.dataset.sflAcao === 'descontrole') {
      if (!GER) return;
      const faces = regras.dadoDescontrole(d.inf);
      if (!faces) return toast(d.inf===10?'Transformação: intervenção antes de Vontade DT 15.':'A faixa atual dispensa descontrole.');
      const dado = 1 + Math.floor(Math.random()*faces);
      return logm(nome+' · descontrole d'+faces+' = '+dado+(dado===faces?' · perde a rodada':' · mantém o controle'));
    }
    if (b.dataset.sflAcao === 'pericia') {
      const k = f.skills.find(k => k.n === b.closest('section').querySelector('select').value);
      if (!k) return;
      r = regras.teste(regras.atr(f,k.a),regras.desvAuto(f,d,k.n).length?-1:0,regras.treinoDe(f,k.n));
      titulo = esc(k.n);
    } else {
      const armas = [regras.PUNHOS(f), ...f.inv.items.filter(it=>it.tipo==='arma'&&!it.quebrada&&regras.qtdDe(it)>0)];
      const it = armas[Number(b.dataset.arma)];
      if (!it) return;
      const at = regras.ataque(f,it,false);
      const penal = !at.melee && f.stats.find(s=>s.id==='medo').cur>=3;
      r = regras.teste(at.dados,penal?-1:0,at.bonus);
      titulo = esc(it.n)+(at.crit && r.d>=at.crit.m?' · crítico se acertar':'');
    }
    logm(nome+' · '+titulo+' ['+r.r.join(', ')+'] → '+r.d+' · total <b>'+r.total+'</b>');
  });
  window.MesaSFL = {painel,iniciativa};
})();
