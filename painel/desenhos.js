/* ---------- Ajudantes ---------- */
window.np = window.np || { serie: 'contatos', semOff: 0, tg: { reuniao: true, retorno: true, previa: false }, af: { urgente: true, resposta: true, previa: true }, etapa: null, busca: '', recibo: null, msg: {}, diaSel: null, cal: (() => { const d = new Date(Date.now() + 9 * 3600e3); return { y: d.getUTCFullYear(), m: d.getUTCMonth() }; })() };
const NP = window.np;
/* garante os campos novos mesmo se a página já estava aberta com a versão anterior */
if (!NP.af) NP.af = { urgente: true, resposta: true, previa: true };
if (!NP.cal) { const d0 = new Date(Date.now() + 9 * 3600e3); NP.cal = { y: d0.getUTCFullYear(), m: d0.getUTCMonth() }; }
if (NP.diaSel === undefined) NP.diaSel = null;
if (!NP.msg) NP.msg = {};
if (NP.canal === undefined) { NP.canal = null; NP.origem = null; NP.cmd = null; }
const yen = (n) => '¥' + Math.round(n || 0).toLocaleString('ja-JP');
const yenK = (n) => { n = Math.round(n || 0); return Math.abs(n) >= 10000 ? '¥' + (n / 1000).toFixed(n % 1000 ? 1 : 0) + 'k' : yen(n); };
const fone = (v) => { let d = String(v || '').replace(/\D/g, ''); if (!d) return null; if (d.indexOf('81') === 0) d = d.slice(2); else if (d[0] === '0') d = d.slice(1); return d; };
const celular = (v) => /^(70|80|90)/.test(fone(v) || '');
const enc = (s) => String(s).replace(/%/g, '%25').replace(/&/g, '%26').replace(/=/g, '%3D');
const calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (t) => 1 - Math.pow(1 - t, 3);
/* conta de um número ao outro quando o valor muda */
function conta(el, to, fmt) {
  fmt = fmt || ((x) => Math.round(x).toLocaleString('ja-JP'));
  const from = el.dataset.v !== undefined ? +el.dataset.v : 0;
  el.dataset.v = to;
  if (calmo || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), dur = 900;
  const passo = (now) => { const k = Math.min(1, (now - t0) / dur); el.textContent = fmt(from + (to - from) * ease(k)); if (k < 1 && +el.dataset.v === to) requestAnimationFrame(passo); };
  requestAnimationFrame(passo);
}
/* anima só quando os dados mudam, não a cada redimensionamento */
function mudou(el, data) { const h = JSON.stringify(data); const m = el.dataset.h !== h; el.dataset.h = h; return m && !calmo; }
const ok = (id) => { const d = dash.data(id); return d.status === 'ok' && d.data != null ? d.data : null; };
const falhou = (el, id, txt) => { const d = dash.data(id); if (d.status === 'error') { el.replaceChildren(); const p = document.createElement('p'); p.className = 'np-err'; p.textContent = txt || 'Não carregou.'; el.append(p); return true; } return false; };
const kpi = (f) => { const k = ok('kpis'); return k && k[0] ? k[0][f] : null; };
const cx = (f) => { const k = ok('caixa'); return k && k[0] ? k[0][f] : null; };
function numDraw(name, get, fmt) {
  dash.draw(name, (el) => { const v = get(); if (v == null) { el.textContent = '—'; delete el.dataset.v; return; } conta(el, v, fmt); });
}
const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

/* ---------- Topo ---------- */
dash.draw('meses-nav', (el) => {
  el.replaceChildren();
  const d = new Date(Date.now() + 9 * 3600e3); const sel = dash.params().mes || (d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'));
  const nomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  for (let i = 2; i >= 0; i--) {
    const dt = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1)); const k = dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0');
    const b = mk('button', 'np-mes' + (k === sel ? ' on' : ''), nomes[dt.getUTCMonth()] + ' ' + String(dt.getUTCFullYear()).slice(2)); b.type = 'button'; b.dataset.mes = k; el.append(b);
  }
});
dash.draw('frase', (el) => {
  const c = dash.data('crm');
  if (c.status === 'error') { el.textContent = 'Não consegui ler o CRM agora. Toque em ↻ para tentar de novo.'; return; }
  const n = kpi('acoesHoje'), l = kpi('leads');
  if (l == null) { el.textContent = 'Lendo o CRM…'; return; }
  el.textContent = (n ? (n === 1 ? '1 ação pede atenção hoje' : n + ' ações pedem atenção hoje') : 'Nada urgente hoje') + ' · ' + l + ' leads na base' + (kpi('fechados') ? ' · ' + kpi('fechados') + (kpi('fechados') === 1 ? ' contrato fechado' : ' contratos fechados') : '') + ' · ' + (kpi('avanco') || 0) + '% já passaram do primeiro contato.';
});

/* ---------- Pipeline (cartão escuro) ---------- */
numDraw('p-leads', () => kpi('leads'));
numDraw('p-previas', () => kpi('previas'));
numDraw('p-semana', () => kpi('contatosSemana'), (x) => '+' + Math.round(x));
numDraw('p-receita', () => cx('entradas'), yen);
dash.draw('p-ring', (el) => {
  const v = kpi('avanco');
  if (!el.firstChild) { el.innerHTML = '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="3.5"/><circle class="arc" cx="18" cy="18" r="15.5" fill="none" stroke="#22d3ee" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="0 100" pathLength="100" style="transition:stroke-dasharray 1s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 0 4px #22d3ee)"/></svg><span>—</span>'; }
  const arc = el.querySelector('.arc'), sp = el.querySelector('span');
  /* marca no número, não no anel inteiro: evita o contorno em volta do gráfico */
  sp.dataset.source = 'kpis'; sp.dataset.field = 'avanco'; sp.dataset.row = '0';
  if (v == null) { sp.textContent = '—'; return; }
  requestAnimationFrame(() => { arc.setAttribute('stroke-dasharray', v + ' 100'); });
  conta(sp, v, (x) => Math.round(x) + '%');
});
dash.draw('p-curva', (el) => {
  const s = ok('semanas'); el.replaceChildren(); if (!s) return;
  const W = Math.max(200, el.clientWidth), H = 74;
  const x = d3.scalePoint().domain(s.map((r) => r.semana)).range([6, W - 6]);
  const y = d3.scaleLinear().domain([0, Math.max(2, d3.max(s, (r) => r.contatos))]).range([H - 6, 8]);
  const svg = d3.select(el).append('svg').attr('viewBox', [0, 0, W, H]).attr('role', 'img').attr('aria-label', 'Contatos por semana');
  const gr = svg.append('defs').append('linearGradient').attr('id', 'pc-g').attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1);
  gr.append('stop').attr('offset', 0).attr('stop-color', '#22d3ee').attr('stop-opacity', .35); gr.append('stop').attr('offset', 1).attr('stop-color', '#22d3ee').attr('stop-opacity', 0);
  const area = d3.area().x((r) => x(r.semana)).y0(H).y1((r) => y(r.contatos)).curve(d3.curveMonotoneX);
  const line = d3.line().x((r) => x(r.semana)).y((r) => y(r.contatos)).curve(d3.curveMonotoneX);
  svg.append('path').attr('d', area(s)).style('fill', 'url(#pc-g)');
  const p = svg.append('path').attr('d', line(s)).style('fill', 'none').style('stroke', '#7fe7ff').style('stroke-width', 2).style('filter', 'drop-shadow(0 0 4px #22d3ee)');
  if (mudou(el, s)) { const L = p.node().getTotalLength(); p.attr('stroke-dasharray', L + ' ' + L).attr('stroke-dashoffset', L).transition().duration(1200).ease(d3.easeCubicOut).attr('stroke-dashoffset', 0); }
  s.slice(-3).forEach((r) => { svg.append('line').attr('x1', x(r.semana)).attr('x2', x(r.semana)).attr('y1', y(r.contatos)).attr('y2', H).style('stroke', 'rgba(255,255,255,.35)'); svg.append('circle').attr('cx', x(r.semana)).attr('cy', y(r.contatos)).attr('r', 4).style('fill', '#cfe9ff').style('stroke', '#22d3ee').style('stroke-width', 2); });
});

/* ---------- Atividade (barras) ---------- */
dash.draw('ativ-tot', (el) => { const s = ok('semanas'); if (!s) { el.textContent = '—'; return; } conta(el, d3.sum(s, (r) => r[NP.serie]), (x) => Math.round(x) + ' em 10 sem.'); });
dash.draw('ativ-chart', (el) => {
  if (falhou(el, 'semanas', 'O gráfico de atividade não carregou.')) return;
  const s = ok('semanas'); el.replaceChildren(); if (!s) return;
  const k = NP.serie;
  const W = Math.max(280, el.clientWidth), H = 180, m = { t: 22, r: 4, b: 26, l: 26 };
  const x = d3.scaleBand().domain(s.map((r) => r.semana)).range([m.l, W - m.r]).padding(0.32);
  const y = d3.scaleLinear().domain([0, Math.max(3, d3.max(s, (r) => r[k]))]).nice().range([H - m.b, m.t]);
  const svg = d3.select(el).append('svg').attr('viewBox', [0, 0, W, H]).attr('role', 'img').attr('aria-label', 'Atividade por semana: ' + k);
  svg.append('g').attr('transform', 'translate(' + m.l + ',0)').call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.l - m.r)).tickFormat(d3.format('d'))).call((g) => { g.select('.domain').remove(); g.selectAll('line').style('stroke', 'rgba(140,180,255,.12)'); });
  const xa = svg.append('g').attr('transform', 'translate(0,' + (H - m.b + 6) + ')');
  s.forEach((r, i) => { const on = i >= s.length - 3; xa.append('rect').attr('x', x(r.semana) - 4).attr('y', 0).attr('width', x.bandwidth() + 8).attr('height', 16).attr('rx', 4).style('fill', on ? '#4b78c8' : 'rgba(140,180,255,.12)'); xa.append('text').attr('x', x(r.semana) + x.bandwidth() / 2).attr('y', 11.5).attr('text-anchor', 'middle').style('font-size', '9.5px').style('fill', on ? '#fff' : null).text(r.semana); });
  const tip = mk('div', 'np-tip'); tip.hidden = true; el.append(tip);
  const anim = mudou(el, { s, k });
  const bars = svg.append('g').selectAll('rect').data(s).join('rect').attr('x', (r) => x(r.semana)).attr('width', x.bandwidth()).attr('rx', 5)
    .style('fill', (r, i) => i >= s.length - 3 ? 'url(#ab-g)' : '#3a4a72')
    .attr('y', (r) => anim ? y(0) : y(r[k])).attr('height', (r) => anim ? 0 : y(0) - y(r[k]))
    .on('pointerenter pointermove', (ev, r) => { tip.hidden = false; tip.textContent = 'Semana de ' + r.semana + ': ' + r[k]; const b = el.getBoundingClientRect(); tip.style.left = Math.min(ev.clientX - b.left + 10, b.width - 150) + 'px'; tip.style.top = (ev.clientY - b.top - 34) + 'px'; })
    .on('pointerleave', () => { tip.hidden = true; });
  const gr = svg.append('defs').append('linearGradient').attr('id', 'ab-g').attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1);
  gr.append('stop').attr('offset', 0).attr('stop-color', '#5ff0ff'); gr.append('stop').attr('offset', 1).attr('stop-color', '#1aa3c4');
  if (anim) bars.transition().duration(900).delay((r, i) => i * 45).ease(d3.easeCubicOut).attr('y', (r) => y(r[k])).attr('height', (r) => y(0) - y(r[k]));
  s.slice(-3).forEach((r) => { if (r[k]) svg.append('text').attr('x', x(r.semana) + x.bandwidth() / 2).attr('y', y(r[k]) - 6).attr('text-anchor', 'middle').style('font-weight', '700').style('font-size', '11px').style('fill', 'currentColor').text(r[k]); });
});

