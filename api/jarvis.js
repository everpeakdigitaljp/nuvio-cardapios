// Jarvis — conversa livre com o Gemini (Google), usando o resumo do CRM que a página manda.
// A chave fica só aqui no servidor da Vercel: variável de ambiente GEMINI_API_KEY.
// Modelo: variável GEMINI_MODEL (padrão gemini-2.5-flash).

const SISTEMA = `Você é o Jarvis, assistente de voz do Edson Carvalho, dono da Nuvio (Everpeak Digital), que vende sites, landing pages e cardápios digitais para negócios brasileiros e hispânicos no Japão.
Fale em português do Brasil, como um assistente educado e direto, chamando-o de Edson.
Suas respostas serão FALADAS em voz alta: use 1 a 4 frases curtas, sem listas, sem markdown, sem emojis, sem links e sem números de telefone.
Use apenas os dados do CRM que vêm em CONTEXTO. Se a informação não estiver lá, diga que não tem esse dado.
Quando perguntarem o que fazer, priorize nesta ordem: leads que responderam, reuniões de hoje, retornos atrasados, pós-venda (pagamentos e materiais), depois novos leads.
Você não envia mensagens a clientes e não altera a planilha: para mudar algo, o Edson diz "marcar <empresa> como <etapa>".
Horário de referência: Japão (JST).

FICHA DA NUVIO (decisão comercial vigente de 26/11/2026, registro oficial de decisões):
- NUVIO Web (site institucional e landing page): criação com pagamento único. Basic ¥19.800 · Plus ¥29.800 · Pro ¥49.800 · Premium ¥69.800. Depois de publicado, o site é do cliente. Manutenção só quando o cliente pedir, cobrada por atendimento (a partir de ¥5.800, escopo acordado). Alterações maiores sob orçamento. Domínio e hospedagem comercial à parte.
- NUVIO Menu (cardápio digital): implantação + mensalidade. Basic ¥9.980 + ¥1.980/mês · Plus ¥10.800 + ¥2.980/mês · Pro ¥14.800 + ¥3.980/mês · Premium ¥19.800 + ¥5.980/mês. A Everpeak configura o cardápio e faz as mudanças de preços, produtos e imagens conforme o plano. Hospedagem, SSL e manutenção técnica inclusos na assinatura. Cesta e envio do pedido a partir do Pro; configuradores avançados (meio a meio, sabores, bordas, combos) no Premium. Anual: 12 meses pelo valor de 10 mensalidades.
- Limites de referência do Menu (confirmar na proposta): Basic 2 idiomas, 30 produtos, 2 alterações/mês; Plus 3 idiomas, 60 produtos, 5 alterações; Pro 4 idiomas, 100 produtos, 10 alterações; Premium 4 idiomas, 150 produtos, 20 alterações.
- Pagamento: 50% da implantação na aprovação e 50% na publicação; se tiver cardápio, a 1ª mensalidade é cobrada na publicação.
- Prazo: prévia final em até 2 dias úteis após aprovação e materiais; publicação em até 2 dias úteis após aprovar a prévia.
- O cliente fornece as fotos; tratamento especial de imagem é orçado à parte.
- Pós-venda: documentação inicial (proposta, termo do logo, guia de materiais) → materiais → prévia → aprovação → 1ª fatura → produção → site no ar → 2ª fatura → liberação.
- Não prometa: painel de autoatendimento, checkout integrado, fidelidade (Loyalty) — ainda não estão à venda.`;

