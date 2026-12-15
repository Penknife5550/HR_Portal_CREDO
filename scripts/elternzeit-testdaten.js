/**
 * Testdaten Elternzeit: die drei oeffentlichen Link-Seiten (UX-Umbau U5d.2).
 *
 * Fuer die Abnahme von /elternzeit-antrag/<token>, /elternzeit-antrag-endg/<token>
 * und /elternzeit-leiter/<token> braucht es je einen Vorgang mit gueltigem,
 * unbenutztem Link. Das Skript legt in einer LOKALEN Datenbank drei Lagen an:
 *
 *   T01  Vorlaeufiger Antrag verschickt (Beamtin, 2. Kind) — Link zum
 *        5-Schritt-Formular. Beamte muessen eine Feriensperrfrist begruenden;
 *        den Hinweis zeigt die Seite nur, wenn die Datenbank aktive
 *        Schulferien kennt (Tabelle `schulferien_nrw`, das Skript legt keine an).
 *   T02  Endgueltiger Antrag verschickt (Angestellter, Kind schon von HR
 *        eingetragen) — Link zum 3-Schritt-Formular mit Geburtsurkunde.
 *   T03  Vorlaeufiger Antrag eingegangen, Leitung angefragt — Link zur
 *        Stellungnahme mit zwei Abschnitten (einer mit Teilzeit, einer mit
 *        Uebertragung).
 *
 * Erkennbar und wiederholbar:
 *   - Nummern `EZ-<Jahr>-<Kuerzel>-T<NN>` (laufende Nummer 9101 …). Die
 *     anderen Testdaten-Skripte fassen keine Elternzeit an.
 *   - Jede Person ist erfunden: Nachname beginnt mit „Test“, Adresse auf
 *     `@beispiel.invalid`, auch die Leitung.
 *   - Geloescht wird nur, was Testadresse UND T-Nummer traegt, in EINER
 *     Transaktion mit dem Anlegen: Protokoll, Versandprotokoll und erzeugte
 *     Briefe (`GeneratedDocument` mit Modul ELTERNZEIT, alle ohne Kaskade),
 *     der Rest (Abschnitte, Dokumente, Checkliste, Notizen, Fristen) per
 *     Kaskade. Dateien erst NACH dem Commit und nur unter
 *     `uploads/elternzeit/<id>` (falls ueber die Seite eine Geburtsurkunde
 *     hochgeladen wurde) bzw. `uploads/brief-vorlagen-generiert` (falls HR
 *     im Portal einen Brief erzeugt hat).
 *   - Zweimal laufen = derselbe Bestand, mit neuen Links. Ein abgesendetes
 *     Formular laesst sich so wieder oeffnen.
 *   - Die Links (mit Token) stehen nur auf der Konsole; gespeichert ist nur
 *     ihr Hash, wie in den Routen.
 *
 * Aufruf (im Projektverzeichnis, Dev-Datenbank aus .env.local bzw. .env):
 *   node scripts/elternzeit-testdaten.js                 Mandant 712, sonst der erste aktive
 *   node scripts/elternzeit-testdaten.js --mandant 737   bestimmter Mandant (LOGA-Mandantennummer)
 *
 * Schutz: DATABASE_URL aus der Umgebung, sonst .env.local, sonst .env. Erlaubt
 * sind nur localhost und 127.0.0.1 — oder genau der Host in
 * TESTDATEN_HOST_ERLAUBT (Docker-Stapel: „db“). Alles andere bricht ab, bevor
 * eine Verbindung entsteht. Nie gegen den Server.
 *
 * Gut zu wissen: Absenden schickt die Mails des Moduls; ohne Mailserver
 * scheitern sie in der Entwicklung wie bei einem Ausfall, das Formular gilt
 * trotzdem als abgesendet.
 */
const { createHash, randomUUID } = require("crypto");
const fs = require("fs");
const path = require("path");

const TEST_DOMAIN = "@beispiel.invalid";
const LEITUNG = { email: "leitung.test@beispiel.invalid", name: "Lea Testleitung" };
const TAG_MS = 86_400_000;
/** Vom Skript angelegt: `EZ-<Jahr>-<Kuerzel>-T<NN>`. */
const TEST_NUMMER = /^EZ-\d{4}-.+-T\d{2}$/;
const UUID_FORM = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const WURZEL_ELTERNZEIT = path.join(process.cwd(), "uploads", "elternzeit");
const WURZEL_ERZEUGT = path.join(process.cwd(), "uploads", "brief-vorlagen-generiert");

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

/** Wie `hashToken` in src/lib/token-hash.ts. */
const hashToken = (token) => createHash("sha256").update(token, "utf8").digest("hex");