/* ---------- Abordagem (radar) ---------- */
dash.draw('radar', (el) => {
  if (falhou(el, 'radar')) return;
  const r = ok('radar'); el.replaceChildren(); if (!r) return;
  const W = Math.max(200, el.clientWidth), H = 180, R = Math.min(W, H) / 2 - 26, cx0 = W / 2, cy0 = H / 2 + 4;
  const max = Math.max(5, d3.max(r, (d) => d.pct) * 1.25);
  const ang = (i) => -Math.PI / 2 + i * 2 * Math.PI / r.length;
  const pt = (i, v) => [cx0 + Math.cos(ang(i)) * R * v, cy0 + Math.sin(ang(i)) * R * v];
  const svg = d3.select(el).append('svg').attr('viewBox', [0, 0, W, H]).attr('role', 'img').attr('aria-label', 'Passos da abordagem em porcentagem dos leads');
  [0.25, 0.5, 0.75, 1].forEach((f) => svg.append('polygon').attr('points', r.map((d, i) => pt(i, f).join(',')).join(' ')).style('fill', 'none').style('stroke', 'rgba(140,180,255,.25)'));
  r.forEach((d, i) => { const [a, b] = pt(i, 1); svg.append('line').attr('x1', cx0).attr('y1', cy0).attr('x2', a).attr('y2', b).style('stroke', 'rgba(140,180,255,.2)'); const [tx, ty] = pt(i, 1.18); svg.append('text').attr('x', tx).attr('y', ty + 3).attr('text-anchor', Math.abs(tx - cx0) < 5 ? 'middle' : (tx > cx0 ? 'start' : 'end')).style('font-size', '10px').text(d.passo); });
  const zero = r.map((d, i) => pt(i, 0).join(',')).join(' '), cheio = r.map((d, i) => pt(i, d.pct / max).join(',')).join(' ');
  const poly = svg.append('polygon').attr('points', mudou(el, r) ? zero : cheio).style('fill', 'rgba(34,211,238,.3)').style('stroke', '#22d3ee').style('stroke-width', 2).style('filter', 'drop-shadow(0 0 6px rgba(34,211,238,.6))');
  poly.transition().duration(1000).ease(d3.easeBackOut.overshoot(1.2)).attr('points', cheio);
  const tip = mk('div', 'np-tip'); tip.hidden = true; el.append(tip);
  r.forEach((d, i) => { const [a, b] = pt(i, d.pct / max); svg.append('circle').attr('cx', a).attr('cy', b).attr('r', 4).style('fill', '#22d3ee').on('pointerenter', () => { tip.hidden = false; tip.textContent = d.passo + ': ' + d.leads + ' leads (' + d.pct + '%)'; tip.style.left = Math.min(a + 8, W - 160) + 'px'; tip.style.top = (b - 30) + 'px'; }).on('pointerleave', () => { tip.hidden = true; }); });
});

/* ---------- Clientes (metas) ---------- */
numDraw('c-acoes', () => kpi('acoesHoje'));
numDraw('c-pc', () => kpi('avanco'), (x) => Math.round(x) + '%');
dash.draw('c-bar', (el) => { const v = kpi('avanco'); requestAnimationFrame(() => { el.style.width = (v || 0) + '%'; }); });
dash.draw('c-lista', (el) => {
  if (falhou(el, 'quentes')) return;
  const q = ok('quentes'); el.replaceChildren(); if (!q) { el.textContent = '—'; return; }
  if (!q.length) { el.append(mk('p', 'np-vazio', 'Ninguém avançou além do primeiro contato ainda.')); return; }
  const ic = ['★', '◆', '●', '▲', '■'];
  q.forEach((r, i) => {
    const it = mk('div', 'cli-it'); const a = mk('span', 'ico', ic[i % ic.length]);
    const nm = mk('span', 'nm', r.Empresa); const pc = mk('span', 'pc'); pc.dataset.source = 'quentes'; pc.dataset.field = 'progresso'; pc.dataset.where = 'Empresa=' + enc(r.Empresa);
    const ln = mk('span', 'ln'); const bar = mk('i'); ln.append(bar);
    it.append(a, nm, pc, ln);
    const f = fone(r.telefone);
    if (f && celular(r.telefone)) { const w = mk('a', null, 'WhatsApp · ' + (r.etapa || '')); w.href = 'https://wa.me/81' + f; w.target = '_blank'; w.rel = 'noopener'; w.style.gridColumn = '2/4'; it.append(w); }
    else { const s = mk('small', null, r.etapa || ''); s.style.cssText = 'grid-column:2/4;color:var(--mut);font-size:11px'; it.append(s); }
    el.append(it); conta(pc, r.progresso, (x) => Math.round(x) + '%');
    requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = r.progresso + '%'; }));
  });
});

/* ---------- Caixa do mês ---------- */
dash.draw('caixa-donut', (el) => {
  if (falhou(el, 'caixa')) return;
  const c = ok('caixa'); el.replaceChildren(); if (!c || !c[0]) return;
  const v = c[0]; const parts = [['Vendas únicas', v.unicas, '#22d3ee'], ['Mensalidades', v.mensalidades, '#5b8cff'], ['Custos fixos', v.fixos, '#2c3d63'], ['Custos variáveis', v.variaveis, '#8aa3d6']];
  const S = Math.min(190, Math.max(150, el.clientWidth)), r0 = S / 2;
  const svg = d3.select(el).append('svg').attr('viewBox', [-r0, -r0, S, S]).style('max-width', S + 'px').attr('role', 'img').attr('aria-label', 'Entradas e custos do mês');
  const tot = d3.sum(parts, (p) => p[1]);
  const pie = d3.pie().sort(null).value((p) => p[1])(tot ? parts : [['vazio', 1, 'rgba(140,180,255,.18)']]);
  const arc = d3.arc().innerRadius(r0 * 0.62).outerRadius(r0 * 0.95).padAngle(0.025).cornerRadius(3);
  const paths = svg.selectAll('path').data(pie).join('path').style('fill', (d) => d.data[2]).style('filter', 'drop-shadow(0 0 6px rgba(34,211,238,.25))');
  if (mudou(el, v)) paths.transition().duration(1000).ease(d3.easeCubicOut).attrTween('d', (d) => { const i = d3.interpolate({ startAngle: 0, endAngle: 0 }, d); return (t) => arc(i(t)); }); else paths.attr('d', arc);
  svg.append('circle').attr('r', r0 * 0.5).style('fill', 'rgba(255,255,255,.06)');
  const t = svg.append('text').attr('text-anchor', 'middle').attr('dy', '0.35em').style('font-size', '20px').style('font-weight', '700').style('fill', 'currentColor');
  const from = +(el.dataset.ent || 0), to = v.entradas, t0 = performance.now(); el.dataset.ent = to;
  const go = (now) => { const k = calmo ? 1 : Math.min(1, (now - t0) / 900); t.text(yenK(from + (to - from) * ease(k))); if (k < 1) requestAnimationFrame(go); }; requestAnimationFrame(go);
});
numDraw('io-in-pc', () => cx('pctEntradas'), (x) => Math.round(x) + '%');
numDraw('io-out-pc', () => cx('pctCustos'), (x) => Math.round(x) + '%');
dash.draw('io-in', (el) => { const v = cx('pctEntradas'); requestAnimationFrame(() => { el.style.width = (v || 0) + '%'; }); });
dash.draw('io-out', (el) => { const v = cx('pctCustos'); requestAnimationFrame(() => { el.style.width = (v || 0) + '%'; }); });
numDraw('saldo', () => cx('saldo'), yen);
dash.draw('caixa-leg', (el) => {
  const c = ok('caixa'); el.replaceChildren(); if (!c || !c[0]) return;
  const v = c[0]; const tot = (v.entradas + v.custos) || 1;
  [['Vendas únicas', 'unicas', '#22d3ee'], ['Mensalidades', 'mensalidades', '#5b8cff'], ['Custos fixos', 'fixos', '#2c3d63'], ['Custos variáveis', 'variaveis', '#8aa3d6']].forEach(([n, f, cor]) => {
    const row = mk('div'); const i = mk('i'); i.style.background = cor; const val = mk('span'); val.dataset.source = 'caixa'; val.dataset.field = f; val.dataset.row = '0';
    row.append(i, mk('span', null, n), mk('span', null, Math.round(v[f] / tot * 100) + '%'), val); el.append(row); conta(val, v[f], yen);
  });
});

/* ---------- Funil (donut alto) ---------- */
const CORES_FUNIL = ['#2c3d63', '#22d3ee', '#3b6cff', '#5b8cff', '#8aa3d6', '#a78bfa', '#34d399', '#fbbf24', '#94a3b8'];
dash.draw('funil-donut', (el) => {
  if (falhou(el, 'funil', 'O funil não carregou.')) return;
  const f = ok('funil'); el.replaceChildren(); if (!f) return;
  const S = 118, r0 = S / 2;
  const svg = d3.select(el).append('svg').attr('viewBox', [-r0, -r0, S, S]).style('max-width', S + 'px').attr('role', 'img').attr('aria-label', 'Leads por etapa do funil');
  const arc = d3.arc().innerRadius(r0 * 0.6).outerRadius(r0 * 0.97).padAngle(0.02).cornerRadius(3);
  const pie = d3.pie().sort(null).value((d) => d.leads)(f);
  const paths = svg.selectAll('path').data(pie).join('path').style('fill', (d, i) => CORES_FUNIL[i % CORES_FUNIL.length]).style('cursor', 'pointer').style('stroke', 'rgba(255,255,255,.08)')
    .on('click', (ev, d) => window.npAbrirEtapa && window.npAbrirEtapa(d.data.etapa));
  if (mudou(el, f)) paths.transition().duration(1100).ease(d3.easeCubicOut).attrTween('d', (d) => { const i = d3.interpolate({ startAngle: 0, endAngle: 0 }, d); return (t) => arc(i(t)); }); else paths.attr('d', arc);
  svg.append('circle').attr('r', r0 * 0.48).style('fill', 'rgba(255,255,255,.06)');
  const tot = d3.sum(f, (d) => d.leads);
  svg.append('text').attr('text-anchor', 'middle').attr('dy', '0.15em').style('font-size', '20px').style('font-weight', '700').style('fill', 'currentColor').text(tot);
  svg.append('text').attr('text-anchor', 'middle').attr('dy', '1.5em').style('font-size', '9px').style('fill', 'currentColor').style('opacity', '.65').text('Total');
});
dash.draw('funil-leg', (el) => {
  const f = ok('funil'); el.replaceChildren(); if (!f) return;
  f.forEach((d, i) => {
    const b = mk('button'); b.type = 'button'; b.dataset.etapa = d.etapa; const dot = mk('i'); dot.style.background = CORES_FUNIL[i % CORES_FUNIL.length];
    const n = mk('b'); n.dataset.source = 'funil'; n.dataset.field = 'leads'; n.dataset.where = 'etapa=' + enc(d.etapa);
    b.append(dot, mk('span', null, d.etapa), mk('span', null, d.pct + '%'), n); el.append(b); conta(n, d.leads);
  });
});

