// Funções compartilhadas pelas páginas de imóvel e pelo sitemap (arquivos com _ não viram rota na Vercel).
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SB = "https://vvrshrqqkofdwsflpcac.supabase.co";
const SBKEY = "sb_publishable_KPZWZr3WhIJkBHuY_hhMTA_BO7uwwXD"; // chave pública (só lê imóveis ativos)
export const SITE = (process.env.SITE_URL || "https://site-magic-island.vercel.app").replace(/\/$/, "");

let HTML = null;
export function paginaBase() {
  if (HTML) return HTML;
  const tentativas = [join(process.cwd(), "index.html"), fileURLToPath(new URL("../index.html", import.meta.url))];
  for (const p of tentativas) if (existsSync(p)) return (HTML = readFileSync(p, "utf8"));
  throw new Error("index.html não encontrado");
}

// Lista de exemplo embutida no index.html (usada quando o Supabase está vazio ou fora do ar).
function exemplos() {
  const s = paginaBase();
  const a = s.indexOf("const IMOVEIS=[");
  const b = s.indexOf("\n];", a);
  if (a < 0 || b < 0) return [];
  return Function(`"use strict";return ${s.slice(a + 14, b + 2)}`)();
}

const doBanco = (x) => ({
  c: String(x.codigo), m: x.situacao === "lancamento" ? "lancamento" : "pronto", t: String(x.tipo), ti: String(x.titulo),
  b: String(x.bairro), ci: String(x.cidade), r: String(x.regiao), p: Number(x.preco), a: Number(x.area_min),
  a2: x.area_max ? Number(x.area_max) : undefined, q: Number(x.quartos_min) || 0, q2: x.quartos_max ? Number(x.quartos_max) : undefined,
  v: Number(x.vagas) || 0, f: Array.isArray(x.destaques) ? x.destaques.map(String) : [], lan: x.entrega ? String(x.entrega) : "Lançamento",
  foto: x.foto_url ? String(x.foto_url) : "", d: x.descricao ? String(x.descricao) : "",
});

export async function carteira() {
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 4000);
    const r = await fetch(`${SB}/rest/v1/imoveis?select=*&ativo=eq.true&order=codigo`, { headers: { apikey: SBKEY }, signal: ctl.signal });
    clearTimeout(t);
    if (r.ok) {
      const rows = await r.json();
      if (Array.isArray(rows) && rows.length) return rows.map(doBanco);
    }
  } catch (_) {}
  return exemplos();
}

export const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
export const brl = (n) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
export const fotoAbs = (i) => {
  const u = i.foto || `img/${i.img || "c1"}.jpg`;
  return /^https:\/\//.test(u) ? u : `${SITE}/${u.replace(/^\//, "")}`;
};
export const area = (i) => `${i.a}${i.a2 ? "–" + i.a2 : ""} m²`;
export const quartos = (i) => (i.q ? `${i.q}${i.q2 ? "–" + i.q2 : ""} ${(i.q2 || i.q) > 1 ? "quartos" : "quarto"}` : "");
export const descricao = (i) =>
  i.d ||
  `${i.t} ${i.m === "lancamento" ? "na planta " : ""}em ${i.b}, ${i.ci}, com ${area(i)}${i.q ? `, ${quartos(i)}` : ""}${
    i.v ? ` e ${i.v} ${i.v > 1 ? "vagas" : "vaga"} de garagem` : ""
  }.${i.f.length ? ` Destaques: ${i.f.join(", ")}.` : ""}`;
