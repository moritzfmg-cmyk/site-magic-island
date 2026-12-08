// /sitemap.xml: lista a página inicial e a página de cada imóvel ativo, para o Google.
import { carteira, SITE, esc } from "./_carteira.js";

export default async function handler(req, res) {
  const lista = await carteira();
  const urls = [`${SITE}/`, ...lista.map((i) => `${SITE}/imovel/${encodeURIComponent(i.c)}`)];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${esc(u)}</loc></url>`)
    .join("\n")}\n</urlset>\n`;
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.send(xml);
}