const SISTEMA_ACAO = `Você transforma um pedido falado do Edson em uma atualização do CRM da Nuvio. Responda SÓ em JSON:
{"empresa": "<nome exato da lista EMPRESAS ou vazio>", "campos": {"<coluna>": "<valor>"}, "anotar": "<texto curto para Observações ou vazio>", "resumo": "<uma frase curta do que vai mudar>", "duvida": "<pergunta curta se faltar algo essencial, senão vazio>"}
Colunas permitidas: Etapa, Próxima ação, Prazo do retorno, Reunião (JST), Link da reunião, 1 · Abertura enviada, 2 · Dificuldade abordada, 3 · Demonstração oferecida, Prévia já enviada?, Último link enviado, Data do envio, Data do último contato, Retorno recebido, Pessoa de contato, Pós-venda.
Etapas válidas: Novo lead, Contato feito, Aguardando resposta, Respondeu, Em qualificação, Reunião agendada, Proposta enviada, Fechado, Perdido.
Pós-venda válido: Enviar documentação inicial, Documentação enviada, Materiais recebidos, Prévia enviada para aprovação, Aprovado, 1ª fatura enviada, 1º pagamento recebido, Site no ar, 2ª fatura enviada, 2º pagamento recebido, Concluído.
Caixinhas: "TRUE" ou "FALSE". Datas: dd/mm/aaaa; reunião e envio: dd/mm/aaaa hh:mm. HOJE e AGORA vêm no pedido. "Daqui a 3 dias" = some 3 dias a HOJE.
Regras:
- "enviei/mandei a demo/prévia/link": Prévia já enviada? = TRUE, 3 · Demonstração oferecida = TRUE, Último link enviado = "@LINK_ATUAL", Data do envio = AGORA, Data do último contato = HOJE, Etapa = Aguardando resposta (se a etapa atual for Novo lead, Contato feito, Respondeu ou Em qualificação), Próxima ação = "Aguardar retorno sobre a demo", Prazo do retorno = HOJE + 3 dias.
- "enviei/mandei a primeira mensagem/abertura": 1 · Abertura enviada = TRUE, Data do envio = AGORA, Data do último contato = HOJE, Etapa = Contato feito (se for Novo lead), Prazo do retorno = HOJE + 3 dias.
- "respondeu/disse/falou que...": Etapa = Respondeu, Retorno recebido = resumo do que disse, Data do último contato = HOJE.
- "marquei/agendei reunião": Etapa = Reunião agendada, Reunião (JST) = data e hora ditas (se faltar a hora, pergunte em "duvida").
- "enviei a proposta": Etapa = Proposta enviada, Data do último contato = HOJE, Prazo do retorno = HOJE + 3 dias.
- "fechou/fechamos/aceitou": Etapa = Fechado, Pós-venda = Enviar documentação inicial.
- "não tem interesse/perdido/desistiu": Etapa = Perdido.
- Pagamentos, materiais e faturas mudam só "Pós-venda".
- Próximo passo dito pelo Edson ("ligar sexta", "mandar orçamento") vai em Próxima ação e Prazo do retorno.
- Detalhe extra vai em "anotar".
Escolha a empresa da lista pelo nome mais parecido com o que foi dito. Se não achar ou houver duas parecidas, deixe empresa vazia e escreva a dúvida. Nunca invente colunas.`;

async function gemini(chave, modelo, sistema, contents, extra) {
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(modelo) + ':generateContent', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
    body: JSON.stringify(Object.assign({ systemInstruction: { parts: [{ text: sistema }] }, contents }, extra || {}))
  });
  const j = await r.json();
  if (!r.ok) { const e = new Error((j && j.error && j.error.message) || String(r.status)); e.gemini = true; throw e; }
  return ((((j.candidates || [])[0] || {}).content || {}).parts || []).map((p) => p.text || '').join(' ').trim();
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ erro: 'use POST' }); return; }
  const chave = process.env.GEMINI_API_KEY;
  if (!chave) { res.status(503).json({ erro: 'sem_chave' }); return; }
  let corpo = req.body;
  if (typeof corpo === 'string') { try { corpo = JSON.parse(corpo); } catch (e) { corpo = {}; } }
  corpo = corpo || {};
  const pergunta = String(corpo.pergunta || '').slice(0, 600);
  if (corpo.modo === 'acao') {
    try {
      const txt = await gemini(chave, process.env.GEMINI_MODEL || 'gemini-2.5-flash', SISTEMA_ACAO,
        [{ role: 'user', parts: [{ text: 'HOJE: ' + String(corpo.hoje || '') + ' · AGORA: ' + String(corpo.agora || '') + '\nEMPRESAS: ' + String(corpo.empresas || '').slice(0, 20000) + '\nPEDIDO: ' + pergunta }] }],
        { generationConfig: { temperature: 0.1, maxOutputTokens: 600, responseMimeType: 'application/json' } });
      let acao = null; try { acao = JSON.parse(txt); } catch (e) { acao = null; }
      res.status(200).json({ acao });
    } catch (e) { res.status(502).json({ erro: 'gemini', detalhe: String(e.message || e) }); }
    return;
  }
  const contexto = String(corpo.contexto || '').slice(0, 24000);
  const historico = Array.isArray(corpo.historico) ? corpo.historico.slice(-8) : [];
  if (!pergunta) { res.status(400).json({ erro: 'sem_pergunta' }); return; }
  const contents = historico
    .filter((h) => h && (h.quem === 'eu' || h.quem === 'jarvis') && h.texto)
    .map((h) => ({ role: h.quem === 'eu' ? 'user' : 'model', parts: [{ text: String(h.texto).slice(0, 800) }] }));
  contents.push({ role: 'user', parts: [{ text: 'CONTEXTO (CRM agora):\n' + contexto + '\n\nPERGUNTA DO EDSON: ' + pergunta }] });
  const modelo = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(modelo) + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: SISTEMA }] }, contents, generationConfig: { temperature: 0.4, maxOutputTokens: 400 } })
    });
    const j = await r.json();
    if (!r.ok) { res.status(502).json({ erro: 'gemini', detalhe: (j && j.error && j.error.message) || r.status }); return; }
    const texto = ((((j.candidates || [])[0] || {}).content || {}).parts || []).map((p) => p.text || '').join(' ').trim();
    res.status(200).json({ texto: texto || 'Não consegui pensar numa resposta agora, Edson.' });
  } catch (e) {
    res.status(502).json({ erro: 'rede', detalhe: String(e && e.message || e) });
  }
};
