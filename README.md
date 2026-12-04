# Nuvio — cardápios de demonstração

Cada restaurante é **um arquivo** na pasta `clientes/`. O link dele é o nome do arquivo:

| Arquivo | Link |
|---|---|
| `clientes/brasa-nobre.json` | `https://nuvio-cardapios.vercel.app/brasa-nobre` |
| `clientes/tropical-acai.json` | `https://nuvio-cardapios.vercel.app/tropical-acai` |
| `clientes/exemplo.json` | `https://nuvio-cardapios.vercel.app/` (página inicial) |

## Publicar uma demo nova (2 minutos, pelo navegador)

1. Gere o arquivo com o **PROMPT_LOTE.md** no ChatGPT (chat novo).
2. Confira: nome certo, preços iguais aos da fonte, nenhum prato inventado.
3. No GitHub, abra a pasta **clientes** → **Add file** → **Create new file**.
4. Nome do arquivo: `slug.json` (ex.: `churrascaria-gaucha.json`). Cole o conteúdo → **Commit changes**.
5. Em cerca de 1 minuto o link está no ar. Teste no celular: troque o idioma, adicione 2 itens, envie o pedido para o **seu** WhatsApp.

## Truques

- **Trocar o estilo pelo link:** `.../brasa-nobre?tema=vibrante` (caseiro, noite ou vibrante).
- **Cliente fechou:** no arquivo dele, troque `"demo": true` por `false` e `"vitrine": true` por `false`. Some a faixa de demonstração e os botões de estilo.
- **Foto do prato:** em cada item, `"foto": "https://...jpg"`. Sem foto, aparece o emoji.
- **Capa:** `"capa": "https://...jpg"` (foto do restaurante, horizontal).
- **Preço desconhecido:** `"preco": null` (não aparece preço).
- **Número do Japão:** pode escrever `090-1234-5678`; o sistema converte para +81 sozinho.

## Monte o seu (açaí, poke, lanche…)

Um item com `"montagem"` vira um montador: o cliente escolhe o tamanho e os complementos, e o preço soma sozinho. Veja o exemplo em `clientes/tropical-acai.json` (item "Monte seu açaí").

- `tamanhos`: lista de `{ "nome": "500 ml", "preco": 1080 }`.
- `grupos`: cada grupo tem `nome`, `max` (quantos pode escolher; `1` = escolha única) e `opcoes`.
- Cada opção: `nome`, `emoji` e, se for paga, `preco` (o valor a mais). Sem `preco` = grátis.

## Recibo

Ao tocar em "Enviar pelo WhatsApp", aparece um cupom com o pedido somado e um número de pedido. O cliente confere e só então confirma o envio.

## Fotos

As fotos das demos são do Pexels (licença gratuita, uso comercial permitido). Quando o restaurante virar cliente, troque pelas fotos reais dos pratos dele.

## Sites (landing pages)

Cada site é **um arquivo** na pasta `sites/`. O link é `https://nuvio-cardapios.vercel.app/site/<nome-do-arquivo>`.

| Arquivo | Estilo | Link |
|---|---|---|
| `sites/brasa-nobre.json` | Editorial (escuro, sofisticado) | `/site/brasa-nobre` |
| `sites/tropical-acai.json` | Pop (colorido, com movimento) | `/site/tropical-acai` |
| `sites/sabor-da-terra.json` | Leve (creme, calmo) | `/site/sabor-da-terra` |

- Trocar o estilo pelo link: `?estilo=editorial`, `?estilo=pop` ou `?estilo=leve`.
- `cardapio`: link para o cardápio do mesmo cliente (ex.: `/brasa-nobre`).
- Nos títulos, `*palavra*` vira destaque em itálico/cor.
- `depoimentos.exemplo: true` mostra o aviso de que são depoimentos de exemplo. **Antes de entregar ao cliente, troque pelos depoimentos reais e mude para `false`.**
- O formulário de reserva mostra um cupom e envia pelo WhatsApp. `reserva.msg` muda a frase de abertura da mensagem.

## Vitrine

`https://nuvio-cardapios.vercel.app/demos` lista todos os cardápios e sites, com botões para abrir, copiar o link e enviar pelo WhatsApp. Ela se atualiza sozinha quando um arquivo novo entra em `clientes/` ou `sites/`.
