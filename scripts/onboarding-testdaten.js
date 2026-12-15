/**
 * Testdaten Onboarding: je Lage ein fiktiver Vorgang (UX-Umbau, Feinplan
 * Onboarding, Tag 6).
 *
 * Fuer die Abnahme der neuen Detailseite braucht jede Lage des Adapters
 * (Feinplan 3.2) und jeder Hinweis (3.3) einen Vorgang, an dem man sie sieht —
 * vom Fragebogen in Arbeit ueber den abgelaufenen Link bis zur Absage. Das
 * Skript legt zwoelf solche Vorgaenge in einer LOKALEN Datenbank an. Alle Daten
 * liegen relativ zu HEUTE, damit Fristen, Waechter und „Jetzt dran" stimmen, an
 * welchem Tag man es auch laufen laesst.
 *
 * Erkennbar und wiederholbar (wie scripts/vertragsende-testdaten.js):
 *   - Jede Person ist erfunden: Nachname beginnt mit „Test", Adresse auf
 *     `@beispiel.invalid` (die Domain gibt es nie). Auch Fuehrungskraft und
 *     Abteilungslink haben eine solche Adresse.
 *   - Vorgangsnummern `<Jahr>-<Kuerzel>-T01` … `-T12` (echte Nummern enden auf
 *     drei Ziffern), laufende Nummer 9001 … 9012.
 *   - Vor dem Anlegen loescht das Skript nur, was es selbst angelegt hat:
 *     Onboarding-Vorgaenge mit einer Adresse auf `@beispiel.invalid` UND einer
 *     Nummer `…-T<NN>`. Mit ihnen fallen in derselben Transaktion das
 *     Protokoll (ohne Kaskade), die Ausgaben (`SetNull`, sonst blieben sie
 *     verwaist stehen) und die Zeilen ohne Fremdschluessel: erzeugte
 *     Dokumente, Paketnachweise, individuelle E-Mails (`modul` ONBOARDING +
 *     `refId`) und das Versandprotokoll (`vorgangTyp` ONBOARDING). Alles
 *     Uebrige (Fragebogen, Modalitaeten, Dokumente, Checkliste, Notizen,
 *     Links, Nachforderungen, Ausstattung) geht per Kaskade.
 *   - Dateien loescht das Skript erst NACH dem Commit und nur unter
 *     `uploads/<vorgangId>`, `uploads/unterlagen/<nachforderungId>`,
 *     `uploads/brief-vorlagen-generiert` bzw. `uploads/individuelle-mails` des
 *     Arbeitsverzeichnisses (auch ueber realpath). Die Dokumente der Lagen
 *     bekommen eine kleine Platzhalter-PDF unter `uploads/<vorgangId>/`, damit
 *     „Herunterladen" etwas findet.
 *   - Loeschen und Anlegen laufen in EINER Transaktion: zweimal laufen =
 *     derselbe Bestand.
 *
 * Aufruf (im Projektverzeichnis, Dev-Datenbank aus .env.local bzw. .env):
 *   node scripts/onboarding-testdaten.js                 Mandant 712, sonst die erste Schule/Kita
 *   node scripts/onboarding-testdaten.js --mandant 737   bestimmter Mandant (LOGA-Mandantennummer)
 * Fuer Masernschutz (Lage 6) muss der Mandant eine Schule oder Kita sein.
 *
 * Schutz: DATABASE_URL kommt aus der Umgebung, sonst aus .env.local, sonst aus
 * .env. Erlaubt sind nur die Hosts localhost und 127.0.0.1 — oder genau der
 * Host in TESTDATEN_HOST_ERLAUBT (Docker-Stapel: „db"; Aufruf wie im Kopf von
 * scripts/vertragsende-testdaten.js). Alles andere bricht ab, bevor eine
 * Verbindung entsteht. Nie gegen den Server.
 *
 * Gut zu wissen:
 *   - IBAN, SV-Nummer und Steuer-ID bleiben leer (sie stuenden verschluesselt
 *     in der Datenbank; ein Testschluessel gehoert nicht hierher).
 *   - Die Abteilungslinks der Lage 11 zeigen auf `.invalid`; „Absage senden"
 *     scheitert in der Entwicklung am fehlenden Mailserver, wie im Betrieb bei
 *     einem Ausfall.
 *   - Lage 12 (UX-Umbau U5c) hat eine laufende Nachforderung mit je einer
 *     Unterlage pro Stand der Upload-Seite (offen, zurueckgewiesen, bereit,
 *     uebermittelt, angenommen, entfaellt) und eine informierte IT-Stelle mit
 *     einer ueberfaelligen Aufgabe. Den Link der Upload-Seite gibt das Skript
 *     NUR auf der Konsole aus — die Datenbank kennt nur den Hash des Tokens.
 *     Darunter steht der Link der IT-Stelle (Aufgabenseite). Beide Seiten
 *     schreiben beim Oeffnen nichts; Hochladen, Abhaken und Kommentieren
 *     veraendern nur diesen Testvorgang.
 */
const { createHash, randomUUID } = require("crypto");
const fs = require("fs");
const path = require("path");

