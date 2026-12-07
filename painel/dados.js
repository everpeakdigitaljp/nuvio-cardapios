/* ---------- Pós-venda: do fechamento ao site liberado ----------
   Lê a coluna "Pós-venda" do CRM (valor igual a uma das etapas abaixo).
   Se a coluna não existir ou estiver vazia, deduz a etapa pelo texto de Próxima ação, Retorno recebido e Observações. */
const POS = [
  { e: 'Enviar documentação inicial', dep: 'com', tk: 'docs', quem: 'Edson', acao: 'Pedir ao ChatGPT os PDFs (proposta, termo do logo, guia de materiais) e enviar ao cliente' },
  { e: 'Documentação enviada', dep: 'imp', tk: 'materiais', quem: 'Cliente', espera: true, acao: 'Esperando o cliente mandar os materiais' },
  { e: 'Materiais recebidos', dep: 'imp', tk: 'programacao', quem: 'Edson', acao: 'Analisar os materiais e programar a prévia final' },
  { e: 'Prévia enviada para aprovação', dep: 'imp', tk: 'aprovacao', quem: 'Cliente', espera: true, acao: 'Esperando o cliente aprovar a prévia' },
  { e: 'Aprovado', dep: 'fin', tk: 'fatura1', quem: 'ChatGPT', acao: 'Gerar a 1ª fatura em PDF para o Edson enviar' },
  { e: '1ª fatura enviada', dep: 'fin', tk: 'pag1', quem: 'Cliente', espera: true, acao: 'Esperando o 1º pagamento' },
  { e: '1º pagamento recebido', dep: 'imp', tk: 'producao', quem: 'Edson', acao: 'Produzir e publicar o site' },
  { e: 'Site no ar', dep: 'fin', tk: 'fatura2', quem: 'ChatGPT', acao: 'Avisar o cliente e gerar a 2ª fatura (2ª parcela)', acaoCard: 'Avisar o cliente e gerar a 2ª fatura (2ª parcela + 1ª mensalidade do cardápio)' },
  { e: '2ª fatura enviada', dep: 'fin', tk: 'pag2', quem: 'Cliente', espera: true, acao: 'Esperando o 2º pagamento' },
  { e: '2º pagamento recebido', dep: 'imp', tk: 'liberar', quem: 'Edson', acao: 'Liberar o site para o cliente' },
  { e: 'Concluído', dep: 'fin', tk: 'mensal', quem: 'ChatGPT', acao: 'Projeto entregue. Manutenção só se o cliente pedir (cobrada à parte)', acaoCard: 'Cardápio ativo: cobrar a mensalidade todo mês', fim: true }
];
/* planos: site e landing page = venda única (manutenção só se pedir); cardápio = instalação + mensalidade */
const temCardapio = (r) => /card[aá]pio|menu/i.test(String(r['Oferta'] || ''));
const semAc = (s) => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const posPasso = (r) => {
  const col = semAc(r['Pós-venda']);
  if (col) { const i = POS.findIndex((p) => col.indexOf(semAc(p.e)) === 0); if (i >= 0) return i; }
  if (r['Etapa'] !== 'Fechado') return -1;
  const tx = semAc([r['Próxima ação'], r['Retorno recebido'], r['Observações']].join(' . '));
  if (/site liberado|liberamos o site|projeto conclu/.test(tx)) return 10;
  if (/2(o|a)? pagamento (recebido|feito|efetuado|confirmado)|segundo pagamento (recebido|feito|efetuado)/.test(tx)) return 9;
  if (/2a fatura enviada|segunda fatura enviada/.test(tx)) return 8;
  if (/site (no ar|publicado)|ja esta no ar|implantacao conclu|nuvio publicad/.test(tx)) return 7;
  if (/1(o|a)? pagamento (recebido|feito|efetuado|confirmado)|primeiro pagamento (recebido|feito|efetuado)|em producao|producao iniciada/.test(tx)) return 6;
  if (/1a fatura enviada|primeira fatura enviada/.test(tx)) return 5;
  if (/previa (final )?aprovada|cliente aprovou|aprovou a previa/.test(tx)) return 4;
  if (/previa (final )?enviada para aprova|aguardando (a )?aprova/.test(tx)) return 3;
  if (/materiais recebidos|fotos recebidas|documentos de producao recebidos|recebemos (as fotos|os materiais)/.test(tx)) return 2;
  if (/documentac(ao|oes)[^.]{0,40}enviad|enviad[^.]{0,40}documentac|contrato enviado/.test(tx)) return 1;
  return 0;
};
const docLinks = (r) => String(r['Documentos (links)'] || '').split(/\n|\s\|\s/).map((x) => x.trim()).filter(Boolean).map((x) => { const m = x.match(/https?:\/\/\S+/); return m ? { nome: x.replace(m[0], '').replace(/[:\-–·\s]+$/, '').trim() || 'Documento', url: m[0] } : null; }).filter(Boolean);

/* ---------- Recado de duplicidade na coluna AC: o que ele quer dizer ----------
   esperando = Muse pediu a conferência; ineditO = ChatGPT conferiu e não é repetido;
   duplicata = já tratada; duvida = ChatGPT suspeita e o Edson decide */
