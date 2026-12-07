/* ---------- Motor do painel fora do Claude ----------
   Faz o papel do "dash" do Claude: lê o CRM, a configuração, a agenda e os dados do painel pelo
   Apps Script (com a senha guardada neste aparelho, a mesma do Jarvis) e redesenha a tela. */
(function () {
  'use strict';
  const URL_PADRAO = 'https://script.google.com/macros/s/AKfycbx6qq2mEsncEztM9m5QuUtATIsPrASdAJkGgYsyWbHuL-y3d0ihHEYZblDf6JNlgwjzow/exec';
  const mem = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ok */ } } };
  const api = () => mem.get('jarvis-url', URL_PADRAO);
  const senha = () => mem.get('jarvis-senha', '');
  window.npSenhaOk = () => !!senha();

  const chamar = async (acao, extra) => {
    if (!senha()) throw new Error('sem_senha');
    const q = new URLSearchParams(Object.assign({ acao, token: senha(), formato: 'json' }, extra || {}));
    const r = await fetch(api() + '?' + q.toString());
    const j = await r.json();
    if (!j || j.ok === false) throw new Error((j && j.erro) || 'falhou');
    return j;
  };
  const enviar = async (acao, corpo) => {
    if (!senha()) throw new Error('sem_senha');
    const r = await fetch(api() + '?acao=' + encodeURIComponent(acao) + '&token=' + encodeURIComponent(senha()), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo) });
    const j = await r.json(); if (!j || j.ok === false) throw new Error((j && j.erro) || 'falhou'); return j;
  };
  window.npChamar = chamar;

  let colunasCRM = [];
  const STORE = { vendas: 'vendas', custos: 'custos', dupDecisoes: 'duplicidade', exclusoes: 'exclusao' };
  const FONTES = {
    crm: async () => { const j = await chamar('dados'); colunasCRM = j.colunas || colunasCRM; return (j.linhas || []).map((r) => { const o = {}; colunasCRM.forEach((k) => { o[k] = r[k] == null || r[k] === '' ? null : r[k]; }); o['Linha da planilha'] = r['Linha da planilha'] || null; return o; }); },
    config: async () => (await chamar('config')).linhas || [],
    gcal: async () => { const p = params; if (!p.calIni || !p.calFim) return []; return (await chamar('agenda', { ini: p.calIni, fim: p.calFim })).eventos || []; }
  };
  Object.keys(STORE).forEach((id) => { FONTES[id] = async () => (await chamar('storelist', { col: STORE[id] })).linhas || []; });

  const src = {}; const calcs = {}; const draws = {}; const ordemDraws = []; const onDatas = [];
  let versao = 0; const memo = {};
  let params = {};
  try { params = JSON.parse(mem.get('painel-params', '{}')) || {}; } catch (e) { params = {}; }

  const carregar = async (id) => {
    const s = src[id] || (src[id] = { status: 'loading', data: id in STORE || id === 'crm' || id === 'config' || id === 'gcal' ? [] : null, message: '' });
    if (s.carregando) return; s.carregando = true;
    if (s.status === 'ok') s.refreshing = true; else s.status = 'loading';
    try { s.data = await FONTES[id](); s.status = 'ok'; s.message = ''; s.at = Date.now(); }
    catch (e) { const m = String(e.message || e); s.status = m === 'sem_senha' ? 'connect' : 'error'; s.message = m; if (m === 'sem_senha' || /senha/.test(m)) pedirSenha(m); }
    s.carregando = false; s.refreshing = false; versao++; agendar();
  };

  const calcular = (id) => {
    const c = calcs[id];
    const ins = c.inputs.map((i) => dash.data(i));
    if (ins.some((x) => x.status === 'error')) return { status: 'error', data: null, message: 'uma fonte falhou' };
    if (ins.some((x) => x.status === 'connect')) return { status: 'connect', data: null };
    if (ins.some((x) => x.status !== 'ok')) return { status: 'loading', data: null };
    if (memo._v !== versao) { Object.keys(memo).forEach((x) => { delete memo[x]; }); memo._v = versao; }
    const k = id + '@' + versao;
    if (!(k in memo)) { try { memo[k] = { status: 'ok', data: c.fn.apply(null, ins.map((x) => x.data)) }; } catch (e) { console.error('calc ' + id, e); memo[k] = { status: 'error', data: null, message: String(e.message || e) }; } }
    return memo[k];
  };

  const dash = {
    data(id) {
      if (calcs[id]) return calcular(id);
      if (!FONTES[id]) return { status: 'missing', data: null };
      if (!src[id]) carregar(id);
      const s = src[id]; return { status: s.status, data: s.status === 'ok' ? s.data : (Array.isArray(s.data) ? [] : null), message: s.message, refreshing: !!s.refreshing, truncated: false, columns: id === 'crm' ? colunasCRM.concat(['Linha da planilha']) : undefined };
    },
    onData(fn) { onDatas.push(fn); },
    calc(id, def) { calcs[id] = { inputs: def.inputs || [], fn: def.fn }; },
    loader() { /* as fontes já chegam prontas do Apps Script */ },
    draw(nome, fn) {
      if (fn) { if (!draws[nome]) ordemDraws.push(nome); draws[nome] = typeof fn === 'function' ? fn : (fn.update || fn.mount); return; }
      desenhar(nome);
    },
    refresh(id) { if (FONTES[id]) carregar(id); },
    params() { return Object.assign({}, params); },
    setParams(o) {
      const antes = params.calIni + '|' + params.calFim;
      Object.keys(o || {}).forEach((k) => { if (o[k] == null) delete params[k]; else params[k] = o[k]; });
      mem.set('painel-params', JSON.stringify(params)); versao++;
      if (antes !== params.calIni + '|' + params.calFim && src.gcal) carregar('gcal');
      agendar();
    },
    resetParams() { params = {}; mem.set('painel-params', '{}'); versao++; agendar(); },
    setLink(nome) { try { history.replaceState(null, '', '#' + nome); } catch (e) { /* ok */ } },
    colors: ['#22d3ee', '#5b8cff', '#a78bfa', '#fbbf24', '#34d399', '#f87171', '#f472b6', '#94a3b8']
  };
  window.dash = dash;

  const escondido = (el) => !!el.closest('[hidden]');
  function desenhar(nome) {
    const fn = draws[nome]; if (!fn) return;
    document.querySelectorAll('[data-draw="' + nome + '"]').forEach((el) => { if (escondido(el) && !el.matches('[data-draw="api-estado"]')) return; try { fn(el); } catch (e) { console.error('desenho ' + nome, e); } });
  }
  let pedido = false;
  function agendar() { if (pedido) return; pedido = true; requestAnimationFrame(() => { pedido = false; onDatas.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); ordemDraws.forEach(desenhar); }); }
  window.npRedesenhar = agendar;

  /* recursos que o painel pedia ao Claude */
  const uid = 'edson';
  const colDoCaminho = (p) => { const s = String(p).split('/'); const i = s.indexOf(uid); const col = s[i + 1]; return { col: col === 'duplicidade' ? 'duplicidade' : col, id: s[s.length - 1] }; };
  const fonteDaCol = (col) => Object.keys(STORE).find((k) => STORE[k] === col);
  const db = {
    doc(path) {
      const { col, id } = colDoCaminho(path);
      return {
        async set(dados) { await chamar('storeset', { col, id, dados: JSON.stringify(dados) }); const f = fonteDaCol(col); if (f) carregar(f); },
        async update(dados) { return this.set(dados); },
        async delete() { await chamar('storedel', { col, id }); const f = fonteDaCol(col); if (f) carregar(f); }
      };
    }
  };
  const user = { id: async () => uid, me: async () => ({ id: uid, name: 'Edson' }), isOwner: () => true, canEdit: () => true, can: () => true };
  const assets = {
    async upload(file) {
      const b64 = await new Promise((ok, erro) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1] || ''); fr.onerror = erro; fr.readAsDataURL(file); });
      const j = await enviar('foto', { nome: file.name || 'recibo.jpg', tipo: file.type || 'image/jpeg', base64: b64 });
      return { id: j.id, url: j.url };
    }
  };
  const mcp = {
    async callTool(server, tool, a) {
      if (tool !== 'create_event') throw new Error('sem conector');
      return chamar('criarevento', { titulo: a.summary || '', descricao: a.description || '', inicio: a.startTime, fim: a.endTime });
    }
  };
  window.claude = { use: async (n) => ({ db, user, assets, mcp })[n] || null };
  window.npFotoUrl = (id) => 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view';
  window.npFotoImg = (id) => 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w200';

  /* senha: a mesma do Jarvis, guardada só neste aparelho */
  function pedirSenha(motivo) {
    const m = document.getElementById('mod-senha'); if (!m) return;
    const t = document.getElementById('senha-motivo'); if (t) t.textContent = motivo === 'sem_senha' ? 'Digite a senha do Jarvis para o painel ler o CRM.' : 'A senha não foi aceita pelo Apps Script. Confira e tente de novo.';
    m.hidden = false;
  }
  window.npSalvarSenha = (s, url) => { mem.set('jarvis-senha', String(s || '').trim()); if (url) mem.set('jarvis-url', url); Object.keys(src).forEach((id) => carregar(id)); };

  /* redesenha quando uma parte escondida aparece e quando a janela muda de tamanho */
  dash._iniciar = () => {
    const raiz = document.getElementById('painel') || document.body;
    new MutationObserver(() => agendar()).observe(raiz, { attributes: true, attributeFilter: ['hidden'], subtree: true });
    let tr = null; window.addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(agendar, 150); });
    if (!senha()) pedirSenha('sem_senha');
    agendar();
  };
})();
