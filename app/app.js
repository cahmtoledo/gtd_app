// Meu Bolso: o app no navegador. Entra no Supabase com e-mail e senha, lê e
// apaga os gastos da pessoa (a proteção por linha garante que são só dela) e
// conversa com o assistente pela função da Netlify, mandando o login.
(function () {
  const C = window.MEU_BOLSO;
  const $ = (id) => document.getElementById(id);
  const reais = (v) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const dataBR = (d) => d.split("-").reverse().slice(0, 2).join("/");

  if (!C || C.SUPABASE_URL.startsWith("COLE_")) {
    document.querySelector("main").innerHTML = '<div class="cartao"><h1>Falta a configuração</h1><p class="apagado">Cole a URL do projeto e a chave pública do Supabase em app/configuracao.js.</p></div>';
    return;
  }
  const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_CHAVE_PUBLICA);

  function mostrar(logado) {
    $("tela-entrada").hidden = logado;
    $("tela-app").hidden = !logado;
    $("sair").hidden = !logado;
    if (logado) carregar();
  }

  async function entrar(criar) {
    const email = $("email").value.trim(), senha = $("senha").value;
    $("aviso-entrada").textContent = criar ? "Criando a conta..." : "Entrando...";
    const { error } = criar
      ? await sb.auth.signUp({ email, password: senha })
      : await sb.auth.signInWithPassword({ email, password: senha });
    if (!error) { $("aviso-entrada").textContent = ""; return; }
    const m = error.message || "";
    $("aviso-entrada").textContent =
      /Invalid login/i.test(m) ? "E-mail ou senha não conferem. Se é a primeira vez, clique em Criar conta." :
      /already registered/i.test(m) ? "Esse e-mail já tem conta: clique em Entrar." :
      /Email not confirmed/i.test(m) ? "O Supabase está pedindo confirmação de e-mail: desligue Confirm email no painel e crie a conta de novo." :
      /signups? not allowed|disabled/i.test(m) ? "O cadastro está desligado no Supabase: confira Authentication, Sign In / Providers, Email." :
      "Não deu certo: " + m;
  }

  async function carregar() {
    const agora = new Date();
    const inicio = new Date(agora.getFullYear(), agora.getMonth(), 1).toLocaleDateString("en-CA");
    $("mes-rotulo").textContent = agora.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(/^./, (c) => c.toUpperCase());
    const { data, error } = await sb.from("gastos").select("id,data,descricao,valor,categoria,origem").gte("data", inicio).order("data", { ascending: false }).order("criado_em", { ascending: false });
    if (error) { $("resposta").className = "resposta erro"; $("resposta").textContent = /relation|does not exist/i.test(error.message) ? "A tabela gastos não existe: rode o SQL da aula no Supabase." : error.message; return; }
    const total = data.reduce((s, g) => s + Number(g.valor), 0);
    $("total-mes").textContent = reais(total);
    const porCat = {};
    data.forEach((g) => (porCat[g.categoria] = (porCat[g.categoria] || 0) + Number(g.valor)));
    const maior = Math.max(1, ...Object.values(porCat));
    $("barras").innerHTML = Object.entries(porCat).sort((a, b) => b[1] - a[1]).map(([c, v]) =>
      `<div class="barra"><span>${c}</span><div><i style="width:${(v / maior) * 100}%"></i></div><span>${reais(v)}</span></div>`).join("");
    $("lista").innerHTML = data.map((g) =>
      `<li><span>${g.origem === "foto" ? "📷 " : ""}${g.descricao.replace(/</g, "&lt;")}<small>${dataBR(g.data)} · ${g.categoria}</small></span><b>${reais(g.valor)}</b><button data-id="${g.id}" aria-label="Apagar">✕</button></li>`).join("");
    $("vazio").hidden = data.length > 0;
    $("lista").querySelectorAll("button").forEach((b) => (b.onclick = async () => { await sb.from("gastos").delete().eq("id", b.dataset.id); carregar(); }));
    const { data: res } = await sb.from("resumos").select("texto,criado_em").order("criado_em", { ascending: false }).limit(1);
    $("cartao-resumo").hidden = !(res && res.length);
    if (res && res.length) $("resumo").textContent = res[0].texto;
  }

  async function perguntar(corpo) {
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch("/api/assistente", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ ...corpo, categorias: C.CATEGORIAS }),
    });
    const d = await r.json().catch(() => ({ erro: "Resposta inválida." }));
    $("resposta").className = r.ok ? "resposta" : "resposta erro";
    $("resposta").textContent = r.ok ? d.resposta : (d.erro || "Erro " + r.status) + (d.detalhe ? " (" + d.detalhe + ")" : "");
    if (d.acao === "registrou") carregar();
  }

  async function reduzir(arquivo) {
    const img = await createImageBitmap(arquivo);
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const cv = document.createElement("canvas");
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL("image/jpeg", 0.82).split(",")[1];
  }

  $("m-categoria").innerHTML = C.CATEGORIAS.map((c) => `<option>${c}</option>`).join("");
  $("m-data").value = new Date().toLocaleDateString("en-CA");
  $("form-manual").onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await sb.from("gastos").insert({
      valor: Number($("m-valor").value), descricao: $("m-descricao").value.trim(),
      categoria: $("m-categoria").value, data: $("m-data").value, origem: "manual",
    });
    $("resposta").className = error ? "resposta erro" : "resposta";
    $("resposta").textContent = error ? "Não gravou: " + error.message : "Lançado.";
    if (!error) { $("form-manual").reset(); $("m-data").value = new Date().toLocaleDateString("en-CA"); carregar(); }
  };
  $("form-entrada").onsubmit = (e) => { e.preventDefault(); entrar(false); };
  $("criar").onclick = () => { if ($("form-entrada").reportValidity()) entrar(true); };
  $("sair").onclick = () => sb.auth.signOut();
  $("form-assistente").onsubmit = async (e) => {
    e.preventDefault();
    const m = $("mensagem").value.trim();
    if (!m) return;
    $("resposta").className = "resposta"; $("resposta").textContent = "Pensando...";
    $("mensagem").value = "";
    try { await perguntar({ mensagem: m }); } catch { $("resposta").className = "resposta erro"; $("resposta").textContent = "O assistente só funciona no site publicado."; }
  };
  $("foto").onchange = async () => {
    const f = $("foto").files[0];
    if (!f) return;
    $("resposta").className = "resposta"; $("resposta").textContent = "Lendo o cupom...";
    try { await perguntar({ imagem: await reduzir(f), mime: "image/jpeg" }); } catch { $("resposta").className = "resposta erro"; $("resposta").textContent = "Não consegui ler a foto. Tente de novo, mais de perto."; }
    $("foto").value = "";
  };

  sb.auth.onAuthStateChange((_e, sessao) => mostrar(!!sessao));
  sb.auth.getSession().then(({ data }) => mostrar(!!data.session));
})();
