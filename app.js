/* Cardápio digital com 3D/AR
   Lê o cardapio.json e monta a lista (index.html) ou a tela do produto (produto.html).
   Precisa ser aberto por http(s), não direto do arquivo (file://). */

(function () {
  "use strict";

  var TEXTOS = {
    carregando: "Carregando o 3D…",
    lento: "A conexão está lenta. O 3D ainda está carregando.",
    erro: "Não foi possível carregar o 3D.",
    semAR: "Este aparelho não abre a realidade aumentada. Gire o produto com o dedo para ver todos os lados.",
    computador: "Abra esta página no celular para ver o produto na sua mesa.",
    abrirSafari: "Para ver na mesa, toque em ⋯ (no canto da tela) e escolha Abrir no navegador.",
    dicaChrome: "Se a câmera não abrir, toque em ⋮ e escolha Abrir no Chrome.",
    falhaAR: "Não abriu a câmera. Toque em ⋮ e escolha Abrir no Chrome, depois tente de novo.",
    erroRodape: "O 3D não carregou. Toque em Tentar de novo.",
    carregandoCardapio: "Carregando o cardápio…",
    botaoPreparando: "Preparando o 3D…",
    botaoAR: "Ver na minha mesa",
    falhaCardapio: "Não foi possível carregar o cardápio. Atualize a página."
  };

  var SEGUNDOS_PARA_LENTO = 8;

  function el(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto != null) n.textContent = texto;
    return n;
  }

  function carregarCardapio() {
    var ctrl = window.AbortController ? new AbortController() : null;
    var t = ctrl ? setTimeout(function () { ctrl.abort(); }, 10000) : null;
    return fetch("cardapio.json", { cache: "no-cache", signal: ctrl ? ctrl.signal : undefined }).then(function (r) {
      clearTimeout(t);
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }

  /* ---------------- Lista ---------------- */

  function montarLista(dados) {
    var nome = (dados.estabelecimento && dados.estabelecimento.nome) || "Cardápio";
    document.getElementById("nome-estabelecimento").textContent = nome;
    document.title = nome + " · Cardápio";
    var sub = document.querySelector(".subtitulo");
    if (sub && nome === "Cardápio") sub.hidden = true;

    var chips = document.getElementById("lista-chips");
    var secoes = document.getElementById("secoes");
    var produtos = dados.produtos || [];

    (dados.categorias || []).forEach(function (cat) {
      var itens = produtos.filter(function (p) { return p.categoria === cat.id; });
      if (!itens.length) return;

      var idSecao = "cat-" + cat.id;

      var li = el("li");
      var a = el("a", null, cat.nome);
      a.href = "#" + idSecao;
      li.appendChild(a);
      chips.appendChild(li);

      var secao = el("section", "secao");
      secao.id = idSecao;
      secao.setAttribute("aria-labelledby", idSecao + "-titulo");
      var h2 = el("h2", "secao-titulo", cat.nome);
      h2.id = idSecao + "-titulo";
      secao.appendChild(h2);

      var ul = el("ul");
      itens.forEach(function (p) { ul.appendChild(montarItem(p)); });
      secao.appendChild(ul);
      secoes.appendChild(secao);
    });
  }

  function montarItem(p) {
    var li = el("li", "item");
    var tem3d = !p.exemplo && p.modelo3d && p.modelo3d.glb;

    var linha;
    if (tem3d) {
      linha = el("a", "item-linha");
      linha.href = "produto.html?id=" + encodeURIComponent(p.id);
    } else {
      linha = el("div", "item-linha");
    }

    // Foto
    var foto;
    if (p.exemplo || !p.foto) {
      foto = el("div", "item-foto item-foto--exemplo", "Foto do produto");
      foto.setAttribute("aria-hidden", "true");
    } else {
      foto = el("div", "item-foto");
      var img = el("img");
      img.src = p.foto;
      img.alt = "";
      img.width = 88;
      img.height = 88;
      img.loading = "lazy";
      img.decoding = "async";
      foto.appendChild(img);
      if (tem3d) {
        var selo = el("span", "selo-3d", "3D");
        selo.setAttribute("aria-hidden", "true");
        foto.appendChild(selo);
      }
    }
    linha.appendChild(foto);

    // Texto
    var texto = el("div", "item-texto");
    texto.appendChild(el("span", "item-nome", p.nome));
    if (p.exemplo) texto.appendChild(el("span", "etiqueta", "Exemplo"));
    if (p.descricao) texto.appendChild(el("span", "item-descricao", p.descricao));
    if (!p.exemplo && p.preco) texto.appendChild(el("span", "item-preco", p.preco));
    if (tem3d) texto.appendChild(el("span", "botao-ver", "Ver na mesa"));
    linha.appendChild(texto);

    li.appendChild(linha);
    return li;
  }

  /* ---------------- Produto ---------------- */

  function detectarAparelho() {
    var ua = navigator.userAgent || "";
    var ios = /iPhone|iPad|iPod/.test(ua) ||
      (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var android = /Android/.test(ua);
    var appInterno = /Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Line\//i.test(ua);
    return {
      ios: ios,
      android: android,
      computador: !ios && !android,
      iosAppInterno: ios && appInterno,
      androidAppInterno: android && appInterno
    };
  }

  function montarProduto(dados) {
    var params = new URLSearchParams(location.search);
    var id = params.get("id");
    var p = (dados.produtos || []).filter(function (x) { return x.id === id && !x.exemplo; })[0];

    var nomeEl = document.getElementById("nome-produto");
    var precoEl = document.getElementById("preco-produto");
    var descEl = document.getElementById("descricao-produto");
    var palco = document.getElementById("palco");
    var barra = document.getElementById("barra-ar");

    if (!p) {
      nomeEl.textContent = "Produto não encontrado.";
      descEl.textContent = "Volte ao cardápio e escolha outro produto.";
      palco.hidden = true;
      barra.hidden = true;
      return;
    }

    var nomeLoja = (dados.estabelecimento && dados.estabelecimento.nome) || "Cardápio";
    document.title = p.nome + " · " + nomeLoja;
    nomeEl.textContent = p.nome;
    precoEl.textContent = p.preco || "";
    precoEl.hidden = !p.preco;
    descEl.textContent = p.descricao || "";

    if (!p.modelo3d || !p.modelo3d.glb) {
      palco.hidden = true;
      barra.hidden = true;
      return;
    }

    iniciarVisualizador(p);
  }

  function iniciarVisualizador(p) {
    var mv = document.getElementById("visualizador");
    var dica = document.getElementById("dica");
    var estadoTexto = document.getElementById("estado-texto");
    var botaoTentar = document.getElementById("tentar-de-novo");
    var progresso = document.getElementById("progresso");
    var progressoBarra = document.getElementById("progresso-barra");
    var botaoAR = document.getElementById("botao-ar");
    var barraTexto = document.getElementById("barra-ar-texto");

    var aparelho = detectarAparelho();
    var reduzirMovimento = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var timerLento = null;
    var carregado = false;

    mv.alt = "Modelo 3D: " + p.nome;

    function mostrarEstado(texto) { estadoTexto.textContent = texto || ""; }

    // Rodapé: mostra só um texto, sem botão
    function rodapeSoTexto(texto) {
      botaoAR.hidden = true;
      barraTexto.textContent = texto;
      barraTexto.classList.add("sozinho");
    }

    function rodapeCarregando() {
      botaoAR.hidden = false;
      botaoAR.disabled = true;
      botaoAR.textContent = TEXTOS.botaoPreparando;
      barraTexto.textContent = "Com a luz acesa, afaste o celular uns 40 cm e mova devagar de um lado para o outro até o produto firmar na mesa.";
      barraTexto.classList.remove("sozinho");
    }

    // Situações que não dependem do 3D carregar
    var bloqueioFixo = null;
    if (aparelho.computador) bloqueioFixo = TEXTOS.computador;
    else if (aparelho.iosAppInterno) bloqueioFixo = TEXTOS.abrirSafari;

    function iniciarCarga() {
      carregado = false;
      botaoTentar.hidden = true;
      progresso.classList.remove("concluido");
      progressoBarra.style.width = "0%";
      mostrarEstado(TEXTOS.carregando);
      if (bloqueioFixo) rodapeSoTexto(bloqueioFixo); else rodapeCarregando();

      clearTimeout(timerLento);
      timerLento = setTimeout(function () {
        if (!carregado) mostrarEstado(TEXTOS.lento);
      }, SEGUNDOS_PARA_LENTO * 1000);

      mv.setAttribute("poster", p.modelo3d.poster || p.foto || "");
      if (p.modelo3d.usdz) mv.setAttribute("ios-src", p.modelo3d.usdz);
      mv.setAttribute("src", p.modelo3d.glb);
    }

    mv.addEventListener("progress", function (e) {
      var v = e.detail && typeof e.detail.totalProgress === "number" ? e.detail.totalProgress : 0;
      progressoBarra.style.width = Math.round(v * 100) + "%";
      if (v >= 1) progresso.classList.add("concluido");
    });

    mv.addEventListener("load", function () {
      carregado = true;
      clearTimeout(timerLento);
      progresso.classList.add("concluido");
      mostrarEstado("");

      // Queda do produto: toca uma vez. Com "reduzir movimento", vai direto ao fim.
      if (!mv.availableAnimations || !mv.availableAnimations.length) {
        dica.hidden = false;
      } else try {
        if (reduzirMovimento) {
          mv.pause();
          mv.currentTime = mv.duration;
          dica.hidden = false;
        } else {
          mv.currentTime = 0;
          mv.play({ repetitions: 1 });
        }
      } catch (err) { dica.hidden = false; /* modelo sem animação: segue parado */ }

      if (bloqueioFixo) return;

      if (mv.canActivateAR) {
        botaoAR.hidden = false;
        botaoAR.disabled = false;
        botaoAR.textContent = TEXTOS.botaoAR;
        if (aparelho.androidAppInterno) barraTexto.textContent = TEXTOS.dicaChrome;
      } else {
        rodapeSoTexto(TEXTOS.semAR);
      }
    });

    mv.addEventListener("error", function () {
      carregado = false;
      clearTimeout(timerLento);
      progresso.classList.add("concluido");
      mostrarEstado(TEXTOS.erro);
      botaoTentar.hidden = false;
      if (!bloqueioFixo) rodapeSoTexto(TEXTOS.erroRodape);
    });

    mv.addEventListener("finished", function () { if (dica.dataset.tocado !== "1") dica.hidden = false; });

    // Se a câmera (AR) não abrir, avisa em vez de voltar calado
    mv.addEventListener("ar-status", function (e) {
      if (e.detail && e.detail.status === "failed") {
        barraTexto.textContent = TEXTOS.falhaAR;
        barraTexto.classList.remove("sozinho");
      }
    });

    botaoTentar.addEventListener("click", function () {
      if (!customElements.get("model-viewer")) { location.reload(); return; }
      mv.removeAttribute("src");
      setTimeout(iniciarCarga, 50);
    });

    botaoAR.addEventListener("click", function () {
      if (botaoAR.disabled) return;
      mv.activateAR();
    });

    // A dica some no primeiro toque no modelo
    function esconderDica() {
      dica.hidden = true;
      dica.dataset.tocado = "1";
      mv.removeEventListener("pointerdown", esconderDica);
      mv.removeEventListener("keydown", esconderDica);
    }
    mv.addEventListener("pointerdown", esconderDica);
    mv.addEventListener("keydown", esconderDica);

    // Espera o <model-viewer> ser registrado antes de dar o src
    if (window.customElements && customElements.whenDefined) {
      var tempoDefinicao = setTimeout(function () {
        if (!customElements.get("model-viewer")) {
          mostrarEstado(TEXTOS.erro);
          botaoTentar.hidden = false;
          if (!bloqueioFixo) rodapeSoTexto(TEXTOS.erroRodape);
        }
      }, 15000);
      customElements.whenDefined("model-viewer").then(function () {
        clearTimeout(tempoDefinicao);
        iniciarCarga();
      });
    } else {
      mostrarEstado(TEXTOS.erro);
    }
  }

  /* ---------------- Início ---------------- */

  function iniciar() {
    var pagina = document.body.getAttribute("data-pagina");
    var avisoLista = document.getElementById("aviso-lista");
    if (pagina === "lista" && avisoLista) { avisoLista.textContent = TEXTOS.carregandoCardapio; avisoLista.hidden = false; }

    carregarCardapio().then(function (dados) {
      if (pagina === "lista") { avisoLista.hidden = true; montarLista(dados); }
      else if (pagina === "produto") montarProduto(dados);
    }).catch(function () {
      if (pagina === "lista") {
        var aviso = document.getElementById("aviso-lista");
        aviso.textContent = TEXTOS.falhaCardapio;
        aviso.hidden = false;
      } else {
        document.getElementById("nome-produto").textContent = TEXTOS.falhaCardapio;
        document.getElementById("palco").hidden = true;
        document.getElementById("barra-ar").hidden = true;
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
