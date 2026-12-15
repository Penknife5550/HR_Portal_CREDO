/**
 * Testdaten Offboarding: Austritte mit Abteilungsaufgaben und Rueckgaben
 * (UX-Umbau, Feinplan Onboarding Tag 9, Abnahme Punkt 7).
 *
 * Fuer die Abnahme der neu gezeichneten Karten im Offboarding — „Aufgaben für
 * Abteilungen“ (Informieren, Erinnern, Link erneuern) und Reiter „Rückgaben“
 * (Einstellung zuordnen, Rueckgabe-Zustaende) — braucht es Austritte, an denen
 * man sie sieht. Das Skript legt in einer LOKALEN Datenbank drei Lagen an, je
 * mit einer fiktiven Einstellung, die Ausgaben traegt:
 *
 *   A01  Neu angelegt: keine Stelle informiert, Einstellung NICHT zugeordnet —
 *        sie hat dieselbe Adresse, „Einstellung zuordnen“ ist also empfohlen
 *        (Vorschlag STARK). Ausgaben: Dienst-iPad, Schluessel.
 *   A02  Uebergabe laeuft: Einstellung zugeordnet, Ruecknahme- und
 *        Sperraufgaben samt Rueckgabe-Zeilen. IT informiert vor 5 Tagen
 *        (Erinnern faellig), Gebaeudewirtschaft vor 40 Tagen, Link abgelaufen
 *        (Link erneuern), Fuehrungskraft informiert, Buchhaltung noch nicht
 *        (Weitere Abteilungen informieren). Das iPad ist zurueck, Schluessel und
 *        Zugang sind offen.
 *   A03  Abgeschlossen: alles erledigt, alle Stuecke zurueck — nur lesen.
 *
 * Dazu traegt A02 ein Exit-Interview (eingeladen, noch nichts beantwortet) und
 * eine Zeugnis-Bewertung der Fuehrungskraft (begonnen, ein Kriterium benotet)
 * — fuer die oeffentlichen Seiten /exit-interview/<token> und
 * /zeugnis-bewertung/<token> (UX-Umbau U5d.1). Fragen und Kriterien kommen
 * aus der aktiven Standardvorlage bzw. der Vorlage „Lehrkraft“ der
 * Datenbank, aufgebaut wie in den Routen; fehlt eine Vorlage, entfaellt nur
 * dieser Teil. Beide haengen am Austritt (Kaskade) und gehen mit ihm. Die
 * Links stehen nur auf der Konsole.
 *
 * Erkennbar und wiederholbar, OHNE den Bestand der anderen Testdaten-Skripte
 * anzufassen:
 *   - Nummern mit „A“: Austritte `OFF-<Jahr>-<Kuerzel>-A<NN>`, Einstellungen
 *     `<Jahr>-<Kuerzel>-A<NN>` (laufende Nummer 9101 …). Die Skripte
 *     onboarding-testdaten.js und vertragsende-testdaten.js loeschen nur
 *     `…-T<NN>`; dieses Skript nur `…-A<NN>` — keines raeumt das andere ab.
 *   - Jede Person ist erfunden: Nachname beginnt mit „Test“, Adresse auf
 *     `@beispiel.invalid`; auch Fuehrungskraft und Stellen-Links.
 *   - Geloescht wird nur, was Testadresse UND A-Nummer traegt, in EINER
 *     Transaktion mit dem Anlegen: Protokoll (ohne Kaskade), Ausgaben der
 *     Einstellungen (`SetNull`), erzeugte Dokumente, Paketnachweise,
 *     individuelle E-Mails und Versandprotokoll beider Module; der Rest per
 *     Kaskade. Dateien erst NACH dem Commit und nur unter
 *     `uploads/offboarding/<id>`, `uploads/<einstellungId>`,
 *     `uploads/brief-vorlagen-generiert` bzw. `uploads/individuelle-mails`
 *     (auch ueber realpath) — falls in der Oberflaeche etwas erzeugt wurde.
 *   - Zweimal laufen = derselbe Bestand.
 *
 * Aufruf (im Projektverzeichnis, Dev-Datenbank aus .env.local bzw. .env):
 *   node scripts/offboarding-testdaten.js                 Mandant 712, sonst der erste aktive
 *   node scripts/offboarding-testdaten.js --mandant 737   bestimmter Mandant (LOGA-Mandantennummer)
 *
 * Schutz: DATABASE_URL aus der Umgebung, sonst .env.local, sonst .env. Erlaubt
 * sind nur localhost und 127.0.0.1 — oder genau der Host in
 * TESTDATEN_HOST_ERLAUBT (Docker-Stapel: „db“). Alles andere bricht ab, bevor
 * eine Verbindung entsteht. Nie gegen den Server.
 *
 * Gut zu wissen:
 *   - Die Stellen-Links zeigen auf `.invalid`-Adressen. Weicht die
 *     eingetragene Abteilungsadresse ab, meldet die Karte das als geaenderte
 *     Adresse — wie im Betrieb. Erinnern, Erneut senden und Link erneuern
 *     scheitern in der Entwicklung am fehlenden Mailserver, wie bei einem
 *     Ausfall.
 *   - Die Ausgaben sind von HR vermerkt (`quelle` HR), die Ruecknahmeaufgaben
 *     haben Titel, Beschreibung, Faelligkeit und Reihenfolge wie
 *     `ruecknahmeAufgabe` (src/lib/ausgaben.ts) — die Kennung steht nie im Titel.
 */
