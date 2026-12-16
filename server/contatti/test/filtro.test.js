import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { creaGettone, leggiFiltro, valutaSpam, verificaGettone } from '../filtro.js';
import { componiEmail, valida } from '../lib.js';
import { creaServer } from '../server.js';

const segreto = 'segreto-di-prova';
const ora = 1_800_000_000_000;
const gettoneOk = creaGettone(segreto, ora - 60_000); // modulo aperto un minuto prima

const dati = (campi) =>
  valida({ nome: 'Mario Rossi', email: 'mario@example.com', oggetto: '', privacy: 'on', ...campi }).dati;

const veri = [
  'Buongiorno, vorrei sapere se l’opera «Lago Fatato» è ancora disponibile e quanto costa la spedizione a Milano.',
  'Salve, ho visto i suoi quadri alla mostra di Venezia. Fa anche ritratti su commissione? Grazie, Mario',
  'Hello, I am a collector from Germany and I love your painting. Is it available? Best regards',
  'Ciao Tiziana, ti scrivo per la mostra di maggio: qui trovi il programma https://www.comune.example.it/mostre',
];

const spam = [
  'Hello, I noticed your website is not on the first page of Google. Our SEO team can boost your traffic. Reply STOP to unsubscribe.',
  'Dear website owner, we offer business loan up to $500k with working capital in 24h. WhatsApp me: +1 555 0100',
  'Здравствуйте! Предлагаем продвижение сайтов и рекламу в интернете. Пишите в телеграм.',
  'Great site! <a href="https://casino.example">online casino bonus</a> https://x.example https://y.example',
];

test('gettone: valido, assente, falso, troppo veloce, scaduto', () => {
  assert.equal(verificaGettone(gettoneOk, segreto, ora), 'valido');
  assert.equal(verificaGettone(undefined, segreto, ora), 'assente');
  assert.equal(verificaGettone('123.abc', segreto, ora), 'non valido');
  assert.equal(verificaGettone(creaGettone('altro segreto', ora - 60_000), segreto, ora), 'non valido');
  assert.equal(verificaGettone(creaGettone(segreto, ora - 1_000), segreto, ora), 'troppo veloce');
  assert.equal(verificaGettone(creaGettone(segreto, ora - 2 * 86_400_000), segreto, ora), 'scaduto');
});

test('messaggi veri: sotto la soglia anche senza JavaScript (gettone assente)', () => {
  for (const messaggio of veri) {
    const conJs = valutaSpam(dati({ messaggio }), { gettone: gettoneOk, segreto, ora });
    const senzaJs = valutaSpam(dati({ messaggio }), { segreto, ora });
    assert.ok(conJs.punteggio < 3, `${messaggio}\n→ ${conJs.motivi}`);
    assert.ok(senzaJs.punteggio < 5, `${messaggio}\n→ ${senzaJs.motivi}`);
  }
});

test('spam tipico: scartato senza gettone, almeno segnalato con il gettone', () => {
  for (const messaggio of spam) {
    const senza = valutaSpam(dati({ messaggio }), { segreto, ora });
    const con = valutaSpam(dati({ messaggio }), { gettone: gettoneOk, segreto, ora });
    assert.ok(senza.punteggio >= 5, `${messaggio}\n→ ${senza.motivi}`);
    assert.ok(con.punteggio >= 3, `${messaggio}\n→ ${con.motivi}`);
  }
});

test('un indirizzo https://www… conta come un solo link', () => {
  const r = valutaSpam(dati({ messaggio: veri[3] }), { gettone: gettoneOk, segreto, ora });
  assert.deepEqual(r.motivi, ['1 link nel messaggio (+1)']);
});

test('link nel nome e invio istantaneo', () => {
  assert.ok(valutaSpam(dati({ nome: 'Visit www.example.com', messaggio: veri[0] }), { gettone: gettoneOk, segreto, ora }).punteggio >= 4);
  const veloce = creaGettone(segreto, ora - 500);
  assert.ok(valutaSpam(dati({ messaggio: veri[0] }), { gettone: veloce, segreto, ora }).punteggio >= 4);
});

test('componiEmail: messaggio sospetto marcato nell’oggetto, intestazione e testo', () => {
  const m = componiEmail(dati({ messaggio: veri[0] }), {
    from: 'a@b.it',
    to: 'c@d.it',
    sospetto: { punteggio: 3, motivi: ['gettone assente (+2)', '1 link nel messaggio (+1)'] },
  });
  assert.match(m.subject, /^\[Possibile spam\] \[tizianaguerra\.art\]/);
  assert.equal(m.headers['X-Contatti-Spam'], 'punteggio=3');
  assert.match(m.text, /Filtro antispam: punteggio 3 — gettone assente/);
  assert.equal(componiEmail(dati({ messaggio: veri[0] }), { from: 'a@b.it', to: 'c@d.it' }).headers, undefined);
});

test('leggiFiltro: soglie dalle variabili d’ambiente', () => {
  assert.deepEqual({ ...leggiFiltro({ CONTATTI_SEGRETO: 'x' }) }, { segreto: 'x', segnala: 3, scarta: 5 });
  const f = leggiFiltro({ SPAM_SOGLIA_SEGNALA: '4', SPAM_SOGLIA_SCARTA: '8' });
  assert.equal(f.segnala, 4);
  assert.equal(f.scarta, 8);
  assert.equal(f.segreto.length, 64);
});

test('server: gettone, spam scartato, sospetto segnalato, vero inoltrato', async () => {
  const inviati = [];
  const trasporto = { sendMail: async (m) => (inviati.push(m), { messageId: 'x' }) };
  const filtro = { segreto, segnala: 3, scarta: 5 };
  const config = { to: 'c@d.it', from: 'a@b.it', modo: 'ses', sito: 'tizianaguerra.art' };
  const server = creaServer({ config, trasporto, filtro, log: { info() {}, error() {} } });
  server.listen(0);
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const invia = (campi) =>
    fetch(base + '/api/contatti', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ nome: 'Mario Rossi', email: 'mario@example.com', privacy: 'on', ...campi }),
    });
  try {
    const r = await fetch(base + '/api/contatti/gettone');
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('cache-control'), 'no-store');
    const { gettone } = await r.json();
    assert.equal(verificaGettone(gettone, segreto, Date.now() + 10_000), 'valido');

    const vecchio = creaGettone(segreto, Date.now() - 60_000);
    assert.equal((await invia({ messaggio: spam[0] })).status, 200); // scartato, risposta "ok"
    assert.equal(inviati.length, 0);
    assert.equal((await invia({ messaggio: veri[3] })).status, 200); // senza gettone + 1 link → segnalato
    assert.match(inviati.at(-1).subject, /^\[Possibile spam\]/);
    assert.equal((await invia({ messaggio: veri[0], gettone: vecchio })).status, 200);
    assert.doesNotMatch(inviati.at(-1).subject, /Possibile spam/);
    assert.equal(inviati.length, 2);
  } finally {
    server.close();
  }
});