const TEST_DOMAIN = "@beispiel.invalid";
const FUEHRUNGSKRAFT = "fuehrungskraft.test@beispiel.invalid";
const STELLE_IT = "it.test@beispiel.invalid";
const TAG_MS = 86_400_000;
/** Standard-Gueltigkeit eines Magic-Links (720 h, src/lib/auth.ts). */
const LINK_TAGE = 30;
/** Vom Skript angelegte Vorgaenge: `<Jahr>-<Kuerzel>-T<NN>`. */
const TEST_VORGANG = /^\d{4}-.+-T\d{2}$/;
const MODUL = "ONBOARDING";
const UPLOADS = path.join(process.cwd(), "uploads");
const WURZEL_UNTERLAGEN = path.join(UPLOADS, "unterlagen");
const WURZEL_ERZEUGT = path.join(UPLOADS, "brief-vorlagen-generiert");
const WURZEL_MAILANHANG = path.join(UPLOADS, "individuelle-mails");
const UUID_FORM = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const GEMEINSCHAFTSEINRICHTUNGEN = ["GYMNASIUM", "GESAMTSCHULE", "GRUNDSCHULE", "BERUFSKOLLEG", "KITA"];

/** Kleinste gueltige PDF (eine leere Seite) — Platzhalter fuer die Dokumente der Lagen. */
const PLATZHALTER_PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
    "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
  "latin1",
);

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
// Dateien
// =============================================

function liegtUnter(wurzel, ziel) {
  const rel = path.relative(wurzel, ziel);
  return rel !== "" && rel.split(path.sep)[0] !== ".." && !path.isAbsolute(rel);
}

/**
 * Loescht eine Datei nur, wenn sie WIRKLICH unter `wurzel` liegt (Pfad, dann
 * realpath des Verzeichnisses — wie scripts/vertragsende-testdaten.js). Wirft nie.
 * @returns "geloescht" | "fehlte" | "ausserhalb" | "fehler"
 */
async function dateiLoeschenUnter(pfad, wurzel) {
  const ziel = path.resolve(pfad);
  if (!liegtUnter(path.resolve(wurzel), ziel)) return "ausserhalb";
  let echteWurzel;
  let verzeichnis;
  try {
    echteWurzel = await fs.promises.realpath(wurzel);
    verzeichnis = await fs.promises.realpath(path.dirname(ziel));
  } catch (fehler) {
    return fehler && fehler.code === "ENOENT" ? "fehlte" : "fehler";
  }
  if (verzeichnis !== echteWurzel && !liegtUnter(echteWurzel, verzeichnis)) return "ausserhalb";
  try {
    await fs.promises.unlink(path.join(verzeichnis, path.basename(ziel)));
  } catch (fehler) {
    return fehler && fehler.code === "ENOENT" ? "fehlte" : "fehler";
  }
  if (verzeichnis !== echteWurzel) await fs.promises.rmdir(verzeichnis).catch(() => undefined);
  return "geloescht";
}

/**
 * Loescht das Verzeichnis `<wurzel>/<id>` samt Inhalt — nur bei einer
 * UUID als Name und nur, wenn es (auch ueber realpath) direkt unter der
 * Wurzel liegt. Ein Link nach draussen zaehlt als draussen. Wirft nie.
 * @returns "geloescht" | "fehlte" | "ausserhalb" | "fehler"
 */
async function verzeichnisLoeschenUnter(wurzel, id) {
  if (!UUID_FORM.test(id)) return "ausserhalb";
  const ziel = path.join(wurzel, id);
  let echteWurzel;
  let echtesZiel;
  try {
    echteWurzel = await fs.promises.realpath(wurzel);
    const info = await fs.promises.lstat(ziel);
    if (!info.isDirectory()) return "ausserhalb";
    echtesZiel = await fs.promises.realpath(ziel);
  } catch (fehler) {
    return fehler && fehler.code === "ENOENT" ? "fehlte" : "fehler";
  }
  if (path.dirname(echtesZiel) !== echteWurzel) return "ausserhalb";
  try {
    await fs.promises.rm(echtesZiel, { recursive: true });
    return "geloescht";
  } catch {
    return "fehler";
  }
}

async function dateienLoeschen(dateien, verzeichnisse) {
  const bilanz = { geloescht: 0, fehlte: 0, stehen: [] };
  const zaehlen = (ergebnis, art, ordner) => {
    if (ergebnis === "geloescht" || ergebnis === "fehlte") {
      bilanz[ergebnis] += 1;
      return;
    }
    bilanz.stehen.push({
      art,
      grund: ergebnis === "ausserhalb" ? "liegt nicht unter der erwarteten Wurzel" : "liess sich nicht loeschen",
      ordner: UUID_FORM.test(ordner) ? ordner : "(Verzeichnis nicht ausgegeben)",
    });
  };
  for (const datei of dateien) {
    zaehlen(await dateiLoeschenUnter(datei.pfad, datei.wurzel), datei.art, path.basename(path.dirname(datei.pfad)));
  }
  for (const v of verzeichnisse) {
    zaehlen(await verzeichnisLoeschenUnter(v.wurzel, v.id), v.art, v.id);
  }
  return bilanz;
}

// =============================================
// Zeit
// =============================================

function berlinerHeute(jetzt) {
  const teile = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(jetzt);
  const wert = (typ) => Number(teile.find((t) => t.type === typ).value);
  return { jahr: wert("year"), monat: wert("month"), tag: wert("day") };
}

