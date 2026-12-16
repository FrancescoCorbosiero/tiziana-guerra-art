/**
 * Filtro antispam del modulo di contatto, senza servizi esterni e senza salvare nulla.
 *
 * Ogni messaggio riceve un punteggio dalla somma di alcuni indizi (gettone, link, alfabeto, parole tipiche
 * dello spam). Sopra la soglia "segnala" il messaggio arriva con "[Possibile spam]" nell'oggetto, così una
 * regola della casella di posta può spostarlo in una cartella; sopra la soglia "scarta" non viene inviato.
 *
 * Il gettone è un orario firmato (HMAC) che la pagina chiede con JavaScript all'apertura del modulo:
 * i bot che inviano il modulo direttamente non lo hanno, e chi lo ha ma invia dopo pochi secondi non ha
 * avuto il tempo di scrivere. Senza JavaScript il gettone manca: conta qualche punto, ma da solo non basta
 * a scartare il messaggio (il modulo deve funzionare anche senza JavaScript).
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const GETTONE = {
  minimoMs: 3_000, // meno di così: compilato da un programma
  massimoMs: 24 * 60 * 60 * 1000, // pagina aperta da più di un giorno
};

export const SOGLIE = { segnala: 3, scarta: 5 };

function firma(segreto, testo) {
  return createHmac('sha256', segreto).update(testo).digest('base64url');
}

/** Gettone "<millisecondi>.<firma>". */
export function creaGettone(segreto, ora = Date.now()) {
  const t = String(ora);
  return `${t}.${firma(segreto, t)}`;
}

/** @returns {'valido' | 'assente' | 'non valido' | 'troppo veloce' | 'scaduto'} */
export function verificaGettone(gettone, segreto, ora = Date.now()) {
  if (typeof gettone !== 'string' || !gettone) return 'assente';
  const [t, f] = gettone.split('.');
  if (!/^\d{10,16}$/.test(t ?? '') || !f) return 'non valido';
  const attesa = Buffer.from(firma(segreto, t));
  const ricevuta = Buffer.from(f);
  if (attesa.length !== ricevuta.length || !timingSafeEqual(attesa, ricevuta)) return 'non valido';
  const trascorso = ora - Number(t);
  if (trascorso < GETTONE.minimoMs) return 'troppo veloce';
  if (trascorso > GETTONE.massimoMs) return 'scaduto';
  return 'valido';
}

const LINK_RE = /\b(?:https?:\/\/|www\.)[^\s<>"]+/gi;
const MARKUP_RE = /<\s*a\s|\[\s*url|\[\s*link|href\s*=/i;
// Alfabeti che in un messaggio a una pittrice italiana non ci si aspetta (cirillico, CJK, arabo, thai, coreano…)
const ALFABETI_RE = /[\p{Script=Cyrillic}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Arabic}\p{Script=Thai}\p{Script=Hebrew}\p{Script=Devanagari}]/gu;
const LETTERE_RE = /\p{L}/gu;

/** Frasi tipiche dello spam commerciale (inglese e italiano). Ogni gruppo trovato vale 2 punti. */
export const PAROLE_SPAM = [
  /\bseo\b|search engine|backlinks?|link[- ]?building|guest ?posts?|domain authority|\bDA\s*\d/i,
  /(first|1st|top) page of google|google (ranking|first page)|rank(ing)? (higher|your (web)?site)|prima pagina (di|su) google|posizionamento (su|sui|nei) (google|motori)|indicizzazione/i,
  /(more|increase|boost)( your)? (website )?(traffic|sales|leads|visitors)|lead generation|aumentare (le )?(vendite|visite|clienti)/i,
  /web ?design(er)?|website (re)?design|(re)?design your (web)?site|app development|wordpress (developer|expert)|rifacimento (del )?sito/i,
  /crypto|bitcoin|\bbtc\b|\busdt\b|forex|trading (bot|platform|signals)|investment opportunit|passive income|guadagn\w+ (da casa|online|facile)/i,
  /(online )?casino (online|bonus)|online casino|betting|viagra|cialis|\bporn|sex ?dating|escort service|replica watches/i,
  /payday|business (loan|funding)|loan offer|working capital|prestit[oi] (veloc|immediat|senza)|finanziament[oi] (agevol|immediat)/i,
  /(dear|hello) (sir|madam|website owner|business owner|site owner)|to whom it may concern/i,
  /unsubscribe|opt[- ]out|reply (with )?["“]?(stop|remove|no)\b|per (non ricevere|cancellarti|disiscriverti)/i,
  /\b(whatsapp|telegram|skype)\s*(me|us|:|\+)|t\.me\/|wa\.me\//i,
  /(explainer|promo(tional)?|animated) videos?|social media (management|marketing|growth)|instagram (followers|growth)|(buy|get) (real )?followers|marketing (agency|services)/i,
  /\bchat ?gpt\b|ai[- ]powered|chatbot for your|automate your business/i,
];

/**
 * Assegna un punteggio di spam ai dati già validati.
 * @returns {{ punteggio: number, motivi: string[] }}
 */
export function valutaSpam(dati, { gettone, segreto, ora = Date.now() } = {}) {
  const motivi = [];
  let punteggio = 0;
  const aggiungi = (punti, motivo) => {
    punteggio += punti;
    motivi.push(`${motivo} (+${punti})`);
  };

  const statoGettone = verificaGettone(gettone, segreto, ora);
  if (statoGettone === 'troppo veloce') aggiungi(4, 'inviato troppo in fretta');
  else if (statoGettone === 'scaduto') aggiungi(1, 'gettone scaduto');
  else if (statoGettone !== 'valido') aggiungi(2, `gettone ${statoGettone}`);

  const link = (dati.messaggio.match(LINK_RE) ?? []).length;
  if (link >= 3) aggiungi(4, `${link} link nel messaggio`);
  else if (link === 2) aggiungi(2, '2 link nel messaggio');
  else if (link === 1) aggiungi(1, '1 link nel messaggio');

  if (LINK_RE.test(`${dati.nome} ${dati.oggetto}`)) aggiungi(4, 'link nel nome o nell’oggetto');
  LINK_RE.lastIndex = 0;

  const tutto = `${dati.nome}\n${dati.oggetto}\n${dati.messaggio}`;
  if (MARKUP_RE.test(tutto)) aggiungi(4, 'codice HTML o BBCode');

  const lettere = (tutto.match(LETTERE_RE) ?? []).length;
  const estranee = (tutto.match(ALFABETI_RE) ?? []).length;
  if (lettere && estranee / lettere > 0.2) aggiungi(4, 'alfabeto non latino');

  const parole = PAROLE_SPAM.filter((re) => re.test(tutto)).length;
  if (parole) aggiungi(Math.min(parole * 2, 6), `${parole} ${parole === 1 ? 'frase tipica' : 'frasi tipiche'} dello spam`);

  return { punteggio, motivi };
}

/** Configurazione del filtro dalle variabili d'ambiente (tutte facoltative). */
export function leggiFiltro(env = process.env) {
  const numero = (v, predefinito) => (v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : predefinito);
  return {
    // Senza CONTATTI_SEGRETO se ne genera uno a ogni avvio: i gettoni emessi prima di un riavvio
    // valgono come "non validi" (qualche punto in più, il messaggio non viene perso).
    segreto: (env.CONTATTI_SEGRETO || '').trim() || randomBytes(32).toString('hex'),
    segnala: numero(env.SPAM_SOGLIA_SEGNALA, SOGLIE.segnala),
    scarta: numero(env.SPAM_SOGLIA_SCARTA, SOGLIE.scarta),
  };
}