const { randomUUID } = require("crypto");
const fs = require("fs");
const path = require("path");

const TEST_DOMAIN = "@beispiel.invalid";
const FUEHRUNGSKRAFT = { email: "fuehrungskraft.test@beispiel.invalid", name: "Frieda Testführung" };
const STELLEN = {
  IT: { name: "IT-Abteilung", email: "it.test@beispiel.invalid" },
  FACILITY: { name: "Facility Management", email: "facility.test@beispiel.invalid" },
  VORGESETZTER: { name: "Führungskraft", email: FUEHRUNGSKRAFT.email },
};
const TAG_MS = 86_400_000;
/** Vom Skript angelegt: Austritt `OFF-<Jahr>-<Kuerzel>-A<NN>`, Einstellung `<Jahr>-<Kuerzel>-A<NN>`. */
const TEST_AUSTRITT = /^OFF-\d{4}-.+-A\d{2}$/;
const TEST_EINSTELLUNG = /^\d{4}-.+-A\d{2}$/;
/** Wie src/lib/ausstattung.ts. */
const AUSSTATTUNG_KATEGORIE = "Ausstattung & Zugänge";
const ORDER_BASIS = -100000;
/** Wie RUECKNAHME_TEXTE in src/lib/ausgaben.ts. */
const BESCHREIBUNG_RUECKGABE =
  "Bitte nehmen Sie den Gegenstand zurück und bestätigen Sie den Zustand auf Ihrer Aufgabenseite. Dort steht auch die Kennung.";
const BESCHREIBUNG_SPERREN = "Bitte sperren Sie den Zugang zum letzten Arbeitstag.";

const UPLOADS = path.join(process.cwd(), "uploads");
const WURZEL_OFFBOARDING = path.join(UPLOADS, "offboarding");
const WURZEL_ERZEUGT = path.join(UPLOADS, "brief-vorlagen-generiert");
const WURZEL_MAILANHANG = path.join(UPLOADS, "individuelle-mails");
const UUID_FORM = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
// Dateien (wie scripts/onboarding-testdaten.js)
// =============================================

function liegtUnter(wurzel, ziel) {
  const rel = path.relative(wurzel, ziel);
  return rel !== "" && rel.split(path.sep)[0] !== ".." && !path.isAbsolute(rel);
}

/** Loescht eine Datei nur, wenn sie WIRKLICH unter `wurzel` liegt. Wirft nie. */
async function dateiLoeschenUnter(pfad, wurzel) {
  const ziel = path.resolve(pfad);
  if (!liegtUnter(wurzel, ziel)) return "ausserhalb";
  try {
    const echt = path.join(await fs.promises.realpath(path.dirname(ziel)), path.basename(ziel));
    const echteWurzel = await fs.promises.realpath(wurzel).catch(() => wurzel);
    if (!liegtUnter(echteWurzel, echt)) return "ausserhalb";
    await fs.promises.unlink(echt);
    return "geloescht";
  } catch (e) {
    return e && e.code === "ENOENT" ? "fehlte" : "fehler";
  }
}