/* ---------- Agenda da semana ---------- */
dash.draw('agenda', (el) => {
  if (falhou(el, 'agenda', 'A agenda não carregou.')) return;
  const a = ok('agenda') || []; el.replaceChildren();
  const d = new Date(Date.now() + 9 * 3600e3); const dia = (d.getUTCDay() + 6) % 7;
  const seg = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dia + NP.semOff * 7);
  const hoje = d.toISOString().slice(0, 10); const nomes = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];
  const rot = { reuniao: 'Reunião', retorno: 'Retorno', previa: 'Prévia' };
  for (let i = 0; i < 7; i++) {
    const dt = new Date(seg + i * 864e5); const iso = dt.toISOString().slice(0, 10);
    const col = mk('div', 'ag-col');
    a.filter((e) => e.dia === iso && NP.tg[e.tipo]).slice(0, 4).forEach((e, j) => { const ev = mk('div', 'ag-ev ' + e.tipo, (e.hora ? e.hora + ' ' : '') + e.Empresa); ev.title = rot[e.tipo] + ': ' + e.Empresa; ev.style.animationDelay = (i * 40 + j * 60) + 'ms'; col.append(ev); });
    col.append(mk('div', 'ag-day' + (iso === hoje ? ' hoje' : ''), nomes[i] + ' ' + String(dt.getUTCDate()).padStart(2, '0')));
    el.append(col);
  }
});

/* ---------- Últimos 3 meses ---------- */
dash.draw('meses3', (el) => {
  if (falhou(el, 'meses3')) return;
  const m = ok('meses3'); el.replaceChildren(); if (!m) return;
  const max = Math.max(1, d3.max(m, (r) => Math.max(r.entradas, r.custos)));
  m.forEach((r, i) => {
    const col = mk('div', 'col'); const v = mk('span', 'val'); v.dataset.source = 'meses3'; v.dataset.field = 'entradas'; v.dataset.row = String(i);
    const bars = mk('div', 'bars'); const b1 = mk('i'); b1.style.background = 'linear-gradient(180deg,#7aa2ff,#3b6cff)'; const b2 = mk('i'); b2.style.background = 'linear-gradient(180deg,#5ff0ff,#1aa3c4)';
    bars.append(b1, b2); col.append(v, bars, mk('span', 'lb' + (i === 2 ? ' on' : ''), r.nome)); el.append(col);
    conta(v, r.entradas, yenK);
    requestAnimationFrame(() => requestAnimationFrame(() => { b1.style.height = Math.max(3, r.entradas / max * 100) + 'px'; b2.style.height = Math.max(3, r.custos / max * 100) + 'px'; }));
  });
});

/* ---------- Aba Clientes ---------- */
dash.draw('acoes', (el) => {
  if (falhou(el, 'acoes', 'Não consegui montar as ações: o CRM não carregou.')) return;
  const a = ok('acoes'); el.replaceChildren(); if (!a) { el.textContent = '—'; return; }
  if (!a.length) { el.append(mk('p', 'np-vazio', 'Nenhuma ação urgente. Preencha "Prazo do retorno" e "Reunião (JST)" no CRM para elas aparecerem aqui.')); return; }
  a.slice(0, 20).forEach((r) => {
    const box = mk('div'); box.append(mk('em', null, r.motivo + (r.quando ? ' · ' + r.quando : '')), mk('b', null, r.Empresa));
    if (r.proxima) box.append(mk('p', null, r.proxima));
    const f = fone(r.telefone); if (f && celular(r.telefone)) { const w = mk('a', null, 'Abrir WhatsApp'); w.href = 'https://wa.me/81' + f; w.target = '_blank'; w.rel = 'noopener'; box.append(w); }
    el.append(box);
  });
});
dash.draw('cli-chips', (el) => {
  const f = ok('funil'); el.replaceChildren(); if (!f) return;
  if (NP.canal || NP.origem) { const x = mk('button', 'on', '✕ ' + (NP.canal ? 'Canal: ' + NP.canal : 'Origem: ' + NP.origem)); x.type = 'button'; x.dataset.limpa = '1'; el.append(x); }
  const t = mk('button', NP.etapa ? '' : 'on', 'Todas'); t.type = 'button'; t.dataset.chip = ''; el.append(t);
  f.forEach((d) => { const b = mk('button', NP.etapa === d.etapa ? 'on' : '', d.etapa + ' · ' + d.leads); b.type = 'button'; b.dataset.chip = d.etapa; el.append(b); });
});
/* filtros e ordem por coluna da tabela de clientes */
if (!NP.cliF) { NP.cliF = {}; NP.cliSort = { k: null, dir: 1 }; }
const cliVal = (r, k) => { if (k === 'Status do comando') return r[k] || (r['Comando para o Muse'] ? 'Pendente' : ''); return (r[k] || '').trim(); };
const VAZIO = { 'Etapa': 'Sem etapa', 'Canal de contato': 'Sem canal', 'Origem do lead': 'Não informada', 'Status do comando': 'Sem comando' };
dash.draw('cli-opt', (el) => {
  const k = el.dataset.campo; const c = ok('crm') || []; const n = {};
  c.forEach((r) => { const v = cliVal(r, k) || VAZIO[k]; n[v] = (n[v] || 0) + 1; });
  el.replaceChildren(); const t = mk('option', null, 'Todos'); t.value = ''; el.append(t);
  Object.keys(n).sort((a, b) => a.localeCompare(b, 'pt')).forEach((v) => { const o = mk('option', null, v + ' (' + n[v] + ')'); o.value = v; el.append(o); });
  el.value = NP.cliF[k] || '';
});
function linhasClientes() {
  const rows = linhasClientesBase(); if (!rows) return null;
  const f = NP.cliF; const sel = ['Etapa', 'Canal de contato', 'Origem do lead', 'Status do comando'];
  let out = rows.filter((r) => Object.keys(f).every((k) => { const v = f[k]; if (!v) return true; const x = cliVal(r, k); return sel.indexOf(k) >= 0 ? (x || VAZIO[k]) === v : x.toLowerCase().indexOf(v.toLowerCase()) >= 0; }));
  const s = NP.cliSort;
  if (s && s.k) out = out.slice().sort((a, b) => { const x = cliVal(a, s.k), y = cliVal(b, s.k); if (!x !== !y) return !x ? 1 : -1; return x.localeCompare(y, 'pt', { sensitivity: 'base', numeric: true }) * s.dir; });
  return out;
}
function linhasClientesBase() {
  const c = ok('crm'); if (!Array.isArray(c)) return null;
  const q = NP.busca.trim().toLowerCase();
  return c.filter((r) => (!NP.etapa || (r['Etapa'] || 'Sem etapa') === NP.etapa) && (!NP.canal || ((r['Canal de contato'] || '').trim() || 'Sem canal') === NP.canal) && (!NP.origem || ((r['Origem do lead'] || '').trim() || 'Não informada') === NP.origem) && (!q || [r['Empresa'], r['Cidade / região'], r['Segmento'], r['Canal de contato'], r['Origem do lead']].join(' ').toLowerCase().indexOf(q) >= 0));
}
dash.draw('cli-n', (el) => { const r = linhasClientes(); el.textContent = r ? r.length + ' empresas' : '—'; });
/* ---------- Seleção e exclusão de leads (o ChatGPT apaga na planilha) ---------- */
if (!NP.sel) NP.sel = {};
const selKey = (r) => window.npDupId(r['Linha da planilha'], r['Empresa']);
/* pedido de exclusão já feito: casa pelo nome da empresa, porque o número da linha muda */
function excPend(r) { const d = dash.data('exclusoes'); if (d.status !== 'ok' || !Array.isArray(d.data)) return null; const agora = Date.now();
  /* pedido direto que não sumiu em 15 min (falhou) ou pedido ao ChatGPT com mais de 2 dias: volta ao normal */
  return d.data.find((x) => x.empresa === r['Empresa'] && (agora - Date.parse(x.em || 0)) < (x.modo === 'direto' ? 15 * 60e3 : 48 * 3600e3)) || null; }