/** `tag(n)`: reines Datum (UTC-Mitternacht des Berliner Tags heute + n); `vor(n)`/`nach(n)`: Zeitpunkte. */
function zeit(jetzt) {
  const heute = berlinerHeute(jetzt);
  return {
    jahr: heute.jahr,
    tag: (n) => new Date(Date.UTC(heute.jahr, heute.monat - 1, heute.tag + n)),
    vor: (n) => new Date(jetzt.getTime() - n * TAG_MS),
    nach: (n) => new Date(jetzt.getTime() + n * TAG_MS),
  };
}

// =============================================
// Bausteine der Lagen
// =============================================

/**
 * Fragebogen. `schritt` = gespeicherter Schritt (0-basiert); `abgegebenVor`
 * gesetzt = eingereicht mit Erklaerung. Nur ausgedachte Werte.
 */
function fragebogen(z, { vorname, nachname, schritt, abgegebenVor, mitTitel = false, kind = false }) {
  const abgegeben = abgegebenVor === undefined ? null : z.vor(abgegebenVor);
  return {
    salutation: "Frau",
    firstName: vorname,
    lastName: nachname,
    birthDate: new Date(Date.UTC(1990, 4, 3)),
    birthPlace: "Musterstadt",
    birthCountry: "Deutschland",
    nationality: mitTitel ? "brasilianisch" : "deutsch",
    aufenthaltstitelErforderlich: mitTitel,
    maritalStatus: "verheiratet",
    severelyDisabled: false,
    street: "Musterweg",
    houseNumber: "7",
    zipCode: "32423",
    city: "Musterstadt",
    country: "Deutschland",
    mobile: "0170 0000000",
    healthInsuranceName: "Beispiel-Krankenkasse",
    healthInsuranceType: "gesetzlich",
    parentStatus: kind,
    taxClass: "IV",
    childAllowance: kind ? 1 : 0,
    religion: "ev",
    highestSchoolDegree: "abitur_fachabitur",
    highestProfessionalDegree: "master_diplom",
    hasOtherEmployment: false,
    employerType: "nein",
    bornAfter1971: true,
    masernschutzProvided: true,
    currentStep: schritt,
    isComplete: Boolean(abgegeben),
    dsgvoAccepted: true,
    dsgvoAcceptedAt: z.vor((abgegebenVor ?? 1) + 2),
    ...(abgegeben
      ? {
          erklaerungAccepted: true,
          erklaerungAcceptedAt: abgegeben,
          erklaerungOrt: "Musterstadt",
          erklaerungVersion: "2026-09",
          erklaerungIp: "203.0.113.10",
          erklaerungPruefsumme: "0".repeat(64),
        }
      : {}),
    ...(kind
      ? { children: { create: [{ firstName: "Mia", lastName: nachname, birthDate: new Date(Date.UTC(2021, 2, 14)), taxAllowance: true, orderIndex: 0 }] } }
      : {}),
  };
}

/** Modalitaeten-Link der Fuehrungskraft; `gueltigBisIn` negativ = abgelaufen. */
function modalitaetenLink(z, { gesendetVor, gueltigBisIn }) {
  return {
    supervisorEmail: FUEHRUNGSKRAFT,
    supervisorToken: randomUUID(),
    supervisorLinkSentAt: z.vor(gesendetVor),
    supervisorTokenExpiresAt: gueltigBisIn === undefined ? new Date(z.vor(gesendetVor).getTime() + LINK_TAGE * TAG_MS) : z.nach(gueltigBisIn),
  };
}

/** Modalitaeten: `abgegeben` = vollstaendig mit Vertragsbeginn, sonst Zwischenstand bei `schritt`. */
function modalitaeten(z, { abgegeben, schritt = 0, beginnIn = 21 }) {
  if (!abgegeben) return { currentStep: schritt, isComplete: false, mitAusstattung: false };
  return {
    betriebsstaette: "Hauptgebäude",
    stellenbeschreibung: "Lehrkraft (fiktiv)",
    vertragsbeginn: z.tag(beginnIn),
    befristet: false,
    vollzeit: false,
    wochenstunden: 25.5,
    tageProWoche: 5,
    verguetungsmodell: "TV_L",
    entgeltgruppe: "E 11",
    stufe: "2",
    probezeit: true,
    probezeitMonate: 6,
    urlaubstageProJahr: 30,
    currentStep: 4,
    isComplete: true,
    mitAusstattung: false,
  };
}

/** Checkliste: `erledigt` = alle abgehakt; `faelligIn` = Frist der IT-Aufgabe. */
function checkliste(z, { erledigt = false, faelligIn = 10, kontoId }) {
  const fertig = erledigt ? { isCompleted: true, completedAt: z.vor(1), completedById: kontoId } : {};
  return [
    { title: "Benutzerkonto und Dienst-E-Mail anlegen", category: "Vor Arbeitsbeginn", orderIndex: 0, assignee: "IT", dueDate: z.tag(faelligIn), relativeDueDays: -7, ...fertig },
    { title: "Schlüssel bereitlegen", category: "Vor Arbeitsbeginn", orderIndex: 1, assignee: "FACILITY", dueDate: z.tag(faelligIn + 2), relativeDueDays: -3, ...fertig },
    { title: "Personalakte anlegen", category: "Vor Arbeitsbeginn", orderIndex: 2, assignee: "HR", ...fertig },
    { title: "Begrüßung am ersten Tag", category: "Erster Tag", orderIndex: 3, assignee: "HR", ...fertig },
  ];
}