function liegtUnter(wurzel, ziel) {
  const rel = path.relative(wurzel, ziel);
  return rel !== "" && rel.split(path.sep)[0] !== ".." && !path.isAbsolute(rel);
}

/** Loescht `uploads/elternzeit/<id>` samt Inhalt — nur bei UUID-Form und nur unter der Wurzel. Wirft nie. */
async function verzeichnisLoeschen(id) {
  if (!UUID_FORM.test(id)) return "ausserhalb";
  try {
    const echteWurzel = await fs.promises.realpath(WURZEL_ELTERNZEIT);
    const echt = await fs.promises.realpath(path.join(WURZEL_ELTERNZEIT, id));
    if (!liegtUnter(echteWurzel, echt)) return "ausserhalb";
    await fs.promises.rm(echt, { recursive: true, force: true });
    return "geloescht";
  } catch (e) {
    return e && e.code === "ENOENT" ? "fehlte" : "fehler";
  }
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

/** Reines Datum: UTC-Mitternacht des Berliner Tags heute + n (wie die Routen „YYYY-MM-DD“ lesen). */
function tagAb(jetzt) {
  const teile = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(jetzt);
  const wert = (typ) => Number(teile.find((t) => t.type === typ).value);
  return {
    jahr: wert("year"),
    tag: (n) => new Date(Date.UTC(wert("year"), wert("month") - 1, wert("day") + n)),
  };
}

function lagenBauen(t) {
  return [
    {
      nr: 1,
      seite: "elternzeit-antrag",
      was: "Vorläufiger Antrag (5 Schritte)",
      vorname: "Hanna",
      nachname: "Testmutter",
      personalgruppe: "BEAMTER",
      geschlecht: "MUTTER",
      kvTyp: "PKV",
      kindNummer: 2,
      status: "ANTRAG_VORL_VERSANDT",
      token: "antragTokenVorl",
    },
    {
      nr: 2,
      seite: "elternzeit-antrag-endg",
      was: "Endgültiger Antrag (3 Schritte)",
      vorname: "Jonas",
      nachname: "Testvater",
      personalgruppe: "TARIF_TV_L",
      geschlecht: "VATER",
      kvTyp: "GKV_PFLICHT",
      kindNummer: 1,
      status: "ANTRAG_ENDG_VERSANDT",
      token: "antragTokenEndg",
      kind: { kindName: "Lina", kindGeburtsdatum: t.tag(-12), kindGeschlecht: "TOCHTER" },
      abschnitte: [{ von: t.tag(46), bis: t.tag(410) }],
    },
    {
      nr: 3,
      seite: "elternzeit-leiter",
      was: "Stellungnahme der Leitung",
      vorname: "Miriam",
      nachname: "Testantrag",
      personalgruppe: "TARIF_TV_L",
      geschlecht: "MUTTER",
      kvTyp: "GKV_FREIWILLIG",
      kindNummer: 1,
      status: "ANTRAG_VORL_EINGEREICHT",
      token: "leiterTokenEndg",
      leitung: true,
      abschnitte: [
        { von: t.tag(60), bis: t.tag(424), teilzeit: true, teilzeitStunden: 20 },
        { von: t.tag(900), bis: t.tag(1080), uebertragung3bis8: true },
      ],
    },
  ];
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
    if (!konto) throw new Error("Kein aktives HR-Konto — die Vorgänge brauchen eines (angelegt von).");

    const jetzt = new Date();
    const t = tagAb(jetzt);
    const kuerzel = mandant.shortName || mandant.mandantNumber;
    const nummer = (nr) => `EZ-${t.jahr}-${kuerzel}-T${String(nr).padStart(2, "0")}`;
    const lagen = lagenBauen(t);
    const gueltigBis = new Date(jetzt.getTime() + 30 * TAG_MS);

    const ergebnis = await prisma.$transaction(async (tx) => {
      // 1. Eigenen Altbestand entfernen — nur Testadresse UND T-Nummer.
      const alte = (
        await tx.elternzeitProzess.findMany({
          where: { employeeEmail: { endsWith: TEST_DOMAIN } },
          select: { id: true, displayId: true },
        })
      ).filter((v) => TEST_NUMMER.test(v.displayId));
      const alteIds = alte.map((v) => v.id);
      const protokoll = (await tx.emailLog.deleteMany({ where: { vorgangTyp: "ELTERNZEIT", vorgangId: { in: alteIds } } }))
        .count;
      await tx.auditLog.deleteMany({ where: { elternzeitId: { in: alteIds } } });
      // Erzeugte Briefe haengen nur ueber `refId` am Vorgang (keine Kaskade).
      const anVorgang = { modul: "ELTERNZEIT", refId: { in: alteIds } };
      const briefDateien = (
        await tx.generatedDocument.findMany({ where: anVorgang, select: { pfadDocx: true, pfadPdf: true } })
      ).flatMap((d) => [d.pfadDocx, d.pfadPdf].filter(Boolean));
      const briefe = (await tx.generatedDocument.deleteMany({ where: anVorgang })).count;
      await tx.elternzeitProzess.deleteMany({ where: { id: { in: alteIds } } });

      // 2. Kollisionen: Eine T-Nummer, die noch steht, gehoert einem Vorgang ohne Testadresse.
      const belegt = await tx.elternzeitProzess.findMany({
        where: { displayId: { in: lagen.map((l) => nummer(l.nr)) } },
        select: { displayId: true },
      });
      if (belegt.length > 0) {
        throw new Error(`Die Nummern ${belegt.map((b) => b.displayId).join(", ")} gehören Vorgängen ohne Testadresse. Nichts geändert.`);
      }

      // 3. Anlegen.
      const angelegt = [];
      for (const lage of lagen) {
        const token = randomUUID();
        const ablauf = lage.token === "antragTokenVorl" ? "antragTokenVorlExpiry" : lage.token === "antragTokenEndg" ? "antragTokenEndgExpiry" : "leiterTokenEndgExpiry";
        const ez = await tx.elternzeitProzess.create({
          data: {
            displayId: nummer(lage.nr),
            sequentialNumber: 9100 + lage.nr,
            organizationId: mandant.id,
            initiatedById: konto.id,
            employeeFirstName: lage.vorname,
            employeeLastName: lage.nachname,
            employeeEmail: `${lage.vorname}.${lage.nachname}${TEST_DOMAIN}`.toLowerCase(),
            employeePersonalNr: `T9${lage.nr}00`,
            personalgruppe: lage.personalgruppe,
            geschlecht: lage.geschlecht,
            kvTyp: lage.kvTyp,
            kindNummer: lage.kindNummer,
            status: lage.status,
            [lage.token]: hashToken(token),
            [ablauf]: gueltigBis,
            ...(lage.kind ?? {}),
            ...(lage.leitung
              ? {
                  antragVorlAm: new Date(jetzt.getTime() - 2 * TAG_MS),
                  einrichtungsleiterName: LEITUNG.name,
                  einrichtungsleiterEmail: LEITUNG.email,
                }
              : {}),
            abschnitte: lage.abschnitte
              ? {
                  create: lage.abschnitte.map((a, i) => ({
                    abschnittNr: i + 1,
                    von: a.von,
                    bis: a.bis,
                    uebertragung3bis8: a.uebertragung3bis8 ?? false,
                    teilzeit: a.teilzeit ?? false,
                    teilzeitStunden: a.teilzeitStunden ?? null,
                  })),
                }
              : undefined,
          },
          select: { id: true, displayId: true },
        });
        angelegt.push({ ...lage, displayId: ez.displayId, link: `/${lage.seite}/${token}` });
      }
      return { alteIds, protokoll, briefe, briefDateien, angelegt };
    });

    // 4. Dateien des Altbestands — erst nach dem Commit.
    const stehen = [];
    for (const id of ergebnis.alteIds) {
      const r = await verzeichnisLoeschen(id);
      if (r === "fehler" || r === "ausserhalb") stehen.push(path.join(WURZEL_ELTERNZEIT, id));
    }
    for (const pfad of ergebnis.briefDateien) {
      const r = await dateiLoeschenUnter(pfad, WURZEL_ERZEUGT);
      if (r === "fehler" || r === "ausserhalb") stehen.push(pfad);
    }

    const ferien = await prisma.schulferienNRW.count({ where: { aktiv: true, bis: { gte: jetzt } } });

    console.log(`Mandant ${mandant.mandantNumber} (${mandant.name}) — ${ergebnis.alteIds.length} alte Testvorgänge entfernt (${ergebnis.protokoll} Protokollzeilen, ${ergebnis.briefe} erzeugte Briefe).`);
    for (const a of ergebnis.angelegt) console.log(`  ${a.displayId}  ${a.was}\n    ${a.link}`);
    console.log(
      ferien > 0
        ? `Aktive Schulferien: ${ferien} — T01 zeigt die Feriensperrfrist, wenn ein Zeitraum in die Sperrzone fällt.`
        : "Keine aktiven Schulferien in der Datenbank — T01 zeigt keinen Feriensperrfrist-Hinweis.",
    );
    if (stehen.length > 0) console.log(`Nicht gelöscht (bitte von Hand prüfen): ${stehen.join(", ")}`);
  } finally {
    await prisma.$disconnect();
  }
})().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
