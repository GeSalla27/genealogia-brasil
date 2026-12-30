/* Curiosidades: os casos interessantes que a pesquisa achou, para contar no almoço da família. Vêm de curiosidades.json, na ordem do arquivo.
   Cada caso traz um sinal (provado, relato ou pista) e a fonte. O monta.py não deixa entrar caso sem os dois. */
const CASOS = D.curiosidades || [];
const SINAL = {
  provado: { cor: 'provado', rot: 'Provado', tit: 'Está nos papéis', diz: 'Um registro ou um jornal da época diz isto.' },
  relato: { cor: 'familia', rot: 'Relato', tit: 'A família conta', diz: 'Passou de boca em boca ou está em uma anotação. Ainda não achamos um papel que confirme.' },
  pista: { cor: 'pista', rot: 'Pista', tit: 'Ainda é pista', diz: 'Alguma coisa aponta para lá, mas nada prova.' }
};
const posDe = q => typeof q === 'number' ? q : q.irmao_de, ramosDoCaso = c => [...new Set(c.quem.map(q => ramo(posDe(q))))];
let casoRamo = 0;

/* Quem é quem: a posição na árvore, ou { irmao_de: posição, i: o número dele na lista de irmãos } */
const chipCaso = q => {
  if (typeof q === 'number') return PES.has(q) ? chipPessoa(q, T(maiuscula(grau(q)))) : '';
  const x = irmaosDe(q.irmao_de).find(y => y.i === q.i); if (!x) return '';
  return `<button type="button" class="pessoa t${ramo(x.pos)}" data-irm="${x.pos}:${x.i}">${amostra(x.nivel || 'certo', ramo(x.pos))}<span>${esc(nomeIrm(x))}</span><small>${T(`${maiuscula(relIrm(x))} de ${nome(x.pos)}`)}</small></button>`;
};
const htmlCaso = c => {
  const s = SINAL[c.sinal], d = c.imagem && DOCS.get(c.imagem), f = d && foto(d);
  return `<li class="ln caso" id="caso-${esc(c.slug)}">${c.ano ? `<b class="mg">${esc(c.ano)}</b>` : ''}<article>
      <h4 tabindex="-1">${T(c.titulo)}</h4>
      ${f ? `<button type="button" class="fotoC" data-doc="${esc(d.slug)}" aria-label="Abrir: ${T(d.titulo)}"><img src="${f}" alt="" loading="lazy" decoding="async"></button>` : ''}
      <div class="textoC">${paraH(c.texto)}</div>
      ${c.pergunta ? `<p class="perguntaC"><b>Pergunte na mesa:</b> ${T(c.pergunta)}</p>` : ''}
      <p class="fonteC">${amostra(s.cor)}<span><b>${s.rot}.</b> ${comLinks(c.fonte)}</span></p>
      ${c.quem.length ? `<p class="quem">${c.quem.map(chipCaso).join('')}</p>` : ''}</article></li>`;
};
function pagCuriosidades() {
  const sinais = Object.keys(SINAL), l = sinais.flatMap(k => CASOS.filter(c => c.sinal === k && (!casoRamo || ramosDoCaso(c).includes(casoRamo)))), ramos = RAMOS_SIM.filter(r => CASOS.some(c => ramosDoCaso(c).includes(r)));
  const botao = (r, t) => `<button type="button"${r ? ` class="t${r}"` : ''} data-cramo="${r}" aria-pressed="${casoRamo === r}">${r ? '<i></i>' : ''}${t}</button>`;
  const parte = k => { const m = l.filter(c => c.sinal === k), s = SINAL[k]; return m.length ? `<section class="parteC"><header><h3>${s.tit}</h3><p>${s.diz}</p></header><ol>${m.map(htmlCaso).join('')}</ol></section>` : ''; };
  $('#aba-curiosidades').innerHTML = `<div class="folha casosF">${cabeca('Curiosidades', 'Casos interessantes que a pesquisa achou, para contar no almoço da família. Cada um diz de onde veio e se já está provado.')}
    ${ramos.length > 1 ? `<div class="filtros"><div class="chips" role="group" aria-label="Filtrar por ramo">${botao(0, 'Todos os ramos')}${ramos.map(r => botao(r, esc(RAMOS[r].nome))).join('')}</div></div>` : ''}
    <details class="guia guiaD"${largo.matches ? ' open' : ''}><summary>${l.length > 1 ? `A lista dos ${l.length} casos` : 'A lista de casos'}</summary><ol>${l.map(c => `<li><a href="#" class="lk" data-caso="${esc(c.slug)}">${T(c.titulo)}</a></li>`).join('')}</ol></details>
    ${sinais.map(parte).join('')}</div>`;
}
PAGINAS.curiosidades = pagCuriosidades;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cramo],[data-caso]'); if (!b) return;
  if (b.dataset.cramo) { casoRamo = +b.dataset.cramo; pagCuriosidades(); $(`#aba-curiosidades [data-cramo="${casoRamo}"]`).focus({ preventScroll: true }); return; }
  e.preventDefault(); const c = document.getElementById('caso-' + b.dataset.caso); if (!largo.matches) b.closest('details').open = false;
  c.scrollIntoView({ block: 'start', behavior: calmo() ? 'auto' : 'smooth' }); $('h4', c).focus({ preventScroll: true });
});
if (!CASOS.length) $('[data-aba=curiosidades]').hidden = true; // sem casos, a aba não aparece
else { // com sete abas, no celular "Documentos" vira "Papéis". A letra muda de um aparelho para outro: se não couber, aperta o espaço e depois a letra
  const n = $('#abas'), larga = $('[data-aba=curiosidades]', n), ultima = n.lastElementChild;
  n.classList.add('sete'); $('[data-aba=documentos]', n).innerHTML = '<span class="lg">Documentos</span><span class="cu">Papéis</span>';
  const passa = () => ultima.getBoundingClientRect().right > n.getBoundingClientRect().right + .5;
  const cabe = () => {
    n.classList.remove('justas'); larga.style.fontWeight = 700; // a aba aberta fica em negrito, que ocupa mais
    if (passa()) {
      const e = getComputedStyle(larga); let p = parseFloat(e.paddingLeft), f = parseFloat(e.fontSize);
      const poe = () => { n.style.setProperty('--pa', p + 'px'); n.style.setProperty('--fa', f + 'px'); };
      poe(); n.classList.add('justas');
      while (p > 1 && passa()) { p = Math.max(1, p - 1); poe(); }
      while (f > 11 && passa()) { f = Math.max(11, f - .2); poe(); }
    }
    larga.style.fontWeight = '';
  };
  new ResizeObserver(() => requestAnimationFrame(cabe)).observe(n); // a janela mudou, ou os botões de zoom apareceram ao lado
}
