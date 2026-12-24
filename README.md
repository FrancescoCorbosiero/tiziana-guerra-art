# Tiziana Guerra Art — sito statico

Il sito [tizianaguerra.art](https://tizianaguerra.art) ricostruito come **sito statico**. Lo stile è quello del tema WordPress "Ginevra" (Qode Interactive) usato finora:

- stessi font: Syne, Archivo e Cormorant Infant;
- stessi colori e stesse misure;
- pennellata gialla sotto i link;
- menu a tutto schermo con le voci che passano al serif;
- numerazione "/01";
- pulsante circolare "Torna su".

I contenuti (22 opere, home, biografia, eventi) sono stati importati dal sito WordPress.

Non ci sono PHP, database, CMS né plugin da aggiornare. Il risultato della build è una cartella di file HTML, CSS e immagini servita da nginx.

Altri documenti:

- [CLAUDE.md](CLAUDE.md): convenzioni del codice, insidie note e come verificare le modifiche. È il contesto per chi sviluppa, persone o assistenti AI.
- [docs/porting-wordpress.md](docs/porting-wordpress.md): com'era il sito WordPress, la cronologia del porting e le decisioni prese, con le motivazioni.

| | |
|---|---|
| **Generatore** | [Astro](https://astro.build) 7, output 100% statico |
| **JavaScript** | Pochi KB per le funzioni (ricerca, carosello, barra fissa, "torna su"), più circa 57 KB gzip di animazioni (GSAP e Lenis, motore di alpacode-motion, vedi `src/motion/README.md`). Tutto funziona anche senza JS |
| **Immagini** | Generate in fase di build in AVIF e WebP, in più formati (mai ingrandite oltre l'originale), con caricamento progressivo (lazy) |
| **Font** | Inclusi nel sito, nessuna richiesta a Google. Nessun cookie, nessun tracciamento: non serve il banner dei cookie |
| **Server** | nginx non privilegiato in Docker, con header di sicurezza, cache ottimizzata e redirect dai vecchi indirizzi |

## Avvio rapido

Serve Node.js ≥ 22.23.4 (consigliato 24, vedi `.nvmrc`).

```bash
npm install
npm run dev       # sito in sviluppo su http://localhost:4321 (si aggiorna da solo)
npm run build     # genera il sito finale in dist/
npm run preview   # anteprima di dist/
npm run check     # controllo tipi e contenuti
```

## Pagine

| Indirizzo | Contenuto | Vecchio indirizzo |
|---|---|---|
| `/` | "Vita e rinascita", introduzione, carosello delle opere verticali, frasi scorrevoli, chi sono, premi | `/` |
| `/chi-sono/` | Angelart (ritratto e presentazione), biografia, premio con *Chimera*, eventi anno per anno (`#eventi-2025`…) | `/chi-sono/` |
| `/pitture/` | Tutte le opere su due colonne, filtro per categoria | `/portfolio-tag/pitture/` |
| `/pitture/categoria/<categoria>/` | Acrilico, Spatola, Caffè | `/portfolio-category/…` |
| `/pitture/<opera>/` | Scheda: foto su passe-partout con zoom, titolo, descrizione, dimensioni, anno, tecnica, categoria, "Richiedi informazioni" | `/portfolio-item/<opera>/` |
| `/galleria/` | I quadri e gli abiti nella stessa vetrina (carosello diviso in gruppi), poi tutte le opere su 3 colonne | `/portfolio/` |
| `/galleria/quadri/` | Galleria estesa: tutti i quadri interi, a parete, con una sezione per tecnica (`#acrilico`, `#acrilico-spatola`…) | — |
| `/galleria/foto/` | Galleria estesa: tutte le foto dello shooting, con una sezione per tipo di capo (`#abiti`, `#completi`, `#kimono`) | — |
| `/galleria/larte-da-indossare/` | *L’arte da indossare*: il progetto di abiti tratti dalle opere, con le foto dello shooting divise per tipo di capo (`#abiti`, `#completi`, `#kimono`) e per abito | — |
| `/contatti/` | Modulo di contatto (inoltro via AWS SES), email e Instagram | `/contatti-2/` |
| `/privacy-policy/` | Informativa privacy | `/privacy-policy-3/` |

I vecchi indirizzi rimandano automaticamente ai nuovi con un redirect 301, configurato in `deploy/snippets/redirects.conf`. Così Google e i link esistenti non finiscono su una pagina 404.

## Gestione dei contenuti

Tutti i contenuti sono file di testo in `src/content/`.

```
src/content/
├── opere/
│   └── lago-fatato/              ← una cartella per opera (il nome diventa l'indirizzo)
│       ├── index.md              ← scheda
│       └── lago-fatato.webp      ← fotografia
├── categorie.yaml                ← Acrilico, Spatola, Caffè
├── indossare/                    ← "L’arte da indossare"
│   ├── progetto.md               ← testi della pagina
│   └── linda/                    ← una cartella per modella: index.md + foto
├── home/home.md                  ← testi e immagini della homepage
└── pagine/
    ├── chi-sono.md               ← presentazione, biografia, premio in evidenza, eventi
    └── privacy-policy.md         ← informativa privacy
src/config/site.ts                ← email, Instagram, motto, voci di menu
server/contatti/                  ← micro-servizio del modulo di contatto (AWS SES)
```

### Aggiungere un'opera

1. Crea una cartella in `src/content/opere/` con un nome semplice, minuscolo e con trattini, ad esempio `notte-sul-lago`.
2. Copia dentro la fotografia **originale, alla massima qualità**: non serve ridimensionarla, ci pensa la build.
3. Crea `index.md`:

```markdown
---
titolo: Notte sul lago
immagine: ./notte-sul-lago.jpg
categorie: [acrilico, spatola]
anno: 2026
tecnica: Acrilico e Spatola
dimensioni: 70 × 50 cm
ordine: 23
---

Breve descrizione o testo critico.\
Una barra rovesciata a fine riga manda a capo senza aprire un nuovo paragrafo.
```

| Campo | Obbligatorio | Note |
|---|---|---|
| `titolo` | sì | |
| `immagine` | sì | Percorso relativo alla cartella dell'opera |
| `categorie` | sì | Una o più chiavi di `categorie.yaml` |
| `anno`, `tecnica`, `dimensioni` | no | Se mancano, non vengono mostrati |
| `ordine` | no | Posizione nell'elenco (numeri più bassi prima). È l'ordine della Galleria del vecchio sito |
| `inEvidenza` | no | Opera nel carosello della homepage (sul vecchio sito: tag "Verticali") |
| `disponibilita` | no | `disponibile` (mostra anche "Acquista"), `venduta`, `collezione-privata`, `su-richiesta` |
| `prezzo` | no | Mostrato solo se l'opera è disponibile |
| `alt` | no | Descrizione per chi non vede l'immagine. Se manca viene generata |
| `dettagli` | no | Foto aggiuntive: `- immagine: ./dettaglio.jpg` |
| `bozza` | no | `true` = visibile solo in sviluppo |

Se un campo è sbagliato, ad esempio una categoria inesistente o un'immagine mancante, la build si ferma con un messaggio che indica il file da correggere.

### Gallerie estese e vetrine

Quadri e abiti si presentano allo stesso modo, con gli stessi componenti: una **vetrina** (il carosello, in Galleria e in fondo alle pagine dell'altro tema) e una **galleria estesa** (`/galleria/quadri/` e `/galleria/foto/`), con la barra delle sezioni che resta in vista, il conteggio e le immagini da sfogliare a tutto schermo.

Si aggiornano da sole: basta aggiungere un'opera o una foto. I quadri si dividono per tecnica, cioè per l'insieme delle loro `categorie`: un'opera in Acrilico e Spatola sta solo in «Acrilico e spatola», e una combinazione nuova crea la sua sezione. Gli abiti si dividono per tipo di capo, con il campo `tipo`. I `dettagli` di un'opera compaiono accanto all'opera. Il carosello «I quadri» della home mostra 8 opere: prima quelle con `inEvidenza: true`, poi le altre in ordine.

### Aggiungere una modella allo shooting "L’arte da indossare"

1. Crea una cartella in `src/content/indossare/` con il nome, minuscolo (es. `giorgia`), e copia dentro le foto (bastano 3000 px sul lato lungo).
2. Crea `index.md`:

```markdown
---
nome: Giorgia
ordine: 2
abiti:
  - titolo: "Abito lungo “Lago Fatato”"
    tipo: abiti                 # abiti (predefinito), completi o kimono
    opera: lago-fatato          # facoltativo: mostra la tela accanto all'abito, con il link
    foto:
      - immagine: ./lago-fatato-1.jpg
        alt: "Giorgia con un abito lungo dipinto con alberi e acqua"
---
```

Ogni abito rende al meglio con 1–3 foto, verticali o orizzontali. I capi sono divisi per tipo, non per modella: il nome compare solo come menzione («Indossato da…») accanto all'abito, nelle descrizioni delle foto e nei ringraziamenti. Ogni abito entra da solo anche nella **passerella**, il carosello della home e della Galleria: la prima foto verticale fa da copertina, la seconda compare al passaggio del mouse. Se c'è `opera`, la scheda del quadro mostra l'abito («Dalla tela all’abito»). Le altre foto dello stesso abito vanno in `altreFoto` (facoltativo, stessa forma di `foto`): compaiono solo nella galleria estesa `/galleria/foto/`, così la pagina del progetto resta leggibile anche con molte immagini. `bozza: true` nasconde la modella fino a quando è pronta. I testi del progetto e i ringraziamenti sono in `progetto.md`; il riquadro in homepage è alla voce `indossare` di `home.md`. In entrambi `immaginePosizione` (es. `"50% 33%"`) sceglie la parte da tenere quando la foto è verticale.

### Banner in cima alle pagine

È configurato in `src/config/site.ts`, alla voce `annuncio`. Se `testo` è vuoto, il banner mostra da solo l'ultimo evento dell'anno più recente in `chi-sono.md` e porta agli eventi di quell'anno. Così resta aggiornato senza toccare nulla.

| Campo | Uso |
|---|---|
| `attivo` | `false` per toglierlo |
| `etichetta` | Testo a sinistra. Vuoto = "Novità" seguito dall'anno |
| `testo` | Un avviso personalizzato, ad esempio una mostra in arrivo. Ammessi `*corsivo*` e `**grassetto**` |
| `link` | Testo e indirizzo del link. Indirizzo vuoto = gli eventi in Chi sono |
| `fino` | Data `AAAA-MM-GG` dopo la quale il banner sparisce, alla build successiva |

### Pagina "Chi sono"

Il file è `src/content/pagine/chi-sono.md`. Il testo sotto il frontmatter è la biografia, in Markdown. Nel frontmatter:

| Campo | Contenuto |
|---|---|
| `titolo` | Frase grande in cima alla pagina |
| `intro` | Ritratto e presentazione. Sottocampi: `sopratitolo`, `titolo` (Angelart), `testo` (la frase in evidenza, in grande), `testo2`, `immagine`, `immagineAlt`, `immaginePosizione` |
| `biografia` | `sopratitolo` e `titolo` della biografia |
| `evidenza` | Premio in evidenza. Sottocampi: `sopratitolo`, `titolo` (se manca si usa il titolo dell'opera), `testo` (ammessi `*corsivo*` e `**grassetto**`), `opera` (nome della cartella dell'opera) |
| `eventi` | `sopratitolo`, `titolo`, la locandina (`immagine`, `immagineAlt`, `didascalia`) e l'elenco `anni` |

**Eventi.** Ogni voce occupa una riga, nella forma `Evento / luogo — dettagli`:

```yaml
    - anno: 2026
      voci:
        - "Premio Amare con l’Arte / Castello Orsini, Castel Madama, Roma — premio speciale sensibilità artistica"
        - "Mostra Personale *“Trame di Colore”* / Palazzo Valentini, Roma — 27 marzo"
        - "Artisti 26"
```

Il testo prima della prima lineetta lunga (—) è il titolo della voce. Il resto compare sotto, più piccolo. Se non c'è nessuna lineetta, la voce ha solo il titolo. Nei dettagli si può mettere un link a una pagina del sito: `[guarda le foto](/galleria/larte-da-indossare/)`.

**Punto di fuoco dei ritagli.** `immaginePosizione` in Chi sono e `posizione` nelle immagini di `chiSono` in home indicano quale punto della foto tenere al centro quando la foto viene ritagliata. Il formato è "orizzontale verticale": ad esempio `"50% 30%"` centra in orizzontale e sposta il ritaglio un po' verso l'alto, così nei ritratti il viso non viene tagliato.

## Deploy sul VPS (Docker)

```bash
cp .env.example .env    # poi compilarlo (vedi "Modulo di contatto" qui sotto)
docker compose up -d --build
```

`docker compose` avvia due container:

- **sito**: nginx senza root, filesystem in sola lettura, che serve i file statici su `127.0.0.1:8080`. Va collegato al reverse proxy già in uso sul VPS (Traefik, Caddy, nginx-proxy…), che gestisce dominio e HTTPS, al posto del container WordPress.
- **contatti**: il micro-servizio del modulo di contatto. Non espone porte: lo raggiunge solo nginx su `/api/contatti`.

Per aggiornare il sito dopo una modifica:

```bash
git pull && docker compose up -d --build
```

Le immagini già generate restano nella cache di Docker (circa 100 MB): la prima build è lenta, le successive rielaborano solo le foto nuove o modificate. Se si cambia la qualità delle immagini in `astro.config.mjs`, o se una foto risulta sbagliata, si svuota la cache prima di ricostruire (il comando svuota anche le cache dello stesso tipo degli altri progetti sul server: la loro build successiva sarà solo più lenta):

```bash
docker builder prune --filter type=exec.cachemount
```

La configurazione di nginx è in `deploy/`:

- `nginx.conf`:
  - cache di un anno per i file con hash;
  - gzip;
  - redirect agli indirizzi con "/" finale;
  - pagina 404;
  - inoltro di `/api/contatti` con un limite di 6 invii al minuto per IP (e di `/api/contatti/gettone`, 30 al minuto);
  - log con IP anonimizzati.
- `snippets/security-headers.conf`: Content-Security-Policy senza `unsafe-inline` per gli script, più gli altri header di sicurezza (HSTS va impostato sul reverse proxy).
- `snippets/redirects.conf`: vecchi indirizzi WordPress → nuovi. I percorsi `wp-admin`, `wp-login.php`, `xmlrpc.php` e simili rispondono `410 Gone`.

Il reverse proxy davanti deve passare l'IP del visitatore in `X-Forwarded-For`, come fanno Traefik e Caddy di default. Serve al limite anti-abuso del modulo. Dietro Cloudflare nginx usa invece `CF-Connecting-IP` (altrimenti vedrebbe l'IP dei nodi Cloudflare): è affidabile solo se il firewall del VPS accetta traffico web esclusivamente dagli IP di Cloudflare.

## Modulo di contatto (AWS SES)

> **Disattivato temporaneamente** (dicembre 2026) per lo spam: la pagina Contatti mostra solo i recapiti, "Richiedi informazioni" e "Acquista" aprono l'email precompilata e nginx risponde `410` su `/api/contatti` e `/api/contatti/gettone`, così anche i bot che inviano direttamente all'indirizzo non arrivano al servizio. Per riattivarlo: rimettere `contactFormEndpoint: '/api/contatti'` in `src/config/site.ts` e togliere i due `return 410` da `deploy/nginx.conf`.

Il modulo (`/contatti/`) invia i dati a `server/contatti`, un piccolo servizio Node.js. Il servizio controlla i campi, filtra lo spam (vedi sotto) e inoltra il messaggio via **Amazon SES** all'indirizzo `MAIL_TO`. Il "Rispondi" va direttamente al visitatore. Non viene salvato niente sul server.

Funziona anche senza JavaScript: in quel caso si arriva a `/contatti/inviato/` oppure a `/contatti/errore/`. Il pulsante "Richiedi informazioni" di ogni scheda apre il modulo con l'oggetto già compilato.

Configurazione, nel file `.env` (vedi `.env.example`):

1. **Mittente verificato.** `MAIL_FROM` deve appartenere a un'identità verificata su SES, nella stessa regione indicata in `AWS_REGION`. Se WP SMTP inviava già con SES, il dominio è probabilmente già verificato. Non usare l'indirizzo Yahoo come mittente: Yahoo rifiuta le email inviate a suo nome da altri server (DMARC). Va bene come destinatario (`MAIL_TO`).
2. **Credenziali.** Due possibilità:
   - **A, consigliata.** Chiavi di un utente IAM (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`) con il solo permesso di inviare:
     ```json
     {
       "Version": "2012-10-17",
       "Statement": [{ "Effect": "Allow", "Action": ["ses:SendEmail", "ses:SendRawEmail"], "Resource": "*" }]
     }
     ```
   - **B.** Le credenziali **SMTP** di SES, se WP SMTP usava quelle (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`).
3. **Sandbox.** Se l'account SES è ancora in sandbox, si può inviare solo a indirizzi verificati. Per questo modulo basta che sia verificato `MAIL_TO`.
4. **Prova.** Con `DRY_RUN=1` il servizio non invia nulla e scrive il messaggio nei log (`docker compose logs contatti`).

### Filtro antispam

Tutto nel servizio (`server/contatti/filtro.js`): niente CAPTCHA, niente servizi esterni, niente salvato.

- **Campo trappola**: un campo invisibile che compilano solo i bot → messaggio scartato.
- **Gettone**: all'apertura della pagina lo script del modulo chiede a `/api/contatti/gettone` un orario firmato (HMAC) e lo invia con il messaggio. I bot che inviano il modulo direttamente non ce l'hanno; chi lo invia meno di 3 secondi dopo l'apertura non ha avuto il tempo di scrivere.
- **Punteggio**: ogni messaggio somma punti per indizi sospetti:

  | Indizio | Punti |
  |---|---|
  | gettone assente o non valido (anche chi non ha JavaScript) | 2 |
  | inviato meno di 3 s dopo l'apertura | 4 |
  | link nel messaggio: 1 / 2 / 3 o più | 1 / 2 / 4 |
  | link nel nome o nell'oggetto, codice HTML/BBCode | 4 |
  | più del 20% delle lettere in alfabeti non latini (cirillico, cinese…) | 4 |
  | frasi tipiche dello spam (SEO, prestiti, crypto, "Dear website owner", "unsubscribe"…), per gruppo | 2 (max 6) |

  - da **3 punti** il messaggio arriva con **"[Possibile spam]"** all'inizio dell'oggetto e il dettaglio dei punti in fondo al testo: in Gmail basta un filtro su `subject:"Possibile spam"` per spostarlo in un'etichetta;
  - da **5 punti** non viene inviato; al mittente il modulo risponde comunque "inviato".

  Un messaggio vero senza JavaScript (2 punti) arriva normalmente; con un link viene solo segnalato.
- **Log**: per ogni messaggio scartato o segnalato i log riportano punteggio e motivi, senza dati personali (`docker compose logs contatti | grep spam`, `… | grep scartato`). Servono a tarare le soglie.

Variabili facoltative nel `.env`: `CONTATTI_SEGRETO` (chiave dei gettoni: senza, se ne crea una a ogni avvio e i moduli aperti prima di un riavvio contano 2 punti), `SPAM_SOGLIA_SEGNALA` (predefinita 3) e `SPAM_SOGLIA_SCARTA` (predefinita 5). Le frasi sono in `PAROLE_SPAM`, in `filtro.js`: se arriva spam con frasi nuove si aggiungono lì, con un caso nei test.

Test del servizio: `cd server/contatti && npm install && npm test`.

## Ancora aperto

- [ ] **Foto a bassa risoluzione.** Alcuni originali caricati su WordPress sono piccoli: *La notte non era sola* (503 px), *Le radici della foresta* (563 px), *Soubrette* (630 px), *Il riflesso della natura* (732 px) e la foto della premiazione in home (331 px). Se esistono foto migliori, basta sostituire il file nella cartella.
- [ ] **Dati mancanti.** L'anno è indicato solo per 9 opere su 22, la tecnica per 14. Si possono completare nei file `index.md`.
- [ ] **Nomi da verificare con l'artista** (in `chi-sono.md`, non modificati):
  - "Josè Von Roy Dalì": di solito si trova scritto "Van Roy";
  - "Galleria Le Thuiller, Parigi": forse la Galerie Thuillier;
  - "Palazzo Ivanchic, Venezia": forse Palazzo Ivancich.
- [ ] **Privacy policy.** La bozza in `src/content/pagine/privacy-policy.md` descrive il funzionamento reale del sito:
  - nessun cookie;
  - log anonimizzati;
  - modulo inoltrato via SES.

  Va completata con il nome del fornitore del VPS, e conviene farla rivedere da un professionista.

Correzioni già fatte rispetto al vecchio sito:

- "Soubtrette" → "Soubrette" (l'indirizzo della pagina resta `/pitture/soubtrette/`);
- "A volta" → "A volte";
- "Un opera" → "Un’opera";
- il cognome della curatrice è uniformato in "Vetturini", come sulla locandina del premio;
- "con L’OPERA : CHIMERA" → "con l’opera *Chimera*" e "Bac edition" → "BAC Edition" (premio in evidenza in Chi sono).

## Note sullo stile

- **Font**: Syne (titoli, menu), Archivo 300 (testo) e Cormorant Infant (corsivi, numerazione, menu al passaggio del mouse), come nel tema. Sono inclusi in `src/assets/fonts/` con le licenze OFL.
- **Colori**:
  - testo `#4e4e4e`;
  - titoli `#212121`;
  - menu `#221d14`;
  - crema `#f5f4ed`;
  - giallo pennellata `#ffc600`.
- **Nome d'arte in primo piano** (richiesta della cliente, dicembre 2026): *Angelart* (`pseudonimo` e `logo` in `site.ts`) è il logo, il loader, la grande scritta nel piè di pagina e la firma delle opere. Titoli delle pagine, descrizioni e copyright usano `firma`, cioè "Angelart (Tiziana Guerra)", per restare trovabili con entrambi i nomi. Il sito si chiama sempre Tiziana Guerra Art (`name`). Aggiornate anche le frasi di presentazione in home e il titolo della biografia; biografia e privacy sono invariate.
- **Header**: come nel tema ne esistono tre varianti. La home ha il menu verticale a destra, Chi sono ha "Menu" che apre il menu a tutto schermo, le altre pagine hanno il menu a sinistra e il logo al centro. Scorrendo compare una barra compatta. Sotto i 1800 px il logo va a sinistra, perché menu e logo centrato non ci stanno.
- **Differenze volute**:
  - la Galleria è su 3 colonne invece di 2, come chiedevano le direttive iniziali;
  - la pagina Pitture ha un filtro per categoria;
  - la scheda ha il pulsante "Richiedi informazioni";
  - nella scheda, le frecce ← → della tastiera passano all'opera precedente o successiva;
  - la pagina Chi sono è stata reimpaginata su una griglia a 12 colonne con proporzioni corrette. L'impaginazione Elementor originale aveva testi su righe troppo lunghe, il ritratto tagliato ed eventi centrati difficili da leggere. I dettagli sono in [docs/porting-wordpress.md](docs/porting-wordpress.md#6-chi-sono-prima-e-dopo);
  - tutto il sito usa la stessa griglia: home, schede, contatti e piè di pagina partono dallo stesso bordo. Con Elementor ogni sezione aveva i suoi margini. I dettagli sono in [docs/porting-wordpress.md](docs/porting-wordpress.md#7-il-resto-del-sito-prima-e-dopo);
  - nella scheda l'opera sta su un passe-partout crema con le sue proporzioni. Su desktop titolo, dati e "Richiedi informazioni" stanno a destra, già visibili nella prima schermata;
  - nelle griglie le opere molto verticali (oltre 1,6:1) restano intere su un passe-partout, invece di diventare alte come uno schermo e mezzo;
  - in stampa escono solo i contenuti, senza header, menu e pulsanti;
  - **animazioni**:
    - i titoli salgono parola per parola;
    - le immagini si aprono come un sipario;
    - il carosello della home diventa una galleria orizzontale guidata dallo scroll;
    - una lente fa vedere da vicino le pennellate nella scheda;
    - gli anni degli eventi si accendono mentre si leggono;
    - un'etichetta segue il puntatore e dice cosa si può fare (Trascina, Guarda, Ingrandisci);
    - le opere dell'apertura e le foto di "Chi sono" in home si inclinano verso il mouse.

    I dettagli sono in `src/motion/README.md`;
  - la **passerella** (home e Galleria): gli abiti dello shooting in un carosello da trascinare, divisi per tipo di capo;
  - le immagini ingrandite dello stesso gruppo (shooting, dettagli di un'opera) si sfogliano con i pulsanti, le frecce ← → o il dito. Si ingrandiscono anche la locandina degli eventi e il dipinto in Contatti;
  - un **loader** leggero (il nome d'arte e la pennellata) al posto dello spinner del tema, che mostrava ancora la scritta della demo "Meet Ginevra" e tre foto da 1920px. Compare solo alla prima pagina della visita;
  - un **banner** in cima alle pagine con l'ultimo evento;
  - il **footer** è più ricco:
    - frase dell'artista;
    - invito a scrivere;
    - ultime opere;
    - categorie;
    - nome a tutta larghezza;
    - nota sul diritto d'autore delle immagini.
- Tutti i valori (colori, font, dimensioni) sono variabili CSS in `src/styles/global.css`.
- **Griglia**: contenitore da 1300px (quello del tema) e 12 colonne (`.grid-12`, da 769px). Nuove sezioni vanno messe lì dentro, così restano allineate al resto.
