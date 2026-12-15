/**
 * Testdaten BEM: Einwilligung und Kontoeinrichtung (UX-Umbau U5d.3).
 *
 * Fuer die Abnahme von /bem/einwilligung/<token> und /konto-einrichten/<token>
 * braucht es je einen gueltigen, unbenutzten Link. Das Skript legt in einer
 * LOKALEN Datenbank an:
 *
 *   T01  BEM-Fall, Einladung versendet, Einwilligung DURCHFUEHRUNG offen —
 *        mit Auswahl der Ansprechperson und Wunsch nach Vertrauensperson.
 *   T02  BEM-Fall, Einladung versendet, Einwilligung DATENSCHUTZ offen —
 *        ohne Auswahl, ohne Vertrauensperson.
 *   Konto  Externe BEM-Beauftragte (Rolle BEM_BEAUFTRAGTER) mit Link zum
 *        Festlegen des Passworts (nur diese Rolle kann den Link einloesen).
 *
 * Dazu zwei Ansprechpersonen am Mandanten (die Auswahl in T01). Den Text der
 * Einwilligung loest die Seite aus der Vorlage auf (kein Schnappschuss).
 *
 * Erkennbar und wiederholbar:
 *   - Faelle `BEM-<Jahr>-<Kuerzel>-T<NN>` (laufende Nummer 9101 …), Personen
 *     erfunden, Adressen auf `@beispiel.invalid` — auch Ansprechpersonen und
 *     Konto. Die anderen Testdaten-Skripte fassen kein BEM an.
 *   - Geloescht wird nur, was Testadresse UND T-Nummer traegt, in EINER
 *     Transaktion mit dem Anlegen: Protokolleintraege des Falls (keine
 *     Kaskade), der Rest (Einwilligungen, Kommunikation, Fristen …) per
 *     Kaskade. Ansprechpersonen nur mit Testadresse.
 *   - Das Konto wird nicht geloescht, sondern zurueckgesetzt (neues
 *     Zufallspasswort, neuer Link) — an ihm haengen nach dem Einloesen
 *     Protokolleintraege.
 *   - Zweimal laufen = derselbe Bestand, mit neuen Links. Eine beantwortete
 *     Einwilligung laesst sich so wieder oeffnen.
 *   - Die Links (mit Token) stehen nur auf der Konsole; gespeichert ist nur
 *     ihr Hash, wie in den Routen.
 *
 * Aufruf (im Projektverzeichnis, Dev-Datenbank aus .env.local bzw. .env):
 *   node scripts/bem-testdaten.js                 Mandant 712, sonst der erste aktive
 *   node scripts/bem-testdaten.js --mandant 737   bestimmter Mandant (LOGA-Mandantennummer)
 *
 * Schutz: DATABASE_URL aus der Umgebung, sonst .env.local, sonst .env. Erlaubt
 * sind nur localhost und 127.0.0.1 — oder genau der Host in
 * TESTDATEN_HOST_ERLAUBT (Docker-Stapel: „db“). Alles andere bricht ab, bevor
 * eine Verbindung entsteht. Nie gegen den Server.
 *
 * Gut zu wissen: Zustimmen schickt die Mails des BEM (Folge-Einwilligungen,
 * Ansprechperson); ohne Mailserver scheitern sie in der Entwicklung wie bei
 * einem Ausfall, die Antwort gilt trotzdem als gespeichert.
 */
const { createHash, randomUUID } = require("crypto");
const fs = require("fs");
const path = require("path");

const TEST_DOMAIN = "@beispiel.invalid";
const TAG_MS = 86_400_000;
/** Vom Skript angelegt: `BEM-<Jahr>-<Kuerzel>-T<NN>`. */
const TEST_NUMMER = /^BEM-\d{4}-.+-T\d{2}$/;
const KONTO = { email: `bea.testbeauftragte${TEST_DOMAIN}`, vorname: "Bea", nachname: "Testbeauftragte" };
const ANSPRECHPERSONEN = [
  { name: "Frieda Testperson", email: `frieda.testperson${TEST_DOMAIN}`, funktion: "BEM-Beauftragte" },
  { name: "Otto Testmann", email: `otto.testmann${TEST_DOMAIN}`, funktion: null },
];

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

