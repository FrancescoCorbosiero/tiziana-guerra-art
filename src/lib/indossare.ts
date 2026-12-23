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

/** Ancora di un abito nella pagina del progetto: "linda-1", "linda-2"… (dentro la sezione #linda). */
export const ancoraAbito = (modella: string, i: number) => `${modella}-${i + 1}`;

/** Gli abiti nati da un'opera (campo `opera`), per rimandare dalla scheda del quadro allo shooting. */
export async function getAbitiDaOpera(opera: Opera) {
  return (await getModelle()).flatMap((m) =>
    m.data.abiti.flatMap((a, i) =>
      a.opera?.id === opera.id ? [{ modella: m.data.nome, titolo: a.titolo, foto: a.foto, href: `${URL_INDOSSARE}#${ancoraAbito(m.id, i)}` }] : [],
    ),
  );
}