/** Ein Nachweis mit Platzhalter-PDF. `gueltigIn` = Tage bis zum Ablauf (negativ = abgelaufen), fehlt = ohne Frist. */
function nachweis(z, typ, gueltigIn) {
  return { typ, gueltigBis: gueltigIn === undefined ? null : z.tag(gueltigIn) };
}

/**
 * Die zwoelf Lagen (Feinplan 3.2 und die Hinweise aus 3.3; Lage 12 fuer U5c).
 * `angelegtVor` = Alter des Vorgangs in Tagen.
 */
function lagenBauen(z, kontoId) {
  return [
    {
      nr: 1,
      titel: "Fragebogen läuft, kein Modalitäten-Link",
      vorname: "Anna",
      nachname: "Testmann",
      angelegtVor: 4,
      felder: { status: "IN_PROGRESS" },
      fragebogen: { schritt: 2 },
    },
    {
      nr: 2,
      titel: "Modalitäten-Link abgelaufen",
      vorname: "Ben",
      nachname: "Testberg",
      angelegtVor: 35,
      felder: { status: "IN_PROGRESS", ...modalitaetenLink(z, { gesendetVor: 34, gueltigBisIn: -4 }) },
      fragebogen: { schritt: 5 },
      modalitaeten: { abgegeben: false, schritt: 1 },
      fragebogenLinkTage: 40,
    },
    {
      nr: 3,
      titel: "Fragebogen-Link abgelaufen",
      vorname: "Clara",
      nachname: "Testfeld",
      angelegtVor: 33,
      felder: { status: "IN_PROGRESS", tokenExpiresAtIn: -3 },
      fragebogen: { schritt: 2 },
    },
    {
      nr: 4,
      titel: "Beide Spuren offen, parallel",
      vorname: "David",
      nachname: "Testhof",
      angelegtVor: 6,
      felder: { status: "IN_PROGRESS", ...modalitaetenLink(z, { gesendetVor: 5 }) },
      fragebogen: { schritt: 6 },
      modalitaeten: { abgegeben: false, schritt: 1 },
    },
    {
      nr: 5,
      titel: "Nur der Fragebogen offen",
      vorname: "Ella",
      nachname: "Testkamp",
      angelegtVor: 9,
      felder: { status: "IN_PROGRESS", ...modalitaetenLink(z, { gesendetVor: 8 }), supervisorSubmittedAt: z.vor(2) },
      fragebogen: { schritt: 4 },
      modalitaeten: { abgegeben: true, beginnIn: 20 },
    },
    {
      nr: 6,
      titel: "Nur die Modalitäten offen, Masernschutz fehlt",
      vorname: "Finn",
      nachname: "Testrode",
      angelegtVor: 10,
      felder: { status: "SUPERVISOR_PENDING", ...modalitaetenLink(z, { gesendetVor: 7 }), submittedAt: z.vor(3) },
      fragebogen: { schritt: 8, abgegebenVor: 3, kind: true },
      modalitaeten: { abgegeben: false, schritt: 2 },
      nachweise: [nachweis(z, "GEBURTSURKUNDE_EIGEN"), nachweis(z, "GEBURTSURKUNDE_KIND")],
    },
    {
      nr: 7,
      titel: "Bereit zur Prüfung, Aufenthaltstitel abgelaufen",
      vorname: "Greta",
      nachname: "Testwald",
      angelegtVor: 14,
      felder: {
        status: "SUPERVISOR_SUBMITTED",
        ...modalitaetenLink(z, { gesendetVor: 12 }),
        submittedAt: z.vor(4),
        supervisorSubmittedAt: z.vor(2),
      },
      fragebogen: { schritt: 8, abgegebenVor: 4, mitTitel: true },
      modalitaeten: { abgegeben: true, beginnIn: 25 },
      nachweise: [
        nachweis(z, "GEBURTSURKUNDE_EIGEN"),
        nachweis(z, "MASERNSCHUTZ"),
        nachweis(z, "AUFENTHALTSTITEL", -10),
        nachweis(z, "ARBEITSERLAUBNIS", -10),
      ],
    },
    {
      nr: 8,
      titel: "Geprüft, Stellen nicht informiert, Frist in 2 Tagen",
      vorname: "Hanna",
      nachname: "Testmoor",
      angelegtVor: 20,
      felder: {
        status: "REVIEWED",
        ...modalitaetenLink(z, { gesendetVor: 18 }),
        submittedAt: z.vor(9),
        supervisorSubmittedAt: z.vor(8),
        reviewedAt: z.vor(1),
        reviewedById: kontoId,
      },
      fragebogen: { schritt: 8, abgegebenVor: 9 },
      modalitaeten: { abgegeben: true, beginnIn: 5 },
      nachweise: [nachweis(z, "GEBURTSURKUNDE_EIGEN"), nachweis(z, "MASERNSCHUTZ")],
      checkliste: { faelligIn: 2 },
    },
    {
      nr: 9,
      titel: "Geprüft, Checkliste erledigt, Nachweis läuft bald ab",
      vorname: "Ida",
      nachname: "Testbach",
      angelegtVor: 30,
      felder: {
        status: "REVIEWED",
        ...modalitaetenLink(z, { gesendetVor: 28 }),
        submittedAt: z.vor(20),
        supervisorSubmittedAt: z.vor(19),
        reviewedAt: z.vor(10),
        reviewedById: kontoId,
      },
      fragebogen: { schritt: 8, abgegebenVor: 20, mitTitel: true },
      modalitaeten: { abgegeben: true, beginnIn: 3 },
      nachweise: [
        nachweis(z, "GEBURTSURKUNDE_EIGEN"),
        nachweis(z, "MASERNSCHUTZ"),
        nachweis(z, "AUFENTHALTSTITEL", 10),
        nachweis(z, "ARBEITSERLAUBNIS", 10),
      ],
      checkliste: { erledigt: true, faelligIn: -2 },
    },
    {
      nr: 10,
      titel: "Abgeschlossen",
      vorname: "Jonas",
      nachname: "Testheide",
      angelegtVor: 60,
      felder: {
        status: "COMPLETED",
        ...modalitaetenLink(z, { gesendetVor: 58 }),
        submittedAt: z.vor(50),
        supervisorSubmittedAt: z.vor(49),
        reviewedAt: z.vor(40),
        reviewedById: kontoId,
        completedAt: z.vor(5),
      },
      fragebogen: { schritt: 8, abgegebenVor: 50 },
      modalitaeten: { abgegeben: true, beginnIn: -10 },
      nachweise: [nachweis(z, "GEBURTSURKUNDE_EIGEN"), nachweis(z, "MASERNSCHUTZ")],
      checkliste: { erledigt: true, faelligIn: -15 },
    },
    {
      nr: 11,
      titel: "Abgesagt, IT schon informiert",
      vorname: "Klara",
      nachname: "Testhain",
      angelegtVor: 25,
      felder: {
        status: "EXPIRED",
        ...modalitaetenLink(z, { gesendetVor: 23 }),
        submittedAt: z.vor(15),
        supervisorSubmittedAt: z.vor(14),
        reviewedAt: z.vor(12),
        reviewedById: kontoId,
        expiredAt: z.vor(1),
      },
      fragebogen: { schritt: 8, abgegebenVor: 15 },
      modalitaeten: { abgegeben: true, beginnIn: 12 },
      nachweise: [nachweis(z, "GEBURTSURKUNDE_EIGEN"), nachweis(z, "MASERNSCHUTZ")],
      checkliste: { faelligIn: 5 },
      stelleInformiertVor: 6,
    },
    {
      nr: 12,
      titel: "Unterlagen nachgefordert, IT informiert",
      vorname: "Lena",
      nachname: "Testgrund",
      angelegtVor: 20,
      felder: {
        status: "SUPERVISOR_SUBMITTED",
        ...modalitaetenLink(z, { gesendetVor: 18 }),
        submittedAt: z.vor(10),
        supervisorSubmittedAt: z.vor(9),
      },
      fragebogen: { schritt: 8, abgegebenVor: 10, mitTitel: true },
      modalitaeten: { abgegeben: true, beginnIn: 14 },
      nachweise: [nachweis(z, "MASERNSCHUTZ"), nachweis(z, "KK_BESCHEINIGUNG")],
      checkliste: { faelligIn: -1 },
      stelleInformiertVor: 2,
      nachforderung: true,
    },
  ];
}

