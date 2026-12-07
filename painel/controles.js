/* ---------- Toques e formulários ---------- */
(function () {
  const root = document.getElementById('painel'); if (!root) return;
  const NP = window.np;
  const hojeISO = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  root.querySelectorAll('input[type="date"]').forEach((i) => { if (!i.value) i.value = hojeISO(); });
  /* tema vira classe (t-medio / t-claro): o painel só aceita classe/estilo fora dos desenhos */
  const tema = (t) => { root.classList.remove('t-medio', 't-claro'); if (t === 'medio' || t === 'claro') root.classList.add('t-' + t); };
  try { const t = localStorage.getItem('np-tema'); if (t) { tema(t); root.querySelectorAll('.np-temas button').forEach((b) => b.classList.toggle('on', b.dataset.tema === t)); } } catch (e) { /* sem memória do navegador */ }

  const aba = (nome) => {
    ['painel', 'trabalho', 'clientes', 'vendas', 'custos'].forEach((n) => { const s = document.getElementById('aba-' + n); if (s) s.hidden = n !== nome; });
    root.querySelectorAll('.np-tab').forEach((b) => b.classList.toggle('on', b.dataset.aba === nome));
    dash.setLink(nome);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  window.npAbrirEtapa = (et) => { NP.etapa = et; aba('clientes'); dash.draw('cli-chips'); dash.draw('cli-tbody'); dash.draw('cli-n'); };
  if (/^#(trabalho|clientes|vendas|custos)$/.test(location.hash)) aba(location.hash.slice(1));

  const irMes = (y, m) => {
    const d0 = new Date(Date.UTC(y, m, 1)); NP.cal = { y: d0.getUTCFullYear(), m: d0.getUTCMonth() };
    const ini = new Date(d0.getTime() - 7 * 864e5), fim = new Date(Date.UTC(NP.cal.y, NP.cal.m + 1, 1) + 7 * 864e5);
    const f = (x) => x.toISOString().slice(0, 10) + 'T00:00:00';
    dash.setParams({ calIni: f(ini), calFim: f(fim) });
    ['cal-titulo', 'cal-mini', 'cal-big'].forEach((n) => dash.draw(n));
  };
  let uid = null;
  try { dash.refresh('config'); } catch (er) { /* sem problema */ }
  const ctx = async () => { const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) throw new Error('sem acesso'); if (!uid) uid = await user.id(); return db; };
  const aviso = (k, t, c) => { NP.msg[k] = { t, c }; dash.draw('msg-' + k); if (c === 'ok') setTimeout(() => { if (NP.msg[k] && NP.msg[k].t === t) { NP.msg[k] = null; dash.draw('msg-' + k); } }, 4000); };
  const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  root.addEventListener('click', async (e) => {
    const t = e.target;
    const tab = t.closest('.np-tab'); if (tab) { aba(tab.dataset.aba); return; }
    const dp = !t.closest('a') && t.closest('[data-dup]'); if (dp) { NP.dup = { linha: dp.dataset.dup, par: 0, acao: null }; NP.msg.dup = null; document.getElementById('mod-dup').hidden = false; dash.draw('dup'); dash.draw('msg-dup'); return; }
    if (t.closest('#fechar-dup, [data-dup-voltar]') || t.id === 'mod-dup') { document.getElementById('mod-dup').hidden = true; NP.dup = null; return; }
    const dpar = t.closest('[data-dup-par]'); if (dpar && NP.dup) { NP.dup.par = +dpar.dataset.dupPar; NP.dup.acao = null; dash.draw('dup'); return; }
    const dac = t.closest('[data-dup-acao]'); if (dac && NP.dup) { NP.dup.acao = dac.dataset.dupAcao || null; NP.msg.dup = null; dash.draw('dup'); dash.draw('msg-dup'); return; }
    if (t.closest('[data-dup-confirmar]') && NP.dup && NP.dup.acao) {
      const acao = NP.dup.acao; const p = window.npDupPlano(NP.dup); if (!p) { aviso('dup', 'Não achei mais essa linha no CRM. Toque em ↻ para atualizar.', 'err'); return; }
      /* copia e abre a planilha antes de qualquer espera, senão o navegador bloqueia */
      const cp = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(p.comando).then(() => true, () => false) : Promise.resolve(false);
      window.open('https://docs.google.com/spreadsheets/d/1JfnQ72PS3GCtI4cAQLPmcZ2P9dADTOvdYI1R_dPzPMY/edit', '_blank', 'noopener');
      let salvo = true;
      try { const db = await ctx(); await db.doc('data/users/' + uid + '/duplicidade/decisoes/' + window.npDupId(p.linha, p.empresa)).set({ linha: p.linha, empresa: p.empresa, acao, parLinha: p.parLinha || '', par: p.par || '', colarNaLinha: p.colarNaLinha, comando: p.comando, em: new Date().toISOString() }); } catch (er) { salvo = false; }
      const copiado = await cp;
      if (NP.dup && NP.dup.linha === p.linha) { NP.dup.acao = null; dash.draw('dup'); }
      aviso('dup', (copiado ? 'Comando copiado. ' : 'Não consegui copiar sozinho: selecione o texto acima e copie. ') + 'Cole na coluna “Comando para o Muse” da linha ' + p.colarNaLinha + '.' + (salvo ? '' : ' A decisão não ficou salva no painel.'), copiado && salvo ? 'ok' : 'err');
      return;
    }
    const ddz = t.closest('[data-dup-desfazer]'); if (ddz) {
      try { const db = await ctx(); await db.doc('data/users/' + uid + '/duplicidade/decisoes/' + ddz.dataset.dupDesfazer).delete(); aviso('dup', 'Decisão desfeita no painel. Se você já colou o comando na planilha, apague de lá também.', 'ok'); } catch (er) { aviso('dup', 'Não consegui desfazer. Tente de novo.', 'err'); }
      return;
    }
    const fc = !t.closest('a') && t.closest('[data-ficha]'); if (fc && fc.dataset.ficha) { NP.ficha = fc.dataset.ficha; document.getElementById('mod-ficha').hidden = false; dash.draw('ficha'); return; }
    if (t.closest('#fechar-ficha') || t.id === 'mod-ficha') { document.getElementById('mod-ficha').hidden = true; return; }
    const dep = t.closest('[data-dep], [data-ir-dep]'); if (dep) { const a = dep.dataset.dep || dep.dataset.irDep; NP.dep = a; NP.ot = null; root.querySelectorAll('.ot-dep[data-dep]').forEach((b) => b.classList.toggle('on', b.dataset.dep === a)); root.querySelectorAll('[data-fases]').forEach((s) => { s.hidden = s.dataset.fases !== a; }); root.querySelectorAll('.ot-tk').forEach((b) => b.classList.remove('on')); ['ot-titulo', 'ot-lista', 'ot-n'].forEach((n) => dash.draw(n)); return; }
    const irtk = t.closest('[data-ir-tk]'); if (irtk) { const b = root.querySelector('.ot-tk[data-tk="' + irtk.dataset.irTk + '"]'); if (b) { const s = b.closest('[data-fases]'); if (s && s.hidden) { const d = root.querySelector('.ot-dep[data-dep="' + s.dataset.fases + '"]'); if (d) d.click(); } b.click(); } return; }
    const otk = t.closest('.ot-tk[data-tk]'); if (otk) { NP.ot = NP.ot === otk.dataset.tk ? null : otk.dataset.tk; root.querySelectorAll('.ot-tk').forEach((b) => b.classList.toggle('on', b.dataset.tk === NP.ot)); dash.draw('ot-titulo'); dash.draw('ot-lista'); dash.draw('ot-n'); const pn = document.getElementById('ot-painel'); if (pn) pn.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
    const tm = t.closest('.np-temas button'); if (tm) { tema(tm.dataset.tema); root.querySelectorAll('.np-temas button').forEach((b) => b.classList.toggle('on', b === tm)); try { localStorage.setItem('np-tema', tm.dataset.tema); } catch (er) { /* ok */ } return; }
    const ms = t.closest('.np-mes'); if (ms) { dash.setParams({ mes: ms.dataset.mes }); dash.draw('meses-nav'); return; }
    const se = t.closest('[data-serie]'); if (se) { NP.serie = se.dataset.serie; root.querySelectorAll('[data-serie]').forEach((b) => b.classList.toggle('on', b === se)); dash.draw('ativ-chart'); dash.draw('ativ-tot'); return; }
    const cn = t.closest('.cn-b'); if (cn) { NP.canal = cn.dataset.canal || null; NP.origem = cn.dataset.origem || null; NP.etapa = null; aba('clientes'); ['cli-chips', 'cli-tbody', 'cli-n'].forEach((n) => dash.draw(n)); return; }
    if (t.closest('[data-limpa]')) { NP.canal = null; NP.origem = null; ['cli-chips', 'cli-tbody', 'cli-n'].forEach((n) => dash.draw(n)); return; }
    const cm = t.closest('[data-cmd]'); if (cm) { const r = (dash.data('crm').data || []).find((x) => x['Empresa'] === cm.dataset.cmd); NP.cmd = r ? { Empresa: r['Empresa'], canal: r['Canal de contato'] || '' } : { Empresa: cm.dataset.cmd, canal: '' }; NP.msg.cmd = null; const ta = document.getElementById('cmd-texto'); if (ta) ta.value = ''; ['cmd-empresa', 'cmd-atual', 'msg-cmd'].forEach((n) => dash.draw(n)); document.getElementById('mod-cmd').hidden = false; return; }
    const md = t.closest('[data-modelo]'); if (md) { const ta = document.getElementById('cmd-texto'); if (ta) { ta.value = md.dataset.modelo; ta.focus(); } return; }
    if (t.closest('#fechar-cmd') || t.id === 'mod-cmd') { document.getElementById('mod-cmd').hidden = true; return; }
    const af = t.closest('[data-af]'); if (af) { NP.af[af.dataset.af] = !NP.af[af.dataset.af]; af.classList.toggle('on', NP.af[af.dataset.af]); dash.draw('acoes-mini'); return; }
    const dia = t.closest('.cal-d[data-dia]'); if (dia) { NP.diaSel = dia.dataset.dia; const [yy, mm] = NP.diaSel.split('-').map(Number); if (yy !== NP.cal.y || mm - 1 !== NP.cal.m) irMes(yy, mm - 1); document.getElementById('mod-cal').hidden = false; ['cal-big', 'cal-mini', 'cal-dia', 'cal-dia-titulo'].forEach((n) => dash.draw(n)); return; }
    const nv = t.closest('#cal-ant, #cal-prox, #calx-ant, #calx-prox'); if (nv) { const k = /prox/.test(nv.id) ? 1 : -1; irMes(NP.cal.y, NP.cal.m + k); return; }
    if (t.closest('#fechar-cal') || t.id === 'mod-cal') { document.getElementById('mod-cal').hidden = true; return; }
    if (t.closest('#agendar-dia')) { const fa2 = document.getElementById('f-agendar'); if (fa2 && NP.diaSel) fa2.querySelector('[name="data"]').value = NP.diaSel; document.getElementById('mod-cal').hidden = true; document.getElementById('mod-agendar').hidden = false; return; }
    const tg = t.closest('.tg'); if (tg) { NP.tg[tg.dataset.tg] = !NP.tg[tg.dataset.tg]; tg.classList.toggle('on', NP.tg[tg.dataset.tg]); dash.draw('agenda'); return; }
    if (t.closest('#sem-ant')) { NP.semOff--; dash.draw('agenda'); return; }
    if (t.closest('#sem-prox')) { NP.semOff++; dash.draw('agenda'); return; }
    if (t.closest('#agendar')) { document.getElementById('mod-agendar').hidden = false; return; }
    if (t.closest('#fechar-agendar') || t.id === 'mod-agendar') { document.getElementById('mod-agendar').hidden = true; return; }
    const ir = t.closest('[data-ir]'); if (ir) { aba(ir.dataset.ir); return; }
    const fl = t.closest('.funil-l button'); if (fl) { window.npAbrirEtapa(fl.dataset.etapa); return; }
    const ch = t.closest('[data-chip]'); if (ch) { NP.etapa = ch.dataset.chip || null; dash.draw('cli-chips'); dash.draw('cli-tbody'); dash.draw('cli-n'); return; }
    const rc = t.closest('[data-recibo]'); if (rc) { const v = (dash.data('vendas').data || []).find((x) => x.id === rc.dataset.recibo); NP.recibo = v || null; dash.draw('recibo'); document.getElementById('mod-recibo').hidden = !v; return; }
    if (t.closest('#fechar-recibo') || t.id === 'mod-recibo') { document.getElementById('mod-recibo').hidden = true; return; }
    const ap = t.closest('[data-apagar]'); if (ap) {
      const [col, id] = ap.dataset.apagar.split('/'); const k = col === 'vendas' ? 'venda' : 'custo';
      if (ap.dataset.certeza !== '1') { ap.dataset.certeza = '1'; ap.classList.add('np-err'); setTimeout(() => { delete ap.dataset.certeza; ap.classList.remove('np-err'); }, 3000); aviso(k, 'Toque em Apagar de novo para confirmar.', 'err'); return; }
      try { const db = await ctx(); await db.doc('data/users/' + uid + '/' + col + '/itens/' + id).delete(); aviso(k, 'Apagado.', 'ok'); } catch (er) { aviso(k, 'Não consegui apagar. Tente de novo.', 'err'); }
      return;
    }
    if (t.closest('#abrir-templates')) { document.getElementById('menu-templates').hidden = false; return; }
    if (t.closest('#fechar-templates') || t.id === 'menu-templates') { document.getElementById('menu-templates').hidden = true; return; }
    /* editar / cadastrar empresa */
    const edb = t.closest('[data-editar], #cli-novo'); if (edb) {
      const c0 = dash.data('crm'); const rows = Array.isArray(c0.data) ? c0.data : [];
      const orig = edb.id === 'cli-novo' ? {} : (rows.find((x) => x['Empresa'] === edb.dataset.editar) || null); if (!orig) return;
      NP.edit = { novo: edb.id === 'cli-novo', orig }; NP.msg.edit = null;
      document.querySelectorAll('#f-edit [data-col]').forEach((x) => { const v = orig[x.dataset.col]; if (x.type === 'checkbox') x.checked = String(v).toUpperCase() === 'TRUE'; else x.value = v == null ? (x.dataset.col === 'Etapa' ? 'Novo lead' : '') : v; });
      document.getElementById('mod-ficha').hidden = true; document.getElementById('mod-edit').hidden = false; dash.draw('edit-titulo'); dash.draw('msg-edit'); return;
    }
    if (t.closest('#fechar-edit, #cancelar-edit') || t.id === 'mod-edit') { document.getElementById('mod-edit').hidden = true; return; }
    const ex1 = t.closest('[data-excluir-um]'); if (ex1) {
      const c0 = dash.data('crm'); const r = (Array.isArray(c0.data) ? c0.data : []).find((x) => x['Empresa'] === ex1.dataset.excluirUm); if (!r) return;
      Object.keys(NP.sel).forEach((k) => delete NP.sel[k]); NP.sel[window.npExcId(r).slice(1)] = true;
      document.getElementById('mod-ficha').hidden = true; selAtualiza(); const lx = document.getElementById('cli-lixeira'); if (lx) lx.click(); return;
    }
    /* exclusão de leads: lixeira, confirmação e desfazer */
    if (t.closest('#cli-lixeira')) {
      if (!window.npExcSel().length) return; NP.msg.exc = null; const direto = !!window.npExcUrl();
      root.querySelectorAll('#mod-exc .exc-direto').forEach((x) => { x.hidden = !direto; });
      root.querySelectorAll('#mod-exc .exc-cmdbloco').forEach((x) => { x.hidden = direto; });
      document.getElementById('mod-exc').hidden = false; ['exc-lista', 'exc-cmd', 'exc-onde', 'msg-exc'].forEach((n) => dash.draw(n)); return;
    }
    if (t.closest('#fechar-exc, #exc-cancelar, #exc-cancelar2') || t.id === 'mod-exc') { document.getElementById('mod-exc').hidden = true; return; }
    if (t.closest('#exc-sim')) {
      const lista = window.npExcSel(); const url = window.npExcUrl(); if (!lista.length || !url) return;
      /* abre a aba do Google antes de qualquer espera, senão o navegador bloqueia */
      window.open(url + '?acao=excluir&empresas=' + encodeURIComponent(JSON.stringify(lista.map((r) => r['Empresa']))), '_blank', 'noopener');
      const em = new Date().toISOString(); let salvo = true;
      try { const db = await ctx(); for (const r of lista) { const id = window.npExcId(r); await db.doc('data/users/' + uid + '/exclusao/itens/' + id).set({ id, empresa: r['Empresa'], linha: r['Linha da planilha'], modo: 'direto', em }); } } catch (er) { salvo = false; }
      lista.forEach((r) => { delete NP.sel[window.npExcId(r).slice(1)]; });
      document.getElementById('mod-exc').hidden = true;
      aviso('exc', lista.length + ' empresa(s) enviada(s) para exclusão. Confira o resultado na aba do Google que abriu.' + (salvo ? '' : ' (O pedido não ficou marcado no painel.)'), salvo ? 'ok' : 'err');
      selAtualiza(); setTimeout(() => dash.refresh('crm'), 8000); setTimeout(() => dash.refresh('crm'), 25000);
      return;
    }
    if (t.closest('#exc-ok')) {
      const lista = window.npExcSel(); if (!lista.length) return;
      const cmd = window.npExcComando(lista);
      const cp = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(cmd).then(() => true, () => false) : Promise.resolve(false);
      window.open('https://docs.google.com/spreadsheets/d/1JfnQ72PS3GCtI4cAQLPmcZ2P9dADTOvdYI1R_dPzPMY/edit', '_blank', 'noopener');
      let salvo = true; const em = new Date().toISOString();
      try { const db = await ctx(); for (const r of lista) { const id = window.npExcId(r); await db.doc('data/users/' + uid + '/exclusao/itens/' + id).set({ id, empresa: r['Empresa'], linha: r['Linha da planilha'], comando: cmd, em }); } } catch (er) { salvo = false; }
      const copiado = await cp;
      if (copiado && salvo) { lista.forEach((r) => { Object.keys(NP.sel).forEach((k) => { if (k === window.npExcId(r).slice(1)) delete NP.sel[k]; }); }); document.getElementById('mod-exc').hidden = true; }
      aviso('exc', (copiado ? 'Comando copiado. Cole na coluna “Comando para o Muse” da linha ' + lista[0]['Linha da planilha'] + ' (' + lista[0]['Empresa'] + ').' : 'Não consegui copiar sozinho: selecione o texto do comando e copie.') + (salvo ? '' : ' O pedido não ficou marcado no painel.'), copiado && salvo ? 'ok' : 'err');
      selAtualiza(); return;
    }
    const exd = t.closest('[data-exc-desfazer]'); if (exd) {
      try { const db = await ctx(); await db.doc('data/users/' + uid + '/exclusao/itens/' + exd.dataset.excDesfazer).delete(); aviso('exc', 'Pedido desfeito no painel. Se o comando já está na planilha, apague de lá também.', 'ok'); } catch (er) { aviso('exc', 'Não consegui desfazer. Tente de novo.', 'err'); }
      return;
    }
    if (t.closest('#atualizar')) { dash.refresh('crm'); dash.refresh('config'); return; }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') ['menu-templates', 'mod-recibo', 'mod-agendar', 'mod-cal', 'mod-ficha', 'mod-cmd', 'mod-dup', 'mod-exc', 'mod-edit'].forEach((id) => { const m = document.getElementById(id); if (m) m.hidden = true; }); });
  /* tabela de clientes: ordenar tocando no título da coluna, filtrar na linha de baixo */
  const cliRedesenha = () => ['cli-tbody', 'cli-n'].forEach((n) => dash.draw(n));
  const cliMarca = () => root.querySelectorAll('[data-ord]').forEach((b) => { b.classList.toggle('asc', NP.cliSort.k === b.dataset.ord && NP.cliSort.dir === 1); b.classList.toggle('desc', NP.cliSort.k === b.dataset.ord && NP.cliSort.dir === -1); });
  root.addEventListener('click', (e) => {
    const o = e.target.closest('[data-ord]'); if (o) { const k = o.dataset.ord; NP.cliSort = NP.cliSort.k === k ? (NP.cliSort.dir === 1 ? { k, dir: -1 } : { k: null, dir: 1 }) : { k, dir: 1 }; cliMarca(); cliRedesenha(); return; }
    if (e.target.closest('#cli-limpar')) { NP.cliF = {}; NP.cliSort = { k: null, dir: 1 }; root.querySelectorAll('[data-cf]').forEach((x) => { x.value = ''; }); cliMarca(); cliRedesenha(); }
  });
  /* caixinhas de seleção da lista de clientes */
  const selAtualiza = () => { const b = document.getElementById('cli-lixeira'); if (b) b.disabled = !window.npExcSel().length; ['cli-sel-n', 'cli-todos'].forEach((n) => dash.draw(n)); };
  window.npSelAtualiza = selAtualiza;
  root.addEventListener('change', (e) => {
    const ck = e.target.closest('input[data-sel]'); if (ck) { if (ck.checked) NP.sel[ck.dataset.sel] = true; else delete NP.sel[ck.dataset.sel]; selAtualiza(); return; }
    if (e.target.id === 'cli-todos') { const on = e.target.checked; root.querySelectorAll('input[data-sel]').forEach((x) => { x.checked = on; if (on) NP.sel[x.dataset.sel] = true; else delete NP.sel[x.dataset.sel]; }); selAtualiza(); }
  });
  root.querySelectorAll('[data-cf]').forEach((x) => x.addEventListener(x.tagName === 'SELECT' ? 'change' : 'input', () => { NP.cliF[x.dataset.cf] = x.value; cliRedesenha(); }));
  if (NP.cliSort) cliMarca();
  /* filtro e ordem da lista da Área de trabalho */
  const otRedesenha = () => { dash.draw('ot-lista'); dash.draw('ot-n'); };
  const otB = document.getElementById('ot-busca'); if (otB) otB.addEventListener('input', () => { NP.otBusca = otB.value; otRedesenha(); });
  const otC = document.getElementById('ot-canal'); if (otC) otC.addEventListener('change', () => { NP.otCanal = otC.value; otRedesenha(); });
  const otO = document.getElementById('ot-ordem'); if (otO) { otO.value = NP.otOrdem || 'prioridade'; otO.addEventListener('change', () => { NP.otOrdem = otO.value; otRedesenha(); }); }
  const busca = document.getElementById('busca'); if (busca) busca.addEventListener('input', () => { NP.busca = busca.value; dash.draw('cli-tbody'); dash.draw('cli-n'); });

  const fv = document.getElementById('f-venda');
  if (fv) fv.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = new FormData(fv);
    const row = { cliente: String(f.get('cliente') || '').trim(), produto: f.get('produto'), valorUnico: Number(f.get('valorUnico') || 0), mensalidade: Number(f.get('mensalidade') || 0), data: f.get('data'), status: f.get('status'), pagamento: f.get('pagamento'), link: String(f.get('link') || ''), obs: String(f.get('obs') || ''), criadoEm: new Date().toISOString() };
    if (!row.cliente || !(row.valorUnico + row.mensalidade)) { aviso('venda', 'Preencha o cliente e pelo menos um valor.', 'err'); return; }
    aviso('venda', 'Salvando…', '');
    try { const db = await ctx(); const id = novoId(); await db.doc('data/users/' + uid + '/vendas/itens/' + id).set(row); fv.reset(); fv.querySelector('[name="data"]').value = hojeISO(); aviso('venda', 'Venda salva. Toque em 🧾 Recibo na lista para enviar.', 'ok'); }
    catch (er) { aviso('venda', 'Não foi salvo. Confira a conexão e tente de novo.', 'err'); }
  });

  const fc = document.getElementById('f-custo');
  if (fc) fc.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = new FormData(fc); const foto = f.get('foto');
    const row = { descricao: String(f.get('descricao') || '').trim(), categoria: f.get('categoria'), valor: Number(f.get('valor') || 0), data: f.get('data'), link: String(f.get('link') || ''), foto: null, criadoEm: new Date().toISOString() };
    if (!row.descricao || !row.valor) { aviso('custo', 'Preencha a descrição e o valor.', 'err'); return; }
    aviso('custo', foto && foto.size ? 'Enviando a foto…' : 'Salvando…', '');
    try {
      const db = await ctx();
      if (foto && foto.size) { const assets = await claude.use('assets'); if (!assets) throw new Error('fotos indisponíveis'); const up = await assets.upload(foto); row.foto = up.id; }
      await db.doc('data/users/' + uid + '/custos/itens/' + novoId()).set(row); fc.reset(); fc.querySelector('[name="data"]').value = hojeISO(); aviso('custo', 'Custo salvo.', 'ok');
    } catch (er) { aviso('custo', 'Não foi salvo' + (String(er && er.message).indexOf('foto') >= 0 ? ': não consegui enviar a foto.' : '. Tente de novo.'), 'err'); }
  });

  /* salvar edição: só os campos mudados; com a ligação, grava direto; sem ela, vira comando para o ChatGPT */
  const fed = document.getElementById('f-edit');
  if (fed) fed.addEventListener('submit', async (e) => {
    e.preventDefault(); const E = NP.edit; if (!E) return;
    const campos = {};
    fed.querySelectorAll('[data-col]').forEach((x) => { const k = x.dataset.col; const novo = x.type === 'checkbox' ? (x.checked ? 'TRUE' : 'FALSE') : String(x.value || '').trim(); const antes = E.orig[k] == null ? (x.type === 'checkbox' ? 'FALSE' : '') : String(E.orig[k]).trim(); if (novo !== antes || (E.novo && novo && x.type !== 'checkbox')) campos[k] = novo; });
    const nome = E.novo ? (campos['Empresa'] || '') : E.orig['Empresa'];
    if (!nome) { aviso('edit', 'Preencha o nome da empresa.', 'err'); return; }
    if (!Object.keys(campos).length) { aviso('edit', 'Nada foi alterado.', 'err'); return; }
    if (E.novo) { const c0 = dash.data('crm'); if ((Array.isArray(c0.data) ? c0.data : []).some((x) => String(x['Empresa'] || '').trim().toLowerCase() === nome.toLowerCase())) { aviso('edit', 'Já existe uma empresa com esse nome no CRM.', 'err'); return; } }
    const url = window.npApiUrl();
    if (url) {
      const q = E.novo ? '?acao=novo&campos=' + encodeURIComponent(JSON.stringify(campos)) : '?acao=editar&empresa=' + encodeURIComponent(nome) + '&campos=' + encodeURIComponent(JSON.stringify(campos));
      window.open(url + q, '_blank', 'noopener');
      document.getElementById('mod-edit').hidden = true; aviso('exc', (E.novo ? 'Cadastro de ' : 'Alteração de ') + nome + ' enviada à planilha. Confira na aba do Google que abriu.', 'ok');
      setTimeout(() => dash.refresh('crm'), 6000); setTimeout(() => dash.refresh('crm'), 20000); return;
    }
    const linhas = Object.keys(campos).map((k) => '• ' + k + ': ' + (campos[k] === '' ? '(apagar o conteúdo)' : campos[k].replace(/\n/g, ' / ')));
    const cmd = E.novo ? 'PARA O CHATGPT · CADASTRAR — Edson pediu: inclua no CRM uma empresa nova, logo abaixo da última empresa (não no fim da planilha), com:\n' + linhas.join('\n') + '\nAntes, confira se ela já não existe pelo nome e pelo telefone.'
      : 'PARA O CHATGPT · EDITAR — Edson pediu: na linha da empresa “' + nome + '” (confira pelo nome), altere só estes campos:\n' + linhas.join('\n') + '\nNão mexa nos outros campos. Ao terminar, escreva em Resultado “Editado a pedido do Edson” com data e hora JST.';
    let copiado = false; try { await navigator.clipboard.writeText(cmd); copiado = true; } catch (er) { copiado = false; }
    window.open('https://docs.google.com/spreadsheets/d/1JfnQ72PS3GCtI4cAQLPmcZ2P9dADTOvdYI1R_dPzPMY/edit', '_blank', 'noopener');
    aviso('edit', (copiado ? 'Comando copiado. ' : 'Não consegui copiar. ') + 'A ligação direta ainda não está ativa: cole o comando na coluna “Comando para o Muse” de uma linha sem comando pendente (status Pendente).', copiado ? 'ok' : 'err');
  });

  const fcmd = document.getElementById('f-cmd');
  if (fcmd) fcmd.addEventListener('submit', async (e) => {
    e.preventDefault(); const ta = document.getElementById('cmd-texto'); const txt = (ta && ta.value || '').trim();
    if (!txt) { aviso('cmd', 'Escreva o que o Muse deve fazer.', 'err'); return; }
    try { await navigator.clipboard.writeText(txt); aviso('cmd', 'Copiado! Cole na coluna “Comando para o Muse” da linha de ' + (NP.cmd ? NP.cmd.Empresa : 'o cliente') + '.', 'ok'); }
    catch (er) { aviso('cmd', 'Não consegui copiar sozinho: selecione o texto e copie.', 'err'); }
    window.open('https://docs.google.com/spreadsheets/d/1JfnQ72PS3GCtI4cAQLPmcZ2P9dADTOvdYI1R_dPzPMY/edit', '_blank', 'noopener');
  });

  const fa = document.getElementById('f-agendar');
  if (fa) fa.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = new FormData(fa);
    const [y, m, d] = String(f.get('data')).split('-').map(Number); const [h, mi] = String(f.get('hora')).split(':').map(Number);
    const ini = new Date(Date.UTC(y, m - 1, d, h, mi)); const fim = new Date(ini.getTime() + Number(f.get('dur')) * 60000);
    const iso = (x) => x.toISOString().slice(0, 19);
    const cli = String(f.get('cliente') || '').trim();
    const titulo = 'Reunião Nuvio · ' + cli, desc = 'Apresentação Nuvio para ' + cli + '. Lembrete: preencher Reunião (JST) no CRM.';
    aviso('agendar', 'Criando na sua Google Agenda…', '');
    try {
      const mcp = await claude.use('mcp'); if (!mcp) throw new Error('sem conector');
      const args = { summary: titulo, description: desc, startTime: iso(ini), endTime: iso(fim), timeZone: 'Asia/Tokyo', addGoogleMeetUrl: !!f.get('meet') };
      if (typeof mcp.callTool === 'function') await mcp.callTool('Google Calendar', 'create_event', args);
      else { const s = await mcp.server('Google Calendar'); await s.create_event(args); }
      aviso('agendar', 'Reunião criada na sua Google Agenda.', 'ok');
      dash.refresh('gcal'); setTimeout(() => { document.getElementById('mod-agendar').hidden = true; }, 1200);
    } catch (er) {
      const fmt = (x) => x.toISOString().slice(0, 19).replace(/[-:]/g, '');
      window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(titulo) + '&dates=' + fmt(ini) + '/' + fmt(fim) + '&ctz=Asia/Tokyo&details=' + encodeURIComponent(desc), '_blank', 'noopener');
      aviso('agendar', 'Abri o Google Agenda numa aba nova para você confirmar.', 'ok');
    }
  });

  /* lê o CRM e a agenda de novo a cada 5 minutos enquanto a página está aberta e visível */
  setInterval(() => { if (!document.hidden) { dash.refresh('crm'); dash.refresh('gcal'); } }, 5 * 60 * 1000);
})();