window.npExcSel = () => { const c = ok('crm'); return Array.isArray(c) ? c.filter((r) => NP.sel[selKey(r)] && !excPend(r)) : []; };
window.npExcId = (r) => 'X' + selKey(r);
/* endereço da exclusão direta (Google Apps Script), na planilha de configuração: chave url_exclusao */
window.npApiUrl = () => { const c = dash.data('config'); if (c.status !== 'ok' || !Array.isArray(c.data)) return ''; for (const k of ['url_planilha', 'url_exclusao']) { const r = c.data.find((x) => x.Chave === k); const u = r ? String(r.Valor || '').trim() : ''; if (/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u)) return u; } return ''; };
window.npExcUrl = window.npApiUrl;
dash.draw('api-estado', (el) => { el.textContent = ''; const st = dash.data('config').status; const on = !!window.npApiUrl(); document.querySelectorAll('#api-aviso').forEach((x) => { x.hidden = on || st !== 'ok'; }); });
dash.draw('edit-titulo', (el) => { const e = NP.edit; el.textContent = !e ? '—' : e.novo ? '+ Nova empresa' : '✏️ Editar · ' + (e.orig['Empresa'] || ''); });
dash.draw('msg-edit', (el) => { const m = NP.msg.edit; el.textContent = m ? m.t : ''; el.className = 'np-msg ' + (m ? m.c : ''); });
window.npExcComando = (lista) => {
  const d = new Date(Date.now() + 9 * 3600e3), p2 = (n) => String(n).padStart(2, '0');
  const quando = p2(d.getUTCDate()) + '/' + p2(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear() + ' ' + p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) + ' JST';
  return 'PARA O CHATGPT · EXCLUIR LEADS — pedido do Edson em ' + quando + '. Apague as ' + lista.length + ' empresas abaixo. Para cada uma: 1) confira pelo NOME da empresa, porque o número da linha pode ter mudado; 2) apague a linha inteira no CRM (NUVIO | CRM de prospecção); 3) apague também essa empresa em todas as outras abas desta planilha e em todas as outras planilhas do Nuvio onde ela aparecer. Antes de apagar, anote no seu registro do dia o nome de cada empresa e o motivo “excluída pelo Edson”. Não apague nenhuma outra empresa. Apague por último a linha onde está este comando.\n' + lista.map((r) => '- ' + r['Empresa'] + ' (linha ' + r['Linha da planilha'] + ')').join('\n');
};
dash.draw('cli-sel-n', (el) => { window.npExcUrl(); const n = window.npExcSel().length; el.textContent = n ? '(' + n + ')' : ''; });
dash.draw('cli-todos', (el) => { const rows = (linhasClientes() || []).filter((r) => !excPend(r)); el.checked = rows.length > 0 && rows.every((r) => NP.sel[selKey(r)]); });
dash.draw('exc-lista', (el) => { el.replaceChildren(); window.npExcSel().forEach((r) => { const li = mk('li'); li.append(mk('b', null, r['Empresa']), mk('span', null, ' · ' + (r['Etapa'] || 'Sem etapa') + ' · linha ' + r['Linha da planilha'])); el.append(li); }); });
dash.draw('exc-cmd', (el) => { const l = window.npExcSel(); el.textContent = l.length ? window.npExcComando(l) : ''; });
dash.draw('exc-onde', (el) => { const l = window.npExcSel(); el.textContent = l.length ? 'linha ' + l[0]['Linha da planilha'] + ' (' + l[0]['Empresa'] + ')' : '—'; });
dash.draw('msg-exc', (el) => { const m = NP.msg.exc; el.textContent = m ? m.t : ''; el.className = 'np-msg ' + (m ? m.c : ''); });
dash.draw('cli-tbody', (el) => {
  const rows = linhasClientes(); el.replaceChildren(); if (!rows) return;
  if (!rows.length) { const tr = mk('tr'); const td = mk('td', 'np-vazio', 'Nenhuma empresa encontrada.'); td.colSpan = 10; tr.append(td); el.append(tr); return; }
  rows.forEach((r) => {
    const pend = excPend(r); const tr = mk('tr', pend ? 'exc-pend' : null);
    const tdc = mk('td', 'cli-ck');
    if (pend) { const s = mk('span', 'exc-tag', '🗑'); s.title = 'Exclusão pedida ao ChatGPT'; tdc.append(s); }
    else { const ck = mk('input'); ck.type = 'checkbox'; ck.dataset.sel = selKey(r); ck.checked = !!NP.sel[selKey(r)]; ck.setAttribute('aria-label', 'Selecionar ' + (r['Empresa'] || '')); tdc.append(ck); }
    tr.append(tdc);
    ['Empresa', 'Etapa', 'Próxima ação', 'Cidade / região', 'Segmento', 'Canal de contato', 'Origem do lead', 'Status do comando'].forEach((k) => { const td = mk('td', k === 'Empresa' ? 'cli-nome' : null, r[k] || (k === 'Status do comando' && r['Comando para o Muse'] ? 'Pendente' : '')); if (k === 'Empresa' && !pend) { td.dataset.ficha = r['Empresa'] || ''; td.title = 'Abrir a ficha completa'; } tr.append(td); });
    const td = mk('td'); const f = fone(r['WhatsApp / telefone']);
    if (pend) { td.append(mk('small', 'exc-aviso', 'Exclusão pedida · esperando o ChatGPT ')); const u = mk('button', null, '↩ Desfazer'); u.type = 'button'; u.dataset.excDesfazer = pend.id || window.npExcId(r); td.append(u); tr.append(td); el.append(tr); return; }
    const cb = mk('button', null, '✉ Comando'); cb.type = 'button'; cb.dataset.cmd = r['Empresa']; cb.style.marginRight = '6px'; td.append(cb);
    if (f && celular(r['WhatsApp / telefone'])) { const a = mk('a', 'wa', 'WhatsApp'); a.href = 'https://wa.me/81' + f; a.target = '_blank'; a.rel = 'noopener'; td.append(a); }
    else if (f) { const a = mk('a', null, 'Ligar'); a.href = 'tel:+81' + f; td.append(a); }
    tr.append(td); el.append(tr);
  });
});
dash.draw('dl-empresas', (el) => { const c = ok('crm'); el.replaceChildren(); if (!Array.isArray(c)) return; c.forEach((r) => { const o = document.createElement('option'); o.value = r['Empresa']; el.append(o); }); });

/* ---------- Aba Vendas ---------- */
dash.draw('msg-venda', (el) => { const m = NP.msg.venda; el.textContent = m ? m.t : ''; el.className = 'np-msg ' + (m ? m.c : ''); });
dash.draw('msg-custo', (el) => { const m = NP.msg.custo; el.textContent = m ? m.t : ''; el.className = 'np-msg ' + (m ? m.c : ''); });
numDraw('vendas-tot', () => cx('entradas'), (x) => yen(x) + ' pagos no mês');
numDraw('custos-tot', () => cx('custos'), (x) => yen(x) + ' no mês');
dash.draw('vendas-tbody', (el) => {
  const v = dash.data('vendas'); el.replaceChildren();
  if (v.status === 'error') { const tr = mk('tr'); const td = mk('td', 'np-err', 'As vendas não carregaram.'); td.colSpan = 7; tr.append(td); el.append(tr); return; }
  const rows = Array.isArray(v.data) ? v.data.slice().sort((a, b) => String(b.data).localeCompare(String(a.data))) : [];
  if (!rows.length) { const tr = mk('tr'); const td = mk('td', 'np-vazio', 'Nenhuma venda ainda. Registre a primeira acima.'); td.colSpan = 7; tr.append(td); el.append(tr); return; }
  rows.forEach((r) => {
    const tr = mk('tr'); tr.dataset.key = r.id;
    [r.data ? r.data.split('-').reverse().join('/') : '', r.cliente, r.produto, yen(r.valorUnico), r.mensalidade ? yen(r.mensalidade) : '—', r.status].forEach((x) => tr.append(mk('td', null, x)));
    const td = mk('td'); const b = mk('button', null, '🧾 Recibo'); b.type = 'button'; b.dataset.recibo = r.id; const x = mk('button', null, 'Apagar'); x.type = 'button'; x.dataset.apagar = 'vendas/' + r.id; x.style.marginLeft = '6px';
    td.append(b, x); tr.append(td); el.append(tr);
  });
});
dash.draw('recibo', (el) => {
  el.replaceChildren(); const r = NP.recibo; if (!r) return;
  const rec = mk('div', 'recibo'); const n = Number(r.valorUnico || 0) + Number(r.mensalidade || 0);
  const data = r.data ? r.data.split('-').reverse().join('/') : '';
  const L = (a, b) => { const d = mk('div', 'ln'); d.append(mk('span', null, a), mk('span', null, b)); return d; };
  rec.append(mk('div', 'c big', 'NUVIO · EVERPEAK DIGITAL'), mk('div', 'c s', 'Sites e cardápios digitais'), mk('hr'), mk('div', 'c big', 'RECIBO #' + String(r.id).slice(-5).toUpperCase()), mk('div', 'c s', data), mk('hr'), L('Cliente', r.cliente || ''), mk('hr'));
  if (Number(r.valorUnico)) rec.append(L(r.produto || 'Serviço', yen(r.valorUnico)));
  if (Number(r.mensalidade)) rec.append(L('Mensalidade', yen(r.mensalidade)));
  const tot = L('TOTAL', yen(n)); tot.classList.add('big'); rec.append(mk('hr'), tot, L('Pagamento', r.pagamento || ''), L('Status', r.status === 'Pago' ? 'PAGO ✔' : 'PENDENTE'));
  if (r.obs) rec.append(mk('div', 's', r.obs));
  rec.append(mk('div', 'bar'), mk('div', 'c s', 'Obrigado pela confiança!'));
  const crm = ok('crm') || []; const cli = crm.find((c) => c['Empresa'] === r.cliente); const f = cli && fone(cli['WhatsApp / telefone']);
  const txt = 'Recibo Nuvio #' + String(r.id).slice(-5).toUpperCase() + '\nData: ' + data + '\nCliente: ' + (r.cliente || '') + (Number(r.valorUnico) ? '\n' + (r.produto || 'Serviço') + ': ' + yen(r.valorUnico) : '') + (Number(r.mensalidade) ? '\nMensalidade: ' + yen(r.mensalidade) : '') + '\nTotal: ' + yen(n) + '\nPagamento: ' + (r.pagamento || '') + ' · ' + (r.status === 'Pago' ? 'PAGO' : 'PENDENTE') + '\n\nObrigado pela confiança! — Nuvio';
  const wa = mk('a', 'np-btn', 'Enviar recibo pelo WhatsApp'); wa.href = 'https://wa.me/' + (f ? '81' + f : '') + '?text=' + encodeURIComponent(txt); wa.target = '_blank'; wa.rel = 'noopener'; wa.style.cssText = 'display:block;text-align:center;text-decoration:none;margin:0 6px 8px';
  el.append(rec, wa);
});

