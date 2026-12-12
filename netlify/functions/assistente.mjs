// Função da Netlify: o assistente do Meu Bolso.
// Recebe {mensagem, imagem, mime, categorias} e o login da pessoa (o token do
// Supabase no cabeçalho Authorization). O modelo decide a ferramenta:
// registrar_gasto (uma frase ou a foto do cupom) ou consultar_gastos (uma
// pergunta). A gravação e a consulta são feitas no Supabase com o login da
// própria pessoa, então a proteção por linha vale. Os números da resposta vêm
// do banco, nunca do modelo. A chave do Gemini vem da variável CHAVE_GEMINI.
// Sem dependências.

const MODELO = "gemini-3.5-flash-lite";
const SUPABASE_URL = "COLE_AQUI_A_URL_DO_PROJETO";
const SUPABASE_CHAVE_PUBLICA = "COLE_AQUI_A_CHAVE_PUBLICA";

const FERRAMENTAS = [{
  function_declarations: [
    {
      name: "registrar_gasto",
      description: "Registra um gasto da pessoa. Use quando ela contar um gasto ou enviar a foto de um cupom fiscal.",
      parameters: {
        type: "OBJECT",
        properties: {
          data: { type: "STRING", description: "Data do gasto, AAAA-MM-DD." },
          descricao: { type: "STRING", description: "Onde ou com o que gastou, curto." },
          valor: { type: "NUMBER", description: "Valor total em reais, com ponto decimal." },
          categoria: { type: "STRING", description: "Uma das categorias da pessoa." },
        },
        required: ["data", "descricao", "valor", "categoria"],
      },
    },
    {
      name: "consultar_gastos",
      description: "Consulta os gastos da pessoa num período, opcionalmente de uma categoria.",
      parameters: {
        type: "OBJECT",
        properties: {
          desde: { type: "STRING", description: "Data inicial, AAAA-MM-DD." },
          ate: { type: "STRING", description: "Data final, AAAA-MM-DD." },
          categoria: { type: "STRING", description: "A categoria, se a pergunta citar uma." },
        },
        required: ["desde", "ate"],
      },
    },
  ],
}];

const json = (status, corpo) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });
const reais = (v) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (d) => d.split("-").reverse().join("/");

function hojeEmSaoPaulo() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

async function supabase(caminho, token, opcoes = {}) {
  const r = await fetch(`${SUPABASE_URL}${caminho}`, {
    ...opcoes,
    headers: { apikey: SUPABASE_CHAVE_PUBLICA, Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(opcoes.headers || {}) },
  });
  let dados = null;
  try {
    dados = await r.json();
  } catch {}
  return { ok: r.ok, status: r.status, dados };
}

