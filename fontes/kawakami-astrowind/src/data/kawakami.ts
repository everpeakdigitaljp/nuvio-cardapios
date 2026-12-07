// Conteúdo da prévia demonstrativa da Indústria Kawakami (PT e JA).
// Fonte: briefing de 07/12/2026. Nada aqui é número, cliente ou certificado inventado.
// Fotos: Pexels (licença gratuita), ilustrativas até chegarem as fotos reais da Kawakami.

const px = (id: number, w = 1200, slug?: string) =>
  `https://images.pexels.com/photos/${id}/${slug ?? `pexels-photo-${id}`}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

export const WA_NUM = '819092510716';
export const wa = (text: string) => `https://wa.me/${WA_NUM}?text=${encodeURIComponent(text)}`;
export const IG = 'https://www.instagram.com/industria_kawakami/';
export const EVENTO = 'https://evento.businessconnection.jp/business-matching-participantes/';

export const IMG = {
  hero: { src: px(34039390, 1600), width: 1600, height: 1067 },
  sobre: { src: px(15209789, 1000), width: 1000, height: 1000 },
  etapas: { src: px(29543207, 1000), width: 1000, height: 1000 },
  projetos: [
    { src: px(29274538, 900), width: 900, height: 600 },
    { src: px(14890007, 900), width: 900, height: 600 },
    { src: px(1766682, 900), width: 900, height: 600 },
  ],
  galeria: [
    { src: px(37554328, 900), width: 900, height: 600 },
    { src: px(36003987, 900), width: 900, height: 600 },
    { src: px(5313711, 900), width: 900, height: 600 },
    { src: px(29385994, 900), width: 900, height: 600 },
    { src: px(36003978, 900), width: 900, height: 600 },
    { src: px(73833, 900, 'weld-hot-soldering-radio-welder-73833'), width: 900, height: 600 },
  ],
};