/**
 * Nachforderung der Lage 12: je Stand der Upload-Seite eine Unterlage. Gibt
 * den Klartext-Token zurueck (gespeichert wird nur der Hash) und die Pfade
 * der Platzhalter-Dateien, die nach dem Commit geschrieben werden.
 */
async function nachforderungAnlegen(tx, z, { vorgangId, email, kontoId, dokumentJeTyp }) {
  const nfId = randomUUID();
  const token = randomUUID();
  const frist = 9;
  const sha = createHash("sha256").update(PLATZHALTER_PDF).digest("hex");
  const dateien = [];
  const datei = (positionId, status, name, extra = {}) => {
    const id = randomUUID();
    const relativ = `uploads/unterlagen/${nfId}/${id}.pdf`;
    if (extra.speicherPfad !== null) dateien.push(path.join(process.cwd(), relativ));
    return {
      id,
      positionId,
      nachforderungId: nfId,
      status,
      anzeigeName: name,
      speicherPfad: relativ,
      mimeType: "application/pdf",
      groesse: PLATZHALTER_PDF.length,
      sha256: sha,
      ...extra,
    };
  };

  await tx.unterlagenNachforderung.create({
    data: {
      id: nfId,
      modul: MODUL,
      onboardingId: vorgangId,
      laufendSchluessel: `${MODUL}:${vorgangId}`,
      empfaenger: email,
      empfaengerVorgang: email,
      frist: z.tag(frist),
      nachricht: "Bitte reichen Sie die fehlenden Nachweise bis zur Frist nach. Bei Fragen melden Sie sich gern.",
      angefordertVonId: kontoId,
      angefordertAm: z.vor(5),
      uploadsGesamt: 4,
      createdAt: z.vor(5),
    },
  });
  await tx.unterlagenLink.create({
    data: {
      nachforderungId: nfId,
      tokenHash: createHash("sha256").update(token, "utf8").digest("hex"),
      gueltigBis: z.tag(frist + 14),
      anlass: "ANFORDERUNG",
      empfaenger: email,
      mailStatus: "SENT",
      gesendetAm: z.vor(5),
      erstelltVonId: kontoId,
      createdAt: z.vor(5),
    },
  });

  const positionen = [
    { typ: "AUFENTHALTSTITEL", bezeichnung: "Aufenthaltstitel", sensibel: true, fristpflichtig: true, hinweis: "Bitte Vorder- und Rückseite." },
    {
      typ: "MASERNSCHUTZ",
      bezeichnung: "Masernschutz-Nachweis",
      sensibel: true,
      status: "ZURUECKGEWIESEN",
      einreichungen: 1,
      uebermitteltAm: z.vor(3),
      begruendung: "Auf dem Foto ist das Impfdatum nicht lesbar.",
      entschiedenAm: z.vor(2),
      entschiedenVonId: kontoId,
      dateien: (id) => [
        datei(id, "ZURUECKGEWIESEN", "masernschutz.pdf", {
          einreichungNr: 1,
          hochgeladenAm: z.vor(3),
          uebermitteltAm: z.vor(3),
          entschiedenAm: z.vor(2),
          begruendung: "Auf dem Foto ist das Impfdatum nicht lesbar.",
          loeschenAb: z.nach(28),
        }),
      ],
    },
    {
      typ: "SV_AUSWEIS",
      bezeichnung: "Sozialversicherungsausweis",
      dateien: (id) => [datei(id, "ENTWURF", "sv-ausweis.pdf", { hochgeladenAm: z.vor(0.5) })],
    },
    {
      typ: "GEBURTSURKUNDE_EIGEN",
      bezeichnung: "Geburtsurkunde",
      originalErforderlich: true,
      status: "EINGEREICHT",
      einreichungen: 1,
      uebermitteltAm: z.vor(1),
      dateien: (id) => [
        datei(id, "EINGEREICHT", "geburtsurkunde.pdf", { einreichungNr: 1, hochgeladenAm: z.vor(1), uebermitteltAm: z.vor(1) }),
      ],
    },
    {
      typ: "KK_BESCHEINIGUNG",
      bezeichnung: "Mitgliedsbescheinigung der Krankenkasse",
      status: "ANGENOMMEN",
      einreichungen: 1,
      uebermitteltAm: z.vor(4),
      entschiedenAm: z.vor(2),
      entschiedenVonId: kontoId,
      // Angenommen: die Datei ist als Dokument des Vorgangs uebernommen.
      dateien: (id) => [
        datei(id, "ANGENOMMEN", "krankenkasse.pdf", {
          einreichungNr: 1,
          speicherPfad: null,
          hochgeladenAm: z.vor(4),
          uebermitteltAm: z.vor(4),
          entschiedenAm: z.vor(2),
          uebernahmeZiel: "DOCUMENT",
          uebernommenId: dokumentJeTyp.KK_BESCHEINIGUNG ?? null,
          uebernommenAm: z.vor(2),
        }),
      ],
    },
    {
      typ: null,
      bezeichnung: "Nachweis über die Lehrbefähigung",
      status: "ENTFAELLT",
      entfaelltNotiz: "Liegt bereits vor.",
      entschiedenAm: z.vor(2),
      entschiedenVonId: kontoId,
    },
  ];

  for (const [reihenfolge, { dateien: dateienBauen, ...position }] of positionen.entries()) {
    const positionId = randomUUID();
    await tx.unterlagenPosition.create({
      data: { id: positionId, nachforderungId: nfId, reihenfolge, angefordertAm: z.vor(5), ...position },
    });
    for (const d of dateienBauen ? dateienBauen(positionId) : []) {
      await tx.unterlagenDatei.create({ data: d });
    }
  }
  return { token, dateien };
}