/** Jahr in deutscher Zeit (wie `vorgangsjahrInBerlin`). */
function jahrInBerlin(jetzt) {
  return Number(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric" }).format(jetzt));
}

const LAGEN = [
  { nr: 1, was: "Einwilligung Durchführung (mit Ansprechperson und Vertrauensperson)", vorname: "Lena", nachname: "Testbem", art: "DURCHFUEHRUNG" },
  { nr: 2, was: "Einwilligung Datenschutz", vorname: "Paul", nachname: "Testschutz", art: "DATENSCHUTZ" },
];

(async () => {
  const url = datenbankUrl();
  if (!url) throw new Error("Keine DATABASE_URL (Umgebung, .env.local oder .env).");
  const host = new URL(url).hostname;
  if (!hostErlaubt(host)) {
    throw new Error(`Host „${host}" ist nicht erlaubt — nur localhost/127.0.0.1 oder TESTDATEN_HOST_ERLAUBT.`);
  }
  process.env.DATABASE_URL = url;
  const { PrismaClient } = require("@prisma/client");
  const bcrypt = require("bcryptjs");
  const prisma = new PrismaClient();

  try {
    const mandantNummer = argument("--mandant");
    const mandant = mandantNummer
      ? await prisma.organization.findFirst({ where: { mandantNumber: mandantNummer, isActive: true } })
      : ((await prisma.organization.findFirst({ where: { mandantNumber: "712", isActive: true } })) ??
        (await prisma.organization.findFirst({ where: { isActive: true }, orderBy: { mandantNumber: "asc" } })));
    if (!mandant) throw new Error(mandantNummer ? `Kein aktiver Mandant ${mandantNummer}.` : "Kein aktiver Mandant.");

    const hr = await prisma.user.findFirst({
      where: { isActive: true, role: { in: ["SUPER_ADMIN", "HR_LEITUNG", "HR_SACHBEARBEITER"] } },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    if (!hr) throw new Error("Kein aktives HR-Konto — die Fälle brauchen eines (angelegt von).");

    // Das Konto darf nur eines der Testkonten sein: gibt es die Adresse mit
    // anderer Rolle, bleibt alles, wie es ist.
    const vorhanden = await prisma.user.findUnique({ where: { email: KONTO.email }, select: { role: true } });
    if (vorhanden && vorhanden.role !== "BEM_BEAUFTRAGTER") {
      throw new Error(`Das Konto ${KONTO.email} hat die Rolle ${vorhanden.role}. Nichts geändert.`);
    }

    const jetzt = new Date();
    const jahr = jahrInBerlin(jetzt);
    const kuerzel = mandant.shortName || mandant.mandantNumber;
    const nummer = (nr) => `BEM-${jahr}-${kuerzel}-T${String(nr).padStart(2, "0")}`;
    const gueltigBis = new Date(jetzt.getTime() + 14 * TAG_MS);
    const passwortHash = await bcrypt.hash(randomUUID(), 12);

    const ergebnis = await prisma.$transaction(async (tx) => {
      // 1. Eigenen Altbestand entfernen — nur Testadresse UND T-Nummer.
      const alte = (
        await tx.bemFall.findMany({
          where: { employeeEmail: { endsWith: TEST_DOMAIN } },
          select: { id: true, displayId: true },
        })
      ).filter((f) => TEST_NUMMER.test(f.displayId));
      const alteIds = alte.map((f) => f.id);
      // Protokolleintraege haengen ohne Kaskade am Fall.
      const protokoll = (await tx.auditLog.deleteMany({ where: { bemFallId: { in: alteIds } } })).count;
      await tx.bemFall.deleteMany({ where: { id: { in: alteIds } } });
      const ansprechAlt = (
        await tx.bemAnsprechpartner.deleteMany({
          where: { organizationId: mandant.id, email: { endsWith: TEST_DOMAIN } },
        })
      ).count;

      // 2. Kollisionen: Eine T-Nummer, die noch steht, gehoert einem Fall ohne Testadresse.
      const belegt = await tx.bemFall.findMany({
        where: { displayId: { in: LAGEN.map((l) => nummer(l.nr)) } },
        select: { displayId: true },
      });
      if (belegt.length > 0) {
        throw new Error(`Die Nummern ${belegt.map((b) => b.displayId).join(", ")} gehören Fällen ohne Testadresse. Nichts geändert.`);
      }

      // 3. Ansprechpersonen am Mandanten (Auswahl in T01).
      for (const [i, a] of ANSPRECHPERSONEN.entries()) {
        await tx.bemAnsprechpartner.create({
          data: { organizationId: mandant.id, name: a.name, email: a.email, funktion: a.funktion, orderIndex: 900 + i },
        });
      }

      // 4. Faelle mit je einer offenen Einwilligung.
      const angelegt = [];
      for (const lage of LAGEN) {
        const token = randomUUID();
        const fall = await tx.bemFall.create({
          data: {
            displayId: nummer(lage.nr),
            sequentialNumber: 9100 + lage.nr,
            organizationId: mandant.id,
            createdById: hr.id,
            employeeFirstName: lage.vorname,
            employeeLastName: lage.nachname,
            employeeEmail: `${lage.vorname}.${lage.nachname}${TEST_DOMAIN}`.toLowerCase(),
            employeePersonalNr: `T9${lage.nr}00`,
            status: "EINLADUNG_VERSENDET",
            einladungAm: new Date(jetzt.getTime() - TAG_MS),
            einwilligungen: {
              create: { art: lage.art, status: "OFFEN", token: hashToken(token), tokenExpiry: gueltigBis },
            },
          },
          select: { displayId: true },
        });
        angelegt.push({ ...lage, displayId: fall.displayId, link: `/bem/einwilligung/${token}` });
      }

      // 5. Konto der externen Beauftragten — anlegen oder zuruecksetzen.
      const kontoToken = randomUUID();
      const kontoDaten = {
        passwordHash: passwortHash,
        firstName: KONTO.vorname,
        lastName: KONTO.nachname,
        role: "BEM_BEAUFTRAGTER",
        isActive: true,
        isBemBeauftragte: true,
        passwortSetupTokenHash: hashToken(kontoToken),
        passwortSetupExpiresAt: gueltigBis,
      };
      await tx.user.upsert({
        where: { email: KONTO.email },
        create: { email: KONTO.email, ...kontoDaten },
        update: kontoDaten,
      });

      return { alteIds, protokoll, ansprechAlt, angelegt, kontoLink: `/konto-einrichten/${kontoToken}` };
    });

    console.log(
      `Mandant ${mandant.mandantNumber} (${mandant.name}) — ${ergebnis.alteIds.length} alte Testfälle entfernt (${ergebnis.protokoll} Protokolleinträge), ${ergebnis.ansprechAlt} alte Test-Ansprechpersonen ersetzt.`,
    );
    for (const a of ergebnis.angelegt) console.log(`  ${a.displayId}  ${a.was}\n    ${a.link}`);
    console.log(`  Konto ${KONTO.email}  Passwort festlegen\n    ${ergebnis.kontoLink}`);
    console.log(`Links gültig bis ${gueltigBis.toISOString().slice(0, 10)}.`);
  } finally {
    await prisma.$disconnect();
  }
})().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
