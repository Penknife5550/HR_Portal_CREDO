/**
 * Abnahme Onboarding im echten Browser — Feinplan Onboarding, Abschnitt 7,
 * Punkte 5 und 6 (Rollen, Tastatur). Nur lesend: Es oeffnet Dialoge und
 * schliesst sie wieder, schickt aber nichts ab.
 *
 *   A. Rollen an T07 (bereit zur Pruefung) und T02 (Modalitaeten-Link
 *      abgelaufen):
 *      - HR-Leitung: „Als geprüft markieren …" in „Jetzt dran", Menue, Reiter
 *        E-Mails.
 *      - Sachbearbeitung: an T07 KEIN Knopf, dafuer der Satz „Prüfen und
 *        Abschließen: Personalleitung" (F2); an T02 der Knopf
 *        „Neuen Modalitäten-Link senden …" (HR_EDIT_ROLES).
 *      - Einrichtungsleitung und Fuehrungskraft: mit Zugriff auf den Mandanten
 *        echt (was zeigt die Seite?), dann mit der Antwort der HR-Leitung
 *        simuliert (nur lesen: kein Knopf, kein Menue, kein Reiter E-Mails,
 *        `?tab=e-mails` faellt auf „Übersicht"), dann ohne Zugriff (fremder
 *        Mandant: „Vorgang konnte nicht geladen werden").
 *      Warum simuliert: wie in scripts/ux-abnahme-pilot.js — das
 *      Mandanten-Gate der Middleware laesst diese Rollen nur an `/api/auth`.
 *   B. Tastatur an T02 (Administration): Sprunglink → Pfad → Menue → Leiste →
 *      Knopf in „Jetzt dran" → Reiter; Pfeiltasten in den Reitern (Adresse
 *      `?tab=`), Pos1; Menue mit Enter, Pfeil bis „Vorgang als abgesagt
 *      markieren …", Enter oeffnet den Dialog mit Fokus auf „Abbrechen",
 *      Escape gibt den Fokus an „Weitere Aktionen"; Knopf in „Jetzt dran" mit
 *      Enter, Escape zurueck auf den Knopf.
 *   Am Ende IMMER: Rolle zurueck, Mandantenzuweisung zurueckgenommen; geprueft
 *   wird, dass kein schreibender Aufruf die Seite verliess und die Vorgaenge
 *   im Ausgangsstand stehen.
 *
 * DAS SKRIPT AENDERT DIE ENTWICKLUNGSDATENBANK nur an Rolle und
 * Mandantenzuweisung des Testkontos (beides wird zurueckgesetzt). Es weigert
 * sich, wenn Datenbank oder Portal nicht lokal liegen oder das Konto nicht auf
 * `@beispiel.invalid` endet.
 *
 * VORAUSSETZUNGEN wie scripts/ux-abnahme.js, dazu die Testvorgaenge aus
 * `node scripts/onboarding-testdaten.js` (Mandant 712 oder ONBOARDING_MANDANT).
 *
 * AUFRUF (Git Bash, im Projektverzeichnis; das Passwort nie ausgeben)
 *   PW=$(node scripts/dev-passwort-neu.js claude-test-admin@beispiel.invalid | grep -E '^ {4}[A-Za-z0-9]{20}$' | tr -d ' ')
 *   DEV_EMAIL=claude-test-admin@beispiel.invalid DEV_PASSWORT="$PW" node scripts/ux-abnahme-onboarding.js
 *
 * Ende mit Code 0, wenn alle Pruefungen stimmen, sonst 1. Die Ausgabe nennt
 * keine Namen der Testpersonen.
 */
const fs = require("fs");
const path = require("path");

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASIS = process.env.BASIS || "http://localhost:3000";
const EMAIL = process.env.DEV_EMAIL;
const PASSWORT = process.env.DEV_PASSWORT;
const PROJEKT = path.join(__dirname, "..");
const MANDANT = process.env.ONBOARDING_MANDANT || "712";
const TEST_NUMMER = /^\d{4}-.+-T(\d{2})$/;
const NUR_LEITUNG_SATZ = "Prüfen und Abschließen: Personalleitung";
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

