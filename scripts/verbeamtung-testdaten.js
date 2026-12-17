/**
 * Testdaten Verbeamtung: die vier oeffentlichen Seiten (UX-Umbau U5d.4).
 *
 * Fuer die Abnahme von /civil-service-application/<token> (Antrag),
 * /civil-service-assessment/<token> (Beurteilung UND Referenz der
 * Schulleitung — welches Formular, entscheidet `assessmentType` am Datensatz),
 * /civil-service-acknowledgement/<token> (Kenntnisnahme) und
 * /verify/civil-service-assessment/<verifyToken> (Pruefseite) braucht es je
 * einen Vorgang mit gueltigem Link. Das Skript legt in einer LOKALEN
 * Datenbank fuenf Lagen an:
 *
 *   T01  Antrag offen, teilweise ausgefuellt (5 von 8 selbst pruefbaren
 *        Voraussetzungen) — Link zum Antrag.
 *   T02  Beurteilung offen: Schritt 1 erledigt (Termin, Fach, Klasse,
 *        Befangenheit bestaetigt), in Schritt 2 sind einige Noten vergeben —
 *        Link zur Beurteilung. Die Seite beginnt immer bei Schritt 1.
 *   T03  Referenz offen, fuenf der zwoelf Pruefpunkte beantwortet — Link zur
 *        Referenz (dieselbe Seite wie die Beurteilung).
 *   T04  Beurteilung eingereicht und zur Kenntnisnahme freigegeben, noch
 *        nicht quittiert (Gegenaeusserung moeglich) — Link zur Kenntnisnahme.
 *   T05  Beurteilung quittiert, mit Gegenaeusserung — Link zur Pruefseite,
 *        dazu die Kenntnisnahme (nur noch lesend).
 *
 * Die Bewertungsvorlage friert das Skript ein wie POST
 * /api/civil-service/[id]/assessments: Standardvorlage des Mandanten, sonst
 * die globale Standardvorlage, sonst eine fiktive Ersatzvorlage (dort steht
 * im Code die BRL-Vorlage, die ein JS-Skript nicht laden kann). Phasen und
 * Checkliste legt das Skript nicht an — die oeffentlichen Seiten brauchen
 * sie nicht; im Portal bleiben beide Reiter bei den Testvorgaengen leer.
 *
 * Erkennbar und wiederholbar:
 *   - Nummern `PSI-<Jahr>-<Kuerzel>-T<NN>` (laufende Nummer 9101 …), Jahr in
 *     deutscher Zeit wie `vorgangsjahrInBerlin`. Die anderen
 *     Testdaten-Skripte fassen keine Verbeamtung an.
 *   - Jede Person ist erfunden: Nachname beginnt mit „Beispiel“, Adresse auf
 *     `@beispiel.invalid`, auch die Schulleitung.
 *   - Wer im Protokoll „angefordert“ und „freigegeben“ hat, zeigt die
 *     oeffentliche Pruefseite mit Namen („durch …“). Dafuer nimmt das Skript
 *     nur ein Konto auf `@beispiel.invalid`; gibt es keines, stehen diese
 *     Eintraege ohne Konto da (kein Name) — nie das aelteste HR-Konto, das in
 *     einer Entwicklungsdatenbank meist eine echte Person ist. Angelegt
 *     („angelegt von“, Pflichtfeld) wird mit dem Testkonto, sonst mit dem
 *     aeltesten aktiven HR-Konto; diesen Namen zeigt nur das Portal.
 *   - Geloescht wird nur, was Testadresse UND T-Nummer traegt, in EINER
 *     Transaktion mit dem Anlegen: Protokoll (auch die Aufrufe der
 *     Pruefseite), Versandprotokoll (`vorgangTyp` CIVIL_SERVICE), erzeugte
 *     Briefe, Nachweise des Dokumentenpakets und individuelle E-Mails
 *     (`modul` VERBEAMTUNG + `refId`) — alle ohne Fremdschluessel bzw. ohne
 *     Kaskade —, der Rest (Beurteilungen, Phasen, Dokumente, Checkliste,
 *     Beiratsentscheidungen) per Kaskade. Dateien erst NACH dem Commit und
 *     nur unter `uploads/civil-service/<id>`, `uploads/brief-vorlagen-generiert`
 *     bzw. `uploads/individuelle-mails` (auch ueber realpath geprueft).
 *   - Zweimal laufen = derselbe Bestand, mit neuen Links. Eine eingereichte
 *     Beurteilung oder ein abgesendeter Antrag laesst sich so wieder oeffnen.
 *   - Die Links (mit Token) stehen nur auf der Konsole. Die Verbeamtung
 *     speichert ihre Tokens im Klartext (anders als BEM und Elternzeit) —
 *     das Skript tut es ihr gleich, sonst fanden die Routen sie nicht.
 *
 * Aufruf (im Projektverzeichnis, Dev-Datenbank aus .env.local bzw. .env):
 *   node scripts/verbeamtung-testdaten.js                 erste aktive Gesamtschule, sonst Schule, sonst erster Mandant
 *   node scripts/verbeamtung-testdaten.js --mandant 721   bestimmter Mandant (LOGA-Mandantennummer)
 *
 * Schutz: DATABASE_URL aus der Umgebung, sonst .env.local, sonst .env. Erlaubt
 * sind nur localhost und 127.0.0.1 — oder genau der Host in
 * TESTDATEN_HOST_ERLAUBT (Docker-Stapel: „db“). Alles andere bricht ab, bevor
 * eine Verbindung entsteht. Nie gegen den Server.
 *
 * Gut zu wissen: Einreichen und Quittieren schicken die Mails bzw. Webhooks
 * des Moduls; ohne Mailserver scheitern sie in der Entwicklung wie bei einem
 * Ausfall, die Antwort gilt trotzdem als gespeichert. Die Testvorgaenge
 * zaehlen bei der laufenden Nummer echter Vorgaenge des Mandanten mit
 * (`POST /api/civil-service` zaehlt die Vorgaenge des Jahres).
 */