/** Loescht `wurzel/<id>` samt Inhalt — nur bei UUID-Form und nur unter der Wurzel. Wirft nie. */
async function verzeichnisLoeschenUnter(wurzel, id) {
  if (!UUID_FORM.test(id)) return "ausserhalb";
  const ziel = path.join(wurzel, id);
  try {
    const echteWurzel = await fs.promises.realpath(wurzel);
    const echt = await fs.promises.realpath(ziel);
    if (!liegtUnter(echteWurzel, echt)) return "ausserhalb";
    await fs.promises.rm(echt, { recursive: true, force: true });
    return "geloescht";
  } catch (e) {
    return e && e.code === "ENOENT" ? "fehlte" : "fehler";
  }
}

async function dateienLoeschen(dateien, verzeichnisse) {
  const bilanz = { geloescht: 0, fehlte: 0, stehen: [] };
  const zaehle = (ergebnis, art, ordner) => {
    if (ergebnis === "geloescht") bilanz.geloescht += 1;
    else if (ergebnis === "fehlte") bilanz.fehlte += 1;
    else bilanz.stehen.push({ art, ordner, grund: ergebnis === "ausserhalb" ? "liegt außerhalb der erlaubten Wurzel" : "Fehler beim Löschen" });
  };
  for (const d of dateien) zaehle(await dateiLoeschenUnter(d.pfad, d.wurzel), d.art, path.dirname(d.pfad));
  for (const v of verzeichnisse) zaehle(await verzeichnisLoeschenUnter(v.wurzel, v.id), v.art, path.join(v.wurzel, v.id));
  return bilanz;
}

// =============================================
// Zeit (Berliner Kalendertage, wie die anderen Skripte)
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
// Lagen
// =============================================

/**
 * Ausgaben der Einstellung. `zustand` ZURUECK traegt eine Loeschfrist (sechs
 * Monate, Naeherung — die genaue Rechnung macht `ausgabeLoeschenAb`).
 */
function ausgabenBauen(z) {
  return [
    {
      schluessel: "ipad",
      departmentKey: "IT",
      bezeichnung: "Dienst-iPad",
      kennungLabel: "Inventarnummer",
      kennung: "FES-IPAD-T0412",
      rueckgabeKategorie: "IT_HARDWARE",
      beiAustritt: "RUECKGABE",
      kategorie: "IT_HARDWARE",
    },
    {
      schluessel: "haupt",
      departmentKey: "FACILITY",
      bezeichnung: "Schlüssel: Haupteingang",
      kennungLabel: "Schlüsselnummer",
      kennung: "S-T17",
      rueckgabeKategorie: "SCHLUESSEL",
      beiAustritt: "RUECKGABE",
      kategorie: "SCHLUESSEL",
    },
    {
      schluessel: "mail",
      departmentKey: "IT",
      bezeichnung: "Benutzerkonto und Dienst-E-Mail",
      kennungLabel: null,
      kennung: null,
      rueckgabeKategorie: null,
      beiAustritt: "SPERREN",
      kategorie: null,
    },
  ].map((a) => ({ ...a, uebergebenAm: z.tag(-200) }));
}

/** Pauschale Vorlagenpunkte eines Austritts (Titel wie in den Seed-Vorlagen). */
function vorlagenpunkte(z, lwd, { erledigt = [] } = {}) {
  const punkte = [
    { title: "Übergabegespräch führen", category: "Übergabe", assigneeDepartment: "VORGESETZTER", dueIn: lwd - 7 },
    { title: "IT-Zugänge sperren (falls vorhanden)", category: "IT", assigneeDepartment: "IT", dueIn: lwd },
    { title: "Rückgabe aller Arbeitsmittel", category: "Rückgabe", assigneeDepartment: "FACILITY", dueIn: lwd },
    { title: "Restgehalt und Urlaubsabgeltung abrechnen", category: "Abrechnung", assigneeDepartment: "BUCHHALTUNG", dueIn: lwd + 10 },
    { title: "Arbeitszeugnis erstellen", category: "Personal", assigneeDepartment: "HR", dueIn: lwd - 5 },
  ];
  return punkte.map((p, i) => ({
    title: p.title,
    category: p.category,
    orderIndex: i,
    assigneeDepartment: p.assigneeDepartment,
    dueDate: z.tag(p.dueIn),
    erledigt: erledigt.includes(p.assigneeDepartment),
  }));
}

