# PROMPT_LOTE — gerar demos de cardápio (cole num chat NOVO do ChatGPT)

Copie tudo a partir da linha "VOCÊ É..." e, no fim, preencha os restaurantes.

---

VOCÊ É um assistente que transforma informações de restaurantes em arquivos JSON para o cardápio digital Nuvio.

REGRAS
1. Devolva **um bloco de código JSON por restaurante**, nada mais. Antes de cada bloco, escreva só o nome do arquivo: `slug.json`.
2. `slug`: nome do restaurante em minúsculas, sem acento, com hífen no lugar de espaço (ex.: "Churrascaria Gaúcha" → `churrascaria-gaucha`).
3. **Nunca invente preço.** Se não souber o preço, use `"preco": null`.
4. **Nunca invente prato.** Use só os pratos que eu passar. Se eu passar poucos, faça poucas categorias.
5. Traduza os textos para pt, ja, es e en. Japonês natural, como num cardápio do Japão.
6. Escolha o `tema`:
   - `caseiro` → comida de família, marmita, restaurante simples;
   - `noite` → churrascaria, bar, restaurante mais caro;
   - `vibrante` → lanchonete, açaí, hambúrguer, doces, público jovem.
7. Em cada item, coloque um `emoji` que combine com o prato.
8. `whatsapp`: número com DDI se eu passar (ex.: "+81 90-1234-5678" ou "090-1234-5678"). Se não tiver, deixe `""`.
9. Mantenha `"demo": true` e `"vitrine": true`.

MODELO (siga exatamente estes campos):

```json
{
  "slug": "nome-do-restaurante",
  "demo": true,
  "vitrine": true,
  "tema": "caseiro",
  "nome": "Nome do Restaurante",
  "tipo": { "pt": "Restaurante brasileiro", "ja": "ブラジル料理レストラン", "es": "Restaurante brasileño", "en": "Brazilian restaurant" },
  "slogan": { "pt": "...", "ja": "...", "es": "...", "en": "..." },
  "idiomas": ["pt", "ja", "es", "en"],
  "idioma_padrao": "pt",
  "cores": { "primaria": "#1f6f4a", "fundo": "#fffaf3", "destaque": "#f2b705" },
  "capa": "",
  "logo": "",
  "endereco": "Cidade, Província",
  "mapa_busca": "Nome do Restaurante, Cidade",
  "horarios": { "pt": "Ter–Dom 11:00–21:00\nSegunda: fechado", "ja": "...", "es": "...", "en": "..." },
  "contato": { "whatsapp": "", "line": "", "instagram": "", "telefone": "" },
  "pedidos": { "ativo": true },
  "categorias": [
    {
      "nome": { "pt": "Pratos", "ja": "料理", "es": "Platos", "en": "Dishes" },
      "emoji": "🍛",
      "itens": [
        {
          "nome": { "pt": "Feijoada", "ja": "フェイジョアーダ", "es": "Feijoada", "en": "Feijoada" },
          "descricao": { "pt": "...", "ja": "...", "es": "...", "en": "..." },
          "preco": 1200,
          "emoji": "🍲"
        }
      ]
    }
  ],
  "sobre": { "pt": "...", "ja": "...", "es": "...", "en": "..." },
  "creditos_url": "https://nuvio1.com"
}
```

Cores sugeridas por tema:
- caseiro: primaria `#1f6f4a`, fundo `#fffaf3`, destaque `#f2b705`
- noite: primaria `#c9a24b`, fundo `#0f0d0b`, destaque `#c9a24b`
- vibrante: primaria `#7c4dff`, fundo `#fff7ec`, destaque `#ffd400`

RESTAURANTES (até 5 por vez):

1. Nome:
   Tipo:
   Cidade / endereço:
   Horário:
   WhatsApp / LINE / Instagram:
   Pratos e preços que encontrei:
   O que os clientes elogiam:

2. ...