const T = {
  pt: {
    lang: 'pt-BR',
    title: 'Alta serralheria e soldagem sob medida em Kakegawa',
    aviso: 'Prévia demonstrativa · imagens ilustrativas até recebermos as fotos da Kawakami',
    nav: { servicos: 'Serviços', projetos: 'Projetos', processo: 'Como funciona', sobre: 'Sobre', faq: 'Dúvidas' },
    outroIdioma: { text: '日本語', href: 'ja/' },
    cta: 'Pedir orçamento',
    waMsg:
      'Olá! Vi a página da Indústria Kawakami e gostaria de pedir um orçamento.\nO que preciso fazer:\nCidade onde será o serviço:\nMedidas aproximadas, se já tiver:\nPosso mandar fotos de referência por aqui.',
    hero: {
      tagline: 'Alta serralheria · Desde 2022',
      title: 'Alta serralheria e <span class="text-primary">soldagem sob medida</span> em Kakegawa',
      subtitle: 'Projetos em aço para indústrias, comércios e residências.',
      btn1: 'Pedir orçamento pelo WhatsApp',
      btn2: 'Ver projetos',
      alt: 'Soldador trabalhando com faíscas (imagem ilustrativa)',
    },
    stats: [
      { amount: '2022', title: 'Ano de fundação', icon: 'tabler:calendar' },
      { amount: 'Sob medida', title: 'Cada projeto para o seu uso', icon: 'tabler:ruler-measure' },
      { amount: 'PT · JP', title: 'Atendimento em português e japonês', icon: 'tabler:language' },
      { amount: 'Kakegawa', title: 'Base em Shizuoka', icon: 'tabler:map-pin' },
    ],
    servicos: {
      tagline: 'Serviços',
      title: 'O que a Kawakami faz',
      subtitle: 'Serralheria para projetos industriais, comerciais e residenciais.',
      items: [
        { title: 'Soldagem e serralheria', description: 'Juntas, peças e reparos em aço, na oficina ou no local.', icon: 'tabler:flame' },
        { title: 'Estruturas metálicas', description: 'Estruturas sob medida, da fabricação à montagem.', icon: 'tabler:building-factory-2' },
        { title: 'Móveis industriais', description: 'Balcões, bancadas e estruturas de apoio em aço.', icon: 'tabler:table' },
        { title: 'Contêineres personalizados', description: 'Contêineres adaptados para o uso que você precisa.', icon: 'tabler:container' },
        { title: 'Food trucks', description: 'Fabricação e adaptação de unidades móveis.', icon: 'tabler:truck' },
        { title: 'Reformas e manutenção', description: 'Reparos e reforços em estruturas existentes.', icon: 'tabler:tool' },
      ],
    },
    projetos: {
      tagline: 'Projetos',
      title: 'Tipos de projeto',
      subtitle: 'Exemplos ilustrativos. Os trabalhos reais da Kawakami entram aqui quando as fotos forem enviadas.',
      items: [
        { title: 'Estrutura metálica', description: 'Vigas e colunas soldadas na oficina e montadas na obra.', tags: ['Estruturas', 'Exemplo ilustrativo'] },
        { title: 'Contêiner adaptado', description: 'Aberturas, reforços e acabamento para um novo uso.', tags: ['Contêineres', 'Exemplo ilustrativo'] },
        { title: 'Food truck', description: 'Estrutura e acabamento para venda na rua.', tags: ['Food trucks', 'Exemplo ilustrativo'] },
      ],
    },
    etapas: {
      tagline: 'Como funciona',
      title: 'Do pedido à entrega',
      items: [
        { title: 'Contato', description: 'Mande pelo WhatsApp o que precisa, a cidade, as medidas e fotos ou desenhos de referência.', icon: 'tabler:brand-whatsapp' },
        { title: 'Orçamento', description: 'A Kawakami analisa o pedido e responde com a proposta.', icon: 'tabler:file-invoice' },
        { title: 'Fabricação na oficina', description: 'Corte, solda e acabamento feitos na oficina.', icon: 'tabler:flame' },
        { title: 'Entrega e montagem', description: 'A estrutura é entregue e montada no local.', icon: 'tabler:truck-delivery' },
      ],
      alt: 'Soldador na oficina (imagem ilustrativa)',
    },
    sobre: {
      tagline: 'Sobre',
      title: 'Da oficina à obra',
      content:
        'A Indústria Kawakami desenvolve projetos em aço para clientes industriais, comerciais e residenciais. Com base em Kakegawa, Shizuoka, reúne soldagem e serralheria sob medida para diferentes tipos de projeto.<br><br>Tudo começou com pequenos serviços de solda que Alexandre e Satiko Kawakami faziam para ajudar amigos. Hoje as estruturas são soldadas na oficina e entregues montadas na obra.',
      items: [
        { title: 'Empresa', description: '合同会社川上工業 (Indústria Kawakami)' },
        { title: 'Fundação', description: '2022' },
        { title: 'Base', description: 'Kakegawa, Shizuoka' },
        { title: 'Clientes', description: 'Indústrias, comércios e residências' },
        { title: 'Idiomas', description: 'Português e japonês' },
        { title: 'Eventos', description: `<a class="underline" href="${EVENTO}" target="_blank" rel="noopener">Business Matching · Business Connection 2026</a> (21 e 22/11/2026, Nishio, Aichi)` },
      ],
      alt: 'Soldador trabalhando em oficina (imagem ilustrativa)',
    },
    galeria: { tagline: 'Galeria', title: 'Solda, aço e estrutura', subtitle: 'Imagens ilustrativas. Serão trocadas pelas fotos reais da Kawakami.' },
    faq: {
      tagline: 'Dúvidas',
      title: 'Perguntas frequentes',
      items: [
        { title: 'Como peço um orçamento?', description: 'Pelo WhatsApp. Diga o que precisa, a cidade e as medidas aproximadas. Fotos de referência ajudam.' },
        { title: 'Posso mandar desenho ou projeto?', description: 'Sim. Fotos, desenhos e projetos ajudam a preparar o orçamento. Envie pelo WhatsApp.' },
        { title: 'Fazem peça única, sob medida?', description: 'Sim. Cada projeto é feito sob medida para o uso do cliente.' },
        { title: 'Atendem em português?', description: 'Sim. O atendimento é em português e em japonês.' },
        { title: 'Quais regiões vocês atendem?', description: 'A base é em Kakegawa, Shizuoka. Consulte a sua região pelo WhatsApp.' },
      ],
    },
    final: { title: 'Tem um projeto em aço?', subtitle: 'Mande o que precisa, a cidade e as medidas aproximadas. A Kawakami responde pelo WhatsApp.' },
    footer: 'Indústria Kawakami · 合同会社川上工業 · Kakegawa, Shizuoka · Prévia demonstrativa feita pela Nuvio · imagens ilustrativas (Pexels)',
  },
  ja: {
    lang: 'ja',
    title: '掛川のオーダーメイド金属加工・溶接',
    aviso: 'デモ版プレビュー・画像はイメージです（実際の写真に差し替え予定）',
    nav: { servicos: '事業内容', projetos: '施工事例', processo: 'ご依頼の流れ', sobre: '会社概要', faq: 'よくある質問' },
    outroIdioma: { text: 'Português', href: '../' },
    cta: '見積もりを相談',
    waMsg:
      '川上工業のページを見て、お見積もりの相談をしたくご連絡しました。\nご相談内容：\n施工場所（市町村）：\nおおよその寸法（分かる範囲で）：\n必要に応じて参考写真をお送りします。',
    hero: {
      tagline: '金属加工・溶接 · 2022年創業',
      title: '掛川の<span class="text-primary">オーダーメイド</span>金属加工・溶接',
      subtitle: '工場・店舗・住宅向けの鉄骨加工と溶接に対応します。',
      btn1: 'WhatsAppで見積もりを相談',
      btn2: '施工事例を見る',
      alt: '火花を散らす溶接作業（イメージ）',
    },
    stats: [
      { amount: '2022', title: '創業', icon: 'tabler:calendar' },
      { amount: 'オーダーメイド', title: '用途に合わせて一点ずつ製作', icon: 'tabler:ruler-measure' },
      { amount: 'JP · PT', title: '日本語・ポルトガル語で対応', icon: 'tabler:language' },
      { amount: '掛川市', title: '静岡県を拠点に', icon: 'tabler:map-pin' },
    ],
    servicos: {
      tagline: '事業内容',
      title: '川上工業の仕事',
      subtitle: '工場・店舗・住宅のための金属加工。',
      items: [
        { title: '溶接・金属加工', description: '鋼材の接合・部品製作・修理を工場または現場で。', icon: 'tabler:flame' },
        { title: '鉄骨構造', description: '設計に合わせた鉄骨を製作から組立まで。', icon: 'tabler:building-factory-2' },
        { title: 'インダストリアル家具', description: 'カウンター、作業台、スチール什器。', icon: 'tabler:table' },
        { title: 'コンテナ改造', description: '用途に合わせたコンテナのカスタマイズ。', icon: 'tabler:container' },
        { title: 'キッチンカー製作', description: '移動販売車の製作・改造。', icon: 'tabler:truck' },
        { title: '改修・メンテナンス', description: '既存構造物の補修・補強。', icon: 'tabler:tool' },
      ],
    },
    projetos: {
      tagline: '施工事例',
      title: '対応できる施工',
      subtitle: '掲載画像はイメージです。川上工業の実際の施工写真に差し替え予定です。',
      items: [
        { title: '鉄骨構造', description: '工場で溶接し、現場で組み立てます。', tags: ['鉄骨', 'イメージ'] },
        { title: 'コンテナ改造', description: '開口・補強・仕上げで新しい用途に。', tags: ['コンテナ', 'イメージ'] },
        { title: 'キッチンカー', description: '移動販売のための車体製作。', tags: ['キッチンカー', 'イメージ'] },
      ],
    },
    etapas: {
      tagline: 'ご依頼の流れ',
      title: 'ご相談から納品まで',
      items: [
        { title: 'ご相談', description: 'WhatsAppで内容・場所・寸法、参考写真や図面をお送りください。', icon: 'tabler:brand-whatsapp' },
        { title: 'お見積もり', description: '内容を確認し、お見積もりをご提示します。', icon: 'tabler:file-invoice' },
        { title: '工場で製作', description: '切断・溶接・仕上げを工場で行います。', icon: 'tabler:flame' },
        { title: '納品・組立', description: '現場へ納品し、組み立てます。', icon: 'tabler:truck-delivery' },
      ],
      alt: '工場での溶接作業（イメージ）',
    },
    sobre: {
      tagline: '会社概要',
      title: '工場から現場へ',
      content:
        '川上工業は、工場・店舗・住宅のお客様に向けて鉄の製品を手がけています。静岡県掛川市を拠点に、溶接とオーダーメイドの金属加工をお届けします。<br><br>アレシャンドレとサチコ・カワカミが友人のために小さな溶接を手伝ったことから始まりました。現在は工場で溶接した鉄骨を現場で組み立てて納品しています。',
      items: [
        { title: '会社名', description: '合同会社川上工業' },
        { title: '設立', description: '2022年' },
        { title: '所在地', description: '静岡県掛川市' },
        { title: '対応分野', description: '工場・店舗・住宅' },
        { title: '対応言語', description: '日本語・ポルトガル語' },
        { title: 'イベント', description: `<a class="underline" href="${EVENTO}" target="_blank" rel="noopener">Business Connection 2026 ビジネスマッチング</a> 参加（2026年11月21–22日・愛知県西尾市）` },
      ],
      alt: '工場で溶接する職人（イメージ）',
    },
    galeria: { tagline: 'ギャラリー', title: '溶接・鉄骨・構造', subtitle: '画像はイメージです。実際の写真に差し替え予定です。' },
    faq: {
      tagline: 'よくある質問',
      title: 'よくある質問',
      items: [
        { title: '見積もりはどう依頼しますか？', description: 'WhatsAppでご相談ください。内容・場所・おおよその寸法をお知らせください。参考写真があるとスムーズです。' },
        { title: '図面や設計図を送れますか？', description: 'はい。写真・図面・設計図があるとお見積もりがスムーズです。WhatsAppでお送りください。' },
        { title: '一点物のオーダーメイドはできますか？', description: 'はい。用途に合わせて一点ずつ製作します。' },
        { title: '日本語で相談できますか？', description: 'はい。日本語とポルトガル語で対応します。' },
        { title: '対応エリアは？', description: '静岡県掛川市を拠点としています。エリアはWhatsAppでお問い合わせください。' },
      ],
    },
    final: { title: '鉄のご相談はお気軽に', subtitle: '内容・場所・寸法をお送りください。WhatsAppでお返事します。' },
    footer: '川上工業 · Indústria Kawakami · 静岡県掛川市 · デモ制作：Nuvio · 画像はイメージ（Pexels）· 日本語は確認中',
  },
};

export type Lang = keyof typeof T;
export const getT = (l: Lang) => T[l];
