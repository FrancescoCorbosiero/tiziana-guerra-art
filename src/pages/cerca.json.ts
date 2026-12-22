import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';
import { getEntries, getEntry } from 'astro:content';
import { getModelle, URL_INDOSSARE } from '~/lib/indossare';
import { getOpere, urlOpera } from '~/lib/opere';

/** Indice per la ricerca (generato in fase di build, caricato solo quando si apre "Cerca"). */
export const GET: APIRoute = async () => {
  const opere = await getOpere();
  const normalizza = (s: string) =>
    s
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase();

  const voci = await Promise.all(
    opere.map(async (o) => {
      const categorie = (await getEntries(o.data.categorie)).map((c) => c.data.titolo).join(', ');
      const miniatura = await getImage({ src: o.data.immagine, width: 144, height: 144, fit: 'cover', format: 'webp' });
      const meta = [o.data.anno, o.data.tecnica, o.data.dimensioni].filter(Boolean).join(' · ');
      const testo = [o.data.titolo, categorie, meta, o.body ?? ''].join(' ');
      return {
        t: o.data.titolo,
        u: urlOpera(o),
        i: miniatura.src,
        n: categorie,
        m: meta,
        s: normalizza(testo).replace(/\s+/g, ' '),
      };
    }),
  );

  const progetto = await getEntry('indossare', 'progetto');
  if (progetto) {
    const { titolo, sopratitolo, testo, messaggio = '', immagine } = progetto.data;
    const miniatura = await getImage({ src: immagine, width: 144, height: 144, fit: 'cover', format: 'webp' });
    const nomi = (await getModelle()).map((m) => m.data.nome).join(' ');
    voci.push({
      t: titolo,
      u: URL_INDOSSARE,
      i: miniatura.src,
      n: sopratitolo,
      m: '',
      s: normalizza([titolo, sopratitolo, testo, messaggio, nomi].join(' ').replace(/’/g, "'")).replace(/\s+/g, ' '),
    });
  }

  return new Response(JSON.stringify(voci), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