const dupEstado = (r) => {
  const ac = String(r['Resultado / última execução'] || '') + ' ' + String(r['Notas do Muse'] || '');
  if (/CONFERIR DUPLICIDADE/i.test(ac)) return 'esperando';
  if (!/duplic|repetid|in[eé]dit|conferid/i.test(ac)) return '';
  if (/nenhuma correspond|sem correspond|cadastro mantido|in[eé]dit|n[aã]o (é|e) (repetid|duplic)/i.test(ac)) return 'inedito';
  if (/duplicata (confirmada|consolidada)|arquivad|mesclad|consolidad|exclu[ií]d/i.test(ac)) return 'duplicata';
  if (/d[uú]vid|amb[ií]gu|falta confirmar|revisar|revis[aã]o manual|poss[ií]vel|suspeit|edson decid|parecid/i.test(ac)) return 'duvida';
  return 'inedito';
};
/* ---------- Ler a aba Prospecção (exportada em CSV pelo Google Drive) ---------- */
dash.loader('crm', {
  description: 'Decodifica o CSV da aba Prospecção e transforma cada linha com Empresa em uma linha da tabela, a partir do cabeçalho "Empresa".',
  fn: ({ answer, items }) => {
    const pieces = [];
    const walk = (v, d) => {
      if (d > 6 || v == null) return;
      if (typeof v === 'string') { pieces.push(v); return; }
      if (Array.isArray(v)) { v.forEach((x) => walk(x, d + 1)); return; }
      if (typeof v === 'object') Object.keys(v).forEach((k) => walk(v[k], d + 1));
    };
    walk(answer, 0); walk(items, 0);
    const decode = (s) => {
      const t = s.trim();
      if (t.indexOf('Empresa') >= 0 && t.indexOf(',') >= 0) return t;
      if (t.length > 40 && /^[A-Za-z0-9+/=\s]+$/.test(t)) {
        try {
          const bin = atob(t.replace(/\s+/g, ''));
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          const txt = new TextDecoder('utf-8').decode(bytes);
          if (txt.indexOf('Empresa') >= 0) return txt;
        } catch (e) { return null; }
      }
      return null;
    };
    let csv = null;
    for (const p of pieces) { csv = decode(p); if (csv) break; }
    if (!csv) throw new Error('O Google Drive não devolveu o CSV da planilha. ' + (pieces.find((p) => p.length < 300) || ''));
    const out = []; let row = []; let cell = ''; let q = false;
    for (let i = 0; i < csv.length; i++) {
      const ch = csv[i];
      if (q) {
        if (ch === '"') { if (csv[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n') { row.push(cell); out.push(row); row = []; cell = ''; }
      else if (ch !== '\r') cell += ch;
    }
    if (cell || row.length) { row.push(cell); out.push(row); }
    const hi = out.findIndex((r) => (r[0] || '').trim() === 'Empresa');
    if (hi < 0) throw new Error('Não achei a linha de cabeçalho "Empresa" na aba Prospecção.');
    const head = out[hi].map((h) => (h || '').trim());
    const keep = []; const seen = {};
    head.forEach((h, i) => { if (h && !seen[h]) { seen[h] = 1; keep.push([h, i]); } });
    /* guarda também o número da linha na planilha, para os comandos de duplicidade */
    const rows = out.slice(hi + 1).map((r, k) => [r, hi + 2 + k]).filter(([r]) => (r[0] || '').trim()).map(([r, ln]) => {
      const o = {}; keep.forEach(([h, i]) => { const v = (r[i] || '').trim(); o[h] = v === '' ? null : v; }); o['Linha da planilha'] = String(ln); return o;
    });
    return { columns: keep.map((k) => k[0]).concat(['Linha da planilha']), rows };
  }
});

/* ---------- Números do topo ---------- */
dash.calc('kpis', {
  title: 'Indicadores do CRM',
  description: 'Leads na base; prévias com link atual diferente do último enviado; % de leads que já passaram de Novo lead; contatos desta semana (segunda a domingo); quantidade de ações de hoje. Horário do Japão.',
  inputs: ['crm', 'acoes'],
  fn: (crm, acoes) => {
    const jst = (s) => { const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/); return m ? Date.UTC(+m[3], +m[2] - 1, +m[1], (+m[4] || 0) - 9, +m[5] || 0) : null; };
    const d = new Date(Date.now() + 9 * 3600e3); const dia = (d.getUTCDay() + 6) % 7;
    const ini = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dia) - 9 * 3600e3;
    const n = crm.length;
    return [{
      leads: n,
      previas: crm.filter((r) => !!r['Link atual da prévia'] && r['Link atual da prévia'].replace(/\/+$/, '') !== String(r['Último link enviado'] || '').replace(/\/+$/, '')).length,
      avanco: n ? Math.round(crm.filter((r) => r['Etapa'] && r['Etapa'] !== 'Novo lead').length / n * 100) : 0,
      contatosSemana: crm.filter((r) => { const t = jst(r['Data do último contato']); return t != null && t >= ini; }).length,
      acoesHoje: Array.isArray(acoes) ? acoes.length : 0,
      fechados: crm.filter((r) => r['Etapa'] === 'Fechado').length
    }];
  }
});

dash.calc('funil', {
  title: 'Leads por etapa',
  description: 'Quantas empresas há em cada etapa do CRM, na ordem do funil, e a parte de cada uma no total.',
  inputs: ['crm'],
  fn: (crm) => {
    const ordem = ['Novo lead', 'Contato feito', 'Aguardando resposta', 'Respondeu', 'Em qualificação', 'Reunião agendada', 'Proposta enviada', 'Fechado', 'Perdido'];
    const c = {}; crm.forEach((r) => { const e = r['Etapa'] || 'Sem etapa'; c[e] = (c[e] || 0) + 1; });
    const extra = Object.keys(c).filter((e) => ordem.indexOf(e) < 0);
    return ordem.concat(extra).filter((e) => c[e]).map((e) => ({ etapa: e, leads: c[e], pct: Math.round(c[e] / crm.length * 100) }));
  }
});

dash.calc('radar', {
  title: 'Passos da abordagem',
  description: '% dos leads que já tiveram cada passo: abertura, dificuldade, demonstração, prévia enviada e reunião (data de reunião preenchida ou etapa Reunião agendada).',
  inputs: ['crm'],
  fn: (crm) => {
    const sim = (v) => String(v).toUpperCase() === 'TRUE';
    const n = crm.length || 1;
    const p = [
      ['Abertura', (r) => sim(r['1 · Abertura enviada'])],
      ['Dificuldade', (r) => sim(r['2 · Dificuldade abordada'])],
      ['Demonstração', (r) => sim(r['3 · Demonstração oferecida'])],
      ['Prévia', (r) => sim(r['Prévia já enviada?'])],
      ['Reunião', (r) => !!r['Reunião (JST)'] || r['Etapa'] === 'Reunião agendada']
    ];
    return p.map(([passo, f]) => { const k = crm.filter(f).length; return { passo, leads: k, pct: Math.round(k / n * 1000) / 10 }; });
  }
});

dash.calc('acoes', {
  title: 'Ações de hoje',
  description: 'Retornos vencidos ou de hoje, reuniões de hoje e amanhã, quem respondeu, prévias a enviar e quem aguarda há mais de 3 dias. Clientes fechados (pós-venda) só entram com reunião: o resto deles fica nas áreas Implantação, Financeiro e Suporte. Horário do Japão.',
  inputs: ['crm'],
  fn: (crm) => {
    const jst = (s) => { const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/); return m ? Date.UTC(+m[3], +m[2] - 1, +m[1], (+m[4] || 0) - 9, +m[5] || 0) : null; };
    const now = Date.now(); const d = new Date(now + 9 * 3600e3);
    const ini = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - 9 * 3600e3, fim = ini + 864e5;
    const out = [];
    crm.forEach((r) => {
      const base = { Empresa: r['Empresa'], proxima: r['Próxima ação'], telefone: r['WhatsApp / telefone'], etapa: r['Etapa'] };
      const prazo = jst(r['Prazo do retorno']), reu = jst(r['Reunião (JST)']), ult = jst(r['Data do último contato']) || jst(r['Data do envio']);
      if (r['Etapa'] === 'Fechado' || posPasso(r) >= 0) { if (reu != null && reu >= now - 3600e3 && reu < fim + 864e5) out.push(Object.assign({ motivo: reu < fim ? 'Reunião hoje' : 'Reunião amanhã', nivel: 2, quando: r['Reunião (JST)'] }, base)); return; }
      if (prazo != null && prazo < now) out.push(Object.assign({ motivo: 'Retorno atrasado', nivel: 1, quando: r['Prazo do retorno'] }, base));
      else if (prazo != null && prazo < fim) out.push(Object.assign({ motivo: 'Retorno hoje', nivel: 2, quando: r['Prazo do retorno'] }, base));
      if (reu != null && reu >= now - 3600e3 && reu < fim + 864e5) out.push(Object.assign({ motivo: reu < fim ? 'Reunião hoje' : 'Reunião amanhã', nivel: 2, quando: r['Reunião (JST)'] }, base));
      if (r['Etapa'] === 'Respondeu') out.push(Object.assign({ motivo: 'Respondeu: dar sequência', nivel: 3, quando: r['Data do último contato'] }, base));
      if (r['Link atual da prévia'] && r['Link atual da prévia'].replace(/\/+$/, '') !== String(r['Último link enviado'] || '').replace(/\/+$/, '')) out.push(Object.assign({ motivo: 'Prévia a enviar', nivel: 4, quando: null }, base));
      if (r['Etapa'] === 'Aguardando resposta' && (ult == null || now - ult > 3 * 864e5)) out.push(Object.assign({ motivo: 'Aguardando há mais de 3 dias', nivel: 5, quando: r['Data do último contato'] || r['Data do envio'] }, base));
    });
    return out.sort((a, b) => a.nivel - b.nivel);
  }
});

dash.calc('quentes', {
  title: 'Clientes mais perto de fechar',
  description: 'Progresso de cada lead no funil (0–100%): peso da etapa mais 8 pontos por passo da abordagem marcado. Os 5 maiores, sem Perdido e sem quem já fechou (esses estão no pós-venda).',
  inputs: ['crm'],
  fn: (crm) => {
    const peso = { 'Proposta enviada': 70, 'Reunião agendada': 60, 'Em qualificação': 45, 'Respondeu': 35, 'Aguardando resposta': 25, 'Contato feito': 12, 'Novo lead': 0 };
    const sim = (v) => String(v).toUpperCase() === 'TRUE';
    return crm.filter((r) => r['Etapa'] !== 'Perdido' && r['Etapa'] !== 'Fechado').map((r) => {
      const passos = [sim(r['1 · Abertura enviada']), sim(r['2 · Dificuldade abordada']), sim(r['3 · Demonstração oferecida']), sim(r['Prévia já enviada?'])].filter(Boolean).length;
      return { Empresa: r['Empresa'], etapa: r['Etapa'], telefone: r['WhatsApp / telefone'], progresso: Math.min(100, (peso[r['Etapa']] || 0) + passos * 8) };
    }).filter((r) => r.progresso > 0).sort((a, b) => b.progresso - a.progresso).slice(0, 5);
  }
});

dash.calc('semanas', {
  title: 'Atividade por semana',
  description: 'Por semana (segunda a domingo, horário do Japão): datas de último contato, de envio de prévia e de reunião preenchidas no CRM. Últimas 10 semanas.',
  inputs: ['crm'],
  fn: (crm) => {
    const jst = (s) => { const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/); return m ? Date.UTC(+m[3], +m[2] - 1, +m[1], (+m[4] || 0) - 9, +m[5] || 0) : null; };
    const semana = (t) => { const d = new Date(t + 9 * 3600e3); const dia = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dia); };
    const hoje = semana(Date.now());
    const rows = []; for (let i = 9; i >= 0; i--) { const s = hoje - i * 7 * 864e5; const dt = new Date(s); rows.push({ semana: String(dt.getUTCDate()).padStart(2, '0') + '/' + String(dt.getUTCMonth() + 1).padStart(2, '0'), inicio: s, contatos: 0, previas: 0, reunioes: 0 }); }
    const add = (t, k) => { if (t == null) return; const s = semana(t); const r = rows.find((x) => x.inicio === s); if (r) r[k]++; };
    crm.forEach((r) => { add(jst(r['Data do último contato']), 'contatos'); if (String(r['Prévia já enviada?']).toUpperCase() === 'TRUE' || r['Último link enviado']) add(jst(r['Data do envio']), 'previas'); add(jst(r['Reunião (JST)']), 'reunioes'); });
    return rows;
  }
});