const assistente = async (req) => {
  if (req.method !== "POST") return json(405, { erro: "Use POST." });
  const chave = process.env.CHAVE_GEMINI;
  if (!chave) return json(500, { erro: "Falta a chave: cadastre CHAVE_GEMINI no painel da Netlify e publique de novo." });

  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json(401, { erro: "Entre no app antes de usar o assistente." });
  const quem = await supabase("/auth/v1/user", token);
  if (!quem.ok) return json(401, { erro: "O seu login expirou. Saia e entre de novo no app." });

  let corpo;
  try {
    corpo = await req.json();
  } catch {
    return json(400, { erro: "Corpo inválido." });
  }
  const mensagem = String(corpo.mensagem || "").trim().slice(0, 500);
  const imagem = typeof corpo.imagem === "string" ? corpo.imagem : "";
  const mime = /^image\/(jpeg|png|webp)$/.test(corpo.mime || "") ? corpo.mime : "image/jpeg";
  const categorias = (Array.isArray(corpo.categorias) ? corpo.categorias : []).map(String).slice(0, 20);
  if (!mensagem && !imagem) return json(400, { erro: "Escreva um gasto, faça uma pergunta ou envie a foto do cupom." });
  if (imagem.length > 4_000_000) return json(413, { erro: "A foto ficou grande demais. Tente de novo, mais de perto." });

  const hoje = hojeEmSaoPaulo();
  const sistema = `Você é o assistente do Meu Bolso, um app de gastos pessoais. Hoje é ${hoje}. As categorias da pessoa são: ${categorias.join(", ") || "Outros"}.
Quando a pessoa contar um gasto ou mandar a foto de um cupom fiscal, use registrar_gasto (na foto, use o VALOR TOTAL, a data de emissão e o nome da loja).
Quando perguntar quanto gastou, use consultar_gastos. Datas relativas (ontem, este mês, semana passada) são calculadas a partir de hoje.
Se faltar o valor, pergunte. Nunca invente valores. Responda sempre em português, em uma frase.`;
  const partes = [];
  if (imagem) partes.push({ inline_data: { mime_type: mime, data: imagem } });
  partes.push({ text: mensagem || "Lance este cupom." });

  let r;
  try {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: sistema }] },
        contents: [{ role: "user", parts: partes }],
        tools: FERRAMENTAS,
        generationConfig: { temperature: 0.1 },
      }),
    });
  } catch {
    return json(502, { erro: "Não consegui falar com a API Gemini. Tente de novo." });
  }
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) {
    const detalhe = String(dados.error?.message || "").slice(0, 300);
    if (r.status === 429) return json(429, { erro: "O limite gratuito da API foi atingido. Espere um minuto.", detalhe });
    return json(r.status, { erro: "A API recusou o pedido: confira a CHAVE_GEMINI no painel da Netlify.", detalhe });
  }

  const ps = dados.candidates?.[0]?.content?.parts || [];
  const chamada = ps.find((p) => p.functionCall)?.functionCall;
  if (!chamada) {
    return json(200, { acao: "respondeu", resposta: ps.map((p) => p.text || "").join("").trim() || "Não entendi. Tente: mercado 50 hoje." });
  }

  const a = chamada.args || {};
  if (chamada.name === "registrar_gasto") {
    const gasto = {
      data: /^\d{4}-\d{2}-\d{2}$/.test(a.data) ? a.data : hoje,
      descricao: String(a.descricao || "Gasto").slice(0, 120),
      valor: Math.round(Number(a.valor) * 100) / 100,
      categoria: categorias.includes(a.categoria) ? a.categoria : categorias.includes("Outros") ? "Outros" : String(a.categoria || "Outros"),
      origem: imagem ? "foto" : "texto",
    };
    if (!(gasto.valor > 0)) return json(200, { acao: "respondeu", resposta: "Qual foi o valor?" });
    const ins = await supabase("/rest/v1/gastos", token, { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(gasto) });
    if (!ins.ok) return json(502, { erro: "Não consegui gravar no banco. Confira se a tabela gastos existe.", detalhe: String(ins.dados?.message || "").slice(0, 300) });
    return json(200, {
      acao: "registrou",
      gasto: ins.dados?.[0] || gasto,
      resposta: `Lancei ${reais(gasto.valor)} em ${gasto.categoria}: ${gasto.descricao}, ${dataBR(gasto.data)}.`,
    });
  }

  if (chamada.name === "consultar_gastos") {
    const desde = /^\d{4}-\d{2}-\d{2}$/.test(a.desde) ? a.desde : hoje.slice(0, 8) + "01";
    const ate = /^\d{4}-\d{2}-\d{2}$/.test(a.ate) ? a.ate : hoje;
    let filtro = `select=data,descricao,valor,categoria&data=gte.${desde}&data=lte.${ate}&order=data.desc`;
    if (a.categoria) filtro += `&categoria=eq.${encodeURIComponent(a.categoria)}`;
    const sel = await supabase(`/rest/v1/gastos?${filtro}`, token);
    if (!sel.ok) return json(502, { erro: "Não consegui ler o banco.", detalhe: String(sel.dados?.message || "").slice(0, 300) });
    const linhas = sel.dados || [];
    const total = linhas.reduce((s, l) => s + Number(l.valor), 0);
    const onde = a.categoria ? ` com ${a.categoria}` : "";
    return json(200, {
      acao: "consultou",
      total,
      lancamentos: linhas.length,
      resposta: linhas.length
        ? `Você gastou ${reais(total)}${onde} de ${dataBR(desde)} a ${dataBR(ate)}, em ${linhas.length} ${linhas.length === 1 ? "lançamento" : "lançamentos"}.`
        : `Não encontrei gastos${onde} de ${dataBR(desde)} a ${dataBR(ate)}.`,
    });
  }

  return json(200, { acao: "respondeu", resposta: "Não entendi. Tente: mercado 50 hoje." });
};

export default assistente;

export const config = { path: "/api/assistente" };
