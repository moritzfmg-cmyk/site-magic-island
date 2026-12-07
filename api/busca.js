// Busca com IA do site Magic Island (função serverless do Vercel).
// Recebe { pedido, carteira } e devolve { codigos, filtros, resposta }.
// Precisa da variável de ambiente ANTHROPIC_API_KEY configurada no Vercel.
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

const client = new Anthropic();

const Resultado = z.object({
  codigos: z.array(z.string()),
  filtros: z.array(z.string()),
  resposta: z.string(),
});

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ erro: "Use POST" });
    return;
  }
  const { pedido, carteira } = req.body || {};
  if (typeof pedido !== "string" || !pedido.trim() || pedido.length > 600 || !Array.isArray(carteira) || carteira.length > 500) {
    res.status(400).json({ erro: "Pedido inválido" });
    return;
  }
  try {
    const response = await client.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 2000,
      output_config: { effort: "low", format: zodOutputFormat(Resultado) },
      system:
        "Você é o assistente de busca do site da imobiliária Magic Island, em Florianópolis. " +
        "Escolha na carteira os imóveis que atendem ao pedido do cliente, do mais ao menos adequado. " +
        "Respeite limites claros (preço máximo, número mínimo de quartos, tipo, bairro ou região); " +
        "se nada atender exatamente, sugira os mais próximos e diga isso. Use só códigos da carteira. " +
        "Em filtros, liste rótulos curtos do que você entendeu (ex.: 2+ quartos, Até R$ 1 mi, Perto da praia). " +
        "Em resposta, escreva uma ou duas frases em português, elegantes e diretas, explicando a seleção.",
      messages: [
        {
          role: "user",
          content: `Carteira (JSON):\n${JSON.stringify(carteira)}\n\nPedido do cliente:\n${pedido}`,
        },
      ],
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      res.status(502).json({ erro: "Sem resposta da IA" });
      return;
    }
    res.status(200).json(response.parsed_output);
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      res.status(429).json({ erro: "Muitas buscas, tente de novo em instantes" });
    } else if (err instanceof Anthropic.APIError) {
      res.status(502).json({ erro: "Falha na IA" });
    } else {
      res.status(500).json({ erro: "Erro interno" });
    }
  }
}