function datenbankUrl() {
  for (const datei of [".env.local", ".env"]) {
    const p = path.join(PROJEKT, datei);
    if (!fs.existsSync(p)) continue;
    const zeile = fs.readFileSync(p, "utf8").split(/\r?\n/).find((z) => z.startsWith("DATABASE_URL="));
    if (zeile) return zeile.slice("DATABASE_URL=".length).replace(/^["']|["']$/g, "");
  }
  return null;
}

let fehler = 0;
let pruefungen = 0;
function pruefe(name, ist, soll) {
  pruefungen += 1;
  const gleich = JSON.stringify(ist) === JSON.stringify(soll);
  if (!gleich) fehler += 1;
  console.log(`${gleich ? "ok   " : "FEHLT"} ${name}${gleich ? "" : `\n        ist:  ${JSON.stringify(ist)}\n        soll: ${JSON.stringify(soll)}`}`);
}
const befunde = [];
const info = (text) => console.log(`      ${text}`);
const abschnitt = (titel) => console.log(`\n== ${titel}`);

(async () => {
  if (!EMAIL || !PASSWORT) throw new Error("DEV_EMAIL oder DEV_PASSWORT fehlt.");
  if (!EMAIL.endsWith("@beispiel.invalid")) throw new Error("Nur mit einem Testkonto auf @beispiel.invalid.");
  const url = datenbankUrl();
  if (!url || !["localhost", "127.0.0.1"].includes(new URL(url).hostname)) throw new Error("Datenbank nicht lokal.");
  if (!["localhost", "127.0.0.1"].includes(new URL(BASIS).hostname)) throw new Error("Portal nicht lokal.");
  process.env.DATABASE_URL = url;
  const { PrismaClient } = require("@prisma/client");
  const prisma = new PrismaClient();
  const puppeteer = require("puppeteer-core");

  const konto = await prisma.user.findUnique({ where: { email: EMAIL }, select: { id: true, role: true } });
  if (!konto) throw new Error("Testkonto nicht gefunden.");
  const rolleVorher = konto.role;
  const mandant = await prisma.organization.findFirst({ where: { mandantNumber: MANDANT }, select: { id: true } });
  if (!mandant) throw new Error(`Mandant ${MANDANT} nicht gefunden.`);
  const zuweisungVorher = Boolean(
    await prisma.userOrgAssignment.findFirst({ where: { userId: konto.id, organizationId: mandant.id } }),
  );
  let zuweisungAngelegt = false;

  const vorgaenge = {};
  for (const v of await prisma.onboardingProcess.findMany({
    where: { email: { endsWith: "@beispiel.invalid" }, organizationId: mandant.id },
    select: { id: true, displayId: true, status: true, updatedAt: true },
  })) {
    const t = TEST_NUMMER.exec(v.displayId ?? "");
    if (t) vorgaenge[`T${t[1]}`] = v;
  }
  for (const n of ["T02", "T07"]) {
    if (!vorgaenge[n]) throw new Error(`Testvorgang ${n} fehlt. Erst: node scripts/onboarding-testdaten.js`);
  }
  const stand = async () =>
    Object.fromEntries(
      await Promise.all(
        ["T02", "T07"].map(async (n) => {
          const v = await prisma.onboardingProcess.findUnique({ where: { id: vorgaenge[n].id }, select: { status: true, updatedAt: true } });
          return [n, `${v.status}@${v.updatedAt.toISOString()}`];
        }),
      ),
    );
  const standVorher = await stand();

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });

  async function kontextMitRolle(rolle) {
    await prisma.user.update({ where: { id: konto.id }, data: { role: rolle } });
    const kontext = await browser.createBrowserContext();
    const seite = await kontext.newPage();
    seite.setDefaultTimeout(30000);
    seite.setDefaultNavigationTimeout(90000);
    await seite.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    seite.konsole = [];
    seite.schreibend = [];
    seite.on("console", (m) => {
      if (m.type() === "error" && !/^Failed to load resource/.test(m.text())) seite.konsole.push(m.text().slice(0, 200));
    });
    seite.on("pageerror", (e) => seite.konsole.push(`Skriptfehler: ${String(e.message).slice(0, 200)}`));
    seite.on("request", (req) => {
      const u = new URL(req.url());
      if (req.method() !== "GET" && u.pathname.startsWith("/api/") && u.pathname !== "/api/auth") {
        seite.schreibend.push(`${req.method()} ${u.pathname}`);
      }
    });
    await seite.goto(BASIS + "/login", { waitUntil: "networkidle2" });
    for (let versuch = 1; ; versuch++) {
      const antwort = await seite.evaluate(
        async (e, p) => {
          const res = await fetch("/api/auth", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: e, password: p }) });
          return { status: res.status, warten: Number(res.headers.get("retry-after") || 0) };
        },
        EMAIL,
        PASSWORT,
      );
      if (antwort.status === 200) break;
      if (antwort.status !== 429 || versuch >= 6) throw new Error(`Anmeldung als ${rolle} fehlgeschlagen (${antwort.status}).`);
      const sekunden = Math.min(Math.max(antwort.warten, 10), 120);
      info(`(Anmeldung gebremst, warte ${sekunden} s)`);
      await warte(sekunden * 1000);
    }
    return { kontext, seite };
  }

  async function oeffnen(seite, id, suche = "") {
    await seite.goto(`${BASIS}/vorgaenge/onboarding/${id}${suche}`, { waitUntil: "networkidle2" });
    await seite.waitForFunction(
      () =>
        document.querySelector("[data-prozessleiste]") ||
        [...document.querySelectorAll("main section[data-ton] h2")].some((h) => h.textContent.includes("konnte nicht geladen")),
      { timeout: 60000 },
    );
    await warte(400);
  }

  const ansicht = (seite) =>
    seite.evaluate(() => {
      const text = (e) => e.textContent.replace(/\s+/g, " ").trim();
      const jetzt = document.querySelector("[data-jetzt-dran]");
      const ladefehler = [...document.querySelectorAll("main section[data-ton]")].find((s) =>
        (s.querySelector("h2")?.textContent ?? "").includes("konnte nicht geladen"),
      );
      return {
        leiste: Boolean(document.querySelector("[data-prozessleiste]")),
        knoepfe: jetzt ? [...jetzt.querySelectorAll("button, a")].map(text) : [],
        jetztText: jetzt ? text(jetzt) : "",
        menue: Boolean(document.querySelector('button[aria-label="Weitere Aktionen"]')),
        reiter: [...document.querySelectorAll('[role="tab"]')].map((t) => text(t).replace(/\d+$/, "")),
        gewaehlt: text(document.querySelector('[role="tab"][aria-selected="true"]') ?? document.createElement("i")).replace(/\d+$/, ""),
        ladefehler: ladefehler ? text(ladefehler.querySelector("h2")) : null,
      };
    });

  async function menueLesen(seite) {
    await seite.click('button[aria-label="Weitere Aktionen"]');
    await seite.waitForSelector('[role="menu"]', { visible: true });
    const punkte = await seite.$$eval('[role="menuitem"]', (e) => e.map((m) => m.textContent.replace(/\s+/g, " ").trim()));
    await seite.keyboard.press("Escape");
    await seite.waitForFunction(() => !document.querySelector('[role="menu"]'));
    return punkte;
  }

  const ALLE_REITER = ["Übersicht", "Fragebogen", "Modalitäten", "Dokumente", "Checkliste", "E-Mails"];

  try {
    // =========================================================
    abschnitt("A. Rollen — T07 (bereit zur Prüfung), T02 (Modalitäten-Link abgelaufen)");
    let antwortHr = null;
    for (const rolle of ["HR_LEITUNG", "HR_SACHBEARBEITER"]) {
      const { kontext, seite } = await kontextMitRolle(rolle);
      await oeffnen(seite, vorgaenge.T07.id);
      const t07 = await ansicht(seite);
      const menue07 = await menueLesen(seite);
      if (rolle === "HR_LEITUNG") {
        pruefe("HR_LEITUNG T07: Knopf „Als geprüft markieren …“, Menü, alle Reiter", { knoepfe: t07.knoepfe, menue: t07.menue, reiter: t07.reiter }, {
          knoepfe: ["Als geprüft markieren …"],
          menue: true,
          reiter: ALLE_REITER,
        });
        antwortHr = {
          T07: await seite.evaluate(async (id) => (await fetch(`/api/onboarding/${id}`)).json(), vorgaenge.T07.id),
          T02: await seite.evaluate(async (id) => (await fetch(`/api/onboarding/${id}`)).json(), vorgaenge.T02.id),
        };
      } else {
        pruefe("HR_SACHBEARBEITER T07: kein Knopf, Satz der Personalleitung, alle Reiter", {
          knoepfe: t07.knoepfe,
          satz: t07.jetztText.includes(NUR_LEITUNG_SATZ),
          reiter: t07.reiter,
        }, { knoepfe: [], satz: true, reiter: ALLE_REITER });
        pruefe("HR_SACHBEARBEITER T07: kein „Vorgang abschließen …“ im Menü", menue07.includes("Vorgang abschließen …"), false);
      }
      info(`${rolle} T07 Menü: ${menue07.join(" · ")}`);
      await oeffnen(seite, vorgaenge.T02.id);
      const t02 = await ansicht(seite);
      pruefe(`${rolle} T02: Knopf „Neuen Modalitäten-Link senden …“`, t02.knoepfe, ["Neuen Modalitäten-Link senden …"]);
      info(`${rolle} T02 Menü: ${(await menueLesen(seite)).join(" · ")}`);
      pruefe(`${rolle}: nichts geschrieben, keine Konsolenfehler`, { schreibend: seite.schreibend, konsole: seite.konsole }, { schreibend: [], konsole: [] });
      await kontext.close();
    }

    for (const rolle of ["EINRICHTUNGSLEITUNG", "VORGESETZTER"]) {
      if (!zuweisungVorher) {
        await prisma.userOrgAssignment.upsert({
          where: { userId_organizationId: { userId: konto.id, organizationId: mandant.id } },
          update: {},
          create: { userId: konto.id, organizationId: mandant.id },
        });
        zuweisungAngelegt = true;
      }
      const { kontext, seite } = await kontextMitRolle(rolle);

      await oeffnen(seite, vorgaenge.T07.id);
      const echt = await ansicht(seite);
      const api = await seite.evaluate(async (id) => (await fetch(`/api/onboarding/${id}`)).status, vorgaenge.T07.id);
      info(`${rolle} mit Zugriff: Leiste ${echt.leiste ? "da" : "fehlt"}, Ladefehler ${JSON.stringify(echt.ladefehler)}, GET ${api}`);
      pruefe(`${rolle} mit Zugriff: kein Knopf, kein Menü, kein Reiter E-Mails`, {
        knoepfe: echt.knoepfe,
        menue: echt.menue,
        eMails: echt.reiter.includes("E-Mails"),
      }, { knoepfe: [], menue: false, eMails: false });
      if (!echt.leiste) {
        befunde.push(`${rolle}: auch MIT Zugriff auf Mandant ${MANDANT} keine Daten — GET /api/onboarding/[id] antwortet ${api} (Mandanten-Gate, wie beim Vertragsende).`);
      }

      await seite.setRequestInterception(true);
      const umleiten = (req) => {
        if (req.isInterceptResolutionHandled()) return;
        const u = new URL(req.url());
        const treffer = req.method() === "GET" && ["T07", "T02"].find((n) => u.pathname === `/api/onboarding/${vorgaenge[n].id}`);
        if (treffer) void req.respond({ status: 200, contentType: "application/json", body: JSON.stringify(antwortHr[treffer]) });
        else void req.continue();
      };
      seite.on("request", umleiten);
      for (const n of ["T07", "T02"]) {
        await oeffnen(seite, vorgaenge[n].id);
        const sim = await ansicht(seite);
        pruefe(`${rolle} ${n} (simuliert): nur lesen — Leiste, kein Knopf, ohne E-Mails`, {
          leiste: sim.leiste,
          knoepfe: sim.knoepfe,
          reiter: sim.reiter,
        }, { leiste: true, knoepfe: [], reiter: ALLE_REITER.filter((r) => r !== "E-Mails") });
        // Im Menue nur, was nichts aendert: Kopieren (wie die alte Seite, solange
        // der Fragebogen-Link gilt) und der Export (`EXPORT_ROLES`, auch die
        // Einrichtungsleitung).
        const soll = [
          ...(n === "T02" ? ["Fragebogen-Link kopieren"] : []),
          ...(rolle === "EINRICHTUNGSLEITUNG" ? ["CSV für LOGA", "JSON exportieren"] : []),
        ];
        pruefe(`${rolle} ${n} (simuliert): Menü nur ${soll.length > 0 ? soll.join(", ") : "nicht da"}`, sim.menue ? await menueLesen(seite) : [], soll);
        if (n === "T07") pruefe(`${rolle} T07 (simuliert): Satz der Personalleitung`, sim.jetztText.includes(NUR_LEITUNG_SATZ), true);
      }
      await oeffnen(seite, vorgaenge.T07.id, "?tab=e-mails");
      pruefe(`${rolle} (simuliert): ?tab=e-mails fällt auf „Übersicht“`, (await ansicht(seite)).gewaehlt, "Übersicht");
      seite.off("request", umleiten);
      await seite.setRequestInterception(false);

      if (zuweisungAngelegt) {
        await prisma.userOrgAssignment.deleteMany({ where: { userId: konto.id, organizationId: mandant.id } });
        zuweisungAngelegt = false;
      }
      if (zuweisungVorher) {
        // Eine Zuweisung, die schon vor dem Lauf bestand, nimmt das Skript nicht weg.
        info(`${rolle} ohne Zugriff: übersprungen — das Testkonto war Mandant ${MANDANT} schon vor dem Lauf zugewiesen`);
      } else {
        await oeffnen(seite, vorgaenge.T07.id);
        pruefe(`${rolle} ohne Zugriff (fremder Mandant): „Vorgang konnte nicht geladen werden“`, (await ansicht(seite)).ladefehler, "Vorgang konnte nicht geladen werden");
      }
      pruefe(`${rolle}: nichts geschrieben, keine Konsolenfehler`, { schreibend: seite.schreibend, konsole: seite.konsole }, { schreibend: [], konsole: [] });
      await kontext.close();
    }

    // =========================================================
    abschnitt("B. Tastatur — T02, Administration");
    const { kontext, seite: s } = await kontextMitRolle("SUPER_ADMIN");
    await oeffnen(s, vorgaenge.T02.id);
    const fokusText = () =>
      s.evaluate(() => (document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent || "").replace(/\s+/g, " ").trim());
    await s.keyboard.press("Tab");
    pruefe("erster Tab-Halt: Sprunglink", await fokusText(), "Zum Inhalt springen");
    await s.keyboard.press("Enter");
    await warte(200);
    pruefe("Sprunglink führt zum Inhalt", await s.evaluate(() => ({ anker: location.hash, fokus: document.activeElement?.id })), { anker: "#inhalt", fokus: "inhalt" });
    const halte = [];
    for (let i = 0; i < 30; i++) {
      await s.keyboard.press("Tab");
      const f = await s.evaluate(() => {
        const e = document.activeElement;
        const text = (e?.getAttribute("aria-label") || e?.textContent || "").replace(/\s+/g, " ").trim();
        const bereich = e?.closest('nav[aria-label="Pfad"]')
          ? "pfad"
          : e?.closest("[data-jetzt-dran]")
            ? "jetzt-dran"
            : e?.closest("[data-prozessleiste]")
              ? "leiste"
              : e?.closest('[role="tablist"]')
                ? "reiter"
                : "sonst";
        return { bereich, text };
      });
      halte.push(f);
      if (f.bereich === "reiter") break;
    }
    info(`Tab-Folge: ${halte.map((h) => `${h.bereich}: ${h.text.slice(0, 40)}`).join(" → ")}`);
    const stelle = (p) => halte.findIndex(p);
    const iPfad = stelle((h) => h.bereich === "pfad");
    const iMenue = stelle((h) => h.text === "Weitere Aktionen");
    const iLeiste = stelle((h) => h.bereich === "leiste" || h.bereich === "jetzt-dran");
    const iJetzt = stelle((h) => h.bereich === "jetzt-dran" && h.text === "Neuen Modalitäten-Link senden …");
    const iReiter = stelle((h) => h.bereich === "reiter");
    pruefe(
      "Tab-Reihenfolge: Pfad → Menü → Leiste → Knopf in „Jetzt dran“ → Reiter",
      iPfad >= 0 && iPfad < iMenue && iMenue < iLeiste && iLeiste <= iJetzt && iJetzt < iReiter,
      true,
    );
    pruefe("Tab landet auf dem gewählten Reiter", halte[halte.length - 1], { bereich: "reiter", text: "Übersicht" });
    const reiterStand = () =>
      s.evaluate(() => ({
        gewaehlt: document.querySelector('[role="tab"][aria-selected="true"]')?.textContent.trim().replace(/\d+$/, ""),
        suche: location.search,
      }));
    await s.keyboard.press("ArrowRight");
    await warte(300);
    pruefe("Pfeil rechts: „Fragebogen“, ?tab=fragebogen", await reiterStand(), { gewaehlt: "Fragebogen", suche: "?tab=fragebogen" });
    await s.keyboard.press("ArrowRight");
    await warte(300);
    pruefe("Pfeil rechts: „Modalitäten“, ?tab=modalitaeten", await reiterStand(), { gewaehlt: "Modalitäten", suche: "?tab=modalitaeten" });
    await s.keyboard.press("Home");
    await warte(300);
    pruefe("Pos1: „Übersicht“, Adresse ohne ?tab", await reiterStand(), { gewaehlt: "Übersicht", suche: "" });

    await s.focus('button[aria-label="Weitere Aktionen"]');
    await s.keyboard.press("Enter");
    await s.waitForSelector('[role="menu"]', { visible: true });
    await warte(200);
    for (let i = 0; i < 8 && (await fokusText()) !== "Vorgang als abgesagt markieren …"; i++) await s.keyboard.press("ArrowDown");
    pruefe("Menü mit Enter, Pfeil erreicht „Vorgang als abgesagt markieren …“", await fokusText(), "Vorgang als abgesagt markieren …");
    await s.keyboard.press("Enter");
    await s.waitForSelector('[role="dialog"],[role="alertdialog"]', { visible: true });
    await warte(300);
    pruefe("Enter: Dialog offen, Fokus auf „Abbrechen“", await fokusText(), "Abbrechen");
    await s.keyboard.press("Escape");
    await s.waitForFunction(() => !document.querySelector('[role="dialog"],[role="alertdialog"]'));
    await warte(300);
    pruefe("Escape: Fokus zurück auf „Weitere Aktionen“", await fokusText(), "Weitere Aktionen");

    await s.evaluate(() =>
      [...document.querySelectorAll("[data-jetzt-dran] button")].find((b) => b.textContent.trim() === "Neuen Modalitäten-Link senden …")?.focus(),
    );
    await s.keyboard.press("Enter");
    await s.waitForSelector('[role="dialog"],[role="alertdialog"]', { visible: true });
    await warte(300);
    const imDialog = await fokusText();
    pruefe("Knopf in „Jetzt dran“ mit Enter: Dialog offen, Fokus auf „Abbrechen“ oder dem Adressfeld", ["Abbrechen", ""].includes(imDialog) || (await s.evaluate(() => document.activeElement?.tagName)) === "INPUT", true);
    await s.keyboard.press("Escape");
    await s.waitForFunction(() => !document.querySelector('[role="dialog"],[role="alertdialog"]'));
    await warte(300);
    pruefe("Escape: Fokus zurück auf „Neuen Modalitäten-Link senden …“", await fokusText(), "Neuen Modalitäten-Link senden …");
    pruefe("Tastatur: nichts geschrieben, keine Konsolenfehler", { schreibend: s.schreibend, konsole: s.konsole }, { schreibend: [], konsole: [] });
    await kontext.close();
  } finally {
    await browser.close().catch(() => undefined);
    await prisma.user.update({ where: { id: konto.id }, data: { role: rolleVorher } });
    if (zuweisungAngelegt) await prisma.userOrgAssignment.deleteMany({ where: { userId: konto.id, organizationId: mandant.id } });
    abschnitt("Aufräumen");
    pruefe("Rolle zurück", (await prisma.user.findUnique({ where: { id: konto.id }, select: { role: true } })).role, rolleVorher);
    pruefe(
      "Mandantenzuweisung wie vorher",
      Boolean(await prisma.userOrgAssignment.findFirst({ where: { userId: konto.id, organizationId: mandant.id } })),
      zuweisungVorher,
    );
    pruefe("T02 und T07 unverändert", await stand(), standVorher);
    await prisma.$disconnect();
  }

  if (befunde.length > 0) {
    console.log("\nBefunde:");
    for (const b of befunde) console.log(`  - ${b}`);
  }
  console.log(`\n${pruefungen - fehler} von ${pruefungen} Prüfungen in Ordnung.`);
  if (fehler > 0) process.exitCode = 1;
})().catch((e) => {
  console.error("FEHLER:", e.message);
  process.exit(1);
});
