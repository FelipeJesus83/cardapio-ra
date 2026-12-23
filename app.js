/* Cardápio digital com 3D e realidade aumentada (RA)
   Lê o cardapio.json e monta a lista (index.html) ou a tela do produto (produto.html).
   Precisa ser aberto por http(s), não direto do arquivo (file://). */

(function () {
  "use strict";

  /* ================= Motor de RA (configuração) =================
     Tudo o que diz respeito a "qual programa abre a câmera" está aqui
     e na função abrirRA(), mais abaixo. O resto do site não sabe disso.

     Como trocar de motor no futuro:
     - Outro site/serviço de RA: mude os endereços abaixo ou só o corpo de abrirRA().
     - App nativo da casa: troque só o corpo de abrirRA() para abrir o app
       (ex.: location.href = "meuapp://produto/" + id). Botões e painel continuam iguais. */
  var RA = {
    // Endereço público onde o site está hospedado (usado pelo App Clip no iPhone)
    urlPublica: "https://felipejesus83.github.io/cardapio-ra/",
    paginaRA: "ar.html",
    paginaIPhone: "parado.html",
    appClip: "https://appclip.needle.tools/ar?url="
  };

  var TEXTOS = {
    carregando: "Carregando o 3D…",
    lento: "A conexão está lenta. O 3D ainda está carregando.",
    erro: "Não foi possível carregar o 3D.",
    computador: "Abra esta página no celular para ver o prato na sua mesa.",
    abrirSafari: "Para ver na mesa, toque em ⋯ (no canto da tela) e escolha Abrir no navegador.",
    dicaChrome: "Se a câmera não abrir, toque em ⋮ e escolha Abrir no Chrome.",
    passo1Android: "Permita o uso da câmera",
    carregandoCardapio: "Carregando o cardápio…",
    botaoAR: "Ver na minha mesa",
    falhaCardapio: "Não foi possível carregar o cardápio. Atualize a página."
  };

  var SEGUNDOS_PARA_LENTO = 8;

  var CUBO_SVG = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7z"/><path d="M3.5 7 12 11.5 20.5 7M12 11.5v10"/></svg>';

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

  function detectarAparelho() {
    var ua = navigator.userAgent || "";
    var ios = /iPhone|iPad|iPod/.test(ua) ||
      (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var android = /Android/.test(ua);
    var appInterno = /Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Line\/|musical_ly|BytedanceWebview|Telegram/i.test(ua);
    return {
      ios: ios,
      android: android,
      computador: !ios && !android,
      iosAppInterno: ios && appInterno,
      androidAppInterno: android && appInterno
    };
  }

  // Linha curta de estado na barra de baixo da página do produto
  function avisoBarra(texto) {
    var p = document.getElementById("barra-ar-texto");
    if (!p) return;
    p.textContent = texto || "";
    p.hidden = !texto;
  }

  /* ================= Motor de RA (único lugar que decide) ================= */

  function idProdutoPainel() {
    return new URLSearchParams(location.search).get("id") || "";
  }

  function abrirRA(id) {
    var ap = detectarAparelho();

    // Computador: não tem câmera de RA. Só avisa.
    if (ap.computador) { avisoBarra(TEXTOS.computador); return; }

    // iPhone dentro de Instagram/WhatsApp/Facebook: precisa abrir no Safari.
    if (ap.iosAppInterno) { avisoBarra(TEXTOS.abrirSafari); return; }

    if (ap.ios) {
      // iPhone/iPad: câmera direto no Safari, com o prato parado (testado no iPhone 12 Pro).
      // O caminho antigo era o App Clip: RA.appClip + encodeURIComponent(<endereço do ar.html?id=...>)
      location.href = RA.paginaIPhone + "?id=" + encodeURIComponent(id);
      return;
    }

    // Android: abre a página de RA no próprio navegador (Chrome com WebXR).
    location.href = RA.paginaRA + "?id=" + encodeURIComponent(id);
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
    var links = [];

    (dados.categorias || []).forEach(function (cat) {
      var itens = produtos.filter(function (p) { return p.categoria === cat.id; });
      if (!itens.length) return;

      var idSecao = "cat-" + cat.id;

      var li = el("li");
      var a = el("a", null, cat.nome);
      a.href = "#" + idSecao;
      li.appendChild(a);
      chips.appendChild(li);
      links.push(a);

      var secao = el("section", "secao");
      secao.id = idSecao;
      secao.setAttribute("aria-labelledby", idSecao + "-titulo");
      var h2 = el("h2", "secao-titulo", cat.nome);
      h2.id = idSecao + "-titulo";
      secao.appendChild(h2);

      var ul = el("ul", "cards");
      itens.forEach(function (p) { ul.appendChild(montarItem(p)); });
      secao.appendChild(ul);
      secoes.appendChild(secao);
    });

    ativarChips(links);
  }

  // Marca o chip da categoria que está na tela (azul claro)
  function ativarChips(links) {
    if (!links.length) return;
    function marcar(id) {
      links.forEach(function (a) {
        if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
    }
    marcar(links[0].getAttribute("href").slice(1));
    links.forEach(function (a) {
      a.addEventListener("click", function () { marcar(a.getAttribute("href").slice(1)); });
    });
    if (!("IntersectionObserver" in window)) return;
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) marcar(e.target.id); });
    }, { rootMargin: "-80px 0px -60% 0px" });
    links.forEach(function (a) {
      var s = document.getElementById(a.getAttribute("href").slice(1));
      if (s) obs.observe(s);
    });
  }

  function montarItem(p) {
    var li = el("li", "card");
    var tem3d = !p.exemplo && p.modelo3d && p.modelo3d.glb;
    var endereco = "produto.html?id=" + encodeURIComponent(p.id);

    // Foto + nome: um único link para a página do produto (quando há 3D)
    var topo;
    if (tem3d) {
      topo = el("a", "card-link");
      topo.href = endereco;
    } else {
      topo = el("div", "card-link");
    }

    var foto;
    if (p.exemplo || !p.foto) {
      foto = el("div", "card-foto card-foto--exemplo", "Foto do produto");
      foto.setAttribute("aria-hidden", "true");
    } else {
      foto = el("div", "card-foto");
      var img = el("img");
      img.src = p.foto;
      img.alt = "";
      img.width = 400;
      img.height = 300;
      img.loading = "lazy";
      img.decoding = "async";
      foto.appendChild(img);
      if (tem3d) {
        var selo = el("span", "selo-3d", "3D");
        selo.setAttribute("aria-hidden", "true");
        foto.appendChild(selo);
      }
    }
    topo.appendChild(foto);
    topo.appendChild(el("span", "card-nome", p.nome));
    li.appendChild(topo);

    if (p.exemplo) li.appendChild(el("span", "etiqueta", "Exemplo"));
    if (p.descricao) li.appendChild(el("p", "card-descricao", p.descricao));
    if (!p.exemplo && p.preco) li.appendChild(el("p", "card-preco", p.preco));

    // Botão direto: abre a página do produto já com o painel da câmera
    if (tem3d) {
      var botao = el("a", "botao-mesa");
      botao.href = endereco + "&ar=1";
      botao.innerHTML = CUBO_SVG;
      botao.appendChild(el("span", null, TEXTOS.botaoAR));
      botao.appendChild(el("span", "so-leitor", ": " + p.nome));
      li.appendChild(botao);
    }

    return li;
  }

  /* ---------------- Produto ---------------- */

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

    // O botão não espera o 3D da página: o ar.html carrega o próprio modelo.
    iniciarPainel(p);
    iniciarVisualizador(p);
  }

  function iniciarPainel(p) {
    var painel = document.getElementById("painel");
    var botaoAR = document.getElementById("botao-ar");
    var abrirCamera = document.getElementById("abrir-camera");
    var fechar = document.getElementById("painel-fechar");
    var ap = detectarAparelho();

    // Os ícones são <svg>: a propriedade .hidden não funciona neles, só o atributo
    if (ap.android) {
      document.getElementById("texto-passo-1").textContent = TEXTOS.passo1Android;
      document.getElementById("icone-passo-1").toggleAttribute("hidden", true);
      document.getElementById("icone-passo-1-android").toggleAttribute("hidden", false);
    }

    // Avisos que valem desde o início
    if (ap.computador) avisoBarra(TEXTOS.computador);
    else if (ap.iosAppInterno) avisoBarra(TEXTOS.abrirSafari);
    else if (ap.androidAppInterno) avisoBarra(TEXTOS.dicaChrome);

    if (ap.ios) document.getElementById("texto-passo-3").textContent = "Toque em Prender aqui";

    var temDialogo = typeof painel.showModal === "function";

    function abrir() {
      if (painel.open) return;
      // Sem câmera de RA aqui (computador ou app interno do iPhone): só o aviso da barra
      if (ap.computador || ap.iosAppInterno) { abrirRA(idProdutoPainel()); return; }
      if (temDialogo) painel.showModal();
      else { painel.setAttribute("open", ""); abrirCamera.focus(); }
    }

    function fecharPainel() {
      if (!painel.open) return;
      if (temDialogo) painel.close();
      else { painel.removeAttribute("open"); botaoAR.focus(); }
    }

    botaoAR.disabled = false;
    botaoAR.textContent = TEXTOS.botaoAR;
    botaoAR.addEventListener("click", abrir);
    fechar.addEventListener("click", fecharPainel);

    // Toque no fundo escurecido fecha
    painel.addEventListener("click", function (e) { if (e.target === painel) fecharPainel(); });

    // Esc fecha (o <dialog> já faz isso; aqui cobre navegadores antigos)
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && painel.open && !temDialogo) fecharPainel();
    });

    // O toque em "Abrir câmera" é o gesto do usuário que o iPhone exige
    abrirCamera.addEventListener("click", function () {
      fecharPainel();
      abrirRA(p.id);
    });

    // Ao voltar da câmera, o painel tem que estar fechado
    window.addEventListener("pageshow", function (e) { if (e.persisted) fecharPainel(); });

    // QR do prato (produto.html?id=X&ar=1): abre o painel direto e limpa a URL
    var params = new URLSearchParams(location.search);
    if (params.get("ar") === "1") {
      abrir();
      params.delete("ar");
      var q = params.toString();
      if (history.replaceState) {
        history.replaceState(history.state, "", location.pathname + (q ? "?" + q : "") + location.hash);
      }
    }
  }

  function iniciarVisualizador(p) {
    var mv = document.getElementById("visualizador");
    var dica = document.getElementById("dica");
    var estadoTexto = document.getElementById("estado-texto");
    var botaoTentar = document.getElementById("tentar-de-novo");
    var progresso = document.getElementById("progresso");
    var progressoBarra = document.getElementById("progresso-barra");

    var reduzirMovimento = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var timerLento = null;
    var carregado = false;

    mv.alt = "Modelo 3D: " + p.nome;

    function mostrarEstado(texto) { estadoTexto.textContent = texto || ""; }

    function iniciarCarga() {
      carregado = false;
      botaoTentar.hidden = true;
      progresso.classList.remove("concluido");
      progressoBarra.style.width = "0%";
      mostrarEstado(TEXTOS.carregando);

      clearTimeout(timerLento);
      timerLento = setTimeout(function () {
        if (!carregado) mostrarEstado(TEXTOS.lento);
      }, SEGUNDOS_PARA_LENTO * 1000);

      mv.setAttribute("poster", p.modelo3d.poster || p.foto || "");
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
    });

    mv.addEventListener("error", function () {
      carregado = false;
      clearTimeout(timerLento);
      progresso.classList.add("concluido");
      mostrarEstado(TEXTOS.erro);
      botaoTentar.hidden = false;
    });

    mv.addEventListener("finished", function () { if (dica.dataset.tocado !== "1") dica.hidden = false; });

    botaoTentar.addEventListener("click", function () {
      if (!window.customElements || !customElements.get("model-viewer")) { location.reload(); return; }
      mv.removeAttribute("src");
      setTimeout(iniciarCarga, 50);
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
        avisoLista.textContent = TEXTOS.falhaCardapio;
        avisoLista.hidden = false;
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
