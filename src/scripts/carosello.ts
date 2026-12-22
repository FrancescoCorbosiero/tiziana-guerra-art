/**
 * Caroselli a scorrimento orizzontale (Carousel e Passerella). Senza JavaScript restano liste che
 * scorrono con aggancio (scroll-snap); questo script aggiunge frecce, contatore, trascinamento con
 * il mouse e, se ci sono, i nomi che portano al primo elemento di un gruppo ([data-vai]).
 */
const SOGLIA = 6; // px oltre i quali una pressione è un trascinamento e non un clic
const SLANCIO = 220; // ms di velocità aggiunti al rilascio

const fluido = (): ScrollBehavior => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

export function avviaCarosello(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('[data-track]')!;
  const slides = [...track.children] as HTMLElement[];
  const current = root.querySelector<HTMLElement>('[data-current]')!;
  const prev = root.querySelector<HTMLButtonElement>('[data-prev]')!;
  const next = root.querySelector<HTMLButtonElement>('[data-next]')!;
  const nomi = [...root.querySelectorAll<HTMLAnchorElement>('[data-vai]')];
  // Con la galleria guidata dallo scroll (desktop) frecce e contatore li gestisce il motore (hscroll).
  const guidata = () => root.classList.contains('is-pinned');

  const margine = () => parseFloat(getComputedStyle(track).paddingLeft);
  /** L'elemento più vicino al bordo di partenza, con lo scorrimento attuale spostato di `extra` px. */
  const indice = (extra = 0) => {
    const base = track.getBoundingClientRect().left + margine() + extra;
    let best = 0;
    let dist = Infinity;
    slides.forEach((s, i) => {
      const d = Math.abs(s.getBoundingClientRect().left - base);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    return best;
  };
  const allaFine = () => track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;

  const aggiorna = () => {
    if (guidata()) return;
    const fine = allaFine();
    const i = fine && track.scrollLeft > 2 ? slides.length - 1 : indice();
    current.textContent = String(i + 1).padStart(2, '0');
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = fine;
    const corsa = track.scrollWidth - track.clientWidth;
    root.style.setProperty('--p', corsa > 0 ? (track.scrollLeft / corsa).toFixed(4) : '1');
    for (const nome of nomi) {
      const attivo = nome.dataset.vai === slides[i]?.dataset.gruppo;
      nome.firstElementChild?.classList.toggle('is-active', attivo);
      if (attivo) nome.setAttribute('aria-current', 'true');
      else nome.removeAttribute('aria-current');
    }
  };
  const vaiA = (i: number) => {
    const target = slides[Math.min(slides.length - 1, Math.max(0, i))];
    if (target) track.scrollTo({ left: target.offsetLeft - margine(), behavior: fluido() });
  };

  prev.addEventListener('click', () => guidata() || vaiA(indice() - 1));
  next.addEventListener('click', () => guidata() || vaiA(indice() + 1));
  for (const nome of nomi) {
    nome.addEventListener('click', (event) => {
      event.preventDefault();
      vaiA(slides.findIndex((s) => s.dataset.gruppo === nome.dataset.vai));
    });
  }

  let raf = 0;
  track.addEventListener(
    'scroll',
    () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(aggiorna);
    },
    { passive: true },
  );
  new ResizeObserver(aggiorna).observe(track);

  /* ---------- Trascinamento con il mouse (il tocco scorre già da sé) ---------- */
  let premuto = false;
  let trascina = false;
  let x0 = 0;
  let scroll0 = 0;
  let ultimoX = 0;
  let ultimoT = 0;
  let velocita = 0; // px al ms
  let attesa = 0;

  const fine = () => {
    clearTimeout(attesa);
    track.classList.remove('is-dragging');
  };
  track.addEventListener('dragstart', (event) => guidata() || event.preventDefault());
  track.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || guidata()) return;
    premuto = true;
    trascina = false;
    x0 = ultimoX = event.clientX;
    ultimoT = event.timeStamp;
    scroll0 = track.scrollLeft;
    velocita = 0;
  });
  window.addEventListener('pointermove', (event) => {
    if (!premuto) return;
    const dx = event.clientX - x0;
    if (!trascina) {
      if (Math.abs(dx) < SOGLIA) return;
      trascina = true;
      clearTimeout(attesa);
      track.classList.add('is-dragging');
    }
    const dt = event.timeStamp - ultimoT;
    if (dt > 0) velocita = (event.clientX - ultimoX) / dt;
    ultimoX = event.clientX;
    ultimoT = event.timeStamp;
    track.scrollLeft = scroll0 - dx;
  });
  const rilascia = (event: PointerEvent) => {
    if (!premuto) return;
    premuto = false;
    if (!trascina) return;
    // fermo da un po' prima del rilascio: nessuno slancio
    const slancio = event.timeStamp - ultimoT > 80 ? 0 : -velocita * SLANCIO;
    vaiA(indice(slancio));
    // l'aggancio torna a scorrimento finito, altrimenti il browser salterebbe subito all'elemento
    track.addEventListener('scrollend', fine, { once: true });
    attesa = window.setTimeout(fine, 900);
  };
  window.addEventListener('pointerup', rilascia);
  window.addEventListener('pointercancel', rilascia);
  // il clic che chiude un trascinamento non apre il link
  track.addEventListener(
    'click',
    (event) => {
      if (!trascina) return;
      event.preventDefault();
      event.stopPropagation();
      trascina = false;
    },
    true,
  );

  aggiorna();
}

for (const root of document.querySelectorAll<HTMLElement>('[data-carousel]')) avviaCarosello(root);