const { randomUUID } = require("crypto");
const fs = require("fs");
const path = require("path");

const TEST_DOMAIN = "@beispiel.invalid";
const SCHULLEITUNG = { name: "Sabine Beispielleitung", email: `schulleitung${TEST_DOMAIN}` };
const TAG_MS = 86_400_000;
/** Gueltigkeit der Links in Tagen — wie die Routen, die sie erzeugen. */
const ANTRAG_TAGE = 30; // POST /api/civil-service/[id]/application
const BEURTEILUNG_TAGE = 90; // POST /api/civil-service/[id]/assessments
const KENNTNISNAHME_TAGE = 30; // POST /api/civil-service-assessment/[token]/release-to-employee
/** Vom Skript angelegt: `PSI-<Jahr>-<Kuerzel>-T<NN>`. */
const TEST_NUMMER = /^PSI-\d{4}-.+-T\d{2}$/;
const UUID_FORM = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** `modul` der Zeilen, die per `refId` an einem Verbeamtungsvorgang haengen. */
const MODUL_VERBEAMTUNG = "VERBEAMTUNG";
/** `EmailLog.vorgangTyp` einer Verbeamtung (src/lib/vorgangs-mails.ts). */
const VORGANGSTYP = "CIVIL_SERVICE";
const UPLOADS = path.join(process.cwd(), "uploads");
/** Hochgeladene Dokumente: `uploads/civil-service/<id>/` (Route documents). */
const WURZEL_DOKUMENTE = path.join(UPLOADS, "civil-service");
const WURZEL_ERZEUGT = path.join(UPLOADS, "brief-vorlagen-generiert");
const WURZEL_MAILANHANG = path.join(UPLOADS, "individuelle-mails");

/** Kennungen der zwoelf Referenz-Pruefpunkte — Kopie aus src/lib/referenz-labels.ts (Reihenfolge wie dort). */
const REFERENZ_FRAGEN = [
  "andachtsbesuch",
  "vollzeit-perspektive",
  "belastbarkeit",
  "gutes-miteinander",
  "besondere-aufgaben",
  "klassenleitung",
  "engagement-schule",
  "identifikation-fes",
  "grundsaetze-gelebt",
  "zielvereinbarungen",
  "gemeindemitgliedschaft",
  "mitarbeit-gemeinde",
];

/**
 * Nur, wenn die Datenbank keine Standardvorlage kennt. Die Skala ist die der
 * BRL Nr. 7.3 (src/lib/beurteilung-defaults.ts), Kategorien und Kriterien
 * sind erfunden. Kennungen wie im Ersatzzweig der Route.
 */
const ERSATZ_VORLAGE = {
  name: "Beispielvorlage dienstliche Beurteilung (Testdaten)",
  scaleType: "BRL_1_5",
  scaleLabels: {
    "5": "Übertrifft die Anforderungen in besonderem Maße",
    "4": "Übertrifft die Anforderungen",
    "3": "Entspricht den Anforderungen",
    "2": "Entspricht im Allgemeinen noch den Anforderungen",
    "1": "Entspricht nicht den Anforderungen",
  },
  kategorien: [
    { name: "Unterricht", kriterien: ["Planung und Struktur", "Methodenvielfalt", "Aktivierung der Lernenden"] },
    { name: "Erziehung und Beratung", kriterien: ["Klassenführung", "Beratung von Eltern"] },
    { name: "Zusammenarbeit", kriterien: ["Im Kollegium", "Im Schulleben"] },
  ],
};

const TEXTE = {
  gesamturteil:
    "Die Lehrkraft plant ihren Unterricht durchgängig klar strukturiert und an den Lernenden orientiert. " +
    "Im Unterrichtsbesuch wurden die Ziele transparent gemacht, Methoden und Sozialformen waren abwechslungsreich " +
    "und passend gewählt. Die Zusammenarbeit im Kollegium und mit den Eltern ist verlässlich und konstruktiv. " +
    "Insgesamt übertrifft die Leistung die Anforderungen. (Fiktiver Text für Testdaten.)",
  nachbesprechung: "Nachbesprechung direkt im Anschluss; Stärken und zwei Entwicklungsfelder besprochen. (Fiktiv.)",
  gespraech: "Entwurf der Beurteilung erläutert, Rückfragen der Lehrkraft beantwortet. (Fiktiv.)",
  gegenaeusserung:
    "Zur Methodenvielfalt möchte ich ergänzen, dass in der besuchten Stunde bewusst eine längere Übungsphase " +
    "geplant war. (Fiktive Gegenäußerung für Testdaten.)",
  erklaerung: "Ich möchte meine Arbeit an der Schule langfristig fortsetzen. (Fiktiver Text für Testdaten.)",
  gemeinde: "Gemeinde am Beispielweg (fiktiv), Mitarbeit in der Jugendarbeit",
};

function datenbankUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  for (const datei of [".env.local", ".env"]) {
    const p = path.join(process.cwd(), datei);
    if (!fs.existsSync(p)) continue;
    const zeile = fs
      .readFileSync(p, "utf8")
      .split(/\r?\n/)
      .find((z) => z.startsWith("DATABASE_URL="));
    if (zeile) return zeile.slice("DATABASE_URL=".length).replace(/^["']|["']$/g, "");
  }
  return null;
}

function hostErlaubt(host) {
  if (host === "localhost" || host === "127.0.0.1") return true;
  const freigabe = process.env.TESTDATEN_HOST_ERLAUBT;
  return Boolean(freigabe) && host === freigabe;
}

function argument(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

// =============================================
// Dateien der geloeschten Zeilen (wie scripts/vertragsende-testdaten.js)
// =============================================

function liegtUnter(wurzel, ziel) {
  const rel = path.relative(wurzel, ziel);
  return rel !== "" && rel.split(path.sep)[0] !== ".." && !path.isAbsolute(rel);
}

/** Loescht `uploads/civil-service/<id>` samt Inhalt — nur bei UUID-Form und nur unter der Wurzel. Wirft nie. */
async function verzeichnisLoeschen(id) {
  if (!UUID_FORM.test(id)) return "ausserhalb";
  try {
    const echteWurzel = await fs.promises.realpath(WURZEL_DOKUMENTE);
    const echt = await fs.promises.realpath(path.join(WURZEL_DOKUMENTE, id));
    if (!liegtUnter(echteWurzel, echt)) return "ausserhalb";
    await fs.promises.rm(echt, { recursive: true, force: true });
    return "geloescht";
  } catch (e) {
    return e && e.code === "ENOENT" ? "fehlte" : "fehler";
  }
}

/** Loescht eine Datei nur, wenn sie WIRKLICH unter `wurzel` liegt; das leere Verzeichnis faellt mit. Wirft nie. */
async function dateiLoeschenUnter(pfad, wurzel) {
  const ziel = path.resolve(pfad);
  if (!liegtUnter(path.resolve(wurzel), ziel)) return "ausserhalb";
  let echteWurzel;
  let verzeichnis;
  try {
    echteWurzel = await fs.promises.realpath(wurzel);
    verzeichnis = await fs.promises.realpath(path.dirname(ziel));
  } catch (e) {
    return e && e.code === "ENOENT" ? "fehlte" : "fehler";
  }
  if (verzeichnis !== echteWurzel && !liegtUnter(echteWurzel, verzeichnis)) return "ausserhalb";
  try {
    await fs.promises.unlink(path.join(verzeichnis, path.basename(ziel)));
  } catch (e) {
    return e && e.code === "ENOENT" ? "fehlte" : "fehler";
  }
  if (verzeichnis !== echteWurzel) await fs.promises.rmdir(verzeichnis).catch(() => undefined);
  return "geloescht";
}

// =============================================
// Zeit
// =============================================

/**
 * Zeit-Helfer relativ zu jetzt: `jahr` (Berliner Kalenderjahr, wie
 * `vorgangsjahrInBerlin`), `vor(n)`/`nach(n)` als Zeitpunkte, `um(n)` als
 * 08:00 Uhr UTC des Berliner Kalendertags heute + n (ein Termin am Vormittag),
 * `datum(n)` als „YYYY-MM-DD“ (wie ein Datumsfeld im Formular).
 */
function zeit(jetzt) {
  const teile = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(jetzt);
  const wert = (typ) => Number(teile.find((t) => t.type === typ).value);
  const um = (n) => new Date(Date.UTC(wert("year"), wert("month") - 1, wert("day") + n, 8));
  return {
    jahr: wert("year"),
    vor: (n) => new Date(jetzt.getTime() - n * TAG_MS),
    nach: (n) => new Date(jetzt.getTime() + n * TAG_MS),
    um,
    datum: (n) => um(n).toISOString().slice(0, 10),
  };
}

const plusTage = (d, n) => new Date(d.getTime() + n * TAG_MS);

// =============================================
// Bewertungsvorlage und Noten (wie die Routen)
// =============================================

/** Vorlage wie POST /api/civil-service/[id]/assessments: Mandanten-Standard, globaler Standard, sonst Ersatz. */
async function vorlageLaden(prisma, organizationId) {
  const mitInhalt = {
    categories: {
      orderBy: { orderIndex: "asc" },
      include: { criteria: { orderBy: { orderIndex: "asc" } } },
    },
  };
  const db =
    (await prisma.beurteilungTemplate.findFirst({
      where: { organizationId, isDefault: true, isActive: true },
      include: mitInhalt,
    })) ??
    (await prisma.beurteilungTemplate.findFirst({
      where: { organizationId: null, isDefault: true, isActive: true },
      include: mitInhalt,
    }));
  if (db) {
    return {
      templateId: db.id,
      herkunft: `Vorlage „${db.name}“ (Version ${db.version}) aus der Datenbank`,
      snapshot: {
        templateId: db.id,
        name: db.name,
        version: db.version,
        scaleType: db.scaleType,
        scaleLabels: db.scaleLabels,
        categories: db.categories.map((cat) => ({
          id: cat.id,
          name: cat.name,
          description: cat.description,
          weight: cat.weight,
          orderIndex: cat.orderIndex,
          isMandatory: cat.isMandatory,
          legalReference: cat.legalReference,
          criteria: cat.criteria.map((crit) => ({
            id: crit.id,
            name: crit.name,
            description: crit.description,
            weight: crit.weight,
            orderIndex: crit.orderIndex,
          })),
        })),
      },
    };
  }
  return {
    templateId: null,
    herkunft: "fiktive Ersatzvorlage (keine Standardvorlage in der Datenbank)",
    snapshot: {
      templateId: null,
      name: ERSATZ_VORLAGE.name,
      version: 0,
      scaleType: ERSATZ_VORLAGE.scaleType,
      scaleLabels: ERSATZ_VORLAGE.scaleLabels,
      categories: ERSATZ_VORLAGE.kategorien.map((kat, ci) => ({
        id: `fallback-cat-${ci}`,
        name: kat.name,
        description: null,
        weight: 1.0,
        orderIndex: ci,
        isMandatory: false,
        legalReference: null,
        criteria: kat.kriterien.map((name, cri) => ({
          id: `fallback-crit-${ci}-${cri}`,
          name,
          description: null,
          weight: 1.0,
          orderIndex: cri,
        })),
      })),
    },
  };
}

/** Noten fuer die ersten Kriterien; `alle` = jedes Kriterium, sonst etwa 40 % (mindestens eines, nie alle). */
function notenVergeben(snapshot, alle) {
  const ids = snapshot.categories.flatMap((kat) => kat.criteria.map((krit) => krit.id));
  const anzahl = alle ? ids.length : Math.min(ids.length - 1, Math.max(1, Math.ceil(ids.length * 0.4)));
  // Im oberen Bereich der Skala: BRL zaehlt 5 als beste Stufe, Schulnoten 1.
  const folge = snapshot.scaleType === "SCHULNOTEN_1_6" ? [2, 2, 1, 3] : [4, 4, 5, 3];
  return Object.fromEntries(ids.slice(0, Math.max(0, anzahl)).map((id, i) => [id, folge[i % folge.length]]));
}

/**
 * Gesamtschnitt und Legacy-Merker wie PUT /api/civil-service-assessment/[token]
 * (`calculateOverallGrade`, `checkMeetsRequirements`) — nur Anzeige, kein Gesamturteil.
 */
function schnittRechnen(snapshot, noten) {
  let kategorieGewicht = 0;
  let kategorieSumme = 0;
  const schnitte = [];
  for (const kat of snapshot.categories) {
    let gewicht = 0;
    let summe = 0;
    for (const krit of kat.criteria) {
      const note = noten[krit.id];
      if (note === undefined) continue;
      gewicht += krit.weight;
      summe += krit.weight * note;
    }
    if (gewicht === 0) continue;
    const schnitt = summe / gewicht;
    schnitte.push(Math.round(schnitt * 100) / 100);
    kategorieGewicht += kat.weight;
    kategorieSumme += kat.weight * schnitt;
  }
  if (kategorieGewicht === 0) return { overallGrade: null, meetsRequirements: null };
  const overallGrade = Math.round((kategorieSumme / kategorieGewicht) * 100) / 100;
  const meetsRequirements =
    overallGrade < 3.0 && !schnitte.some((s) => s > 3.0) && schnitte.some((s) => s < 2.0);
  return { overallGrade, meetsRequirements };
}

// =============================================
// Antrag der Lehrkraft (wie das Formular speichert)
// =============================================

/**
 * `prerequisites` wie `doSave` in application-form.tsx: je selbst pruefbarem
 * Kriterium der Wert, dazu `…Detail` bzw. `…Date`. Fehlende Werte fehlen
 * auch im JSON.
 */
function antragsdaten(z, vollstaendig, gespeichertVor) {
  const prerequisites = vollstaendig
    ? {
        hasUnlimitedContract: true,
        intendedLongTermStay: true,
        workloadPercent: 100,
        activeCommunityMembership: true,
        activeCommunityMembershipDetail: TEXTE.gemeinde,
        vebsSeminarCompleted: true,
        vebsSeminarCompletedDate: z.datum(-400),
        statusErfueller: true,
        subjectCombination: "Deutsch, Geschichte",
        foerdervereinMember: true,
      }
    : {
        // 5 von 8: VEBS-Seminar, Status Erfueller und Foerderverein fehlen.
        hasUnlimitedContract: true,
        intendedLongTermStay: true,
        workloadPercent: 100,
        activeCommunityMembership: true,
        activeCommunityMembershipDetail: TEXTE.gemeinde,
        vebsSeminarCompleted: false,
        vebsSeminarCompletedDate: "",
        subjectCombination: "Mathematik, Physik",
      };
  return {
    prerequisites,
    applicationData: {
      prerequisites,
      employeeStatement: vollstaendig ? TEXTE.erklaerung : null,
      lastSavedAt: z.vor(gespeichertVor).toISOString(),
    },
  };
}

// =============================================
// Lagen
// =============================================

/**
 * `tage`: wie viele Tage her (Anforderung der Beurteilung, Unterrichtsbesuch,
 * Nachbesprechung, Gespraech, Einreichen, Freigabe, Quittung).
 */
const LAGEN = [
  {
    nr: 1,
    was: "Antrag offen (teilweise ausgefüllt)",
    vorname: "Lena",
    nachname: "Beispiel",
    status: "DRAFT",
    currentStep: 1,
    angelegtVor: 4,
    antragOffen: true,
  },
  {
    nr: 2,
    was: "Beurteilung offen, Schritt 2 mit einigen Noten",
    vorname: "Jonas",
    nachname: "Beispielmann",
    status: "ASSESSMENT_PENDING",
    currentStep: 3,
    angelegtVor: 30,
    beurteilung: { art: "BEURTEILUNG", stand: "IN_ARBEIT", fach: "Mathematik", klasse: "8b", tage: { angefordert: 20, besuch: 3 } },
  },
  {
    nr: 3,
    was: "Referenz offen (5 von 12 Prüfpunkten)",
    vorname: "Marie",
    nachname: "Beispielhof",
    status: "REFERENCE_PENDING",
    currentStep: 4,
    angelegtVor: 40,
    beurteilung: { art: "REFERENZ", stand: "IN_ARBEIT", tage: { angefordert: 10 } },
  },
  {
    nr: 4,
    was: "Beurteilung eingereicht, zur Kenntnisnahme freigegeben",
    vorname: "Paul",
    nachname: "Beispielberg",
    status: "ASSESSMENT_PENDING",
    currentStep: 3,
    angelegtVor: 70,
    beurteilung: {
      art: "BEURTEILUNG",
      stand: "FREIGEGEBEN",
      fach: "Deutsch",
      klasse: "10a",
      vertrauenslehrkraft: "Tom Beispielkollege",
      tage: { angefordert: 50, besuch: 33, nachbesprechung: 33, gespraech: 25, eingereicht: 22, freigegeben: 3 },
    },
  },
  {
    nr: 5,
    was: "Beurteilung quittiert (mit Gegenäußerung)",
    vorname: "Sophie",
    nachname: "Beispielfeld",
    status: "REFERENCE_PENDING",
    currentStep: 4,
    angelegtVor: 80,
    beurteilung: {
      art: "BEURTEILUNG",
      stand: "QUITTIERT",
      fach: "Biologie",
      klasse: "7c",
      vertrauenslehrkraft: "Tom Beispielkollege",
      tage: { angefordert: 60, besuch: 43, nachbesprechung: 43, gespraech: 35, eingereicht: 32, freigegeben: 12, quittiert: 8 },
    },
  },
];

/** Vor wie vielen Tagen HR den Antrags-Link erzeugt hat (T01: vorgestern, sonst am Tag nach dem Anlegen). */
const antragLinkTage = (lage) => (lage.antragOffen ? 2 : lage.angelegtVor - 1);
/** Vor wie vielen Tagen die Lehrkraft den Antrag eingereicht hat (nur bei eingereichtem Antrag). */
const antragEingereichtTage = (lage) => lage.angelegtVor - 5;

/**
 * Felder der Beurteilung bzw. Referenz fuer eine Lage — so, wie die Routen
 * sie bis zu diesem Stand geschrieben haetten. Tokens kommen von aussen.
 */
function beurteilungsFelder(z, b, vorlage) {
  const t = b.tage;
  const angefordert = z.vor(t.angefordert);
  const basis = {
    assessmentNumber: 1,
    assessmentType: b.art,
    tokenExpiresAt: plusTage(angefordert, BEURTEILUNG_TAGE),
    recipientEmail: SCHULLEITUNG.email.toLowerCase(),
    recipientName: SCHULLEITUNG.name,
    sentAt: angefordert,
    announcedAt: angefordert,
    firstOpenedAt: z.vor(t.angefordert - 1),
    lastOpenedAt: z.vor(t.eingereicht ?? 1),
    openCount: 3,
  };

  if (b.art === "REFERENZ") {
    // Wie die Route: keine Vorlage, keine Skala. Fuenf Antworten, Gemeinde-Referenz fehlt.
    const antworten = ["Ja", "Ja", "Teilweise", "Ja", "Ja"];
    return {
      ...basis,
      templateId: null,
      scaleType: null,
      referenceData: Object.fromEntries(REFERENZ_FRAGEN.slice(0, antworten.length).map((id, i) => [id, antworten[i]])),
    };
  }

  const fertig = b.stand !== "IN_ARBEIT";
  const noten = notenVergeben(vorlage.snapshot, fertig);
  const { overallGrade, meetsRequirements } = schnittRechnen(vorlage.snapshot, noten);
  return {
    ...basis,
    templateId: vorlage.templateId,
    scaleType: vorlage.snapshot.scaleType,
    templateSnapshot: vorlage.snapshot,
    // Schritt 1
    scheduledDate: z.um(-t.besuch),
    fach: b.fach,
    klasse: b.klasse,
    vertrauenslehrkraft: b.vertrauenslehrkraft ?? null,
    unbiasedConfirmed: true,
    unbiasedConfirmedAt: z.vor(t.angefordert - 1),
    // Schritt 2
    ratingsData: noten,
    overallGrade,
    meetsRequirements,
    ...(fertig
      ? {
          // Schritte 3 und 4, eingereicht
          meetsRequirementsManual: true,
          overallReasoning: TEXTE.gesamturteil,
          postReviewAt: plusTage(z.um(-t.nachbesprechung), 0.25),
          postReviewNotes: TEXTE.nachbesprechung,
          beurteilungsgespraechAt: z.um(-t.gespraech),
          beurteilungsgespraechNotes: TEXTE.gespraech,
          submittedAt: z.vor(t.eingereicht),
          // Freigabe an die Lehrkraft
          releasedToEmployeeAt: z.vor(t.freigegeben),
          employeeAckExpiresAt: plusTage(z.vor(t.freigegeben), KENNTNISNAHME_TAGE),
        }
      : {}),
    ...(b.stand === "QUITTIERT"
      ? {
          acknowledgedByEmployeeAt: z.vor(t.quittiert),
          rebuttalText: TEXTE.gegenaeusserung,
          rebuttalAt: z.vor(t.quittiert),
        }
      : {}),
  };
}

/** Protokoll einer Lage, wie es die Routen geschrieben haetten (Details ohne Freitexte). */
function protokollBauen(z, lage, vorgang, beurteilung, felder) {
  const eintraege = [
    {
      action: "CIVIL_SERVICE_CREATED",
      am: z.vor(lage.angelegtVor),
      durchHr: true,
      details: { employeeEmail: vorgang.employeeEmail, employeeName: `${lage.vorname} ${lage.nachname}`, displayId: vorgang.displayId },
    },
  ];
  const antragLinkVor = antragLinkTage(lage);
  eintraege.push({
    action: "APPLICATION_LINK_GENERATED",
    am: z.vor(antragLinkVor),
    durchHr: true,
    details: {
      recipientEmail: vorgang.employeeEmail,
      recipientName: null,
      expiresAt: plusTage(z.vor(antragLinkVor), ANTRAG_TAGE).toISOString(),
    },
  });
  if (!lage.antragOffen) {
    eintraege.push({
      action: "APPLICATION_SUBMITTED",
      am: z.vor(antragEingereichtTage(lage)),
      durchHr: false,
      details: { displayId: vorgang.displayId, submittedAt: z.vor(antragEingereichtTage(lage)).toISOString() },
    });
  }
  if (!beurteilung) return eintraege;

  const bezug = {
    assessmentId: beurteilung.id,
    assessmentNumber: felder.assessmentNumber,
    assessmentType: felder.assessmentType,
  };
  eintraege.push({
    action: "ASSESSMENT_REQUESTED",
    am: felder.sentAt,
    durchHr: true,
    details: { ...bezug, recipientEmail: felder.recipientEmail, recipientName: felder.recipientName, templateId: felder.templateId },
  });
  if (felder.submittedAt) {
    eintraege.push({
      action: "ASSESSMENT_SUBMITTED",
      am: felder.submittedAt,
      durchHr: false,
      details: {
        ...bezug,
        submittedAt: felder.submittedAt.toISOString(),
        meetsRequirementsManual: felder.meetsRequirementsManual,
        overallGrade: felder.overallGrade,
      },
    });
  }
  if (felder.releasedToEmployeeAt) {
    eintraege.push({
      action: "ASSESSMENT_RELEASED_TO_EMPLOYEE",
      am: felder.releasedToEmployeeAt,
      durchHr: true,
      details: { ...bezug, tokenExpiresAt: felder.employeeAckExpiresAt.toISOString(), isResend: false },
    });
  }
  if (felder.acknowledgedByEmployeeAt) {
    eintraege.push({
      action: "ASSESSMENT_ACKNOWLEDGED",
      am: felder.acknowledgedByEmployeeAt,
      durchHr: false,
      details: {
        ...bezug,
        acknowledgedAt: felder.acknowledgedByEmployeeAt.toISOString(),
        hasRebuttal: Boolean(felder.rebuttalText),
        rebuttalLength: felder.rebuttalText ? felder.rebuttalText.length : 0,
      },
    });
  }
  return eintraege;
}

// =============================================
// Ablauf
// =============================================

(async () => {
  const url = datenbankUrl();
  if (!url) throw new Error("Keine DATABASE_URL (Umgebung, .env.local oder .env).");
  const host = new URL(url).hostname;
  if (!hostErlaubt(host)) {
    throw new Error(`Host „${host}“ ist nicht erlaubt — nur localhost/127.0.0.1 oder TESTDATEN_HOST_ERLAUBT.`);
  }
  const { PrismaClient } = require("@prisma/client");
  const prisma = new PrismaClient({ datasources: { db: { url } } });

  try {
    const mandantNummer = argument("--mandant");
    if (process.argv.includes("--mandant") && !mandantNummer) {
      throw new Error("--mandant braucht eine Mandantennummer, z. B. --mandant 721.");
    }
    // Ohne --mandant: eine Gesamtschule, sonst eine andere Schule, sonst der erste aktive Mandant.
    const mandant = mandantNummer
      ? await prisma.organization.findFirst({ where: { mandantNumber: mandantNummer, isActive: true } })
      : ((await prisma.organization.findFirst({
          where: { type: "GESAMTSCHULE", isActive: true },
          orderBy: { mandantNumber: "asc" },
        })) ??
        (await prisma.organization.findFirst({
          where: { type: { in: ["GYMNASIUM", "BERUFSKOLLEG", "GRUNDSCHULE"] }, isActive: true },
          orderBy: { mandantNumber: "asc" },
        })) ??
        (await prisma.organization.findFirst({ where: { isActive: true }, orderBy: { mandantNumber: "asc" } })));
    if (!mandant) throw new Error(mandantNummer ? `Kein aktiver Mandant ${mandantNummer}.` : "Kein aktiver Mandant.");

    // Testkonto vor dem aeltesten HR-Konto (Kopf: „Wer im Protokoll …“).
    const testKonto = await prisma.user.findFirst({
      where: { email: { endsWith: TEST_DOMAIN }, isActive: true },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    const hr =
      testKonto ??
      (await prisma.user.findFirst({
        where: { isActive: true, role: { in: ["SUPER_ADMIN", "HR_LEITUNG", "HR_SACHBEARBEITER"] } },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      }));
    if (!hr) throw new Error("Kein aktives HR-Konto — die Vorgänge brauchen eines (angelegt von).");

    const vorlage = await vorlageLaden(prisma, mandant.id);
    const jetzt = new Date();
    const z = zeit(jetzt);
    const kuerzel = mandant.shortName || mandant.mandantNumber;
    const nummer = (nr) => `PSI-${z.jahr}-${kuerzel}-T${String(nr).padStart(2, "0")}`;

    const ergebnis = await prisma.$transaction(
      async (tx) => {
        // 1. Eigenen Altbestand entfernen — nur Testadresse UND T-Nummer.
        const alteIds = (
          await tx.civilServiceProcess.findMany({
            where: { employeeEmail: { endsWith: TEST_DOMAIN } },
            select: { id: true, displayId: true },
          })
        )
          .filter((v) => TEST_NUMMER.test(v.displayId))
          .map((v) => v.id);

        // Zeilen ohne Fremdschluessel am Vorgang; ihre Dateien erst nach dem Commit.
        const anVorgang = { modul: MODUL_VERBEAMTUNG, refId: { in: alteIds } };
        const dateien = [];
        for (const dok of await tx.generatedDocument.findMany({ where: anVorgang, select: { pfadDocx: true, pfadPdf: true } })) {
          for (const pfad of [dok.pfadDocx, dok.pfadPdf]) {
            if (pfad) dateien.push({ art: "erzeugtes Dokument", pfad, wurzel: WURZEL_ERZEUGT });
          }
        }
        for (const mail of await tx.individuelleMail.findMany({
          where: anVorgang,
          select: { anhaenge: { select: { dateipfad: true } } },
        })) {
          for (const anhang of mail.anhaenge) {
            // `dateipfad` ist relativ zu uploads/ (individuelle-mail-dienst.ts).
            if (anhang.dateipfad) {
              dateien.push({ art: "Anhang einer individuellen E-Mail", pfad: path.join(UPLOADS, anhang.dateipfad), wurzel: WURZEL_MAILANHANG });
            }
          }
        }
        const anhaengsel = {
          dokumente: (await tx.generatedDocument.deleteMany({ where: anVorgang })).count,
          pakete: (await tx.dokumentenVersand.deleteMany({ where: anVorgang })).count,
          mails: (await tx.individuelleMail.deleteMany({ where: anVorgang })).count,
          versand: (await tx.emailLog.deleteMany({ where: { vorgangTyp: VORGANGSTYP, vorgangId: { in: alteIds } } })).count,
          // Das Protokoll haengt ohne Kaskade am Vorgang (auch die Aufrufe der Pruefseite).
          protokoll: (await tx.auditLog.deleteMany({ where: { civilServiceId: { in: alteIds } } })).count,
        };
        await tx.civilServiceProcess.deleteMany({ where: { id: { in: alteIds } } });

        const fremde = await tx.civilServiceProcess.count({ where: { employeeEmail: { endsWith: TEST_DOMAIN } } });

        // 2. Kollisionen: Eine T-Nummer, die noch steht, gehoert einem Vorgang ohne Testadresse.
        const belegt = await tx.civilServiceProcess.findMany({
          where: { displayId: { in: LAGEN.map((l) => nummer(l.nr)) } },
          select: { displayId: true },
        });
        if (belegt.length > 0) {
          throw new Error(`Die Nummern ${belegt.map((b) => b.displayId).join(", ")} gehören Vorgängen ohne Testadresse. Nichts geändert.`);
        }

        // 3. Anlegen.
        const angelegt = [];
        for (const lage of LAGEN) {
          const email = `${lage.vorname}.${lage.nachname}${TEST_DOMAIN}`.toLowerCase();
          const antrag = antragsdaten(z, !lage.antragOffen, lage.antragOffen ? 1 : antragEingereichtTage(lage));
          const antragToken = lage.antragOffen ? randomUUID() : null;

          const vorgang = await tx.civilServiceProcess.create({
            data: {
              displayId: nummer(lage.nr),
              sequentialNumber: 9100 + lage.nr,
              organizationId: mandant.id,
              initiatedById: hr.id,
              employeeFirstName: lage.vorname,
              employeeLastName: lage.nachname,
              employeeEmail: email,
              employeePersonalNr: `T9${lage.nr}00`,
              type: "PROBE",
              status: lage.status,
              currentStep: lage.currentStep,
              stakeholders: { schulleitung: { name: SCHULLEITUNG.name, email: SCHULLEITUNG.email } },
              prerequisites: antrag.prerequisites,
              applicationData: antrag.applicationData,
              // Der Antrag (T01) ist offen; alle anderen sind eingereicht und brauchen keinen Link.
              applicationToken: antragToken,
              applicationTokenExpiresAt: antragToken ? plusTage(z.vor(antragLinkTage(lage)), ANTRAG_TAGE) : null,
              applicationSubmittedAt: lage.antragOffen ? null : z.vor(antragEingereichtTage(lage)),
              createdAt: z.vor(lage.angelegtVor),
            },
            select: { id: true, displayId: true, employeeEmail: true },
          });

          let beurteilung = null;
          let felder = null;
          const links = [];
          if (antragToken) links.push({ was: "Antrag", pfad: `/civil-service-application/${antragToken}` });
          if (lage.beurteilung) {
            // Drei getrennte Tokens wie in den Routen: Schulleitung, Pruefseite, Lehrkraft (erst mit der Freigabe).
            const token = randomUUID();
            const verifyToken = randomUUID();
            const ackToken = lage.beurteilung.stand === "IN_ARBEIT" ? null : randomUUID();
            felder = beurteilungsFelder(z, lage.beurteilung, vorlage);
            beurteilung = await tx.civilServiceAssessment.create({
              data: {
                processId: vorgang.id,
                ...felder,
                token,
                verifyToken,
                employeeAckToken: ackToken,
                createdAt: felder.sentAt,
              },
              select: { id: true },
            });
            if (lage.beurteilung.stand === "IN_ARBEIT") {
              links.push({
                was: lage.beurteilung.art === "REFERENZ" ? "Referenz" : "Beurteilung",
                pfad: `/civil-service-assessment/${token}`,
              });
            } else if (lage.beurteilung.stand === "FREIGEGEBEN") {
              links.push({ was: "Kenntnisnahme", pfad: `/civil-service-acknowledgement/${ackToken}` });
            } else {
              links.push({ was: "Prüfseite", pfad: `/verify/civil-service-assessment/${verifyToken}` });
              links.push({ was: "Kenntnisnahme (quittiert, nur lesen)", pfad: `/civil-service-acknowledgement/${ackToken}` });
            }
          }

          await tx.auditLog.createMany({
            data: protokollBauen(z, lage, vorgang, beurteilung, felder).map((e) => ({
              civilServiceId: vorgang.id,
              // Nur ein Testkonto — die Pruefseite zeigt den Namen oeffentlich.
              userId: e.durchHr && testKonto ? testKonto.id : null,
              processType: "CIVIL_SERVICE",
              action: e.action,
              details: e.details,
              createdAt: e.am,
            })),
          });

          angelegt.push({ lage, vorgang, links });
        }
        return { alteIds, anhaengsel, dateien, fremde, angelegt };
      },
      { timeout: 60_000 },
    );

    // 4. Dateien des Altbestands — erst nach dem Commit, ohne Dateinamen in der Ausgabe.
    let dateienGeloescht = 0;
    const stehen = [];
    for (const id of ergebnis.alteIds) {
      const r = await verzeichnisLoeschen(id);
      if (r === "geloescht") dateienGeloescht += 1;
      else if (r !== "fehlte") stehen.push(`hochgeladene Dokumente, Verzeichnis ${UUID_FORM.test(id) ? id : "(nicht ausgegeben)"}`);
    }
    for (const datei of ergebnis.dateien) {
      const r = await dateiLoeschenUnter(datei.pfad, datei.wurzel);
      if (r === "geloescht") dateienGeloescht += 1;
      else if (r !== "fehlte") {
        const ordner = path.basename(path.dirname(datei.pfad));
        stehen.push(`${datei.art}, Verzeichnis ${UUID_FORM.test(ordner) ? ordner : "(nicht ausgegeben)"}`);
      }
    }

    const a = ergebnis.anhaengsel;
    console.log("");
    console.log(`Testdaten Verbeamtung · Mandant ${mandant.mandantNumber} (${mandant.name}) · Datenbank ${host}`);
    console.log(
      `Entfernt: ${ergebnis.alteIds.length} alte Testvorgänge (${a.protokoll} Protokolleinträge, ${a.versand} Einträge im ` +
        `Versandprotokoll, ${a.dokumente} erzeugte Dokumente, ${a.pakete} Paketnachweise, ${a.mails} individuelle E-Mails; ` +
        `${dateienGeloescht} Dateien bzw. Verzeichnisse gelöscht).`,
    );
    if (stehen.length > 0) console.log(`Nicht gelöscht (bitte von Hand prüfen): ${stehen.join("; ")}`);
    console.log(`Bewertungsvorlage: ${vorlage.herkunft}.`);
    console.log(
      testKonto
        ? `Handelndes Konto: Testkonto (${TEST_DOMAIN}).`
        : "Handelndes Konto: kein Testkonto — Protokoll der Personalabteilung ohne Namen, angelegt vom ältesten HR-Konto.",
    );
    console.log("");
    for (const { lage, vorgang, links } of ergebnis.angelegt) {
      console.log(`${vorgang.displayId}  ${lage.was} (${lage.vorname} ${lage.nachname})  /vorgaenge/verbeamtung/${vorgang.id}`);
      for (const link of links) console.log(`    ${link.was}: ${link.pfad}`);
    }
    if (ergebnis.fremde > 0) {
      console.log("");
      console.log(
        `Hinweis: ${ergebnis.fremde} Verbeamtungsvorgang/-vorgänge mit ${TEST_DOMAIN} bleiben stehen ` +
          "(keine Testnummer …-T<NN>, also nicht von diesem Skript angelegt).",
      );
    }
    console.log("");
  } finally {
    await prisma.$disconnect();
  }
})().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
