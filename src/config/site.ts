export interface SiteConfig {
  name: string;
  /** Testo del logo nell'header. */
  logo: string;
  author: string;
  /** Nome d'arte: loader, scritta nel piè di pagina, crediti delle opere, titoli delle pagine. */
  pseudonimo: string;
  url: string;
  locale: string;
  lang: string;
  /** Motto (descrizione del sito WordPress). */
  tagline: string;
  /** Frase grande nel piè di pagina. */
  footerTagline: string;
  description: string;
  contatti: { email: string; telefono: string; whatsapp: string; luogo: string };
  social: { label: string; url: string }[];
  /** Opera mostrata a destra nel menu a tutto schermo (id = nome della cartella). */
  operaMenu: string;
  /** Pagina della privacy policy (vuoto = nessun link nel piè di pagina). */
  privacyUrl: string;
  contactFormEndpoint: string;
  mostraPrezzi: boolean;
  /** Banner in cima a tutte le pagine (Annuncio.astro). */
  annuncio: {
    attivo: boolean;
    /** Etichetta a sinistra, es. "Novità". Vuota = "Novità <anno dell'ultimo evento>". */
    etichetta: string;
    /** Testo (ammessi *corsivo* e **grassetto**). Vuoto = l'ultimo evento dell'anno più recente in Chi sono. */
    testo: string;
    /** Link: vuoto = gli eventi di quell'anno in Chi sono. */
    link: { testo: string; href: string };
    /** Data (AAAA-MM-GG) dopo la quale il banner sparisce alla build successiva. Vuota = sempre. */
    fino: string;
  };
}

/**
 * Impostazioni generali del sito (dati presi dal sito WordPress).
 * Tutto ciò che è vuoto ('' o []) viene semplicemente nascosto.
 */
export const site: SiteConfig = {
  name: 'Tiziana Guerra Art',
  logo: 'Angelart',
  author: 'Tiziana Guerra',
  pseudonimo: 'Angelart',
  url: 'https://tizianaguerra.art',
  locale: 'it_IT',
  lang: 'it',

  tagline: "L'arte per me è vita e rinascita.",
  footerTagline: "Per me l'arte è vita e rinascita.",
  description:
    'Angelart è il nome d’arte di Tiziana Guerra, artista autodidatta italiana. Dipinti dai colori vivaci che trasmettono emozioni positive e rinascita.',

  contatti: {
    email: 'forevertizzy@gmail.com',
    /** Formato libero, es. '+39 333 123 4567'. */
    telefono: '',
    /** Solo cifre con prefisso internazionale, es. '393331234567'. Abilita il pulsante WhatsApp. */
    whatsapp: '',
    /** Es. 'Nova Milanese (MB)'. */
    luogo: '',
  },

  social: [{ label: 'Instagram', url: 'https://www.instagram.com/tizianaguerra.art/' }],

  operaMenu: 'la-ragazza-doro-e-caffe',

  privacyUrl: '/privacy-policy/',

  /**
   * Indirizzo a cui il modulo di contatto invia i messaggi: il micro-servizio in
   * server/contatti (inoltro via AWS SES), raggiunto tramite nginx. Vuoto = niente modulo.
   * Disattivato temporaneamente per lo spam (dicembre 2026): per riattivarlo rimettere
   * '/api/contatti' e togliere i `return 410` in deploy/nginx.conf.
   */
  contactFormEndpoint: '',

  /** Mostra il prezzo nelle schede quando è indicato nell'opera. */
  mostraPrezzi: true,

  /**
   * Banner in cima alle pagine. Con testo vuoto mostra da solo l'ultimo evento inserito in Chi sono
   * (src/content/pagine/chi-sono.md), così resta aggiornato. Per un avviso diverso basta scriverlo qui.
   */
  annuncio: {
    attivo: true,
    etichetta: '',
    testo: '',
    link: { testo: 'Tutti gli eventi', href: '' },
    fino: '',
  },
};

/** Nome d'arte e nome anagrafico insieme: titoli e descrizioni per i motori di ricerca, copyright. */
export const firma = `${site.pseudonimo} (${site.author})`;

export type NavItem = { label: string; href: string; children?: { label: string; href: string }[] };

/** Menu principale (stesse voci del sito WordPress). */
export const nav: NavItem[] = [
  { label: 'Home', href: '/' },
  { label: 'Chi sono', href: '/chi-sono/' },
  {
    label: 'Pitture',
    href: '/pitture/',
    children: [
      { label: 'Acrilico', href: '/pitture/categoria/acrilico/' },
      { label: 'Spatola', href: '/pitture/categoria/spatola/' },
    ],
  },
  { label: 'Contatti', href: '/contatti/' },
  {
    label: 'Galleria',
    href: '/galleria/',
    children: [
      { label: 'Tutti i quadri', href: '/galleria/quadri/' },
      { label: 'L’arte da indossare', href: '/galleria/larte-da-indossare/' },
      { label: 'Foto dello shooting', href: '/galleria/foto/' },
    ],
  },
];
