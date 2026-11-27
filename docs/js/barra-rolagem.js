(() => {
  const barra = document.querySelector('.barra-rolagem');
  const indicador = barra.firstElementChild;
  const pagina = document.scrollingElement;
  let rolagemMaxima = 0;
  let percurso = 0;
  let alturaIndicador = 0;
  let pertoDaBorda = false;
  let arrasto = null;
  let quadro = 0;

  function mostrar() {
    barra.classList.toggle('visivel', rolagemMaxima > 0 && (pertoDaBorda || arrasto !== null));
  }

  function atualizarPosicao() {
    quadro = 0;
    const progresso = rolagemMaxima ? Math.max(0, Math.min(1, pagina.scrollTop / rolagemMaxima)) : 0;
    indicador.style.transform = `translateY(${progresso * percurso}px)`;
  }

  function medir() {
    const altura = barra.clientHeight;
    rolagemMaxima = Math.max(0, pagina.scrollHeight - pagina.clientHeight);
    alturaIndicador = Math.min(altura, Math.max(28, altura * pagina.clientHeight / pagina.scrollHeight));
    percurso = altura - alturaIndicador;
    indicador.style.height = `${alturaIndicador}px`;
    mostrar();
    if (!quadro) quadro = requestAnimationFrame(atualizarPosicao);
  }

  function afastar() {
    pertoDaBorda = false;
    mostrar();
  }

  function rolarPara(y, deslocamento) {
    if (!percurso) return;
    const progresso = (y - barra.getBoundingClientRect().top - deslocamento) / percurso;
    window.scrollTo({ top: progresso * rolagemMaxima, behavior: 'instant' });
  }

  window.addEventListener('pointermove', evento => {
    pertoDaBorda = evento.pointerType === 'mouse' && evento.clientX >= pagina.clientWidth - 16;
    mostrar();
    if (arrasto?.id === evento.pointerId) rolarPara(evento.clientY, arrasto.deslocamento);
  }, { passive: true });
  document.addEventListener('pointerleave', afastar);
  window.addEventListener('blur', afastar);
  barra.addEventListener('pointerdown', evento => {
    if (evento.pointerType !== 'mouse' || evento.button !== 0 || !percurso) return;
    const noIndicador = evento.target === indicador;
    const deslocamento = noIndicador ? evento.clientY - indicador.getBoundingClientRect().top : alturaIndicador / 2;
    arrasto = { id: evento.pointerId, deslocamento };
    barra.setPointerCapture(evento.pointerId);
    if (!noIndicador) rolarPara(evento.clientY, deslocamento);
    evento.preventDefault();
  });
  barra.addEventListener('lostpointercapture', () => {
    arrasto = null;
    mostrar();
  });
  window.addEventListener('scroll', () => {
    if (!quadro) quadro = requestAnimationFrame(atualizarPosicao);
  }, { passive: true });
  const observador = new ResizeObserver(medir);
  observador.observe(document.body);
  observador.observe(barra);
  medir();
})();