function lagenBauen(z) {
  return [
    {
      nr: 1,
      titel: "Neu angelegt, Einstellung zuordnen empfohlen",
      vorname: "Nora",
      nachname: "Testneu",
      status: "INITIATED",
      exitType: "KUENDIGUNG_ARBEITNEHMER",
      lwd: 30,
      angelegtVor: 2,
      zugeordnet: false,
      punkte: vorlagenpunkte(z, 30),
      stuecke: {},
      links: [],
    },
    {
      nr: 2,
      titel: "Übergabe läuft: Stellen informiert, Rückgaben offen, ein Link abgelaufen",
      vorname: "Paul",
      nachname: "Testlauf",
      status: "HANDOVER_PHASE",
      exitType: "AUFHEBUNGSVERTRAG",
      lwd: 5,
      angelegtVor: 45,
      zugeordnet: true,
      mitBefragung: true,
      punkte: vorlagenpunkte(z, 5),
      // Je Stueck: Zustand und ob die Aufgabe (ueber den Link) erledigt ist.
      stuecke: { ipad: "ZURUECK", haupt: "AUSGEGEBEN", mail: "AUSGEGEBEN" },
      links: [
        { key: "IT", gesendetVor: 5, gueltigIn: 25 },
        { key: "FACILITY", gesendetVor: 40, gueltigIn: -10 },
        { key: "VORGESETZTER", gesendetVor: 2, gueltigIn: 28 },
      ],
    },
    {
      nr: 3,
      titel: "Abgeschlossen: alles zurück, nur lesen",
      vorname: "Ida",
      nachname: "Testende",
      status: "COMPLETED",
      exitType: "BEFRISTUNGSENDE",
      lwd: -5,
      angelegtVor: 60,
      abgeschlossenVor: 3,
      // Zurueck vor dem Abschluss: Nach COMPLETED nimmt der Link nichts mehr an.
      zurueckVor: 6,
      zugeordnet: true,
      punkte: vorlagenpunkte(z, -5, { erledigt: ["VORGESETZTER", "IT", "FACILITY", "BUCHHALTUNG", "HR"] }),
      stuecke: { ipad: "ZURUECK", haupt: "ZURUECK", mail: "ZURUECK" },
      links: [
        { key: "IT", gesendetVor: 20, gueltigIn: 10, fertig: true },
        { key: "FACILITY", gesendetVor: 20, gueltigIn: 10, fertig: true },
        { key: "VORGESETZTER", gesendetVor: 20, gueltigIn: 10, fertig: true },
      ],
    },
  ];
}

// =============================================
// Ablauf
// =============================================

/**
 * Schnappschuesse fuer Exit-Interview und Zeugnis-Bewertung — derselbe Aufbau
 * wie in POST /api/offboarding/[id]/exit-interview bzw. …/zeugnis-bewertung.
 * Nur lesend; ohne Vorlage `null`.
 */
