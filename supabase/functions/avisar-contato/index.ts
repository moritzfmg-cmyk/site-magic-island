// Avisa a equipe quando chega um contato novo pelo site.
// Chamada pelo próprio banco (gatilho em public.contatos) com { id }. Ela relê o contato com a chave de serviço
// e só avisa uma vez por contato (coluna avisado_em), então chamar de fora não gera aviso falso nem repetido.
//
// Canais (configure em Supabase > Edge Functions > Secrets; o que não estiver configurado é pulado):
//   E-mail via Resend:      RESEND_API_KEY, AVISO_EMAIL (pode ter vários, separados por vírgula), AVISO_REMETENTE (opcional)
//   WhatsApp via CallMeBot: CALLMEBOT_FONE (ex.: 5548999990000), CALLMEBOT_APIKEY
//   SITE_URL (opcional): endereço do site, para o link do imóvel.
import { createClient } from "jsr:@supabase/supabase-js@2";

const env = (k: string) => (Deno.env.get(k) || "").trim();
const SITE = (env("SITE_URL") || "https://site-magic-island.vercel.app").replace(/\/$/, "");
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const fone = (t: string) => {
  const d = t.replace(/\D/g, "");
  return d.length === 10 || d.length === 11 ? "55" + d : d;
};

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Use POST", { status: 405 });
  let id = 0;
  try {
    id = Number((await req.json()).id);
  } catch (_) {}
  if (!Number.isInteger(id) || id <= 0) return Response.json({ erro: "id inválido" }, { status: 400 });

  // marca como avisado antes de enviar: se duas chamadas chegarem juntas, só uma passa
  const { data: c, error } = await db
    .from("contatos")
    .update({ avisado_em: new Date().toISOString() })
    .eq("id", id)
    .is("avisado_em", null)
    .select("id,nome,whatsapp,assunto,mensagem,imovel_codigo,criado_em")
    .maybeSingle();
  if (error) return Response.json({ erro: "falha ao ler o contato" }, { status: 500 });
  if (!c) return Response.json({ ok: true, ja_avisado: true });

  let imovel = "";
  if (c.imovel_codigo) {
    const { data: i } = await db.from("imoveis").select("codigo,titulo,bairro").eq("codigo", c.imovel_codigo).maybeSingle();
    imovel = i ? `${i.codigo}, ${i.titulo} (${i.bairro})` : c.imovel_codigo;
  }
  const linkImovel = c.imovel_codigo ? `${SITE}/imovel/${encodeURIComponent(c.imovel_codigo)}` : "";
  const linkWa = `https://wa.me/${fone(c.whatsapp)}`;
  const linhas = [
    `Novo contato pelo site da Magic Island`,
    `Nome: ${c.nome}`,
    `WhatsApp: ${c.whatsapp} (${linkWa})`,
    c.assunto ? `Assunto: ${c.assunto}` : "",
    imovel ? `Imóvel: ${imovel} ${linkImovel}` : "",
    c.mensagem ? `Mensagem: ${c.mensagem}` : "",
  ].filter(Boolean);
  const texto = linhas.join("\n");
  const status: Record<string, string> = {};

  if (env("RESEND_API_KEY") && env("AVISO_EMAIL")) {
    const html = `<h2 style="font-family:Georgia,serif;color:#0E2F4F">Novo contato pelo site</h2><table style="font:15px/1.5 Arial,sans-serif;color:#0E2F4F">${[
      ["Nome", esc(c.nome)],
      ["WhatsApp", `<a href="${linkWa}">${esc(c.whatsapp)}</a>`],
      ["Assunto", esc(c.assunto || "")],
      ["Imóvel", imovel ? `<a href="${linkImovel}">${esc(imovel)}</a>` : ""],
      ["Mensagem", esc(c.mensagem || "")],
    ]
      .filter((r) => r[1])
      .map((r) => `<tr><td style="padding:4px 16px 4px 0;color:#3b5470">${r[0]}</td><td>${r[1]}</td></tr>`)
      .join("")}</table>`;
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: env("AVISO_REMETENTE") || "Site Magic Island <onboarding@resend.dev>",
          to: env("AVISO_EMAIL").split(",").map((s) => s.trim()).filter(Boolean),
          subject: `Novo contato: ${c.nome}${c.imovel_codigo ? " · " + c.imovel_codigo : ""}`,
          text: texto,
          html,
        }),
      });
      status.email = r.ok ? "enviado" : `erro ${r.status}`;
    } catch (_) {
      status.email = "erro de rede";
    }
  }

  if (env("CALLMEBOT_FONE") && env("CALLMEBOT_APIKEY")) {
    try {
      const u = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(env("CALLMEBOT_FONE"))}&apikey=${encodeURIComponent(env("CALLMEBOT_APIKEY"))}&text=${encodeURIComponent(texto)}`;
      const r = await fetch(u);
      status.whatsapp = r.ok ? "enviado" : `erro ${r.status}`;
    } catch (_) {
      status.whatsapp = "erro de rede";
    }
  }

  if (!Object.keys(status).length) status.aviso = "nenhum canal configurado";
  await db.from("contatos").update({ aviso: JSON.stringify(status).slice(0, 300) }).eq("id", id);
  return Response.json({ ok: true, ...status });
});
