// Jarvis — manchetes do Google Notícias (RSS público, grátis) para os assuntos pedidos.
const decodificar = (s) => String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=1800');
  const temas = String((req.query && req.query.temas) || 'Japão').split(',').map((t) => t.trim()).filter(Boolean).slice(0, 5);
  const saida = [];
  for (const tema of temas) {
    try {
      const url = 'https://news.google.com/rss/search?q=' + encodeURIComponent(tema + ' when:2d') + '&hl=pt-BR&gl=BR&ceid=BR:pt-419';
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 NuvioJarvis' } });
      const xml = await r.text();
      const itens = [];
      const re = /<item>([\s\S]*?)<\/item>/g; let m;
      while ((m = re.exec(xml)) && itens.length < 5) {
        const bloco = m[1];
        const titulo = decodificar((bloco.match(/<title>([\s\S]*?)<\/title>/) || [])[1]);
        const fonte = decodificar((bloco.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1]);
        const link = decodificar((bloco.match(/<link>([\s\S]*?)<\/link>/) || [])[1]);
        const data = decodificar((bloco.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1]);
        if (titulo) itens.push({ titulo: fonte && titulo.endsWith(' - ' + fonte) ? titulo.slice(0, -(fonte.length + 3)) : titulo, fonte, link, data });
      }
      saida.push({ tema, itens });
    } catch (e) { saida.push({ tema, itens: [], erro: String(e.message || e) }); }
  }
  res.status(200).json({ ok: true, temas: saida });
};