async function befragungsVorlagenLesen(prisma) {
  const exit = await prisma.exitInterviewTemplate.findFirst({
    where: { isDefault: true, isActive: true },
    include: { categories: { orderBy: { orderIndex: "asc" }, include: { questions: { orderBy: { orderIndex: "asc" } } } } },
  });
  const zeugnis = await prisma.zeugnisBewertungTemplate.findFirst({
    where: { jobGroup: "LEHRKRAFT", isActive: true },
    include: {
      categories: { orderBy: { orderIndex: "asc" }, include: { criteria: { orderBy: { orderIndex: "asc" } } } },
      formulierungen: true,
    },
  });
  return {
    exit: exit && {
      templateId: exit.id,
      name: exit.name,
      description: exit.description,
      version: exit.version,
      introText: exit.introText,
      dsgvoText: exit.dsgvoText,
      categories: exit.categories.map((k) => ({
        id: k.id,
        name: k.name,
        description: k.description,
        orderIndex: k.orderIndex,
        questions: k.questions.map((q) => ({
          id: q.id,
          questionText: q.questionText,
          questionType: q.questionType,
          isRequired: q.isRequired,
          orderIndex: q.orderIndex,
          options: q.options,
          roleFilter: q.roleFilter,
        })),
      })),
    },
    zeugnis: zeugnis && {
      templateId: zeugnis.id,
      templateName: zeugnis.name,
      version: zeugnis.version,
      jobGroup: zeugnis.jobGroup,
      categories: zeugnis.categories.map((k) => ({
        id: k.id,
        name: k.name,
        description: k.description,
        weight: k.weight,
        orderIndex: k.orderIndex,
        criteria: k.criteria.map((c) => ({
          id: c.id,
          name: c.name,
          description: c.description,
          weight: c.weight,
          orderIndex: c.orderIndex,
        })),
      })),
      formulierungen: zeugnis.formulierungen.map((f) => ({
        id: f.id,
        criterionKey: f.criterionKey,
        grade: f.grade,
        formulation: f.formulation,
      })),
    },
  };
}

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
        (await prisma.organization.findFirst({ where: { isActive: true }, orderBy: { mandantNumber: "asc" } })));
    if (!mandant) throw new Error(mandantNummer ? `Kein aktiver Mandant ${mandantNummer}.` : "Kein aktiver Mandant.");

    const konto = await prisma.user.findFirst({
      where: { isActive: true, role: { in: ["SUPER_ADMIN", "HR_LEITUNG", "HR_SACHBEARBEITER"] } },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    if (!konto) throw new Error("Kein aktives HR-Konto — die Lagen brauchen eines (angelegt von, vermerkt von).");

    const jetzt = new Date();
    const z = zeit(jetzt);
    const kuerzel = mandant.shortName || mandant.mandantNumber;
    const nr2 = (nr) => String(nr).padStart(2, "0");
    const austrittsNummer = (nr) => `OFF-${z.jahr}-${kuerzel}-A${nr2(nr)}`;
    const einstellungsNummer = (nr) => `${z.jahr}-${kuerzel}-A${nr2(nr)}`;
    const lagen = lagenBauen(z);
    const vorlagen = await befragungsVorlagenLesen(prisma);

    const ergebnis = await prisma.$transaction(
      async (tx) => {
        // 1. Eigenen Altbestand entfernen — nur Testadresse UND A-Nummer.
        const alteAustritte = (
          await tx.offboardingProcess.findMany({
            where: { employeeEmail: { endsWith: TEST_DOMAIN } },
            select: { id: true, displayId: true },
          })
        ).filter((v) => TEST_AUSTRITT.test(v.displayId));
        const alteEinstellungen = (
          await tx.onboardingProcess.findMany({
            where: { email: { endsWith: TEST_DOMAIN } },
            select: { id: true, displayId: true },
          })
        ).filter((v) => v.displayId && TEST_EINSTELLUNG.test(v.displayId));
        const offIds = alteAustritte.map((v) => v.id);
        const onIds = alteEinstellungen.map((v) => v.id);

        const anVorgang = {
          OR: [
            { modul: "OFFBOARDING", refId: { in: offIds } },
            { modul: "ONBOARDING", refId: { in: onIds } },
          ],
        };
        const dateien = [];
        const verzeichnisse = [
          ...offIds.map((id) => ({ art: "Dokumente des Austritts", wurzel: WURZEL_OFFBOARDING, id })),
          ...onIds.map((id) => ({ art: "Dokumente der Einstellung", wurzel: UPLOADS, id })),
        ];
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
          protokoll: (
            await tx.emailLog.deleteMany({
              where: {
                OR: [
                  { vorgangTyp: "OFFBOARDING", vorgangId: { in: offIds } },
                  { vorgangTyp: "ONBOARDING", vorgangId: { in: onIds } },
                ],
              },
            })
          ).count,
        };
        // Reihenfolge: Austritte (ihre Aufgaben und Rueckgaben zeigen auf die
        // Ausgaben), dann Ausgaben, dann Einstellungen.
        await tx.auditLog.deleteMany({ where: { offboardingId: { in: offIds } } });
        await tx.offboardingProcess.deleteMany({ where: { id: { in: offIds } } });
        anhaengsel.ausgaben = (await tx.ausgabe.deleteMany({ where: { onboardingId: { in: onIds } } })).count;
        await tx.auditLog.deleteMany({ where: { onboardingId: { in: onIds } } });
        await tx.onboardingProcess.deleteMany({ where: { id: { in: onIds } } });

        // 2. Kollisionen: Eine A-Nummer, die noch steht, gehoert einem Vorgang ohne Testadresse.
        const belegtOff = await tx.offboardingProcess.findMany({
          where: { displayId: { in: lagen.map((l) => austrittsNummer(l.nr)) } },
          select: { displayId: true },
        });
        const belegtOn = await tx.onboardingProcess.findMany({
          where: { displayId: { in: lagen.map((l) => einstellungsNummer(l.nr)) } },
          select: { displayId: true },
        });
        const belegt = [...belegtOff, ...belegtOn].map((b) => b.displayId);
        if (belegt.length > 0) {
          throw new Error(`Die Nummern ${belegt.join(", ")} gehören Vorgängen ohne Testadresse. Nichts geändert.`);
        }

        // 3. Anlegen.
        const angelegt = [];
        for (const lage of lagen) {
          const email = `${lage.vorname}.${lage.nachname}${TEST_DOMAIN}`.toLowerCase();
          const eingestellt = z.vor(lage.angelegtVor + 220);

          // Die Einstellung, aus der die Ausgaben stammen (abgeschlossen).
          const einstellung = await tx.onboardingProcess.create({
            data: {
              displayId: einstellungsNummer(lage.nr),
              sequentialNumber: 9100 + lage.nr,
              organizationId: mandant.id,
              email,
              firstName: lage.vorname,
              lastName: lage.nachname,
              tokenExpiresAt: new Date(eingestellt.getTime() + 30 * TAG_MS),
              questionnaireType: "STANDARD",
              invitedById: konto.id,
              invitedAt: eingestellt,
              createdAt: eingestellt,
              status: "COMPLETED",
              submittedAt: new Date(eingestellt.getTime() + 3 * TAG_MS),
              supervisorSubmittedAt: new Date(eingestellt.getTime() + 4 * TAG_MS),
            },
            select: { id: true, displayId: true },
          });
          const ausgaben = {};
          for (const a of ausgabenBauen(z)) {
            const zustand = lage.stuecke[a.schluessel] ?? "AUSGEGEBEN";
            const zurueck = zustand === "ZURUECK";
            ausgaben[a.schluessel] = {
              ...a,
              zustand,
              ...(await tx.ausgabe.create({
                data: {
                  onboardingId: einstellung.id,
                  organizationId: mandant.id,
                  departmentKey: a.departmentKey,
                  bezeichnung: a.bezeichnung,
                  kennungLabel: a.kennungLabel,
                  kennung: a.kennung,
                  rueckgabeKategorie: a.rueckgabeKategorie,
                  beiAustritt: a.beiAustritt,
                  quelle: "HR",
                  erfasstVonId: konto.id,
                  uebergebenAm: a.uebergebenAm,
                  zustand,
                  zustandAm: zurueck ? z.vor(lage.zurueckVor ?? 2) : a.uebergebenAm,
                  loeschenAb: zurueck ? z.tag(183) : null,
                },
                select: { id: true },
              })),
            };
          }

          // Der Austritt.
          const aufgaben = lage.punkte.map((p) => ({
            title: p.title,
            category: p.category,
            orderIndex: p.orderIndex,
            assigneeDepartment: p.assigneeDepartment,
            dueDate: p.dueDate,
            isCompleted: p.erledigt,
            completedAt: p.erledigt ? z.vor(4) : null,
            completedById: p.erledigt && p.assigneeDepartment === "HR" ? konto.id : null,
          }));
          const rueckgaben = [];
          if (lage.zugeordnet) {
            Object.values(ausgaben).forEach((a, i) => {
              const sperren = a.beiAustritt === "SPERREN";
              const erledigt = a.zustand === "ZURUECK";
              aufgaben.push({
                title: sperren ? `${a.bezeichnung} sperren` : `${a.bezeichnung} zurücknehmen`,
                category: AUSSTATTUNG_KATEGORIE,
                orderIndex: ORDER_BASIS + i,
                description: sperren ? BESCHREIBUNG_SPERREN : BESCHREIBUNG_RUECKGABE,
                assigneeDepartment: a.departmentKey,
                // Wie `ruecknahmeAufgabe` am Tag der Zuordnung (kurz nach dem
                // Anlegen): der spaetere von letztem Arbeitstag und diesem Tag.
                dueDate: z.tag(Math.max(lage.lwd, 1 - lage.angelegtVor)),
                herkunft: "AUSGABE",
                ausgabeId: a.id,
                isCompleted: erledigt,
                // Ueber den Link erledigt: `completedById` bleibt leer.
                completedAt: erledigt ? z.vor(lage.zurueckVor ?? 2) : null,
              });
              if (!sperren) {
                rueckgaben.push({
                  category: a.kategorie,
                  itemName: a.bezeichnung,
                  serialNumber: a.kennung,
                  ausgabeId: a.id,
                  zustand: erledigt ? "ZURUECK" : null,
                  isReturned: erledigt,
                  returnedAt: erledigt ? z.vor(lage.zurueckVor ?? 2) : null,
                });
              }
            });
          }
          const angelegtAm = z.vor(lage.angelegtVor);
          const austritt = await tx.offboardingProcess.create({
            data: {
              displayId: austrittsNummer(lage.nr),
              sequentialNumber: 9100 + lage.nr,
              organizationId: mandant.id,
              employeeEmail: email,
              employeeFirstName: lage.vorname,
              employeeLastName: lage.nachname,
              employeePrivateEmail: `${lage.vorname}.privat${TEST_DOMAIN}`.toLowerCase(),
              onboardingId: lage.zugeordnet ? einstellung.id : null,
              exitType: lage.exitType,
              noticeDate: z.tag(-lage.angelegtVor),
              lastWorkingDay: z.tag(lage.lwd),
              contractEndDate: z.tag(lage.lwd),
              status: lage.status,
              supervisorEmail: FUEHRUNGSKRAFT.email,
              supervisorName: FUEHRUNGSKRAFT.name,
              initiatedById: konto.id,
              initiatedAt: angelegtAm,
              createdAt: angelegtAm,
              completedAt: lage.abgeschlossenVor !== undefined ? z.vor(lage.abgeschlossenVor) : null,
              checklistItems: { create: aufgaben },
              ...(rueckgaben.length > 0 ? { returnItems: { create: rueckgaben } } : {}),
            },
            select: { id: true, displayId: true },
          });

          for (const l of lage.links) {
            const stelle = STELLEN[l.key];
            const gesendet = z.vor(l.gesendetVor);
            await tx.offboardingDepartmentLink.create({
              data: {
                offboardingId: austritt.id,
                departmentKey: l.key,
                departmentName: stelle.name,
                email: stelle.email,
                token: randomUUID(),
                expiresAt: z.nach(l.gueltigIn),
                sentAt: gesendet,
                lastSentAt: gesendet,
                lastSendStatus: "SENT",
                zugestelltAn: stelle.email,
                allTasksComplete: Boolean(l.fertig),
                completedAt: l.fertig ? z.vor(4) : null,
              },
            });
          }

          const links = {};
          if (lage.mitBefragung) {
            if (vorlagen.exit) {
              links.exitInterview = randomUUID();
              await tx.exitInterview.create({
                data: {
                  offboardingId: austritt.id,
                  token: links.exitInterview,
                  tokenExpiresAt: z.nach(30),
                  sendAfterDate: z.vor(1),
                  recipientEmail: `${lage.vorname}.privat${TEST_DOMAIN}`.toLowerCase(),
                  status: "INVITED",
                  sentAt: z.vor(1),
                  templateSnapshot: vorlagen.exit,
                },
              });
            }
            if (vorlagen.zeugnis) {
              links.zeugnis = randomUUID();
              const ersteKategorie = vorlagen.zeugnis.categories.find((k) => k.criteria.length > 0);
              await tx.zeugnisBewertung.create({
                data: {
                  offboardingId: austritt.id,
                  supervisorEmail: FUEHRUNGSKRAFT.email,
                  supervisorName: FUEHRUNGSKRAFT.name,
                  token: links.zeugnis,
                  tokenExpiresAt: z.nach(14),
                  status: "IN_PROGRESS",
                  sentAt: z.vor(2),
                  jobGroup: "LEHRKRAFT",
                  templateSnapshot: vorlagen.zeugnis,
                  ...(ersteKategorie
                    ? {
                        ratings: {
                          create: [
                            {
                              snapshotCategoryId: ersteKategorie.id,
                              snapshotCriterionId: ersteKategorie.criteria[0].id,
                              grade: 2,
                              comment: "Arbeitet sorgfältig und zuverlässig.",
                            },
                          ],
                        },
                      }
                    : {}),
                },
              });
            }
          }

          for (const [vorgang, feld, aktion, am] of [
            [einstellung, "onboardingId", "ONBOARDING_CREATED", eingestellt],
            [austritt, "offboardingId", "OFFBOARDING_CREATED", angelegtAm],
          ]) {
            await tx.auditLog.create({
              data: {
                [feld]: vorgang.id,
                userId: konto.id,
                processType: feld === "onboardingId" ? "ONBOARDING" : "OFFBOARDING",
                action: aktion,
                createdAt: am,
                details: { testdaten: true, lage: lage.nr },
              },
            });
          }

          angelegt.push({ lage, austritt, einstellung, links });
        }

        return { geloescht: offIds.length + onIds.length, anhaengsel, dateien, verzeichnisse, angelegt };
      },
      { timeout: 60_000 },
    );

    const bilanz = await dateienLoeschen(ergebnis.dateien, ergebnis.verzeichnisse);

    console.log("");
    console.log(`Testdaten Offboarding · Mandant ${mandant.mandantNumber} (${kuerzel}) · Datenbank ${host}`);
    const a = ergebnis.anhaengsel;
    console.log(
      `Entfernt: ${ergebnis.geloescht} Testvorgang/-vorgänge; dazu ${a.ausgaben} Ausgabe(n), ${a.dokumente} erzeugte(s) Dokument(e), ` +
        `${a.pakete} Paketnachweis(e), ${a.mails} individuelle E-Mail(s), ${a.protokoll} Eintrag/Einträge im Versandprotokoll; ` +
        `Dateien/Verzeichnisse: ${bilanz.geloescht} gelöscht, ${bilanz.fehlte} fehlte(n) schon.`,
    );
    for (const s of bilanz.stehen) console.log(`  Nicht gelöscht: ${s.art}, ${s.ordner}: ${s.grund}`);
    console.log("");
    for (const { lage, austritt, einstellung, links } of ergebnis.angelegt) {
      console.log(
        `${austritt.displayId}  Lage ${lage.nr} · ${lage.titel} (${lage.vorname} ${lage.nachname})  /vorgaenge/offboarding/${austritt.id}` +
          `  · Einstellung ${einstellung.displayId}`,
      );
      if (links.exitInterview) console.log(`  Exit-Interview: /exit-interview/${links.exitInterview}`);
      if (links.zeugnis) console.log(`  Zeugnis-Bewertung: /zeugnis-bewertung/${links.zeugnis}`);
    }
    if (!vorlagen.exit) console.log("Kein Exit-Interview angelegt: keine aktive Standardvorlage (Vorlagen → Exit-Interview).");
    if (!vorlagen.zeugnis) console.log("Keine Zeugnis-Bewertung angelegt: keine aktive Vorlage für Lehrkräfte (Vorlagen → Zeugnis-Bewertung).");
    console.log("");
  } finally {
    await prisma.$disconnect();
  }
})().catch((e) => {
  console.error("FEHLER:", e.message);
  process.exit(1);
});
