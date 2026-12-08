// Página própria de cada imóvel: /imovel/MI-1001 (rewrite no vercel.json).
// Devolve o mesmo site, já com título, descrição, prévia de compartilhamento (WhatsApp, Instagram, Facebook)
// e dados estruturados do imóvel, para o Google e para quem recebe o link.
import { paginaBase, carteira, SITE, esc, brl, fotoAbs, area, quartos, descricao } from "./_carteira.js";

const jsonLd = (o) => JSON.stringify(o).replace(/</g, "\\u003c");

export default async function handler(req, res) {
  const cod = String(req.query.codigo || "").trim();
  let html;
  try {
    html = paginaBase();
  } catch (_) {
    res.status(500).send("Erro interno");
    return;
  }
  const valido = /^[A-Za-z0-9-]{1,40}$/.test(cod);
  const lista = valido ? await carteira() : [];
  const i = lista.find((x) => x.c === cod);
  const url = `${SITE}/imovel/${encodeURIComponent(cod)}`;
  let titulo, seo, corpo;

  if (!i) {
    titulo = "Imóvel não encontrado | Magic Island Imóveis";
    seo = `<meta name="robots" content="noindex">\n<meta property="og:title" content="Magic Island Imóveis">\n<meta property="og:image" content="${SITE}/img/og.jpg">`;
    corpo = `<div class="wrap nf"><h1>Esse imóvel não está mais na vitrine</h1><p><a class="btn pri" href="/#imoveis">Ver imóveis</a></p></div>`;
    res.status(404);
  } else {
    const lanc = i.m === "lancamento";
    const resumo = [i.t, area(i), quartos(i), `${i.b}, ${i.ci}`, `${lanc ? "a partir de " : ""}${brl(i.p)}`].filter(Boolean).join(" · ");
    const desc = `${resumo}. ${descricao(i)}`.slice(0, 300);
    const img = fotoAbs(i);
    titulo = `${i.ti} em ${i.b} | Magic Island Imóveis`;
    seo = [
      `<meta name="description" content="${esc(desc)}">`,
      `<link rel="canonical" href="${esc(url)}">`,
      `<meta property="og:type" content="website">`,
      `<meta property="og:site_name" content="Magic Island Imóveis">`,
      `<meta property="og:locale" content="pt_BR">`,
      `<meta property="og:title" content="${esc(`${i.ti} · ${lanc ? "a partir de " : ""}${brl(i.p)}`)}">`,
      `<meta property="og:description" content="${esc(resumo)}">`,
      `<meta property="og:url" content="${esc(url)}">`,
      `<meta property="og:image" content="${esc(img)}">`,
      `<meta name="twitter:card" content="summary_large_image">`,
      `<script type="application/ld+json">${jsonLd({
        "@context": "https://schema.org",
        "@type": "RealEstateListing",
        name: i.ti,
        description: descricao(i),
        url,
        image: img,
        identifier: i.c,
        offers: { "@type": "Offer", price: i.p, priceCurrency: "BRL", availability: "https://schema.org/InStock" },
        contentLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: i.ci, addressRegion: "SC", addressCountry: "BR", streetAddress: i.b } },
      })}</script>`,
      `<script type="application/ld+json">${jsonLd({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Imóveis", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: i.b },
          { "@type": "ListItem", position: 3, name: i.ti, item: url },
        ],
      })}</script>`,
    ].join("\n");
    // conteúdo já no HTML para quem não roda JavaScript; o script do site redesenha a página completa
    corpo = `<div class="wrap"><nav class="trilha"><a href="/#imoveis">← Todos os imóveis</a></nav><h1>${esc(i.ti)}</h1><p class="loc2">${esc(i.t)} em ${esc(i.b)}, ${esc(i.ci)} · ${esc(i.r)}</p><p class="txt">${esc(descricao(i))}</p><p class="price">${lanc ? "a partir de " : ""}${brl(i.p)}</p><p>Código ${esc(i.c)}</p></div>`;
  }

  const a = html.indexOf("<!--SEO-->"), b = html.indexOf("<!--/SEO-->");
  let out = a >= 0 && b > a ? html.slice(0, a) + seo + html.slice(b + 11) : html;
  out = out
    .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">')
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(titulo)}</title>`)
    .replace('<div id="home">', '<div id="home" hidden>')
    .replace('<main class="pg" id="pg" hidden', '<main class="pg" id="pg"')
    .replace("<!--PG-->", corpo);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=86400");
  res.send(out);
}
