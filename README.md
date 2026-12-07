# Site dos clientes da Magic Island

Site público da imobiliária Magic Island (Florianópolis), com busca por filtros e busca com IA ("Modo IA").

- `index.html`: o site inteiro (HTML, CSS e JS), com imóveis de exemplo.
- `img/`: fotos aéreas usadas no topo, nos bairros, no contato e nos cartões (ilustrativas).
- `api/busca.js`: função do Vercel que faz a busca com IA usando a API da Anthropic.

## Publicar no Vercel

1. Importe este repositório em vercel.com/new (sem framework, sem comando de build).
2. Em Settings > Environment Variables, crie `ANTHROPIC_API_KEY` com uma chave da API da Anthropic.
3. Sem a chave, o site funciona igual, e a barra de IA usa uma busca local mais simples.

## Próximos passos

- Carteira: tabela `mi_imoveis` no Supabase (projeto floripa-mil-grau). O site lê de lá e usa a lista embutida se falhar.
- Contatos do formulário: tabela `mi_contatos` (visitantes só inserem, não leem).