dash.calc('agenda', {
  title: 'Agenda (datas do CRM)',
  description: 'Um evento por data preenchida: Reunião (JST), Prazo do retorno e Data do envio (prévia, quando a prévia foi enviada; senão, abertura).',
  inputs: ['crm'],
  fn: (crm) => {
    const parte = (s) => { const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/); return m ? { dia: m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'), hora: m[4] ? m[4].padStart(2, '0') + ':' + m[5] : '' } : null; };
    const out = [];
    [['Reunião (JST)', 'reuniao'], ['Prazo do retorno', 'retorno'], ['Data do envio', 'previa']].forEach(([col, tipo]) => crm.forEach((r) => {
      const fechado = r['Etapa'] === 'Fechado' || r['Etapa'] === 'Perdido';
      if (fechado && tipo === 'retorno') return; /* negócio encerrado: não há retorno a cobrar */
      const p = parte(r[col]); if (!p) return;
      /* Data do envio vale para a 1ª mensagem e para a prévia: só é prévia quando a prévia foi marcada como enviada */
      const prev = String(r['Prévia já enviada?']).toUpperCase() === 'TRUE' || !!r['Último link enviado'];
      out.push({ Empresa: r['Empresa'], tipo, dia: p.dia, hora: p.hora, fechado, rotulo: tipo === 'previa' ? (prev ? 'Prévia enviada' : 'Abertura enviada') : '' });
    }));
    return out.sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora));
  }
});

