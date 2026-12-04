# Nuvio — cardápios de demonstração

Cada restaurante é **um arquivo** na pasta `clientes/`. O link dele é o nome do arquivo:

| Arquivo | Link |
|---|---|
| `clientes/brasa-nobre.json` | `https://SEU-SITE/brasa-nobre` |
| `clientes/tropical-acai.json` | `https://SEU-SITE/tropical-acai` |
| `clientes/exemplo.json` | `https://SEU-SITE/` (página inicial) |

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