// =============================================
// Ablauf
// =============================================

(async () => {
  const url = datenbankUrl();
  if (!url) throw new Error("Keine DATABASE_URL (Umgebung, .env.local oder .env).");
  const host = new URL(url).hostname;
  if (!hostErlaubt(host)) {
    throw new Error(`Host „${host}" ist nicht erlaubt — nur localhost/127.0.0.1 oder TESTDATEN_HOST_ERLAUBT.`);
  }
  process.env.DATABASE_URL = url;
  const { PrismaClient } = require("@prisma/client");
  const prisma = new PrismaClient();

  try {
    const mandantNummer = argument("--mandant");
    const mandant = mandantNummer
      ? await prisma.organization.findFirst({ where: { mandantNumber: mandantNummer, isActive: true } })
      : ((await prisma.organization.findFirst({ where: { mandantNumber: "712", isActive: true } })) ??
        (await prisma.organization.findFirst({
          where: { isActive: true, type: { in: GEMEINSCHAFTSEINRICHTUNGEN } },
          orderBy: { mandantNumber: "asc" },
        })));
    if (!mandant) throw new Error(mandantNummer ? `Kein aktiver Mandant ${mandantNummer}.` : "Kein aktiver Mandant.");
    if (!GEMEINSCHAFTSEINRICHTUNGEN.includes(mandant.type)) {
      console.warn(`Hinweis: ${mandant.name} ist keine Schule/Kita — Lage 6 zeigt dann keinen fehlenden Masernschutz.`);
    }

    // Wer im Portal handelt: ein HR-Konto (Pruefen, Abhaken, Anlegen).
    const konto = await prisma.user.findFirst({
      where: { isActive: true, role: { in: ["SUPER_ADMIN", "HR_LEITUNG", "HR_SACHBEARBEITER"] } },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    if (!konto) throw new Error("Kein aktives HR-Konto — die Lagen brauchen eines (geprüft von, erledigt von).");

    const jetzt = new Date();
    const z = zeit(jetzt);
    const kuerzel = mandant.shortName || mandant.mandantNumber;
    const nummer = (nr) => `${z.jahr}-${kuerzel}-T${String(nr).padStart(2, "0")}`;
    const lagen = lagenBauen(z, konto.id);

    const ergebnis = await prisma.$transaction(
      async (tx) => {
        // 1. Alten Testbestand entfernen — nur Testadresse UND Testnummer.
        const alte = (
          await tx.onboardingProcess.findMany({
            where: { email: { endsWith: TEST_DOMAIN } },
            select: { id: true, displayId: true },
          })
        ).filter((v) => v.displayId && TEST_VORGANG.test(v.displayId));
        const alteIds = alte.map((v) => v.id);

        const anVorgang = { modul: MODUL, refId: { in: alteIds } };
        const dateien = [];
        const verzeichnisse = alteIds.map((id) => ({ art: "Dokumente des Vorgangs", wurzel: UPLOADS, id }));
        for (const nf of await tx.unterlagenNachforderung.findMany({ where: { onboardingId: { in: alteIds } }, select: { id: true } })) {
          verzeichnisse.push({ art: "Dateien einer Nachforderung", wurzel: WURZEL_UNTERLAGEN, id: nf.id });
        }
        for (const dok of await tx.generatedDocument.findMany({ where: anVorgang, select: { pfadDocx: true, pfadPdf: true } })) {
          for (const pfad of [dok.pfadDocx, dok.pfadPdf]) {
            if (pfad) dateien.push({ art: "erzeugtes Dokument", pfad, wurzel: WURZEL_ERZEUGT });
          }
        }
        for (const mail of await tx.individuelleMail.findMany({ where: anVorgang, select: { anhaenge: { select: { dateipfad: true } } } })) {
          for (const anhang of mail.anhaenge) {
            if (anhang.dateipfad) {
              dateien.push({ art: "Anhang einer individuellen E-Mail", pfad: path.join(UPLOADS, anhang.dateipfad), wurzel: WURZEL_MAILANHANG });
            }
          }
        }
        const anhaengsel = {
          dokumente: (await tx.generatedDocument.deleteMany({ where: anVorgang })).count,
          pakete: (await tx.dokumentenVersand.deleteMany({ where: anVorgang })).count,
          mails: (await tx.individuelleMail.deleteMany({ where: anVorgang })).count,
          protokoll: (await tx.emailLog.deleteMany({ where: { vorgangTyp: MODUL, vorgangId: { in: alteIds } } })).count,
          ausgaben: (await tx.ausgabe.deleteMany({ where: { onboardingId: { in: alteIds } } })).count,
        };
        await tx.auditLog.deleteMany({ where: { onboardingId: { in: alteIds } } });
        await tx.onboardingProcess.deleteMany({ where: { id: { in: alteIds } } });

        const fremde = await tx.onboardingProcess.count({ where: { email: { endsWith: TEST_DOMAIN } } });

        // 2. Kollisionen: Eine Testnummer, die noch steht, gehoert einem echten Vorgang.
        const belegt = await tx.onboardingProcess.findMany({
          where: { displayId: { in: lagen.map((l) => nummer(l.nr)) } },
          select: { displayId: true },
        });
        if (belegt.length > 0) {
          throw new Error(`Die Nummern ${belegt.map((b) => b.displayId).join(", ")} gehoeren Vorgaengen ohne Testadresse. Nichts geaendert.`);
        }

        // 3. Anlegen.
        const angelegt = [];
        const neueDateien = [];
        for (const lage of lagen) {
          const email = `${lage.vorname}.${lage.nachname}${TEST_DOMAIN}`.toLowerCase();
          const eingeladen = z.vor(lage.angelegtVor);
          const { tokenExpiresAtIn, ...felder } = lage.felder;
          const tokenExpiresAt =
            tokenExpiresAtIn !== undefined ? z.nach(tokenExpiresAtIn) : new Date(eingeladen.getTime() + (lage.fragebogenLinkTage ?? LINK_TAGE) * TAG_MS);

          const vorgang = await tx.onboardingProcess.create({
            data: {
              displayId: nummer(lage.nr),
              sequentialNumber: 9000 + lage.nr,
              organizationId: mandant.id,
              email,
              firstName: lage.vorname,
              lastName: lage.nachname,
              tokenExpiresAt,
              questionnaireType: "STANDARD",
              invitedById: konto.id,
              invitedAt: eingeladen,
              createdAt: eingeladen,
              ...felder,
              personalData: { create: fragebogen(z, { vorname: lage.vorname, nachname: lage.nachname, ...lage.fragebogen }) },
              ...(lage.modalitaeten ? { supervisorData: { create: modalitaeten(z, lage.modalitaeten) } } : {}),
              ...(lage.checkliste
                ? { checklistItems: { create: checkliste(z, { ...lage.checkliste, kontoId: konto.id }) } }
                : {}),
            },
            select: { id: true, displayId: true },
          });

          const dokumentJeTyp = {};
          for (const n of lage.nachweise ?? []) {
            const id = randomUUID();
            dokumentJeTyp[n.typ] = id;
            // Wie der Bestand: relativ zum Arbeitsverzeichnis, immer mit „/"
            // (Download-Route: path.resolve(cwd, filePath)).
            const relativ = `uploads/${vorgang.id}/${id}.pdf`;
            await tx.document.create({
              data: {
                id,
                onboardingId: vorgang.id,
                type: n.typ,
                fileName: `${n.typ.toLowerCase()}-test.pdf`,
                filePath: relativ,
                fileSize: PLATZHALTER_PDF.length,
                mimeType: "application/pdf",
                status: "APPROVED",
                gueltigBis: n.gueltigBis,
                reviewedAt: z.vor(1),
                reviewedById: konto.id,
                uploadedAt: z.vor(lage.angelegtVor - 1),
              },
            });
            neueDateien.push(path.join(process.cwd(), relativ));
          }

          const links = {};
          if (lage.stelleInformiertVor !== undefined) {
            const gesendet = z.vor(lage.stelleInformiertVor);
            links.stelle = randomUUID();
            await tx.offboardingDepartmentLink.create({
              data: {
                onboardingId: vorgang.id,
                departmentKey: "IT",
                departmentName: "IT",
                email: STELLE_IT,
                token: links.stelle,
                expiresAt: z.nach(20),
                sentAt: gesendet,
                lastSentAt: gesendet,
                lastSendStatus: "SENT",
                zugestelltAn: STELLE_IT,
              },
            });
          }

          await tx.auditLog.create({
            data: {
              onboardingId: vorgang.id,
              userId: konto.id,
              processType: "ONBOARDING",
              action: "ONBOARDING_CREATED",
              createdAt: eingeladen,
              details: { testdaten: true, lage: lage.nr },
            },
          });

          if (lage.nachforderung) {
            const nf = await nachforderungAnlegen(tx, z, { vorgangId: vorgang.id, email, kontoId: konto.id, dokumentJeTyp });
            links.upload = nf.token;
            neueDateien.push(...nf.dateien);
          }

          angelegt.push({ lage, vorgang, links });
        }

        return { geloescht: alteIds.length, anhaengsel, dateien, verzeichnisse, fremde, angelegt, neueDateien };
      },
      { timeout: 60_000 },
    );

    // Erst nach dem Commit: alte Dateien weg, neue Platzhalter hin.
    const bilanz = await dateienLoeschen(ergebnis.dateien, ergebnis.verzeichnisse);
    for (const datei of ergebnis.neueDateien) {
      await fs.promises.mkdir(path.dirname(datei), { recursive: true });
      await fs.promises.writeFile(datei, PLATZHALTER_PDF, { flag: "wx" });
    }

    console.log("");
    console.log(`Testdaten Onboarding · Mandant ${mandant.mandantNumber} (${kuerzel}) · Datenbank ${host}`);
    const a = ergebnis.anhaengsel;
    console.log(
      `Entfernt: ${ergebnis.geloescht} Testvorgang/-vorgänge; dazu ${a.dokumente} erzeugte(s) Dokument(e), ${a.pakete} Paketnachweis(e), ` +
        `${a.mails} individuelle E-Mail(s), ${a.protokoll} Eintrag/Einträge im Versandprotokoll, ${a.ausgaben} Ausgabe(n); ` +
        `Dateien/Verzeichnisse: ${bilanz.geloescht} gelöscht, ${bilanz.fehlte} fehlte(n) schon.`,
    );
    for (const s of bilanz.stehen) console.log(`  Nicht gelöscht: ${s.art}, ${s.ordner}: ${s.grund}`);
    console.log("");
    for (const { lage, vorgang, links } of ergebnis.angelegt) {
      console.log(`${vorgang.displayId}  Lage ${String(lage.nr).padStart(2, " ")} · ${lage.titel} (${lage.vorname} ${lage.nachname})  /vorgaenge/onboarding/${vorgang.id}`);
      // Nur hier sichtbar: Die Datenbank kennt vom Upload-Link nur den Hash.
      if (links.upload) console.log(`      Upload-Seite: /unterlagen/${links.upload}`);
      if (links.upload && links.stelle) console.log(`      Aufgabenseite IT: /onboarding-tasks/${links.stelle}`);
    }
    if (ergebnis.fremde > 0) {
      console.log("");
      console.log(`Hinweis: ${ergebnis.fremde} Onboarding-Vorgang/-vorgänge mit ${TEST_DOMAIN} bleiben stehen (keine Testnummer …-T<NN>).`);
    }
    console.log("");
  } finally {
    await prisma.$disconnect();
  }
})().catch((e) => {
  console.error("FEHLER:", e.message);
  process.exit(1);
});