/* ---------- Área de trabalho: tarefas do Comercial ---------- */
dash.calc('trabalho', {
  title: 'Tarefas do Comercial',
  description: 'Uma linha por pendência de cada lead ativo (sem Fechado e Perdido), por tarefa do mapa. Nível 1 = atrasado, 2 = hoje ou parado, 3 = na fila. Horário do Japão.',
  inputs: ['crm'],
  fn: (crm) => {
    const jst = (s) => { const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/); return m ? Date.UTC(+m[3], +m[2] - 1, +m[1], (+m[4] || 0) - 9, +m[5] || 0) : null; };
    const sim = (v) => String(v).toUpperCase() === 'TRUE';
    const now = Date.now(), d = new Date(now + 9 * 3600e3), dia = 864e5;
    const ini = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - 9 * 3600e3, fim = ini + dia;
    const out = [];
    crm.forEach((r) => {
      const et = r['Etapa'] || 'Novo lead'; if (et === 'Perdido') return;
      const add = (tarefa, nivel, motivo, quando) => out.push({ tarefa, nivel, motivo, quando: quando || '', Empresa: r['Empresa'], linha: r['Linha da planilha'] || '', etapa: et, proxima: r['Próxima ação'] || '', telefone: r['WhatsApp / telefone'] || '' });
      /* contrato fechado: lê Próxima ação, Retorno recebido e Observações para achar o que falta */
      const pp = posPasso(r);
      if (et === 'Fechado' || pp >= 0) {
        /* pós-venda: uma tarefa por cliente, na etapa em que ele está */
        const P = POS[pp < 0 ? 0 : pp], quando = r['Data do último contato'] || '';
        if (P.fim) {
          /* entregue: vai para o Suporte (e, se tiver cardápio, para as mensalidades do Financeiro) */
          const tx = semAc([r['Próxima ação'], r['Retorno recebido']].join(' . '));
          if (/ajust|manutenc|atualiz|alterar|alteracao|corrig|trocar (foto|preco|texto)|mudar (foto|preco|texto|horario)/.test(tx)) add('ajustes', 2, 'Cliente pediu ajuste ou manutenção' + (temCardapio(r) ? ' (cardápio: incluído na mensalidade, até 2 rodadas por mês)' : ' (site: cobrar por atendimento)'), quando);
          add('ativos', 3, temCardapio(r) ? 'Cardápio no ar: cliente ativo' : 'Site entregue: cliente ativo', quando);
          if (!temCardapio(r)) return;
        }
        const ul = jst(r['Data do último contato']); const dias = ul == null ? null : Math.floor((now - ul) / dia);
        const parado = P.espera && dias != null && dias > 5;
        add(P.tk, P.fim ? 3 : parado ? 2 : P.espera ? 3 : 2, (P.quem === 'Cliente' ? '' : P.quem + ': ') + (temCardapio(r) && P.acaoCard ? P.acaoCard : P.acao) + (parado ? ' · parado há ' + dias + ' dias' : ''), quando);
        return;
      }
      let f = String(r['WhatsApp / telefone'] || '').replace(/\D/g, ''); if (f.indexOf('81') === 0) f = f.slice(2); else if (f[0] === '0') f = f.slice(1);
      const cel = /^(70|80|90)/.test(f);
      const ult = jst(r['Data do último contato']) || jst(r['Data do envio']);
      const prazo = jst(r['Prazo do retorno']), reu = jst(r['Reunião (JST)']);
      const link = r['Link atual da prévia'];
      /* fluxo Muse → ChatGPT: recado na coluna AC e linhas fora do lugar */
      const desal = String(r['Origem do lead'] || '').length > 60 || /^(instagram|whatsapp|facebook|line|telefone|e-mail)$/i.test(String(r['Comando para o Muse'] || '').trim());
      if (desal) add('conferir', 1, 'Linha desalinhada: dados fora das colunas certas');
      const de = dupEstado(r);
      if (de === 'esperando') add('dup', 2, 'Esperando a conferência de duplicidade (ChatGPT)');
      else if (de === 'duvida') add('dup', 1, 'Caso duvidoso: Edson decide');
      if (et === 'Novo lead') add('novos', 3, 'Novo lead no CRM');
      if (!f) add('conferir', 2, 'Sem WhatsApp ou telefone');
      else if (!cel) add('conferir', 3, 'Telefone fixo: sem WhatsApp');
      else if (!r['Cidade / região'] || !r['Segmento']) add('conferir', 3, 'Falta cidade ou segmento');
      /* abertura: quem envia (Edson ou Muse), se já foi enviada e por quem */
      const cmd = String(r['Comando para o Muse'] || '').trim(), stc = String(r['Status do comando'] || '').trim();
      const cmdAb = /^PARA O MUSE/i.test(cmd) && /primeira mensagem|abertura|direct/i.test(cmd);
      const abEnv = sim(r['1 · Abertura enviada']);
      const insta = /instagram/i.test(String(r['Canal de contato'] || '')) || /instagram\.com/i.test(String(r['Perfil / site'] || ''));
      const canalAb = cel ? 'WhatsApp' : insta ? 'Direct do Instagram' : '';
      const resTx = String(r['Resultado / última execução'] || '') + ' ' + String(r['Notas do Muse'] || '');
      if (!abEnv && cmdAb && /^erro/i.test(stc)) add('museAb', 1, 'Muse deu erro na abertura' + (r['Resultado / última execução'] ? ': ' + String(r['Resultado / última execução']).slice(0, 90) : ''));
      else if (!abEnv && cmdAb && /^feito/i.test(stc)) add('museAb', 2, 'Muse marcou Feito, mas a abertura não está marcada como enviada: conferir');
      else if (!abEnv && cmdAb && /andamento/i.test(stc)) add('museAb', 2, 'Muse está trabalhando na abertura');
      else if (!abEnv && cmdAb) add('museAb', 3, 'Na fila do Muse' + (canalAb ? ' (' + canalAb + ')' : ''));
      else if (et === 'Novo lead' && !abEnv && canalAb) add('aberturas', 3, 'Enviar abertura (' + canalAb + ')');
      if (abEnv) {
        const quem = /muse/i.test(resTx) ? 'Muse' : 'Edson';
        const qd = r['Data do envio'] || r['Data do último contato'] || '';
        if (et === 'Novo lead') add('abEnviadas', 2, 'Enviada por ' + quem + ': mudar a etapa para Contato feito', qd);
        else if (et === 'Contato feito' || et === 'Aguardando resposta') add('abEnviadas', 3, 'Enviada por ' + quem + ': aguardando resposta', qd);
      }
      if (prazo != null && prazo < now) add('retornos', 1, 'Retorno atrasado', r['Prazo do retorno']);
      else if (prazo != null && prazo < fim) add('retornos', 2, 'Retorno hoje', r['Prazo do retorno']);
      if (et === 'Aguardando resposta' && (ult == null || now - ult > 3 * dia)) add('semresp', 2, 'Sem resposta há mais de 3 dias', r['Data do último contato'] || r['Data do envio']);
      if (sim(r['3 · Demonstração oferecida']) && !link) add('json', 3, 'Gerar o JSON da demo');
      if (link && link.replace(/\/+$/, '') !== String(r['Último link enviado'] || '').replace(/\/+$/, '')) add('previas', 2, 'Prévia pronta para enviar');
      /* demo marcada como enviada (checkbox, data ou texto) mas sem o link no CRM */
      const demoEnviada = sim(r['Prévia já enviada?']) || /demo enviada|pr[eé]via enviada/i.test([r['Próxima ação'], r['Retorno recebido'], r['Observações']].join(' '));
      if (demoEnviada && !r['Último link enviado']) add('semlink', 2, 'Demo enviada, falta o link no CRM', r['Data do envio']);
      if (et === 'Reunião agendada' && (reu == null || reu < now - 2 * 3600e3)) add('reunioes', 1, reu == null ? 'Reunião sem data no CRM' : 'Reunião já passou: registrar resultado ou nova data', r['Reunião (JST)']);
      if (sim(r['Prévia já enviada?']) && (et === 'Contato feito' || et === 'Aguardando resposta') && ult != null && now - ult > 5 * dia) add('semret', 2, 'Demo enviada, sem retorno há mais de 5 dias', r['Data do último contato']);
      if (et === 'Respondeu') add('respondeu', 2, 'Respondeu: dar sequência', r['Data do último contato']);
      if (reu != null && reu >= now - 2 * 3600e3 && reu < ini + 8 * dia) add('reunioes', reu < fim + dia ? 2 : 3, reu < fim ? 'Reunião hoje' : reu < fim + dia ? 'Reunião amanhã' : 'Reunião nesta semana', r['Reunião (JST)']);
      if (et === 'Proposta enviada') add('propostas', ult != null && now - ult > 5 * dia ? 2 : 3, ult != null && now - ult > 5 * dia ? 'Proposta parada há mais de 5 dias' : 'Proposta aguardando resposta', r['Data do último contato']);
    });
    return out.sort((a, b) => a.nivel - b.nivel);
  }
});
dash.calc('dupPares', {
  title: 'Possíveis cadastros repetidos',
  description: 'Para cada lead com recado de duplicidade na coluna AC, procura outro lead com o mesmo telefone, o mesmo nome, o mesmo perfil/site ou o mesmo e-mail. Sem nada igual, a linha fica sem par.',
  inputs: ['crm'],
  fn: (crm) => {
    const nome = (s) => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    const tel = (s) => { let d = String(s || '').replace(/\D/g, ''); if (d.indexOf('81') === 0) d = d.slice(2); d = d.replace(/^0+/, ''); return d.length >= 9 ? d : ''; };
    const perfil = (s) => { const u = String(s || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[?#].*$/, '').replace(/\/+$/, ''); return u.length > 6 ? u : ''; };
    const mail = (s) => { const m = String(s || '').trim().toLowerCase(); return /@/.test(m) ? m : ''; };
    const out = [];
    crm.forEach((r) => {
      const ac = String(r['Resultado / última execução'] || '') + ' ' + String(r['Notas do Muse'] || '');
      const de = dupEstado(r); if (de !== 'esperando' && de !== 'duvida') return;
      /* linha que o ChatGPT apontou no recado, ex.: "repetido da linha 42" */
      const apont = (ac.match(/linha\s+(\d{1,5})/gi) || []).map((x) => x.replace(/\D/g, ''));
      const a = { n: nome(r['Empresa']), t: tel(r['WhatsApp / telefone']), p: perfil(r['Perfil / site']), e: mail(r['E-mail']) };
      let achou = 0;
      crm.forEach((o) => {
        if (o === r) return;
        const b = { n: nome(o['Empresa']), t: tel(o['WhatsApp / telefone']), p: perfil(o['Perfil / site']), e: mail(o['E-mail']) };
        const m = [];
        if (a.t && a.t === b.t) m.push('mesmo telefone');
        if (a.n.length >= 3 && a.n === b.n) m.push('mesmo nome');
        else if (a.n.length >= 5 && b.n.length >= 5 && (a.n.indexOf(b.n) >= 0 || b.n.indexOf(a.n) >= 0)) m.push('nome parecido');
        if (a.p && a.p === b.p) m.push('mesmo perfil/site');
        if (a.e && a.e === b.e) m.push('mesmo e-mail');
        if (apont.indexOf(String(o['Linha da planilha'])) >= 0) m.unshift('apontado pelo ChatGPT');
        else if (b.n.length >= 4 && nome(ac).indexOf(b.n) >= 0) m.unshift('citado pelo ChatGPT');
        if (m.length) { achou++; out.push({ Empresa: r['Empresa'], Linha: r['Linha da planilha'], Par: o['Empresa'], ParLinha: o['Linha da planilha'], motivo: m.join(', ') }); }
      });
      if (!achou) out.push({ Empresa: r['Empresa'], Linha: r['Linha da planilha'], Par: '', ParLinha: '', motivo: 'nada igual encontrado' });
    });
    return out;
  }
});
dash.calc('posvenda', {
  title: 'Pós-venda dos clientes fechados',
  description: 'Um cliente por linha: em que etapa do pós-venda está (coluna Pós-venda do CRM, ou deduzida do texto quando ela está vazia), quem age agora e os documentos da coluna Documentos (links).',
  inputs: ['crm'],
  fn: (crm) => crm.map((r) => { const i = posPasso(r); if (i < 0) return null; const P = POS[i];
    return { Empresa: r['Empresa'], passo: i + 1, total: POS.length, etapa: P.e, quem: P.quem, acao: temCardapio(r) && P.acaoCard ? P.acaoCard : P.acao, cardapio: temCardapio(r), area: P.dep, daColuna: !!semAc(r['Pós-venda']), docs: docLinks(r) }; }).filter(Boolean)
});
dash.calc('depN', {
  title: 'Pendências por área',
  description: 'Soma das pendências da Área de trabalho em cada área: Comercial, Implantação, Financeiro e Suporte.',
  inputs: ['trabalho'],
  fn: (tarefas) => { const imp = ['materiais', 'programacao', 'aprovacao', 'producao', 'liberar'], fin = ['fatura1', 'pag1', 'fatura2', 'pag2', 'mensal'], sup = ['ativos', 'ajustes']; const l = Array.isArray(tarefas) ? tarefas : [];
    const n = (ks) => l.filter((t) => ks.indexOf(t.tarefa) >= 0).length;
    return [{ area: 'imp', n: n(imp) }, { area: 'fin', n: n(fin) }, { area: 'sup', n: n(['ajustes']) }, { area: 'com', n: l.length - n(imp) - n(fin) - n(sup) }]; }
});
/* ---------- Configuração das IAs (planilha separada) ---------- */
dash.loader('config', {
  description: 'Decodifica o CSV da planilha NUVIO | Configuração das IAs: uma linha por chave (Chave, Valor, Quem obedece, O que significa).',
  fn: ({ answer, items }) => {
    const pieces = []; const walk = (v, d) => { if (d > 6 || v == null) return; if (typeof v === 'string') { pieces.push(v); return; } if (Array.isArray(v)) { v.forEach((x) => walk(x, d + 1)); return; } if (typeof v === 'object') Object.keys(v).forEach((k) => walk(v[k], d + 1)); };
    walk(answer, 0); walk(items, 0);
    let csv = null;
    for (const p of pieces) { const t = p.trim(); if (/^Chave,/.test(t)) { csv = t; break; } if (t.length > 40 && /^[A-Za-z0-9+/=\s]+$/.test(t)) { try { const bin = atob(t.replace(/\s+/g, '')); const b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); const x = new TextDecoder('utf-8').decode(b); if (/^﻿?Chave,/.test(x)) { csv = x.replace(/^﻿/, ''); break; } } catch (e) { /* não era base64 */ } } }
    if (!csv) throw new Error('O Google Drive não devolveu a planilha de configuração.');
    const out = []; let row = [], cell = '', q = false;
    for (let i = 0; i < csv.length; i++) { const ch = csv[i]; if (q) { if (ch === '"') { if (csv[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; } else if (ch === '"') q = true; else if (ch === ',') { row.push(cell); cell = ''; } else if (ch === '\n') { row.push(cell); out.push(row); row = []; cell = ''; } else if (ch !== '\r') cell += ch; }
    if (cell || row.length) { row.push(cell); out.push(row); }
    const head = out[0].map((h) => h.trim()); const ix = (h) => head.findIndex((x) => x.indexOf(h) === 0);
    const rows = out.slice(1).filter((r) => (r[0] || '').trim()).map((r) => ({ Chave: r[0].trim(), Valor: (r[ix('Valor')] || '').trim(), Quem: (r[ix('Quem')] || '').trim(), Explica: (r[ix('O que')] || '').trim() }));
    return { columns: ['Chave', 'Valor', 'Quem', 'Explica'], rows };
  }
});
dash.calc('trabalhoN', {
  title: 'Pendências por tarefa',
  description: 'Quantas pendências há em cada tarefa do mapa e o nível mais urgente entre elas (1 = atrasado, 2 = hoje, 3 = na fila).',
  inputs: ['trabalho'],
  fn: (tarefas) => ['novos', 'dup', 'conferir', 'aberturas', 'museAb', 'abEnviadas', 'retornos', 'semresp', 'json', 'previas', 'semlink', 'semret', 'respondeu', 'reunioes', 'propostas', 'docs', 'materiais', 'programacao', 'aprovacao', 'producao', 'liberar', 'fatura1', 'pag1', 'fatura2', 'pag2', 'mensal', 'ativos', 'ajustes'].map((k) => {
    const l = (Array.isArray(tarefas) ? tarefas : []).filter((t) => t.tarefa === k);
    return { tarefa: k, n: l.length, nivel: l.length ? Math.min.apply(null, l.map((t) => t.nivel)) : 0 };
  })
});

/* ---------- Dinheiro: vendas e custos registrados no painel ---------- */
dash.calc('caixa', {
  title: 'Caixa do mês',
  description: 'No mês escolhido no topo: entradas = vendas com status Pago (valor único + mensalidade); custos fixos e variáveis; saldo = entradas − custos.',
  inputs: ['vendas', 'custos'],
  fn: (vendas, custos) => {
    const d = new Date(Date.now() + 9 * 3600e3);
    const mes = (dash.params().mes) || (d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'));
    const num = (v) => { const n = Number(v); return isFinite(n) ? n : 0; };
    const vm = (Array.isArray(vendas) ? vendas : []).filter((v) => String(v.data || '').slice(0, 7) === mes && v.status === 'Pago');
    const cm = (Array.isArray(custos) ? custos : []).filter((c) => String(c.data || '').slice(0, 7) === mes);
    const unicas = vm.reduce((s, v) => s + num(v.valorUnico), 0), mensalidades = vm.reduce((s, v) => s + num(v.mensalidade), 0);
    const fixos = cm.filter((c) => c.categoria === 'Fixo').reduce((s, c) => s + num(c.valor), 0), variaveis = cm.filter((c) => c.categoria !== 'Fixo').reduce((s, c) => s + num(c.valor), 0);
    const entradas = unicas + mensalidades, gastos = fixos + variaveis, mov = entradas + gastos;
    return [{ mes, unicas, mensalidades, fixos, variaveis, entradas, custos: gastos, saldo: entradas - gastos, pctEntradas: mov ? Math.round(entradas / mov * 100) : 0, pctCustos: mov ? Math.round(gastos / mov * 100) : 0 }];
  }
});

dash.calc('meses3', {
  title: 'Entradas e custos, 3 meses',
  description: 'Entradas (vendas pagas) e custos registrados no painel, nos 3 meses até o mês escolhido no topo.',
  inputs: ['vendas', 'custos'],
  fn: (vendas, custos) => {
    const d = new Date(Date.now() + 9 * 3600e3);
    const mes = (dash.params().mes) || (d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'));
    const [y, m] = mes.split('-').map(Number);
    const num = (v) => { const n = Number(v); return isFinite(n) ? n : 0; };
    const nomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const out = [];
    for (let i = 2; i >= 0; i--) {
      const dt = new Date(Date.UTC(y, m - 1 - i, 1)); const k = dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0');
      out.push({ mes: k, nome: nomes[dt.getUTCMonth()],
        entradas: (Array.isArray(vendas) ? vendas : []).filter((v) => String(v.data || '').slice(0, 7) === k && v.status === 'Pago').reduce((s, v) => s + num(v.valorUnico) + num(v.mensalidade), 0),
        custos: (Array.isArray(custos) ? custos : []).filter((c) => String(c.data || '').slice(0, 7) === k).reduce((s, c) => s + num(c.valor), 0) });
    }
    return out;
  }
});

/* ---------- Google Agenda ---------- */
dash.loader('gcal', {
  description: 'Transforma os eventos do Google Agenda em linhas: título, dia, hora de início e fim (horário da agenda) e links do evento e do Meet.',
  fn: ({ answer }) => {
    const a = answer && (answer.events || answer.items || (Array.isArray(answer) ? answer : [])) || [];
    const rows = a.map((e) => {
      const s = e.start || {}, f = e.end || {};
      const st = String(s.dateTime || s.date || e.startTime || ''), en = String(f.dateTime || f.date || e.endTime || '');
      const meet = e.hangoutLink || (((e.conferenceData || {}).entryPoints || [])[0] || {}).uri || '';
      return { id: String(e.id || ''), titulo: e.summary || '(sem título)', dia: st.slice(0, 10), hora: st.length > 10 ? st.slice(11, 16) : '', fim: en.length > 10 ? en.slice(11, 16) : '', link: e.htmlLink || '', meet };
    });
    return { columns: ['id', 'titulo', 'dia', 'hora', 'fim', 'link', 'meet'], rows };
  }
});
/* mês do calendário: começa no mês atual (horário do Japão) */
(function () {
  const p = dash.params();
  const d = new Date(Date.now() + 9 * 3600e3);
  const ini = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - 7 * 864e5), fim = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) + 7 * 864e5);
  const f = (x) => x.toISOString().slice(0, 10) + 'T00:00:00';
  if (!window.np_calIniciado) { window.np_calIniciado = true; if (p.calIni !== f(ini)) dash.setParams({ calIni: f(ini), calFim: f(fim) }); }
})();

/* ---------- Origem, canal e comandos do Muse ---------- */
dash.calc('canais', {
  title: 'Leads por canal de contato',
  description: 'Conta a coluna Canal de contato (WhatsApp, Telefone, Instagram, Facebook, LINE, E-mail). Vazio = Sem canal.',
  inputs: ['crm'],
  fn: (crm) => {
    const ordem = ['WhatsApp', 'Instagram', 'Facebook', 'LINE', 'Telefone', 'E-mail'];
    const c = {}; crm.forEach((r) => { const k = (r['Canal de contato'] || '').trim() || 'Sem canal'; c[k] = (c[k] || 0) + 1; });
    const extra = Object.keys(c).filter((k) => ordem.indexOf(k) < 0 && k !== 'Sem canal');
    return ordem.concat(extra, ['Sem canal']).filter((k) => c[k]).map((k) => ({ canal: k, leads: c[k] }));
  }
});
dash.calc('origens', {
  title: 'Leads por origem',
  description: 'Conta a coluna Origem do lead. Vazio = Não informada.',
  inputs: ['crm'],
  fn: (crm) => {
    const c = {}; crm.forEach((r) => { const k = (r['Origem do lead'] || '').trim() || 'Não informada'; c[k] = (c[k] || 0) + 1; });
    return Object.keys(c).sort((a, b) => (a === 'Não informada') - (b === 'Não informada') || c[b] - c[a]).map((k) => ({ origem: k, leads: c[k] }));
  }
});
dash.calc('comandos', {
  title: 'Comandos para o Muse',
  description: 'Linhas com algo escrito em Comando para o Muse. Status vazio conta como Pendente. Pendentes e erros primeiro.',
  inputs: ['crm'],
  fn: (crm) => {
    const norm = (s) => { s = String(s || '').trim().toLowerCase(); if (!s || /pend/.test(s)) return 'Pendente'; if (/feit|ok|conclu|execut/.test(s)) return 'Feito'; if (/erro|falh/.test(s)) return 'Erro'; if (/andamento|exec/.test(s)) return 'Em andamento'; return s.charAt(0).toUpperCase() + s.slice(1); };
    const peso = { 'Erro': 0, 'Pendente': 1, 'Em andamento': 2, 'Feito': 3 };
    return crm.filter((r) => { const c = (r['Comando para o Muse'] || '').trim(); return c && !/^(instagram|whatsapp|facebook|line|telefone|e-mail)$/i.test(c); }).map((r) => ({ Empresa: r['Empresa'], canal: r['Canal de contato'] || '', comando: r['Comando para o Muse'], status: norm(r['Status do comando']), resultado: r['Resultado / última execução'] || '' }))
      .sort((a, b) => (peso[a.status] ?? 2) - (peso[b.status] ?? 2));
  }
});
dash.calc('fluxo', {
  title: 'Fluxo entre as IAs',
  description: 'Lê a coluna AC (Resultado / última execução) e Notas do Muse: recado CONFERIR DUPLICIDADE = esperando o ChatGPT; outro resultado de duplicidade = conferido; com dúvida = Edson decide. Também conta linhas desalinhadas e leads de origem Instagram.',
  inputs: ['crm'],
  fn: (crm) => {
    let esperando = 0, conferidos = 0, duvidas = 0, duplicatas = 0, desal = 0;
    crm.forEach((r) => {
      if (String(r['Origem do lead'] || '').length > 60 || /^(instagram|whatsapp|facebook|line|telefone|e-mail)$/i.test(String(r['Comando para o Muse'] || '').trim())) desal++;
      const de = dupEstado(r);
      if (de === 'esperando') esperando++; else if (de === 'duvida') duvidas++; else if (de === 'duplicata') duplicatas++; else if (de === 'inedito') conferidos++;
    });
    return [{ esperando, conferidos, duvidas, duplicatas, desal }];
  }
});
dash.calc('museKpi', {
  title: 'Resumo dos comandos do Muse',
  description: 'Quantos comandos estão pendentes, feitos e com erro.',
  inputs: ['comandos'],
  fn: (cmds) => { const l = Array.isArray(cmds) ? cmds : []; return [{ total: l.length, pendentes: l.filter((c) => c.status === 'Pendente' || c.status === 'Em andamento').length, feitos: l.filter((c) => c.status === 'Feito').length, erros: l.filter((c) => c.status === 'Erro').length }]; }
});

