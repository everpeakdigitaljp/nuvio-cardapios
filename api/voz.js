// Jarvis — voz humana pelo Gemini (texto → áudio WAV). Usa a mesma chave GEMINI_API_KEY.
// Modelo: variável GEMINI_TTS_MODEL (padrão gemini-2.5-flash-preview-tts).
const VOZES = ['Charon', 'Orus', 'Puck', 'Fenrir', 'Iapetus', 'Algenib', 'Kore', 'Aoede', 'Leda', 'Zephyr', 'Sulafat', 'Achernar'];

function wav(pcm, taxa) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(taxa, 24); h.writeUInt32LE(taxa * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ erro: 'use POST' }); return; }
  const chave = process.env.GEMINI_API_KEY;
  if (!chave && !process.env.GOOGLE_TTS_KEY) { res.status(503).json({ erro: 'sem_chave' }); return; }
  let corpo = req.body;
  if (typeof corpo === 'string') { try { corpo = JSON.parse(corpo); } catch (e) { corpo = {}; } }
  corpo = corpo || {};
  const texto = String(corpo.texto || '').slice(0, 1200);
  const voz = VOZES.indexOf(corpo.voz) >= 0 ? corpo.voz : 'Charon';
  if (!texto) { res.status(400).json({ erro: 'sem_texto' }); return; }
  /* 1º: Google Cloud Text-to-Speech (1 milhão de caracteres grátis por mês), se houver GOOGLE_TTS_KEY */
  const chaveCloud = process.env.GOOGLE_TTS_KEY;
  if (chaveCloud) {
    const FEM = ['Kore', 'Aoede', 'Leda', 'Zephyr', 'Sulafat', 'Achernar'];
    const tentativas = ['pt-BR-Chirp3-HD-' + voz, FEM.indexOf(voz) >= 0 ? 'pt-BR-Neural2-A' : 'pt-BR-Neural2-B'];
    for (const nome of tentativas) {
      try {
        const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chaveCloud },
          body: JSON.stringify({ input: { text: texto }, voice: { languageCode: 'pt-BR', name: nome }, audioConfig: { audioEncoding: 'MP3', speakingRate: 1.05 } })
        });
        const j = await r.json();
        if (r.ok && j.audioContent) { res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('X-Voz', nome); res.status(200).send(Buffer.from(j.audioContent, 'base64')); return; }
      } catch (e) { /* tenta a próxima */ }
    }
  }
  /* 2º: voz do Gemini (o plano grátis permite poucas falas por dia) */
  if (!chave) { res.status(503).json({ erro: 'sem_chave' }); return; }
  const modelo = process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts';
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(modelo) + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Fale em português do Brasil, com voz natural, calma e confiante, como um assistente pessoal: ' + texto }] }],
        generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voz } } } }
      })
    });
    const j = await r.json();
    if (!r.ok) { const m = (j && j.error && j.error.message) || String(r.status); res.status(502).json({ erro: /quota|rate|exceed/i.test(m) ? 'cota' : 'gemini', detalhe: m }); return; }
    const parte = ((((j.candidates || [])[0] || {}).content || {}).parts || []).find((p) => p.inlineData && p.inlineData.data);
    if (!parte) { res.status(502).json({ erro: 'sem_audio' }); return; }
    const m = String(parte.inlineData.mimeType || '').match(/rate=(\d+)/);
    const audio = wav(Buffer.from(parte.inlineData.data, 'base64'), m ? +m[1] : 24000);
    res.setHeader('Content-Type', 'audio/wav');
    res.status(200).send(audio);
  } catch (e) {
    res.status(502).json({ erro: 'rede', detalhe: String(e && e.message || e) });
  }
};
