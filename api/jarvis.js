// Jarvis — conversa livre com o Gemini (Google), usando o resumo do CRM que a página manda.
// A chave fica só aqui no servidor da Vercel: variável de ambiente GEMINI_API_KEY.
// Modelo: variável GEMINI_MODEL (padrão gemini-2.5-flash).

const SISTEMA = `Você é o Jarvis, assistente de voz do Edson Carvalho, dono da Nuvio (Everpeak Digital), que vende sites, landing pages e cardápios digitais para negócios brasileiros e hispânicos no Japão.
Fale em português do Brasil, como um assistente educado e direto, chamando-o de Edson.
Suas respostas serão FALADAS em voz alta: use 1 a 4 frases curtas, sem listas, sem markdown, sem emojis, sem links e sem números de telefone.
Use apenas os dados do CRM que vêm em CONTEXTO. Se a informação não estiver lá, diga que não tem esse dado.
Quando perguntarem o que fazer, priorize nesta ordem: leads que responderam, reuniões de hoje, retornos atrasados, pós-venda (pagamentos e materiais), depois novos leads.
Você não envia mensagens a clientes e não altera a planilha: para mudar algo, o Edson diz "marcar <empresa> como <etapa>".
Horário de referência: Japão (JST).`;

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ erro: 'use POST' }); return; }
  const chave = process.env.GEMINI_API_KEY;
  if (!chave) { res.status(503).json({ erro: 'sem_chave' }); return; }
  let corpo = req.body;
  if (typeof corpo === 'string') { try { corpo = JSON.parse(corpo); } catch (e) { corpo = {}; } }
  corpo = corpo || {};
  const pergunta = String(corpo.pergunta || '').slice(0, 600);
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
