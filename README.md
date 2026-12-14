# Site dos clientes da Magic Island

Site público da imobiliária Magic Island (Florianópolis), com busca por filtros e busca com IA ("Modo IA").

- `index.html`: o site inteiro (HTML, CSS e JS), com imóveis de exemplo.
- `img/`: fotos aéreas usadas no topo, nos bairros, no contato e nos cartões (ilustrativas).
- `api/busca.js`: função do Vercel que faz a busca com IA usando a API da Anthropic.

## Publicar no Vercel

1. Importe este repositório em vercel.com/new (sem framework, sem comando de build).
2. Em Settings > Environment Variables, crie `ANTHROPIC_API_KEY` com uma chave da API da Anthropic.
3. Sem a chave, o site funciona igual, e a barra de IA usa uma busca local mais simples.

## Páginas, SEO, WhatsApp e mapa

- Cada imóvel tem página própria em `/imovel/CODIGO` (ex.: `/imovel/MI-1001`). `api/pagina.js` devolve o site já com título, descrição, imagem de prévia (WhatsApp, Instagram, Facebook) e dados estruturados para o Google. `/sitemap.xml` lista todas as páginas.
- **WhatsApp:** preencha `WHATS` no começo do script do `index.html` (só dígitos, com 55 e DDD). Enquanto estiver vazio, os botões abrem o WhatsApp com a mensagem pronta e a pessoa escolhe o contato.
- **Domínio:** se o site ganhar domínio próprio, troque `SITE` no `index.html`, os links do bloco `<!--SEO-->`, o `robots.txt` e crie `SITE_URL` na Vercel.
- **Mapa:** Leaflet com mapa da CARTO/OpenStreetMap. Sem `lat`/`lng` no imóvel, o site usa o centro aproximado do bairro (tabela `GEO` no `index.html`).
- **Fotos:** coluna `fotos` (links https) monta a galeria; sem ela, a página usa fotos ilustrativas.

## Aviso de contato novo

Cada contato gravado em `contatos` dispara a Edge Function `avisar-contato` (gatilho `contatos_avisar`, via pg_net). Ela avisa a equipe pelos canais configurados em Supabase > Edge Functions > Secrets:

- E-mail (Resend): `RESEND_API_KEY` e `AVISO_EMAIL` (vários separados por vírgula). `AVISO_REMETENTE` opcional, depois de verificar um domínio no Resend.
- WhatsApp (CallMeBot, gratuito): `CALLMEBOT_FONE` e `CALLMEBOT_APIKEY`. Para pegar a chave, mande "I allow callmebot to send me messages" para o número do CallMeBot (veja callmebot.com).

O resultado do aviso fica nas colunas `avisado_em` e `aviso` do contato.

## Próximos passos

- Carteira: tabela `imoveis` no projeto Supabase `magic-island`. O site lê de lá e usa a lista embutida se falhar.
- Contatos do formulário: tabela `contatos` no mesmo projeto (visitantes só inserem, não leem). Veja os contatos no painel do Supabase, em Table Editor.
- Para cadastrar ou editar imóveis, use o Table Editor do Supabase na tabela `imoveis` (coluna `ativo` esconde um imóvel do site).

## Identidade visual

Segue o *Manual de uso da marca* da Magic Island:

- **Cores** (variáveis no topo do CSS): Mata `#102115` (principal), Folha `#294420`, Broto `#7B904F`, Linho `#F4F1EA` (fundo claro), Luz `#C2A35F` (acento e botões) e Luz clara `#D9C48C` (destaque sobre fundo escuro).
- **Fontes:** IBM Plex Sans 500/600 nos títulos, Crimson Text itálico só nas 1 a 3 palavras de detalhe (o `<em>` dos títulos) e Poppins 400/600 em todo o resto, inclusive preços.
- **Logo:** `logo.png` (mata) e `logo-branco.png` (linho) são a versão principal, usada com no mínimo 200 px de largura. Em telas muito estreitas o cabeçalho mostra só o símbolo (`simbolo.png` / `simbolo-branco.png`). `simbolo-luz.png` é o símbolo em dourado. Favicon e ícone do celular: `favicon.png` e `apple-touch-icon.png`.
- **Fotografia da marca** (`img/marca/`): céu entre folhas no topo, luz entre folhas no quiz e textura de folha na faixa "Know the island. Live the magic.", tiradas do manual (sem o logo que vinha por cima). As fotos aéreas de Floripa seguem em bairros, contato e cartões, sempre com véu mata.
- **Sobretítulos:** número em círculo + rótulo em caixa alta espaçada, como nas páginas do manual. Logo vertical (`logo-vertical-branco.png`) no rodapé do celular, onde o espaço é alto.
- **Fora do site, de propósito:** o selo (o manual reserva para brindes e adesivos) e as versões EN/ES (para peças voltadas a estrangeiros).
