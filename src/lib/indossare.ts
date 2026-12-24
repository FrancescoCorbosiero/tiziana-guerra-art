import { getCollection, type CollectionEntry } from 'astro:content';
import type { Opera } from './opere';

export type Modella = CollectionEntry<'modelle'>;

/** Pagina del progetto "L'arte da indossare", sotto la Galleria. */
export const URL_INDOSSARE = '/galleria/larte-da-indossare/';
/** Galleria estesa: tutte le foto dello shooting, comprese le `altreFoto`. */
export const URL_FOTO = '/galleria/foto/';

/** Le modelle dello shooting, in ordine (campo `ordine`, poi nome). Le bozze compaiono solo in sviluppo. */
export async function getModelle(): Promise<Modella[]> {
  const modelle = await getCollection('modelle', (m) => import.meta.env.DEV || !m.data.bozza);
  return modelle.sort((a, b) => a.data.ordine - b.data.ordine || a.data.nome.localeCompare(b.data.nome, 'it'));
}

/** I tipi di capo, nell'ordine in cui compaiono sul sito (campo `tipo` degli abiti). */
const TIPI = { abiti: 'Abiti', completi: 'Completi', kimono: 'Kimono' } as const;

export type Abito = Modella['data']['abiti'][number] & {
  /** Nome della modella: solo per una menzione nel testo, mai come titolo o voce di navigazione. */
  modella: string;
  /** Ancora nella pagina del progetto, dal titolo: "kimono-giallo-e-lilla". */
  ancora: string;
  href: string;
};

const slug = (testo: string) =>
  testo
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Tutti gli abiti dello shooting, in ordine. */
export async function getAbiti(): Promise<Abito[]> {
  const usate = new Map<string, number>();
  return (await getModelle()).flatMap((m) =>
    m.data.abiti.map((a) => {
      const base = slug(a.titolo);
      const n = (usate.get(base) ?? 0) + 1;
      usate.set(base, n);
      const ancora = n > 1 ? `${base}-${n}` : base;
      return { ...a, modella: m.data.nome, ancora, href: `${URL_INDOSSARE}#${ancora}` };
    }),
  );
}

/** Gli abiti divisi per tipo di capo; i tipi senza abiti non compaiono. */
export async function getAbitiPerTipo() {
  const abiti = await getAbiti();
  return Object.entries(TIPI)
    .map(([id, nome]) => ({ id, nome, abiti: abiti.filter((a) => a.tipo === id) }))
    .filter((g) => g.abiti.length > 0);
}

/** Gli abiti nati da un'opera (campo `opera`), per rimandare dalla scheda del quadro allo shooting. */
export const getAbitiDaOpera = async (opera: Opera) => (await getAbiti()).filter((a) => a.opera?.id === opera.id);