/* ---------- Aba Custos ---------- */
dash.draw('custos-tbody', (el) => {
  const v = dash.data('custos'); el.replaceChildren();
  if (v.status === 'error') { const tr = mk('tr'); const td = mk('td', 'np-err', 'Os custos não carregaram.'); td.colSpan = 6; tr.append(td); el.append(tr); return; }
  const rows = Array.isArray(v.data) ? v.data.slice().sort((a, b) => String(b.data).localeCompare(String(a.data))) : [];
  if (!rows.length) { const tr = mk('tr'); const td = mk('td', 'np-vazio', 'Nenhum custo ainda. Registre o primeiro acima.'); td.colSpan = 6; tr.append(td); el.append(tr); return; }
  rows.forEach((r) => {
    const tr = mk('tr'); tr.dataset.key = r.id; const tf = mk('td');
    if (r.foto && /^[A-Za-z0-9_-]+$/.test(r.foto)) { const a = mk('a'); a.href = window.npFotoUrl(r.foto); a.target = '_blank'; a.rel = 'noopener'; a.style.padding = '0'; a.style.border = '0'; const img = mk('img'); img.src = window.npFotoImg(r.foto); img.referrerPolicy = 'no-referrer'; img.alt = 'recibo'; a.append(img); tf.append(a); }
    else if (r.link && /^https?:\/\//.test(r.link)) { const a = mk('a', null, 'Link'); a.href = r.link; a.target = '_blank'; a.rel = 'noopener'; tf.append(a); } else tf.textContent = '—';
    tr.append(tf);
    [r.data ? r.data.split('-').reverse().join('/') : '', r.descricao, r.categoria, yen(r.valor)].forEach((x) => tr.append(mk('td', null, x)));
    const td = mk('td'); const x = mk('button', null, 'Apagar'); x.type = 'button'; x.dataset.apagar = 'custos/' + r.id; td.append(x); tr.append(td); el.append(tr);
  });
});

/* ---------- Calendário (modelo com argolas) ---------- */
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
function eventosDoDia(iso) {
  /* empresas com contrato fechado ou perdidas: o que estiver marcado para elas aparece apagado e com aviso */
  const enc0 = (ok('crm') || []).filter((r) => r['Etapa'] === 'Fechado' || r['Etapa'] === 'Perdido').map((r) => String(r['Empresa'] || '').toLowerCase()).filter((n) => n.length > 3);
  const g = (ok('gcal') || []).filter((e) => e.dia === iso).map((e) => { const t = String(e.titulo || '').toLowerCase(); return { tipo: 'google', titulo: e.titulo, hora: e.hora, fim: e.fim, link: e.link, meet: e.meet, fechado: enc0.some((n) => t.indexOf(n) >= 0) }; });
  const rot = { reuniao: 'Reunião (CRM)', retorno: 'Retorno', previa: 'Prévia enviada' };
  const c = (ok('agenda') || []).filter((e) => e.dia === iso).map((e) => ({ tipo: e.tipo, titulo: e.Empresa, hora: e.hora, sub: e.rotulo || rot[e.tipo], fechado: !!e.fechado }));
  return g.concat(c).sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99'));
}
function gradeMes(el, grande) {
  el.replaceChildren();
  const n = NP.cal, first = new Date(Date.UTC(n.y, n.m, 1)), off = (first.getUTCDay() + 6) % 7;
  const hoje = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  for (let i = 0; i < 42; i++) {
    const dt = new Date(Date.UTC(n.y, n.m, 1 - off + i)); const iso = dt.toISOString().slice(0, 10);
    if (i >= 35 && dt.getUTCMonth() !== n.m) break;
    const ev = eventosDoDia(iso);
    const b = mk('button', 'cal-d'); b.type = 'button'; b.dataset.dia = iso;
    if (dt.getUTCMonth() !== n.m) b.classList.add('fora');
    if (ev.length) b.classList.add('tem');
    if (ev.some((e) => e.tipo === 'google' || e.tipo === 'reuniao')) b.classList.add('reu');
    if (iso === hoje) b.classList.add('hoje');
    if (iso === NP.diaSel) b.classList.add('sel');
    b.setAttribute('aria-label', dt.getUTCDate() + ' de ' + MESES[dt.getUTCMonth()] + (ev.length ? ', ' + ev.length + ' compromisso(s)' : ''));
    b.append(document.createTextNode(String(dt.getUTCDate())));
    if (grande) ev.slice(0, 3).forEach((e) => b.append(mk('span', e.fechado ? 'fx' : null, (e.fechado ? '✓ ' : '') + (e.hora ? e.hora + ' ' : '') + e.titulo)));
    else if (ev.length) { const dots = mk('i'); ev.slice(0, 3).forEach(() => dots.append(mk('b'))); b.append(dots); }
    if (!calmo) { b.style.animation = 'evIn .4s both'; b.style.animationDelay = (i * 12) + 'ms'; }
    el.append(b);
  }
}
dash.draw('cal-titulo', (el) => { el.textContent = MESES[NP.cal.m] + ' ' + NP.cal.y; });
dash.draw('cal-mini', (el) => gradeMes(el, false));
dash.draw('cal-big', (el) => gradeMes(el, true));
dash.draw('cal-pe', (el) => {
  el.replaceChildren();
  const g = dash.data('gcal');
  const agora = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
  const futuros = (ok('gcal') || []).filter((e) => (e.dia + ' ' + (e.hora || '23:59')) >= agora).sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora));
  if (futuros.length) { const e = futuros[0]; el.append('Próxima: '); const b = mk('b', null, e.dia.split('-').reverse().slice(0, 2).join('/') + (e.hora ? ' ' + e.hora : '')); el.append(b, ' · ' + e.titulo); return; }
  if (g.status === 'connect' || g.status === 'declined') { el.textContent = 'Libere o Google Agenda para ver suas reuniões aqui.'; return; }
  el.textContent = 'Nenhuma reunião marcada. Toque num dia para agendar.';
});
dash.draw('cal-dia-titulo', (el) => { const s = NP.diaSel; if (!s) { el.textContent = '—'; return; } const [y, m, d] = s.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }); el.textContent = t.charAt(0).toUpperCase() + t.slice(1); });
dash.draw('cal-dia', (el) => {
  el.replaceChildren(); if (!NP.diaSel) return;
  const ev = eventosDoDia(NP.diaSel);
  if (!ev.length) { el.append(mk('p', 'np-vazio', 'Nenhum compromisso neste dia.')); return; }
  ev.forEach((e) => {
    const it = mk('div', 'ev-it ' + e.tipo); it.append(mk('b', null, (e.hora ? e.hora + (e.fim ? '–' + e.fim : '') + ' · ' : '') + e.titulo));
    it.append(mk('small', null, e.tipo === 'google' ? 'Google Agenda' : e.sub));
    if (e.fechado) { it.classList.add('fx'); it.append(mk('small', 'fx-av', e.tipo === 'google' ? '⚠ Este cliente já fechou contrato no CRM. Se a reunião não vale mais, apague no Google Agenda.' : '✓ Histórico: negócio já encerrado no CRM.')); }
    if (e.meet && /^https:\/\//.test(e.meet)) { const a = mk('a', null, 'Entrar no Meet'); a.href = e.meet; a.target = '_blank'; a.rel = 'noopener'; it.append(a); }
    else if (e.link && /^https:\/\//.test(e.link)) { const a = mk('a', null, 'Abrir no Google Agenda'); a.href = e.link; a.target = '_blank'; a.rel = 'noopener'; it.append(a); }
    el.append(it);
  });
});
dash.draw('msg-agendar', (el) => { const m = NP.msg.agendar; el.textContent = m ? m.t : ''; el.className = 'np-msg ' + (m ? m.c : ''); });

/* ---------- Área de trabalho ---------- */
const OT_NOMES = { materiais: 'Aguardando materiais do cliente', programacao: 'Materiais recebidos: programar', aprovacao: 'Prévia esperando aprovação', producao: 'Produzir e publicar', liberar: 'Liberar o site', fatura1: 'Gerar a 1ª fatura', pag1: '1º pagamento a receber', fatura2: 'Gerar a 2ª fatura', pag2: '2º pagamento a receber', mensal: 'Cardápios ativos (mensalidade)', ativos: 'Clientes ativos', ajustes: 'Pedidos de ajuste e manutenção', dup: 'Duplicidade (Muse → ChatGPT)', novos: 'Novos leads', conferir: 'Conferir dados', aberturas: 'Aberturas a enviar (Edson)', museAb: 'Aberturas com o Muse', abEnviadas: 'Aberturas enviadas', retornos: 'Retornos', semresp: 'Sem resposta', json: 'Gerar JSON da demo', previas: 'Prévias a enviar', semlink: 'Falta link da demo', semret: 'Demo sem retorno', respondeu: 'Respondeu', reunioes: 'Reuniões', propostas: 'Propostas', docs: 'Documentação inicial' };
dash.draw('ot-badge', (el) => {
  const n = ok('trabalhoN'); const r = n && n.find((x) => x.tarefa === el.dataset.tk);
  if (!r) { el.textContent = '—'; el.className = 'ot-b'; return; }
  el.textContent = r.n; el.className = 'ot-b n' + r.nivel + (r.n ? '' : ' zero');
});
/* cada tarefa pertence a uma área do organograma */
const TK_AREA = { materiais: 'imp', programacao: 'imp', aprovacao: 'imp', producao: 'imp', liberar: 'imp', fatura1: 'fin', pag1: 'fin', fatura2: 'fin', pag2: 'fin', mensal: 'fin', ativos: 'sup', ajustes: 'sup' };
const daArea = (t) => (TK_AREA[t.tarefa] || 'com') === (NP.dep || 'com');
/* filtro e ordem da lista da Área de trabalho */
if (NP.otBusca === undefined) { NP.otBusca = ''; NP.otCanal = ''; NP.otOrdem = 'prioridade'; }
function otLinhas(base) {
  const crm = ok('crm') || []; const por = {}; crm.forEach((c) => { por[c['Empresa']] = c; });
  const q = NP.otBusca.trim().toLowerCase();
  const rows = base.map((r) => { const c = por[r.Empresa] || {}; return Object.assign({}, r, { _cidade: c['Cidade / região'] || '', _seg: c['Segmento'] || '', _canal: (c['Canal de contato'] || '').trim(), _prazo: c['Prazo do retorno'] || '' }); })
    .filter((r) => (!NP.otCanal || (r._canal || 'Sem canal') === NP.otCanal) && (!q || [r.Empresa, r._cidade, r._seg, r._canal, r.etapa, r.proxima, r.motivo].join(' ').toLowerCase().indexOf(q) >= 0));
  const txt = (a, b) => String(a || '').localeCompare(String(b || ''), 'pt', { sensitivity: 'base' });
  const vaz = (a, b, f) => (!a[f]) - (!b[f]) || txt(a[f], b[f]);
  const o = NP.otOrdem;
  if (o === 'az') rows.sort((a, b) => txt(a.Empresa, b.Empresa));
  else if (o === 'za') rows.sort((a, b) => txt(b.Empresa, a.Empresa));
  else if (o === 'cidade') rows.sort((a, b) => vaz(a, b, '_cidade') || txt(a.Empresa, b.Empresa));
  else if (o === 'segmento') rows.sort((a, b) => vaz(a, b, '_seg') || txt(a.Empresa, b.Empresa));
  else if (o === 'canal') rows.sort((a, b) => vaz(a, b, '_canal') || txt(a.Empresa, b.Empresa));
  else if (o === 'etapa') rows.sort((a, b) => txt(a.etapa, b.etapa) || txt(a.Empresa, b.Empresa));
  else if (o === 'prazo') rows.sort((a, b) => vaz(a, b, '_prazo') || txt(a.Empresa, b.Empresa));
  else rows.sort((a, b) => (a.nivel - b.nivel) || txt(a.Empresa, b.Empresa));
  return rows;
}
dash.draw('ot-canais', (el) => {
  const crm = ok('crm') || []; const c = {}; crm.forEach((r) => { const k = (r['Canal de contato'] || '').trim() || 'Sem canal'; c[k] = (c[k] || 0) + 1; });
  el.replaceChildren(); const t = mk('option', null, 'Todos os canais'); t.value = ''; el.append(t);
  Object.keys(c).sort().forEach((k) => { const o = mk('option', null, k); o.value = k; el.append(o); });
  el.value = NP.otCanal || '';
});
dash.draw('ot-n', (el) => {
  const t = ok('trabalho'); if (!t) { el.textContent = ''; return; }
  const base = NP.ot ? t.filter((x) => x.tarefa === NP.ot) : t.filter((x) => x.nivel <= 2 && daArea(x));
  const n = otLinhas(base).length; el.textContent = n === base.length ? n + ' empresas' : n + ' de ' + base.length + ' empresas';
});
const AREA_NOME = { com: 'Comercial', imp: 'Implantação', fin: 'Financeiro', sup: 'Suporte' };
dash.draw('ot-titulo', (el) => { el.textContent = NP.ot ? OT_NOMES[NP.ot] || NP.ot : 'Prioridades do ' + AREA_NOME[NP.dep || 'com'] + ': atrasados e para hoje'; });
dash.draw('ot-lista', (el) => {
  if (falhou(el, 'trabalho', 'Não consegui ler o CRM. Toque em ↻ para tentar de novo.')) return;
  const t = ok('trabalho'); el.replaceChildren(); if (!t) { el.textContent = '—'; return; }
  const base = NP.ot ? t.filter((x) => x.tarefa === NP.ot) : t.filter((x) => x.nivel <= 2 && daArea(x));
  const l = otLinhas(base);
  if (!l.length) { el.append(mk('p', 'np-vazio', base.length ? 'Nenhuma empresa nesse filtro. Limpe a busca ou escolha outro canal.' : NP.ot ? 'Nada pendente nesta tarefa.' : 'Nada atrasado ou para hoje. Toque numa tarefa do mapa para ver a fila.')); return; }
  l.forEach((r, i) => {
    const it = mk('div', 'ot-it n' + r.nivel); it.style.animationDelay = Math.min(i, 12) * 40 + 'ms';
    if (r.tarefa === 'dup' && r.linha) { it.dataset.dup = r.linha; it.title = 'Comparar e decidir'; } else { it.dataset.ficha = r.Empresa || ''; it.title = 'Ver ficha do cliente'; }
    it.append(mk('em', null, r.motivo.toUpperCase() + (r.quando ? ' · ' + r.quando : '')), mk('b', null, r.Empresa || ''));
    it.append(mk('p', null, r.etapa + (r.proxima ? ' · ' + r.proxima : '')));
    const info = [r._cidade, r._seg, r._canal].filter(Boolean).join(' · '); if (info) it.append(mk('small', 'ot-info', info));
    const pv = (ok('posvenda') || []).find((x) => x.Empresa === r.Empresa);
    if (pv) { it.append(mk('small', 'pv-passo', 'Pós-venda · passo ' + pv.passo + ' de ' + pv.total + ': ' + pv.etapa + (pv.daColuna ? '' : ' (deduzido do texto)'))); if (pv.docs.length) { const d = mk('div', 'pv-docs'); pv.docs.forEach((x) => { if (!/^https?:\/\//.test(x.url)) return; const a = mk('a', null, '📄 ' + x.nome); a.href = x.url; a.target = '_blank'; a.rel = 'noopener'; d.append(a); }); it.append(d); } }
    if (r.tarefa === 'dup') { const dc = dupDecisao(r.linha, r.Empresa); it.append(mk('small', 'dup-tag' + (dc ? ' on' : ''), dc ? '✓ Você decidiu: ' + (DUP_ACOES[dc.acao] || dc.acao) + ' · esperando o ChatGPT executar' : 'Toque para comparar e decidir')); }
    const f = fone(r.telefone); if (f && celular(r.telefone)) { const w = mk('a', null, 'WhatsApp ›'); w.href = 'https://wa.me/81' + f; w.target = '_blank'; w.rel = 'noopener'; it.append(w); }
    el.append(it);
  });
});

/* ---------- Ficha do cliente (pop-up) ---------- */
dash.draw('ficha', (el) => {
  el.replaceChildren(); const nome = NP.ficha; if (!nome) return;
  const c = ok('crm'); if (!Array.isArray(c)) { el.textContent = '—'; return; }
  const r = c.find((x) => x['Empresa'] === nome);
  if (!r) { el.append(mk('p', 'np-vazio', 'Cliente não encontrado no CRM.')); return; }
  const v = (k) => r[k] || '', sim = (k) => String(r[k]).toUpperCase() === 'TRUE';
  const lk = (txt, href) => { if (!/^https?:\/\//.test(href || '')) return null; const a = mk('a', null, txt); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };
  const et = v('Etapa') || 'Novo lead';
  const top = mk('div', 'fx-top'); top.append(mk('h2', null, nome), mk('span', 'fx-et', et)); el.append(top);
  el.append(mk('p', 'fx-sub', [v('Segmento'), v('Cidade / região'), v('Oferta')].filter(Boolean).join(' · ')));
  const depois = (lista) => lista.indexOf(et) >= 0;
  const passos = [['Abertura', sim('1 · Abertura enviada')], ['Dificuldade', sim('2 · Dificuldade abordada')], ['Demo oferecida', sim('3 · Demonstração oferecida')], ['Prévia enviada', sim('Prévia já enviada?')], ['Reunião', depois(['Reunião agendada', 'Proposta enviada', 'Fechado']) || !!v('Reunião (JST)')], ['Proposta', depois(['Proposta enviada', 'Fechado'])], ['Fechado', et === 'Fechado']];
  const cur = passos.findIndex((p) => !p[1]);
  const tr = mk('div', 'fx-trilho'); passos.forEach((p, i) => tr.append(mk('span', p[1] ? 'ok' : i === cur ? 'cur' : '', (p[1] ? '✓ ' : '') + p[0]))); el.append(tr);
  const g = mk('div', 'fx-g');
  const bloco = (titulo, linhas, cls) => { const b = mk('div', 'fx-b' + (cls ? ' ' + cls : '')); b.append(mk('h3', null, titulo)); linhas.filter(Boolean).forEach((l) => b.append(typeof l === 'string' ? mk('p', null, l) : l)); g.append(b); return b; };
  const pend = (ok('trabalho') || []).filter((t) => t.Empresa === nome);
  if (pend.length) bloco('Pendências', pend.map((t) => (t.nivel === 1 ? '● ' : '○ ') + t.motivo + (t.quando ? ' · ' + t.quando : '')), pend.some((t) => t.nivel === 1) ? 'full alerta' : 'full');
  bloco('Última ação', [v('Data do último contato') || v('Data do envio') || 'Sem data registrada no CRM', v('Retorno recebido')]);
  bloco('Próxima ação', [v('Próxima ação') || 'Sem próxima ação definida', v('Prazo do retorno') ? 'Prazo: ' + v('Prazo do retorno') : 'Sem prazo definido']);
  if (v('Reunião (JST)')) bloco('Reunião', [v('Reunião (JST)') + ' (JST)', lk('Entrar no Meet', v('Link da reunião'))]);
  if (v('Link atual da prévia') || v('Último link enviado')) {
    const atual = v('Link atual da prévia').replace(/\/+$/, ''), enviado = v('Último link enviado').replace(/\/+$/, '');
    const nova = atual && atual !== enviado;
    bloco('Demo / prévia', [enviado ? (nova ? 'Versão nova ainda não enviada' : 'Última versão já enviada') : 'Demo ainda não enviada', v('Data do envio') ? 'Enviada em ' + v('Data do envio') : '', lk('Abrir demo enviada ↗', v('Último link enviado')), nova ? lk('Abrir versão nova ↗', v('Link atual da prévia')) : null]);
  }
  bloco('Contato', [v('Pessoa de contato'), v('WhatsApp / telefone'), v('E-mail'), v('Canal de contato') ? 'Canal: ' + v('Canal de contato') : '']);
  const vd = (Array.isArray(dash.data('vendas').data) ? dash.data('vendas').data : []).filter((x) => x.cliente === nome);
  if (vd.length) bloco('Vendas', vd.map((x) => (x.data ? x.data.split('-').reverse().join('/') : '') + ' · ' + (x.produto || '') + ' · ' + yen(Number(x.valorUnico || 0) + Number(x.mensalidade || 0)) + ' · ' + (x.status || '')));
  const pvf = (ok('posvenda') || []).find((x) => x.Empresa === nome);
  if (pvf) { const lks = pvf.docs.map((x) => lk('📄 ' + x.nome, x.url)).filter(Boolean); bloco('Pós-venda · passo ' + pvf.passo + ' de ' + pvf.total, [pvf.etapa + (pvf.daColuna ? '' : ' (deduzido do texto)'), 'Agora: ' + (pvf.quem === 'Cliente' ? '' : pvf.quem + ' · ') + pvf.acao].concat(lks.length ? lks : ['Nenhum documento na coluna Documentos (links)']), 'full'); }
  if (v('Responsável')) bloco('Responsável', [v('Responsável')]);
  if (v('Observações')) bloco('Observações', [v('Observações')], 'full');
  const todos = mk('details', 'fx-todos full'); todos.append(mk('summary', null, 'Todos os dados da planilha'));
  const dl = mk('dl'); Object.keys(r).forEach((k) => { if (!r[k]) return; dl.append(mk('dt', null, k), mk('dd', null, r[k])); }); todos.append(dl); g.append(todos);
  el.append(g);
  const acts = mk('div', 'fx-acts'); const f = fone(v('WhatsApp / telefone'));
  if (f && celular(v('WhatsApp / telefone'))) { const w = lk('WhatsApp', 'https://wa.me/81' + f); w.className = 'np-btn'; acts.append(w); }
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('E-mail'))) { const m = mk('a', 'np-btn sec', 'E-mail'); m.href = 'mailto:' + v('E-mail'); acts.append(m); }
  const site = lk('Perfil / site', v('Perfil / site')); if (site) { site.className = 'np-btn sec'; acts.append(site); }
  const ed = mk('button', 'np-btn sec', '✏️ Editar'); ed.type = 'button'; ed.dataset.editar = nome; acts.append(ed);
  const ex = mk('button', 'np-btn perigo', '🗑 Excluir'); ex.type = 'button'; ex.dataset.excluirUm = nome; acts.append(ex);
  el.append(acts);
});

/* ---------- Ações de hoje (no painel) ---------- */
dash.draw('acoes-mini', (el) => {
  if (falhou(el, 'acoes', 'Não consegui montar as ações: o CRM não carregou.')) return;
  const a = ok('acoes'); el.replaceChildren(); if (!a) { el.textContent = '—'; return; }
  const grupo = (r) => (r.nivel <= 2 ? 'urgente' : r.nivel === 4 ? 'previa' : 'resposta');
  const lista = a.filter((r) => NP.af[grupo(r)]);
  if (!lista.length) { el.append(mk('p', 'np-vazio', a.length ? 'Nada nos filtros ligados.' : 'Nada urgente hoje. Bom momento para prospectar.')); return; }
  const cls = { urgente: 'u', resposta: 'r', previa: 'p' };
  lista.slice(0, 6).forEach((r, i) => {
    const box = mk('div'); box.style.animationDelay = (i * 60) + 'ms';
    box.append(mk('em', cls[grupo(r)], r.motivo.toUpperCase() + (r.quando ? ' · ' + r.quando : '')), mk('b', null, r.Empresa));
    const f = fone(r.telefone); if (f && celular(r.telefone)) { const w = mk('a', null, 'WhatsApp ›'); w.href = 'https://wa.me/81' + f; w.target = '_blank'; w.rel = 'noopener'; box.append(w); }
    el.append(box);
  });
  if (lista.length > 6) el.append(mk('p', 'np-vazio', '+ ' + (lista.length - 6) + ' na aba Clientes'));
});

/* ---------- Origem e canal ---------- */
const COR_CANAL = { WhatsApp: '#25d366', Instagram: 'linear-gradient(90deg,#f58529,#dd2a7b,#8134af)', Facebook: '#1877f2', LINE: '#06c755', Telefone: '#8aa3d6', 'E-mail': '#a78bfa', 'Sem canal': 'rgba(140,180,255,.25)' };
const ICO_CANAL = { WhatsApp: '💬', Instagram: '📸', Facebook: 'ⓕ', LINE: '🟩', Telefone: '☎', 'E-mail': '✉', 'Sem canal': '·' };
function barrasLista(el, rows, chave, cor, ico, filtro) {
  el.replaceChildren(); if (!rows) { el.textContent = '—'; return; }
  const max = Math.max(1, ...rows.map((r) => r.leads));
  rows.forEach((r, i) => {
    const b = mk('button', 'cn-b'); b.type = 'button'; b.dataset[filtro] = r[chave];
    const n = mk('b'); n.dataset.source = filtro === 'canal' ? 'canais' : 'origens'; n.dataset.field = 'leads'; n.dataset.where = chave + '=' + enc(r[chave]);
    const tr = mk('span', 'cn-t'); const fill = mk('i'); fill.style.background = cor(r[chave]); tr.append(fill);
    b.append(mk('span', 'cn-i', ico(r[chave])), mk('span', 'cn-n', r[chave]), tr, n); el.append(b);
    conta(n, r.leads);
    requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = (r.leads / max * 100) + '%'; fill.style.transitionDelay = (i * 60) + 'ms'; }));
  });
}
dash.draw('canais', (el) => { if (falhou(el, 'canais')) return; barrasLista(el, ok('canais'), 'canal', (k) => COR_CANAL[k] || '#5b8cff', (k) => ICO_CANAL[k] || '•', 'canal'); });
dash.draw('origens', (el) => {
  if (falhou(el, 'origens')) return;
  const o = ok('origens');
  const cores = ['#22d3ee', '#5b8cff', '#a78bfa', '#fbbf24', '#34d399', '#f472b6'];
  barrasLista(el, o, 'origem', (k) => k === 'Não informada' ? 'rgba(140,180,255,.25)' : cores[(o || []).findIndex((r) => r.origem === k) % cores.length], (k) => /insta/i.test(k) ? '📸' : /face/i.test(k) ? 'ⓕ' : /maps|google/i.test(k) ? '📍' : /indica/i.test(k) ? '🤝' : /muse|meta/i.test(k) ? '🤖' : /gpt/i.test(k) ? '✦' : '·', 'origem');
});
dash.draw('origem-aviso', (el) => { const o = ok('origens'); const sem = (o || []).find((r) => r.origem === 'Não informada'); const t = kpi('leads'); el.textContent = sem && t ? sem.leads + ' de ' + t + ' leads ainda sem origem preenchida.' : ''; });

/* ---------- Comandos do Muse ---------- */
const museNum = (f) => { const k = ok('museKpi'); return k && k[0] ? k[0][f] : null; };
numDraw('mu-pend', () => museNum('pendentes'));
numDraw('mu-feitos', () => museNum('feitos'));
numDraw('mu-erros', () => museNum('erros'));
dash.draw('mu-lista', (el) => {
  if (falhou(el, 'comandos', 'Os comandos não carregaram.')) return;
  const c = ok('comandos'); el.replaceChildren(); if (!c) { el.textContent = '—'; return; }
  if (!c.length) { el.append(mk('p', 'np-vazio', 'Nenhum comando ainda. Na aba Clientes, toque em ✉ Comando ao lado de um lead.')); return; }
  const cls = { Pendente: 'p', 'Em andamento': 'p', Feito: 'f', Erro: 'e' };
  c.slice(0, 5).forEach((r, i) => {
    const it = mk('div', 'mu-it'); it.style.animationDelay = (i * 60) + 'ms';
    const top = mk('div', 'mu-top'); top.append(mk('b', null, r.Empresa), mk('span', 'mu-st ' + (cls[r.status] || 'p'), r.status));
    it.append(top, mk('p', null, '“' + r.comando + '”'));
    if (r.resultado) it.append(mk('small', null, '↳ ' + r.resultado));
    el.append(it);
  });
  if (c.length > 5) el.append(mk('p', 'np-vazio', '+ ' + (c.length - 5) + ' comandos na planilha'));
});
/* próximas leituras do Muse: horários que você programou (Japão) */
const HORARIOS_MUSE = ['09:00', '10:30', '14:00', '16:30', '19:00'];
/* ---------- Rotina das IAs (acordo de 05/12/2026) ---------- */
const ROTINA = [['06:00', 'ChatGPT', 'Pesquisa própria de novos leads'], ['08:00', 'ChatGPT', 'Confere a fila e os cadastros do Muse'], ['09:00', 'Muse', 'Verifica o CRM'], ['10:30', 'Muse', 'Busca no Instagram e cadastra candidatos'], ['12:00', 'ChatGPT', 'Confere o lote das 10h30'], ['13:00', 'ChatGPT', 'Conferência + pesquisa própria'], ['14:00', 'Muse', 'Verifica o CRM'], ['16:30', 'Muse', 'Verifica o CRM'], ['19:00', 'Muse', 'Verifica o CRM'], ['20:00', 'ChatGPT', 'Última conferência do dia']];
const fxNum = (f) => { const k = ok('fluxo'); return k && k[0] ? k[0][f] : null; };
numDraw('fx-esperando', () => fxNum('esperando'));
numDraw('fx-conferidos', () => fxNum('conferidos'));
numDraw('fx-duvidas', () => fxNum('duvidas'));
numDraw('fx-desal', () => fxNum('desal'));
dash.draw('rotina', (el) => {
  el.replaceChildren();
  const agora = new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16);
  const prox = ROTINA.findIndex((x) => x[0] > agora);
  ROTINA.forEach((x, i) => {
    const st = prox < 0 || i < prox ? 'feito' : i === prox ? 'agora' : 'depois';
    const it = mk('div', 'rt-it ' + st + (x[1] === 'Muse' ? ' muse' : ' gpt'));
    it.append(mk('b', null, x[0]), mk('span', 'rt-q', x[1]), mk('span', null, x[2]), mk('i', null, st === 'feito' ? '✓' : st === 'agora' ? 'próximo' : ''));
    el.append(it);
  });
});
dash.draw('mu-prox', (el) => {
  const agora = new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16);
  const prox = HORARIOS_MUSE.find((h) => h > agora);
  el.textContent = prox ? 'Próxima leitura do Muse hoje às ' + prox : 'Próxima leitura do Muse amanhã às ' + HORARIOS_MUSE[0];
});
dash.draw('cmd-empresa', (el) => { el.textContent = NP.cmd ? NP.cmd.Empresa + (NP.cmd.canal ? ' · ' + NP.cmd.canal : '') : '—'; });
dash.draw('cmd-atual', (el) => {
  el.replaceChildren(); const r = NP.cmd; if (!r) return;
  const c = (ok('comandos') || []).find((x) => x.Empresa === r.Empresa);
  if (c) { el.append(mk('b', null, 'Último comando: ' + c.status), mk('p', null, '“' + c.comando + '”')); if (c.resultado) el.append(mk('small', null, '↳ ' + c.resultado)); }
});
dash.draw('msg-cmd', (el) => { const m = NP.msg.cmd; el.textContent = m ? m.t : ''; el.className = 'np-msg ' + (m ? m.c : ''); });


/* ---------- Duplicidade: comparar, excluir, juntar ou liberar ---------- */
const DUP_ACOES = { excluirEste: 'excluir este cadastro', excluirOutro: 'excluir o outro cadastro', juntar: 'juntar os dois', liberar: 'não é repetido', excluirSem: 'excluir este cadastro' };
const DUP_CAMPOS = ['Empresa', 'Etapa', 'Próxima ação', 'WhatsApp / telefone', 'E-mail', 'Canal de contato', 'Perfil / site', 'Cidade / região', 'Segmento', 'Origem do lead', 'Responsável', 'Data do último contato', 'Observações', 'Resultado / última execução'];
function dupDecisao(linha, empresa) { const d = dash.data('dupDecisoes'); return d.status === 'ok' && Array.isArray(d.data) ? d.data.find((x) => String(x.linha) === String(linha) && x.empresa === empresa) || null : null; }
/* id da decisão: linha + marca do nome, para não confundir quando as linhas mudam de número */
window.npDupId = (linha, empresa) => { let h = 5381; const s = String(empresa || ''); for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return 'L' + linha + '-' + h.toString(36); };
const dupFone = (v) => { const d = String(v || '').replace(/\D/g, ''); return d ? '•••• ' + d.slice(-3) : ''; };
const dupVal = (r, k) => { const v = (r && r[k]) || ''; return k === 'WhatsApp / telefone' ? dupFone(v) : v; };
const dupAgora = () => { const d = new Date(Date.now() + 9 * 3600e3); const z = (n) => String(n).padStart(2, '0'); return z(d.getUTCDate()) + '/' + z(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear() + ' ' + z(d.getUTCHours()) + ':' + z(d.getUTCMinutes()); };
/* monta o que vai acontecer e o texto do comando: usado no pop-up e no botão Confirmar */
window.npDupPlano = function (st) {
  const crm = dash.data('crm'), pares = dash.data('dupPares');
  if (crm.status !== 'ok' || pares.status !== 'ok' || !st) return null;
  const rows = crm.data || [];
  const A = rows.find((x) => x['Linha da planilha'] === String(st.linha)); if (!A) return null;
  const cands = (pares.data || []).filter((p) => String(p.Linha) === String(st.linha) && p.ParLinha);
  const c = cands[st.par] || cands[0] || null;
  const B = c ? rows.find((x) => x['Linha da planilha'] === String(c.ParLinha)) || null : null;
  const la = A['Linha da planilha'], lb = B ? B['Linha da planilha'] : '';
  const nA = A['Empresa'], nB = B ? B['Empresa'] : '';
  const quem = 'decisão do Edson em ' + dupAgora() + ' (JST), pelo painel';
  const plano = { linha: la, empresa: nA, par: nB, parLinha: lb, A, B, cands, motivo: c ? c.motivo : 'nada igual encontrado', acao: st.acao, colarNaLinha: la, comando: '', resumo: '', alvoTemComando: false, merge: null };
  const fim = ' Antes de apagar, confira pelo nome da empresa: se outra linha já foi apagada, os números podem ter mudado. Depois escreva o que fez em “Resultado / última execução” e marque “Status do comando” como Feito.';
  /* juntar: fica a linha mais antiga (número menor); campos vazios dela recebem os da outra */
  if (B) {
    const base = +la < +lb ? A : B, outra = base === A ? B : A;
    const copiar = [], juntar = [];
    DUP_CAMPOS.forEach((k) => { if (k === 'Empresa' || k === 'Resultado / última execução') return; const vb = base[k] || '', vo = outra[k] || ''; if (!vb && vo) copiar.push(k); else if (vb && vo && vb !== vo && (k === 'Observações' || k === 'Próxima ação')) juntar.push(k); });
    const ordem = ['Novo lead', 'Contato feito', 'Aguardando resposta', 'Respondeu', 'Em qualificação', 'Reunião agendada', 'Proposta enviada', 'Fechado'];
    const etapaOutra = ordem.indexOf(outra['Etapa'] || '') > ordem.indexOf(base['Etapa'] || '') ? outra['Etapa'] : '';
    plano.merge = { base, outra, copiar, juntar, etapaOutra };
  }
  const a = plano.acao;
  if (a === 'excluirEste' && B) { plano.colarNaLinha = lb; plano.resumo = 'Apagar a linha ' + la + ' (' + nA + ') e ficar com a linha ' + lb + ' (' + nB + ').'; plano.comando = 'PARA O CHATGPT · DUPLICIDADE — EXCLUIR (' + quem + '): a linha ' + la + ' (' + nA + ') é repetida desta linha ' + lb + '. Apague a linha ' + la + ' inteira e mantenha esta linha ' + lb + ' como está.' + fim; }
  else if (a === 'excluirOutro' && B) { plano.colarNaLinha = la; plano.resumo = 'Apagar a linha ' + lb + ' (' + nB + ') e ficar com a linha ' + la + ' (' + nA + ').'; plano.comando = 'PARA O CHATGPT · DUPLICIDADE — EXCLUIR (' + quem + '): a linha ' + lb + ' (' + nB + ') é repetida desta linha ' + la + '. Apague a linha ' + lb + ' inteira e mantenha esta linha ' + la + ' como está. Troque o recado CONFERIR DUPLICIDADE desta linha pelo resultado.' + fim; }
  else if (a === 'juntar' && B) {
    const m = plano.merge, lbase = m.base['Linha da planilha'], lout = m.outra['Linha da planilha'];
    plano.colarNaLinha = lbase;
    plano.resumo = 'Ficar com a linha ' + lbase + ' (' + m.base['Empresa'] + '), trazer da linha ' + lout + ' o que falta e depois apagar a linha ' + lout + '.';
    plano.comando = 'PARA O CHATGPT · DUPLICIDADE — JUNTAR (' + quem + '): as linhas ' + lbase + ' e ' + lout + ' são o mesmo cliente. Fique com esta linha ' + lbase + '.' +
      (m.copiar.length ? ' Copie da linha ' + lout + ' para esta os campos que aqui estão vazios: ' + m.copiar.join(', ') + '.' : ' Não há campo vazio para copiar.') +
      (m.juntar.length ? ' Junte o texto das duas linhas em: ' + m.juntar.join(', ') + ' (este primeiro, o da linha ' + lout + ' depois, separado por “ | ”).' : '') +
      (m.etapaOutra ? ' Mude a Etapa para “' + m.etapaOutra + '”, que é a mais avançada.' : '') +
      ' Depois apague a linha ' + lout + ' inteira.' + fim;
  }
  else if (a === 'liberar') { plano.colarNaLinha = la; plano.resumo = 'Manter a linha ' + la + ' (' + nA + ') como lead novo e tirar o recado de duplicidade.'; plano.comando = 'PARA O CHATGPT · DUPLICIDADE — NÃO É REPETIDO (' + quem + '): conferido, esta linha ' + la + ' (' + nA + ') é um lead inédito. Troque o recado CONFERIR DUPLICIDADE em “Resultado / última execução” por “Conferido: lead inédito” e siga o fluxo normal.' + ' Marque “Status do comando” como Feito.'; }
  else if (a === 'excluirSem' || (a && !B)) { plano.acao = 'excluirSem'; plano.colarNaLinha = la; plano.resumo = 'Apagar a linha ' + la + ' (' + nA + ') do CRM.'; plano.comando = 'PARA O CHATGPT · DUPLICIDADE — EXCLUIR (' + quem + '): esta linha ' + la + ' (' + nA + ') não deve ficar no CRM. Antes de apagar, anote no seu registro do dia a empresa e o motivo “excluída pelo Edson”. Antes, confira pelo nome da empresa que é a linha certa. Depois apague a linha ' + la + ' inteira.'; }
  const alvo = rows.find((x) => x['Linha da planilha'] === String(plano.colarNaLinha));
  plano.alvoTemComando = !!(alvo && String(alvo['Comando para o Muse'] || '').trim());
  return plano;
};
dash.draw('dup', (el) => {
  el.replaceChildren(); const st = NP.dup; if (!st) return;
  if (falhou(el, 'crm', 'Não consegui ler o CRM. Toque em ↻ para tentar de novo.')) return;
  const p = window.npDupPlano(st);
  if (!p) { el.append(mk('p', 'np-vazio', dash.data('crm').status === 'ok' ? 'Essa linha não está mais no CRM: o ChatGPT já pode ter resolvido. Toque em ↻ para atualizar.' : 'Carregando…')); return; }
  /* escolha do par, quando há mais de um parecido */
  if (p.cands.length > 1) { const w = mk('div', 'dup-pares'); p.cands.forEach((c, i) => { const b = mk('button', i === (st.par || 0) ? 'on' : '', 'Linha ' + c.ParLinha + ' · ' + c.Par); b.type = 'button'; b.dataset.dupPar = i; w.append(b); }); el.append(w); }
  const mo = mk('p', 'dup-motivo'); mo.append(p.B ? 'Por que parecem o mesmo: ' : 'Resultado da busca: ', mk('b', null, p.motivo)); el.append(mo);
  if (!p.B) el.append(mk('p', 'dup-motivo', 'Procurei na planilha um cadastro com o mesmo telefone, nome, perfil/site ou e-mail e não achei. Provavelmente é um lead novo.'));
  /* tabela lado a lado */
  const tb = mk('table', 'dup-cmp'); const th = mk('thead'); const hr = mk('tr'); hr.append(mk('th', null, 'Campo'), mk('th', null, 'Linha ' + p.linha + (p.B ? ' · este' : '')));
  if (p.B) hr.append(mk('th', null, 'Linha ' + p.parLinha + ' · o outro'));
  if (p.B && st.acao === 'juntar') hr.append(mk('th', null, 'Como fica'));
  th.append(hr); tb.append(th); const bd = mk('tbody');
  DUP_CAMPOS.forEach((k) => {
    const va = dupVal(p.A, k), vb = p.B ? dupVal(p.B, k) : '';
    if (!va && !vb) return;
    const tr = mk('tr'); const h = mk('th', null, k); h.scope = 'row'; tr.append(h);
    const cel = (v, cls) => { const td = mk('td', cls); if (/^https?:\/\//.test(v)) { const a = mk('a', null, v.replace(/^https?:\/\/(www\.)?/, '').slice(0, 48)); a.href = v; a.target = '_blank'; a.rel = 'noopener'; td.append(a); } else td.textContent = v || '—'; return td; };
    const igual = p.B && va && va === vb;
    tr.append(cel(va, igual ? 'igual' : va ? '' : 'vazio'));
    if (p.B) tr.append(cel(vb, igual ? 'igual' : vb ? '' : 'vazio'));
    if (p.B && st.acao === 'juntar') {
      const m = p.merge, vbase = dupVal(m.base, k), vout = dupVal(m.outra, k);
      let v = vbase, cls = '';
      if (k === 'Etapa' && m.etapaOutra) { v = m.etapaOutra; cls = 'novo'; }
      else if (m.copiar.indexOf(k) >= 0) { v = vout; cls = 'novo'; }
      else if (m.juntar.indexOf(k) >= 0) { v = vbase + ' | ' + vout; cls = 'novo'; }
      tr.append(cel(v, cls));
    }
    bd.append(tr);
  });
  tb.append(bd); el.append(tb);
  const dec = dupDecisao(p.linha, p.empresa);
  if (dec) {
    const f = mk('div', 'dup-feito'); f.append(mk('b', null, '✓ Você já decidiu: ' + (DUP_ACOES[dec.acao] || dec.acao) + '. '), 'Comando para colar na linha ' + dec.colarNaLinha + '. Quando o ChatGPT executar, este item sai da lista. ');
    const u = mk('button', 'np-btn sec', 'Desfazer decisão'); u.type = 'button'; u.dataset.dupDesfazer = window.npDupId(p.linha, p.empresa); f.append(u); el.append(f);
  }
  if (!st.acao) {
    const ac = mk('div', 'dup-acoes'); const bt = (txt, acao, cls) => { const b = mk('button', 'np-btn' + (cls ? ' ' + cls : ''), txt); b.type = 'button'; if (acao) b.dataset.dupAcao = acao; else b.dataset.dupVoltar = '1'; return b; };
    if (p.B) ac.append(bt('Juntar os dois', 'juntar'), bt('Excluir este (linha ' + p.linha + ')', 'excluirEste', 'del'), bt('Excluir o outro (linha ' + p.parLinha + ')', 'excluirOutro', 'del'), bt('Não é repetido', 'liberar', 'sec'));
    else ac.append(bt('Não é repetido: manter', 'liberar'), bt('Excluir este (linha ' + p.linha + ')', 'excluirSem', 'del'));
    ac.append(bt('Voltar sem fazer nada', null, 'sec')); el.append(ac); return;
  }
  /* passo 2: confirmar */
  const cf = mk('div', 'dup-conf');
  cf.append(mk('p', null, 'O que vai acontecer: ' + p.resumo));
  if (p.acao === 'juntar' && p.merge && !p.merge.copiar.length && !p.merge.juntar.length && !p.merge.etapaOutra) cf.append(mk('p', 'dup-aviso', 'A linha que fica já tem tudo: juntar aqui é o mesmo que excluir a outra.'));
  cf.append(mk('p', null, 'Comando para colar na coluna “Comando para o Muse” da linha ' + p.colarNaLinha + ':'));
  cf.append(mk('pre', null, p.comando));
  if (p.alvoTemComando) cf.append(mk('p', 'dup-aviso', '⚠ A linha ' + p.colarNaLinha + ' já tem um comando escrito. Colar por cima apaga o anterior.'));
  const ac = mk('div', 'dup-acoes');
  const b1 = mk('button', 'np-btn' + (/excluir/.test(p.acao) ? ' del' : ''), 'Confirmar, copiar e abrir a planilha'); b1.type = 'button'; b1.dataset.dupConfirmar = '1';
  const b2 = mk('button', 'np-btn sec', 'Escolher outra opção'); b2.type = 'button'; b2.dataset.dupAcao = '';
  const b3 = mk('button', 'np-btn sec', 'Voltar sem fazer nada'); b3.type = 'button'; b3.dataset.dupVoltar = '1';
  ac.append(b1, b2, b3); cf.append(ac); el.append(cf);
});
dash.draw('msg-dup', (el) => { const m = NP.msg.dup; el.textContent = m ? m.t : ''; el.className = 'np-msg ' + (m ? m.c : ''); });

/* ---------- Áreas, configuração e documentos base ---------- */
dash.draw('dep-badge', (el) => { const n = ok('depN'); const r = n && el.dataset.depB !== 'com' && n.find((x) => x.area === el.dataset.depB); el.textContent = r ? r.n : ''; el.className = 'ot-b' + (r && r.n ? '' : ' zero'); });
const CFG_MOSTRAR = [['busca_leads', 'Busca de leads'], ['leads_por_dia_muse', 'Leads/dia · Muse'], ['leads_por_dia_chatgpt', 'Leads/dia · ChatGPT'], ['executar_comandos', 'Executar comandos'], ['agenda_automatica', 'Agenda automática'], ['enviar_mensagem_a_lead', 'IA envia mensagem a lead']];
dash.draw('cfg-lista', (el) => {
  el.replaceChildren(); const d = dash.data('config');
  if (d.status === 'error') { el.append(mk('p', 'np-err', 'Não consegui ler a planilha de configuração.')); return; }
  if (d.status !== 'ok') { el.textContent = '—'; return; }
  const by = {}; (d.data || []).forEach((r) => { by[r.Chave] = r; });
  CFG_MOSTRAR.forEach(([k, rot]) => { const r = by[k]; if (!r) return; const v = r.Valor || '—'; const it = mk('div', 'cfg-it'); it.title = r.Explica || '';
    const cls = /^(PAUSAD|NÃO|NAO)/i.test(v) ? 'off' : /^(ATIV|SIM)/i.test(v) ? 'on' : ''; it.append(mk('span', null, rot), mk('b', 'cfg-v ' + cls, v)); el.append(it); });
});
dash.draw('docs-base', (el) => {
  el.replaceChildren(); const d = dash.data('config');
  if (d.status === 'error') { el.append(mk('p', 'np-err', 'Não consegui ler a planilha de configuração.')); return; }
  if (d.status !== 'ok') { el.textContent = '—'; return; }
  const nomes = { doc_base_proposta: 'Proposta (planos e condições)', doc_base_termo: 'Termo de autorização do logo', doc_base_manual: 'Guia de materiais do cliente', pasta_clientes: 'Pasta com os documentos de cada cliente' };
  (d.data || []).filter((r) => nomes[r.Chave]).forEach((r) => { if (/^https?:\/\//.test(r.Valor)) { const a = mk('a', 'cfg-doc', (r.Chave === 'pasta_clientes' ? '📁 ' : '📄 ') + nomes[r.Chave]); a.href = r.Valor; a.target = '_blank'; a.rel = 'noopener'; el.append(a); } else el.append(mk('span', 'cfg-doc vazio', '📄 ' + nomes[r.Chave] + ': sem link'));
  });
});
