import { getCollection, type CollectionEntry } from 'astro:content';

export type Modella = CollectionEntry<'modelle'>;

/** Pagina del progetto "L'arte da indossare", sotto la Galleria. */
export const URL_INDOSSARE = '/galleria/larte-da-indossare/';

/** Le modelle dello shooting, in ordine (campo `ordine`, poi nome). Le bozze compaiono solo in sviluppo. */
export async function getModelle(): Promise<Modella[]> {
  const modelle = await getCollection('modelle', (m) => import.meta.env.DEV || !m.data.bozza);
  return modelle.sort((a, b) => a.data.ordine - b.data.ordine || a.data.nome.localeCompare(b.data.nome, 'it'));
}
