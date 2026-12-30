
/* Celular e tablet. A tela pequena fica com o nome, a busca e os quatro jeitos de ver; o resto dos ajustes vai para "Opções".
   Os botões são os mesmos do computador, só mudam de lugar, e voltam quando a janela cresce. */
{
  const deitadoF = () => innerHeight <= 500 && innerWidth >= 560 && innerWidth <= 1000, fone = () => innerWidth <= 1000;
  const ctl = $('#controles'), seg = $('.seg', ctl), leg = $('#legenda'), viv = $('#bVivos'), rec = $('#sRecorte'), tempo = $('#abas [data-aba=tempo]');
  const itens = [...ctl.children].filter(e => e !== seg), casaLeg = leg.nextSibling, casaViv = viv.nextSibling, casaRec = rec.nextSibling, tempoTxt = tempo.textContent;
  const bOpc = document.createElement('button'), cx = document.createElement('div');
  bOpc.type = 'button'; bOpc.id = 'bOpcoes'; bOpc.className = 'bt'; bOpc.textContent = 'Opções'; bOpc.setAttribute('aria-expanded', 'false'); bOpc.setAttribute('aria-controls', 'opcoes');
  cx.id = 'opcoes'; cx.hidden = true; cx.setAttribute('role', 'group'); cx.setAttribute('aria-label', 'Opções desta vista');
  seg.after(bOpc, cx);
  const abre = v => { cx.hidden = !v; bOpc.setAttribute('aria-expanded', v); document.body.classList.toggle('opcoes-abertas', v); if (v) cx.scrollTop = 0; };
  let era = null;
  /* "Opções" só existe na árvore. Nas outras abas, "Esconder vivos" volta para o alto: é preciso dele antes de copiar ou imprimir uma história */
  const ondeVivos = () => {
    const dentro = !!era && estado.aba === 'arvore';
    if (dentro !== cx.contains(viv)) { if (dentro) cx.append(viv); else if (casaViv) casaViv.before(viv); else $('.topo-acoes').append(viv); }
    ajustaTitulo(); ctl.style.setProperty('--acoes', $('.topo-acoes').offsetWidth + 'px'); // deitado, os jeitos de ver ficam ao lado dos botões do alto, quantos forem
  };
  const aba0 = aba; aba = a => { aba0(a); if (era) { if (a !== 'arvore') abre(false); ondeVivos(); } };
  const arruma = () => {
    const f = fone(); if (f !== era) {
      era = f; document.body.classList.toggle('fone', f); abre(false);
      if (f) { cx.append(rec, ...itens.filter(e => e.id !== 'bPistas'), ...itens.filter(e => e.id === 'bPistas'), leg); leg.open = false; }
      else { seg.after(...itens); ctl.append(bOpc, cx); casaRec ? casaRec.before(rec) : $('.topo-acoes').append(rec); casaLeg.before(leg); leg.open = innerWidth >= 1300; }
    }
    ondeVivos();
    const curto = innerWidth < 760; tempo.textContent = curto ? 'Anos' : tempoTxt; curto ? tempo.setAttribute('aria-label', tempoTxt) : tempo.removeAttribute('aria-label');
  };
  bOpc.addEventListener('click', () => abre(cx.hidden));
  addEventListener('pointerdown', e => { if (!cx.hidden && !e.target.closest?.('#opcoes,#bOpcoes')) abre(false); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !cx.hidden) { e.preventDefault(); e.stopPropagation(); abre(false); bOpc.focus(); } }, true);
  seg.addEventListener('click', () => abre(false));
  addEventListener('resize', arruma);

  /* Árvore: no celular começa num tamanho que dá para ler, com a posição 1 e os pais à vista */
  const inicioA = arvore.inicio;
  arvore.inicio = function (ms) {
    if (!celular() && !deitadoF()) return inicioA.call(this, ms);
    this.margens(); const V = this.vista; if (V.alvo(V.caixa, V.margem, 1.5).k >= .8) return this.cabe(ms);
    const { w, h } = V.tamanho(), k = deitadoF() ? .8 : Math.max(.94, Math.min(1.05, w / 375)), pe = deitadoF() ? 12 : 78;
    this.comeco = [w / 2, h - pe - (PES.get(1)?.filhos?.length ? (CY + SOBE) * k : 0), k]; V.tocado = true; V.vai(...this.comeco, ms);
  };
  /* Girar o celular: quem ainda não mexeu volta ao começo; quem mexeu continua com o mesmo pedaço no meio da tela */
  let antes = null;
  const guardaT = () => { if (estado.aba === 'arvore' && estado.modo === 'arvore') antes = arvore.vista.tamanho(); };
  addEventListener('resize', () => {
    if (!fone() || !antes || estado.aba !== 'arvore' || estado.modo !== 'arvore' || !arvore.entrou) { guardaT(); return; }
    const V = arvore.vista, { w, h } = V.tamanho(), c = arvore.comeco, d = [w - antes.w, h - antes.h]; if (!w || (!d[0] && !d[1])) return;
    if (c && Math.abs(V.x - c[0]) + Math.abs(V.y - c[1]) < 2 && V.k === c[2]) arvore.inicio(0); else if (V.tocado) { V.x += d[0] / 2; V.y += d[1] / 2; V.poe(); }
    antes = { w, h };
  });
  const desenhaA = arvore.desenha; arvore.desenha = function (...a) { const q = desenhaA.apply(this, a); guardaT(); return q; };
  const ondeA = arvore.onde; arvore.onde = function (pos) { const o = ondeA.call(this, pos); return o && celular() ? { ...o, minK: 1.1 } : o; };

  /* Leque: com pouca tela, menos gerações, para os nomes caberem. Com o celular deitado o desenho não cabe inteiro:
     fica no tamanho de ler, com a posição 1 embaixo, e se arrasta para ver os mais antigos. */
  if (deitadoF() || (celular() && (innerWidth < 380 || innerHeight < 600))) estado.geracoes = 4;
  const VL = leque.vista, tam = VL.tamanho, poeL = VL.poe, cabeL = leque.cabe, medidasL = leque.medidas, ALTO = 430;
  // a altura maior serve só para medir os anéis e encaixar o desenho. Arrastar e levar a tela até alguém usam a altura de verdade
  const maisAlto = () => { VL.tamanho = function () { const t = tam.call(this); return { w: t.w, h: Math.max(t.h, ALTO) }; }; };
  leque.medidas = function (G) { if (deitadoF()) maisAlto(); try { medidasL.call(this, G); } finally { delete VL.tamanho; } };
  VL.poe = function () { poeL.call(this); document.body.classList.toggle('leque-mexido', this.tocado); };
  leque.cabe = function (ms) {
    if (!deitadoF()) return cabeL.call(this, ms);
    const falta = Math.max(0, ALTO - tam.call(VL).h); VL.vai = function (x, y, k, m) { delete VL.tamanho; return Vista.prototype.vai.call(this, x, y - falta, k, m); };
    maisAlto(); try { cabeL.call(this, ms); } finally { delete VL.vai; delete VL.tamanho; }
  };

  /* Mapa: a vista do mundo abre um pouco mais de longe, para o nome do lugar da ponta não sair da tela */
  const VM = mapa.vista, cabeM = mapa.cabe;
  mapa.cabe = function (ms) {
    if (!fone()) return cabeM.call(this, ms);
    VM.vai = function (x, y, k, m) { // o meio do desenho continua no meio, um tanto para a direita, e tudo encolhe em volta dele
      const { w, h } = this.tamanho(), cel = celular(), d = deitadoF(), f = d ? .62 : cel ? .78 : .88, X = w / 2, Y = cel ? 26 + Math.max(60, h - 138) / 2 : 24 + Math.max(60, h - 104) / 2;
      Object.getPrototypeOf(this).vai.call(this, X + (cel ? 38 : d ? 60 : 24) - (X - x) * f, (d ? (h - 56) / 2 : Y) - (Y - y) * f, k * f, m);
    };
    try { cabeM.call(this, ms); } finally { delete VM.vai; }
  };
  arruma();
}
