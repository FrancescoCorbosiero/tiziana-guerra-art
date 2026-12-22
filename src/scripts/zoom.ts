/**
 * Sfogliare le immagini ingrandite (ZoomOverlay) dello stesso gruppo: pulsanti, frecce ← → della
 * tastiera e, sul telefono, lo scorrimento con il dito. Senza JavaScript ogni immagine si apre e si
 * chiude da sola, e i comandi restano nascosti.
 */
const gruppi = new Map<string, HTMLElement[]>();
for (const overlay of document.querySelectorAll<HTMLElement>('.zoom-overlay[data-gruppo]')) {
  const nome = overlay.dataset.gruppo!;
  gruppi.set(nome, [...(gruppi.get(nome) ?? []), overlay]);
}

/** Da un'immagine all'altra senza dissolvenza: altrimenti si intravede la pagina sotto. */
function passa(da: HTMLElement, a: HTMLElement, verso: 'prec' | 'succ') {
  da.classList.add('zoom-overlay--subito');
  a.classList.add('zoom-overlay--subito');
  da.hidePopover();
  // chiudendo si torna alla foto che si stava guardando, non a quella di partenza
  const origine = document.querySelector<HTMLElement>(`[popovertarget="${a.id}"]:not([popovertargetaction])`);
  origine?.scrollIntoView({ block: 'center', behavior: 'instant' });
  origine?.focus({ preventScroll: true });
  a.showPopover();
  a.querySelector<HTMLElement>(`[data-zoom="${verso}"]`)?.focus({ preventScroll: true });
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      da.classList.remove('zoom-overlay--subito');
      a.classList.remove('zoom-overlay--subito');
    }),
  );
}

for (const overlays of gruppi.values()) {
  if (overlays.length < 2) continue;
  overlays.forEach((overlay, i) => {
    const vicino = (delta: number) => overlays[(i + delta + overlays.length) % overlays.length]!;
    const prec = () => passa(overlay, vicino(-1), 'prec');
    const succ = () => passa(overlay, vicino(1), 'succ');

    overlay.querySelector<HTMLElement>('[data-zoom-nav]')!.hidden = false;
    overlay.querySelector('[data-zoom-conta]')!.textContent = `${i + 1} / ${overlays.length}`;
    overlay.querySelector('[data-zoom="prec"]')!.addEventListener('click', prec);
    overlay.querySelector('[data-zoom="succ"]')!.addEventListener('click', succ);
    overlay.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      (event.key === 'ArrowLeft' ? prec : succ)();
    });

    let x0 = 0;
    let y0 = 0;
    overlay.addEventListener('touchstart', (e) => ([x0, y0] = [e.touches[0]!.clientX, e.touches[0]!.clientY]), { passive: true });
    overlay.addEventListener('touchend', (e) => {
      // con la foto ingrandita a due dita il gesto serve a spostarsi dentro la foto
      if ((window.visualViewport?.scale ?? 1) > 1.01 || e.touches.length) return;
      const dx = e.changedTouches[0]!.clientX - x0;
      const dy = e.changedTouches[0]!.clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) (dx > 0 ? prec : succ)();
    });

    // le foto vicine si caricano in anticipo: sfogliando sono già pronte
    overlay.addEventListener('toggle', (event) => {
      if ((event as ToggleEvent).newState !== 'open') return;
      for (const v of [vicino(1), vicino(-1)]) v.querySelector('img')!.loading = 'eager';
    });
  });
}
