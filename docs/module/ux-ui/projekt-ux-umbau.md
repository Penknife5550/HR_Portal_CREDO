# UX-Umbau „Klarer Weg“ – Projektstand

**Hier einsteigen.** Für die nächste Sitzung: zuerst Abschnitt 0 (Übergabe). Diese Datei ist das Logbuch des Projekts: Stand, Entscheidungen, Regeln,
Abweichungen vom Plan und ein Protokoll je Arbeitstag. Sie wird mit **jedem** Commit auf
`ux-umbau` fortgeschrieben.

Letzte Änderung: 19.10.2026 (`main` mit Self-Service S0 und Kachel-Fix gemergt, Abnahme grün – **0.0 zuerst lesen**; Protokoll Abschnitt 7)

## 0. Übergabe (Stand 19.10.2026)

### 0.0 Hier anfangen (02.12.2026)

**U5 begonnen (02.12.2026, Branch `ux-u5`):** Feinplan [u5-feinplan.md](u5-feinplan.md) mit
17 statt 12 öffentlichen Seiten, vier Stufen (F1–F4 entschieden). **U5a gebaut:** `FormularRahmen`,
`LinkZustand` (Laden, Fehler, Fertig) und Antwortadresse der Personalabteilung
(`src/components/oeffentlich/`), Fehlerkatalog `src/lib/oeffentliche-links.ts`; Lade-, Fehler- und
Fertigseiten aller Link-Seiten umgestellt (Verify-Seite ausgelassen, Feinplan Abschnitt 11),
Vertragsformular mit Bestätigungsdialog statt `confirm`. Prüfung und Build grün; noch nicht
gepusht, Browserprobe offen. Danach U5b (Fragebogen, Modalitäten, Statusseite, feldweises Speichern).

**Deployt am 02.12.2026:** U0, U1, Pilot Vertragsende (hinter dem Vorschau-Schalter) und Mailtext im
Versandprotokoll — PR #8 gemergt (`94aef59`, Code-Stand `7d595e5`), Protokoll im Kopf von
[`deploy-ux-umbau-2026-10.md`](../../historie/deploy-ux-umbau-2026-10.md). Das Personalbüro probiert
die neue Vertragsende-Ansicht bis **16.12.2026**; danach die Entscheidung „neue Ansicht wird Vorgabe,
Onboarding folgt“ (Feinplan Pilot, Abschnitt 8). Lauf „Wartung“ am selben Tag scharf eingeschaltet; offen die
Probe am Folgetag (6.1). Nächste Schritte: Übergabe UX-Umbau, Abschnitt „Stand 02.12.2026 — hier
weitermachen“. Der Absatz darunter ist der Stand vom 20.10.2026.

**Stand 20.10.2026:**

**Einstieg für die nächste Sitzung:**
[`docs/historie/uebergabe-ux-umbau-2026-10-20.md`](../../historie/uebergabe-ux-umbau-2026-10-20.md),
Abschnitt „Stand 20.10.2026 — hier weitermachen“ (nächste Schritte in Reihenfolge, feste Stände,
Generalprobe, was nur auf dem Windows-Rechner liegt). **Stand 20.10.2026:** `ux-umbau` auf `eab3054`
gepusht, Pull Request [#8](https://github.com/Penknife5550/HR_Portal_CREDO/pull/8) nach `main` als
Entwurf offen; gemergt erst nach Etappe 1 von S0. Der Absatz darunter ist der Stand vom 19.10.2026.

**Stand 19.10.2026:** `main` bis `5fc31bd` ist gemergt (`8f4f064`, mit Self-Service S0 und dem
Kachel-Fix `0e1d8de`); Prüfung, Build, Pilot-Abnahme (213) und Kopf-Abnahme (26) sind grün
(Protokoll Abschnitt 7, „19.10.2026“). **Ziel der Woche** (Projektverantwortlicher): fertig bis
zum Pull Request samt eigenem Ablaufplan für den Deploy. **Reihenfolge: erst Etappe 1 von S0,
dann dieser Deploy** — vorher nicht nach `main` mergen, sonst hält der S0-Ablaufplan in 3.2 an.
**Ablaufplan geschrieben und geprüft (19.10.2026):**
[`docs/historie/deploy-ux-umbau-2026-10.md`](../../historie/deploy-ux-umbau-2026-10.md) mit
Generalprobe beider Images und Prüfprotokoll
[`codereview-deploy-ux-umbau-2026-10.md`](../../historie/codereview-deploy-ux-umbau-2026-10.md)
(Generalprobe, zwei Prüfrunden mit 35 und 22 Befunden, alle umgesetzt); die Ankündigung [pilot-ankuendigung.md](pilot-ankuendigung.md) ist auf
den Stand gebracht. Der Plan ist noch nicht ausführbar: Er braucht die Werte aus dem Protokoll von
Etappe 1 (Platzhalter ‹E1: …›). **Nächste Schritte:** pushen und den Pull Request öffnen (nach
Freigabe, gemergt erst nach Etappe 1); nach Etappe 1 `main` in `ux-umbau` mergen, die Platzhalter
füllen und die festen Stände nachrechnen (Plan, Abschnitt 0, Punkt 1); vor dem Termin die
Entscheidungen in Abschnitt 0 des Plans (offen nur noch Punkte 2 und 5; 3, 7 und 8 am 19.10.2026 entschieden).
Gepusht und Pull Request geöffnet am 20.10.2026 (siehe oben).

### 0.0a Stand 15.10.2026

Die Abschnitte 0.1 bis 0.7 stammen vom 08./12.10.2026 und sind in Teilen überholt; was neuer
ist, steht hier.

**Erledigt seit der letzten Übergabe:**

- **Deploy von `main`** am 14.10.2026 (Protokoll und offene Betriebspunkte in
  [`docs/historie/deploy-main-2026-10.md`](../../historie/deploy-main-2026-10.md)); mit darin
  „Ausstattung & Zugänge“ Stufe 1+2. Die vier Etappen A–D der alten Übergabe sind damit durch.
- **Prototyp-Tag (V0)** gelaufen, Rückmeldung: „in allen Punkten wie im Plan“. Die
  Entscheidungen stehen in Abschnitt 4 („Am 15.10.2026“) — **am Code des Pilots ist nichts
  nachzuziehen.** E11 (Dialogtitel) und E13 (Textbausteine) betreffen spätere Pakete.
- **DSB** hat der Speicherung des Mailtexts im Versandprotokoll zugestimmt; die fünf Fragen der
  Mitteilung sind beantwortet. Der Nebenstrang geht mit dem Umbau live.
- **`main` in `ux-umbau` gemergt** (15.10.2026, vier Konflikte, alle „beides behalten“ —
  Protokoll Abschnitt 7). **Nach einem Merge von `main` immer `npm run db:generate`**, sonst
  meldet `tsc` die neuen Schema-Felder als Fehler.

- **Abnahme des Pilots (Tag 6)** gelaufen, **ohne Befund am Pilot** (Protokoll Abschnitt 7):
  256 Suiten / 8240 Tests, Build grün, 213 Browser-Prüfungen in Ordnung, 42 Bilder neu, die
  alte Ansicht nachweislich nur um die drei U1-Dinge geändert. Der Ankündigungstext steht als
  Entwurf in [pilot-ankuendigung.md](pilot-ankuendigung.md).
- **Durchsicht (Code-Review) der Merge-Naht** nachgeholt — sie fehlte in der Abnahme und wurde
  auf Nachfrage des Projektverantwortlichen nachgezogen (Protokoll Abschnitt 7). Sieben
  Blickwinkel, jeder Befund dreifach gegengeprüft: **18 Befunde, 2 bestätigt, 16 widerlegt;
  beide bestätigten bestanden schon auf `main`, der Merge und der Pilot kamen ohne Befund
  durch.** Beide behoben: `jest.config.ts` schließt `.claude/` aus (damit gilt **wieder
  `npm run pruefen`**, siehe 0.3) und der rote Wächter-Hinweis der Abteilungskarte hat jetzt
  lesbaren Kontrast. Dazu ein empfohlener Nachtrag im DSB-Papier.

- **Die letzten vier Entscheidungen des Plans (E2, E8, E12, E14) sind am 16.10.2026 gefallen**
  (Abschnitt 4, „Am 16.10.2026"; Protokoll Abschnitt 7). Damit wartet **keine Bauarbeit mehr auf
  eine Rückfrage**: U3, U6, U9, U10 und U2/U4 sind frei. Offen bleibt nur der zweite Teil von E8
  — eine Abfrage auf dem Server ([e8-pruefung-personalakten.md](e8-pruefung-personalakten.md)) —
  und der LOGA-Strang.

**Nächster Schritt: Deploy von U0 + U1 + Pilot + Mailtext.** Kein Schema-Delta für den Pilot,
**+1 Tabelle** für den Mailtext (`email_log_texte`); keine Umgebungsvariable, keine Vorlage
zurückzusetzen. Mit hinaus gehen **drei Zugriffs-Korrekturen von `main`** (Abschnitt 7,
„Drei Zugriffs-Korrekturen") — ohne Schema-Folgen und ohne sichtbare Änderung für das
Personalbüro, die Ankündigung muss sie nicht nennen. Vorher: Ankündigungstext durchsehen und Termin wählen (Zeitfenster und Regeln
wie in [`deploy-main-2026-10.md`](../../historie/deploy-main-2026-10.md): Dienstag bis Freitag
10–12 Uhr, nicht montags gegen 9 Uhr, nicht 07:00–08:45). Danach zwei Wochen Rückmeldung des
Personalbüros, dann die Entscheidung „neue Ansicht wird Vorgabe, Onboarding folgt“.

**Dem Projektverantwortlichen vorzulegen, wenn U2 ansteht** (nicht vor dem Deploy): Die
Höhenmessung zeigt, dass das Drittel-Ziel des Plans ohne den Kompaktmodus (P-F6, bewusst erst
mit Onboarding) **in keiner Lage** erreichbar ist — der Normalfall liegt bei 69 %, die
Prozessleiste allein nimmt 233 px. Bei drei Hinweisen (T04) liegen die Reiter unter dem
sichtbaren Bereich, und das Entfristungsrisiko steht dreifach. Zahlen im Protokoll, Abschnitt 7.

**Offene Punkte außerhalb des Umbaus:** Die Bestandsaufnahme vom 09.10.2026 (36 Punkte über alle
Stränge) steht im Gedächtnis der Sitzung, nicht im Repository. Die wichtigsten beim
Projektverantwortlichen: automatische Läufe auf dem Server einschalten (Probelauf-Pflicht, siehe
CLAUDE.md „Automatische Läufe“); laufende Sicherung von Datenbank und `uploads_data` mit der IT
klären; n8n aufräumen, aber den Vertragsende-Flow behalten; Minijob #1 (Minderjährige) und #3
(RV-Korrektur) entscheiden; Mandantentrennung vor dem ersten Zugang einer Einrichtungsleitung
(Weg C plus Schreibweg für `UserOrgAssignment`, den es noch nicht gibt).

**PR #3 (Offboarding-Routen) ist erledigt:** `1b4a9b1` kam über den Ausstattungs-Strang nach
`main` und ist seit dem 14.10.2026 live; der PR auf GitHub kann geschlossen werden.

**Git:** Uncommittet bleiben nur `docs/README.md` (LOGA-Abschnitt) und `docs/module/loga/` –
eigener Strang, nie in UX- oder `main`-Commits aufnehmen.

**Prüfen:** Es liegen SECHS fremde Arbeitskopien unter `.claude/worktrees/`
(`ausstattung-zugaenge`, `heuristic-chaplygin-b5558a`, `zealous-dirac-dffdc6`,
`bold-heisenberg-a615cf`, `competent-turing-c6caae`, `nervous-leavitt-c5af8e`) — **alle sechs
sind vollständig in `main`** (am 15.10.2026 mit `git merge-base --is-ancestor` geprüft) und
können nach `git worktree remove` weg, sobald ihre Sitzungen geschlossen sind. **Sie störten die
Prüfung — das ist seit dem 15.10.2026 behoben** (`jest.config.ts` schließt `.claude/` aus, siehe
0.3); `npm run pruefen` gilt wieder uneingeschränkt, auch solange die Kopien liegen.

**Aufräumen, wenn es wieder geht:** `git worktree prune` (Reste `.git/worktrees/hr-fix` und
`nervous-ritchie-2bbb51` ließen sich wegen „Permission denied“ nicht löschen – OneDrive);
die drei Arbeitskopien `bold-heisenberg-a615cf`, `competent-turing-c6caae`,
`nervous-leavitt-c5af8e` unter `.claude/worktrees/` sind vollständig in `main`. Prüfen
weiter nach 0.3 (dort steht, dass der Umweg seit 15.10.2026 entfaellt).

### 0.1 Wo wir stehen (08.10.2026)

- **U0** (Tokens, neun Bausteine, Musterseite) und **U1** (ein Kopf, neue Adressen) sind gebaut,
  abgenommen und gepusht. **Nichts vom Umbau ist deployt.**
- **Pilot Vertragsende:** Feinplan [pilot-feinplan.md](pilot-feinplan.md) am 02.10.2026
  freigegeben (Fragen F1–F9, Kurzform in Abschnitt 4 als P-F1 bis P-F9). Gebaut sind:
  - **Tag 1 – Regeln** (`src/lib/prozess/prozess-stand.ts`, `src/lib/prozess/vertragsende.ts`,
    `src/lib/contract-end-status.ts`): Datenmodell der Prozessleiste, Adapter Vertragsende
    (Schritte, „Jetzt dran“, Menü, Statuspille), Statuslisten aller HR-Routen an einer Stelle.
  - **Tag 2 – Bausteine** (`src/components/ui/prozessleiste.tsx`, `src/components/ui/reiter.tsx`)
    auf der Musterseite `/ui-muster` – die Prozessleiste dort in acht echten Lagen des
    Vertragsendes (Klick-Dummy für den Prototyp-Tag).
  - Sechs Durchsichten insgesamt, alle bestätigten Befunde behoben.
- **Gepusht bis 08.10.2026:** `origin/ux-umbau` bis einschließlich des Übergabe-Commits vom
  08.10.2026 abends (nach `a56e4a1`). Typen, Lint und alle Tests grün (202 Suiten, 5.370 Tests –
  geprüft ohne die fremden Arbeitskopien unter `.claude/`, siehe 0.3); technische Abnahme
  213/213. **Nichts davon ist deployt** – weder der Umbau noch der Stand von `main` seit
  30.09.2026 (siehe 0.2, Punkt 3a).
- **Tag 3, erster Teil (06.10.2026, vor V0 vorgezogen):** Bausteine **Hinweis** und
  **Textfeld** auf der Musterseite (`src/components/ui/hinweis.tsx`, `textfeld.tsx`). Sie hängen
  an keiner Frage des Prototyp-Tags.
- **Tag 3 Rest bis 5 (06./07.10.2026, VOR V0 gebaut – Entscheidung des
  Projektverantwortlichen, damit der Prototyp-Tag mit der echten Seite läuft):** neue
  Detailansicht Vertragsende (Kopf, Prozessleiste, Hinweise, vier Reiter, sieben Dialoge),
  Vorschau-Schalter (Cookie, Vorgabe alt), Testdaten-Skript, Baustein `Textverweis`. Siebte
  Durchsicht (vier Blickwinkel, jeder Befund gegengeprüft) und ein Codereview – alle
  bestätigten Befunde behoben. Protokoll in Abschnitt 7 („Pilot, Tag 3 Rest bis 5“).
- **Versandergebnis angeschlossen (07./08.10.2026):** Mit dem Merge von `main` (`2325435`)
  melden Anfrage und Erinnerung, ob die Mail hinausging. Die neue Ansicht zeigt das: Lage
  „Anfrage nicht zugestellt“, der Dialog bleibt bei einem Fehlschlag offen, „an den Webhook
  weitergegeben“ statt „gesendet“. Die Testumgebung (Dev und Docker) hat bewusst keinen
  Mailserver – Anfrage und Erinnerung scheitern dort immer; Leitfaden und technische Abnahme
  sind darauf umgestellt. Protokoll in Abschnitt 7 („Versandergebnis angeschlossen“).
- **Noch NICHT gemacht:** Feinplan Tag 6–7 (Abnahme mit Bildern je Lage, Rollen, Tastatur,
  ein Vorgang ganz durch beide Stränge, Ankündigungstext) – nach dem Prototyp-Tag.
- **Seit 06.10.2026 auch in Docker anzusehen** (lokal, `http://localhost:3100`), siehe 0.6.

### 0.2 Erste Schritte der neuen Sitzung (in dieser Reihenfolge)

Frühere Schritte (Merge von `main` am 05.10., `tageZwischen` am 06.10., Nebenaufgaben am
07.10.) sind erledigt und stehen im Protokoll (Abschnitt 7).

1. **Stand prüfen:** `git switch ux-umbau`, `git status`, `git log --oneline -4`,
   `git fetch` und `git rev-list --left-right --count origin/ux-umbau...HEAD` (erwartet `0 0`;
   HEAD = Übergabe-Commit vom 08.10.2026 abends, davor `a56e4a1`, `5dd1f16`, `2325435`).
   Uncommittet sind nur `docs/README.md` (LOGA-Abschnitt) und `docs/module/loga/` – eigener
   Strang, NICHT in UX-Commits aufnehmen.
2. **Docker-Stapel `hr-portal-lokal` nach einem Neustart des Rechners von Hand starten** – er
   startet nicht von selbst (`restart: "no"`): Docker Desktop → „Containers“ →
   `hr-portal-lokal` starten (oder
   `docker start hr-portal-lokal-db hr-portal-lokal-gotenberg hr-portal-lokal-app`), dann
   `curl -s -o /dev/null -w "%{http_code}" http://localhost:3100/api/health` → `200`. Er läuft
   seit 09.10.2026 mit dem Stand `8b7b994` (neu gebaut; das alte Abbild heißt
   `hr-portal-lokal-app:a56e4a1`); die Testvorgänge T01–T10 sind vom 09.10.2026 – ihre Fristen
   rechnen vom Tag des Einspielens, also am Termintag neu einspielen (Leitfaden, Abschnitt 2,
   Schritt 3). Scheitert ein Neubau an `next/font` (Google Fonts kurz nicht erreichbar), den
   Bau einfach wiederholen. Compose- und Env-Datei sowie die Anmeldedaten (`anmeldung.txt`)
   liegen bewusst NICHT im Repository (Geheimnisse); wo, steht im Gedächtnis der Sitzung.
   Gehen sie verloren: nach 0.6 neu aufsetzen.
3. **Offen – Antwort des Projektverantwortlichen steht aus.** Am 08.10.2026 vorgeschlagen
   (Reihenfolge: a, dann b; c bei Gelegenheit):
   **Stand 09.10.2026:** a) ist entschieden („Fehler beheben, dann Anleitung“). Auf `main`
   liegen vier Fehlerbehebungen (`7c09755`, `e25e071`, `75d8277`, `a2e2e64`) und die Anleitung
   **`docs/historie/deploy-main-2026-10.md`** (`9089b69`); `ux-umbau` hat `main` gemergt
   (`96cbf6a`). **Offen:** Freigabe zum Push von `main` und `ux-umbau`, danach führt der
   Projektverantwortliche die Anleitung auf dem Server aus (Protokoll an Claude). Der Text
   unten ist der Vorschlag vom 08.10.
   a) **Server-Update mit dem Stand von `main` (empfohlen, zuerst):** Schritt-für-Schritt-
      Anleitung schreiben, nach dem Muster von `docs/historie/deploy-paket4-stufe1.md` und
      `docs/historie/deploy-onboarding-pakete-2026-09.md`; ausführen tut der
      Projektverantwortliche auf dem Server (`/vol/container/HR_Portal_CREDO`). Zuletzt
      deployt: `f6d3daf` (30.09.2026). Seitdem auf `origin/main` (12 Commits ohne Merges):
      `6e0e2ce` Vertragsende: Versandergebnis beachten, keine neue Anfrage nach der Antwort;
      `b7c8532` Betriebsstätte aus der Auswahl des Formulars; `232579e`/`099680d`
      `tageZwischen` ohne Schleife; `6982015`/`3f6d3b0` Link-Schlüssel der Führungskraft nicht
      mehr in den Antworten (**Sicherheit – der wichtigste Grund für das Update**);
      `226338d`/`2fbc4e4`/`b6e1c8a` Checklisten: Reihenfolge der Punkte; `bfb0665` Sperrklinke
      (nur Test); `da5c743` Paket 3 „Individuelle E-Mail“; `1c0967b` Handbuch.
      **Schema:** +2 Tabellen (`individuelle_mails`, `individuelle_mail_anhaenge`, rein additiv);
      die Sicherung vor dem Abgleich macht der Entrypoint (der Ordner `backups` muss uid 1001
      gehören, sonst bricht der Start ab – siehe CLAUDE.md; bei den Deploys im September lief
      es). **Betriebsdateien** (Dockerfile, Compose, Entrypoint,
      `.env`-Vorlage) unverändert. **Mailvorlagen:** neu nur `individuelle-mail` (Gruppe
      „Allgemein“) – beim Schreiben prüfen, ob sie ohne Zeile in der Datenbank greift oder
      angelegt werden muss (wie die Vorlagen bei Paket 4); die neuen Meldungen von `6e0e2ce`
      stehen in den Routen, nicht in Vorlagen. **Nach dem Deploy:** Freigabeliste
      (`allowedRecipientDomains`) pflegen und den Lauf „Aufbewahrung erzeugter Dokumente“
      einschalten (sonst löscht Paket 3 nie). Befehle für den Server mit höchstens einem `*` je
      Zeile (gingen beim Kopieren verloren). `ux-umbau` wird dabei NICHT deployt.
   b) **Prototyp-Tag (V0):** Termin setzt der Projektverantwortliche mit dem Personalbüro.
      Vorher eine Probe: Leitfaden Abschnitt 2, Schritte 1–4, und die sieben Aufgaben einmal
      selbst (etwa 20 Minuten). Danach Bogen und Antworten in die nächste Sitzung geben →
      Texte nachziehen (Leitfaden Abschnitt 7) → Tag 6–7 (0.5) → Deploy von U0, U1 und Pilot mit
      Ankündigung.
   c) **Zwei offene Entscheidungen:** Sollen Einrichtungsleitung und Führungskraft
      Vertragsende-Vorgänge lesen dürfen (heute sperrt sie das Mandanten-Gate aus, alte wie
      neue Ansicht)? Soll die Seite nach einer gescheiterten ERSTEN Anfrage einen eigenen
      Hinweis zeigen (heute nur die Meldung im Dialog, danach wieder „Anfrage offen“)?
4. **Arbeitskopien unter `.claude/worktrees/`:** `bold-heisenberg-a615cf` (`3f6d3b0`),
   `competent-turing-c6caae` (`b7c8532`), `nervous-leavitt-c5af8e` (`4da68f1`) – ihre
   Nebenaufgaben sind alle in `main` und hier gemergt. Dazu der Ordner
   `nervous-ritchie-2bbb51` (schon aus `git worktree list` entfernt, ließ sich nicht löschen).
   Wenn deren Sitzungen geschlossen sind: `git worktree remove <pfad>` bzw. Ordner löschen.
   Sie störten die Prüfung; seit 15.10.2026 behoben — siehe 0.3.

### 0.3 Prüfen — ~~Umweg~~ erledigt, `npm run pruefen` gilt wieder

**Seit dem 15.10.2026 gibt es den Umweg nicht mehr.** Die Durchsicht (Abschnitt 7) hat die
Sache als Befund bestätigt, und sie ist behoben: `jest.config.ts` trägt jetzt

```
testPathIgnorePatterns: ["/node_modules/", "/\\.claude/"],
```

Damit ist **`npm run pruefen` wieder DIE Prüfung vor jedem Push**, so wie CLAUDE.md es verlangt.
Kein temporäres `tsconfig.pruefen.tmp.json`, kein `--testPathIgnorePatterns` von Hand mehr.

Warum es nötig war: `testMatch` greift ohne `roots` über das ganze Projekt, und jede offene
Sitzung legt unter `.claude/worktrees/` eine vollständige Kopie des Repos ab — am 15.10.2026
1331 fremde Suiten gegen 256 eigene. Schlimmer als die dreifache Laufzeit war, dass
`moduleNameMapper` auf das AKTUELLE `src/` zeigt: Die alten Tests laufen gegen den neuen Code
und müssen scheitern. Der Lauf war damit immer rot, und ein echter Rückschritt in `src/` wäre
darin untergegangen. `tsc` und `next lint` waren nie betroffen (beide überspringen Ordner, die
mit einem Punkt beginnen — nachgeprüft: `tsc --listFilesOnly | grep -c .claude` = 0), deshalb
genügt die eine Zeile in `jest.config.ts`.

### 0.4 Der Prototyp-Tag (V0) – erledigt am 15.10.2026

**Überholt, als Beleg stehen gelassen.** Der Tag ist gelaufen („in allen Punkten wie im Plan“),
die Antworten auf die Fragen unten stehen in Abschnitt 4, „Am 15.10.2026“. Vorbereitet waren die Musterseite
`/ui-muster` (nur `SUPER_ADMIN`) und – seit 07.10.2026 – die **echte neue Seite** im lokalen
Docker-Stapel (0.6): Schalter „Neue Ansicht ausprobieren“ auf einer Vertragsende-Seite,
Testvorgänge in jeder Lage über `scripts/vertragsende-testdaten.js` (VE-…-T01 bis T10).
**Leitfaden für den Termin: [prototyp-tag-leitfaden.md](prototyp-tag-leitfaden.md)** (Ablauf,
sieben Aufgaben alt/neu, 21 Fragen, Beobachtungsbogen, Bilder als Ersatz). Dazu
zu klären, was beim Bau auffiel: Bei drei Hinweisen (z. B. T04) stehen die Reiter bei
1366×768 unter dem sichtbaren Bereich; das Entfristungsrisiko steht dann dreimal (Pille,
„Jetzt dran“, Hinweis). Am Prototyp-Tag zu klären:

| Frage | Woher |
|---|---|
| Texte von „Jetzt dran“ je Status, Statuspillen („Wartet auf Führungskraft“ …) | Feinplan 3.3 und 3.5 – alles dort nur angenommen |
| Was am Handy von den Schritten sichtbar sein soll (heute nur Punkte und „Schritt 4 von 5 · Vertrag“) | Feinplan 11, offen 1 |
| Ob ein klickbarer Schritt ein sichtbares Zeichen braucht | Feinplan 11, offen 2 |
| „sonst: Offboarding“ nach dem Abschluss weiter zeigen? | Feinplan 11, offen 3 |
| E9 Dichte der Listen, E11 Anzeigenamen der Module, E13 Textbausteine | Plan, Abschnitt 6 |

Ergebnisse in Abschnitt 4 (Entscheidungen) und im Feinplan festhalten, Texte im Adapter
(`src/lib/prozess/vertragsende.ts`), in den Hinweisen und in `dialoge.tsx` nachziehen, danach
Tag 6–7.

### 0.5 Danach: Tag 6 bis 7 (Feinplan, Abschnitt 6 und 7)

Tag 3 bis 5 sind gebaut (siehe 0.1). Offen: die Abnahme nach Feinplan Abschnitt 7 (Bilder je
Lage in drei Breiten, Höhe von Kopf/Leiste/Reiter bei 1366×768, ein Vorgang durch beide
Stränge mit Vergleich des Audit-Protokolls, Rollen, Tastatur, Vergleich der alten Ansicht
bildgleich bis auf die Schalterzeile), `npm run build`, Ankündigungstext, Deploy mit U0 + U1.
Ursprünglicher Plan zur Erinnerung:

Tag 3 ~~Bausteine **Hinweis** und **Textfeld** (Feinplan 3.1)~~ (erledigt 06.10.2026), neue Ansicht lesend (Kopf, Leiste,
Hinweise, Reiter Übersicht); Tag 4 Handlungen und Dialoge, Reiter Vertragsdaten/Dokumente/
E-Mails, `?tab=`; Tag 5 Vorschau-Schalter (Cookie `ansicht-vertragsende=neu`, P-F1), Testdaten,
Seitentest; Tag 6–7 Abnahme, Durchsicht, Dokumentation. Dateien der neuen Ansicht neben
`src/app/(portal)/vorgaenge/vertragsende/[id]/page.tsx` (Feinplan 3.7); die alte Ansicht bleibt
unverändert, bis der Schalter entfällt. Entschieden und einzubauen: „Vorgang stornieren …“ im
Menü (P-F2), „Abschließen …“ auch nach „keine Übernahme“ mit Verweis zum Offboarding (P-F3),
Hinweis bei überschrittenem Vertragsende (P-F4, im Adapter schon drin), Rückmeldung per
`mailto:personalbuchhaltung@fes-minden.de` (P-F5).

### 0.6 Werkzeuge und Fallen

- **Anmelden im Browser für Abnahmen:** Testkonto `claude-test-admin@beispiel.invalid`
  (`SUPER_ADMIN`, nur Dev-DB auf Port 5433). Passwort NIE ausgeben: in einer Zeile mit
  `node scripts/dev-passwort-neu.js claude-test-admin@beispiel.invalid` erzeugen, per `grep`
  in eine Shell-Variable, direkt an `DEV_EMAIL=… DEV_PASSWORT="$PW" node scripts/ux-abnahme.js
  muster` übergeben. Dev-Server über die Startkonfiguration `credo-hr-dev`.
- **Abnahme-Skripte:** `scripts/ux-abnahme.js` (`muster` – drei Breiten nach `screenshots/`,
  `seiten`, `vergleich`), `scripts/ux-abnahme-u1.js` (Rollen, An-/Abmelden, Tastatur).
  `puppeteer-core` ist installiert; `forced-colors` lässt sich damit NICHT nachstellen.
- **Radix Tabs** wählt bei `mousedown`, nicht bei `click` – Tests spielen die ganze Folge einer
  Maustaste (`klick()` in `ui-reiter.test.tsx`).
- **Farbtabellen:** Tokens nur über `src/__tests__/hilfen/farb-tokens.ts`; jede neue Tabelle
  `…_FARBEN` braucht eine Rechnung (Wächter in `ui-kontrast.test.ts`) UND einen Test, dass das
  Markup sie benutzt.
- **Lokal in Docker ansehen** (06.10.2026): eigener Stapel `hr-portal-lokal` (Container
  `hr-portal-lokal-app`, `-db`, `-gotenberg`), Adresse `http://localhost:3100`, Datenbank als
  KOPIE der Dev-Datenbank (`pg_dump` aus `credo-hr-db-dev`, Konten und Testvorgänge wie dort),
  Uploads hineinkopiert. Gebaut aus `git archive HEAD` – also nur Committetes, keine fremden
  Arbeitskopien unter `.claude/`. `ZEITPLANER_AKTIV=false`; eigenes `JWT_SECRET` (das der
  Dev-`.env` enthält „dev_secret“, daran bricht der Entrypoint ab), `ENCRYPTION_KEY` aus der
  Dev-`.env` (sonst ließen sich die kopierten Daten nicht entschlüsseln), `BEM_ENCRYPTION_KEY`
  neu (BEM-Freitexte der Kopie sind deshalb nicht lesbar). Mails: Die kopierte
  SMTP-Einstellung ist leer und inaktiv (`smtp_config.isActive = false`, geprüft am
  07.10.2026, in Dev UND Docker) – Handlungen, die Mails schicken, enden als FAILED („SMTP
  ist nicht konfiguriert …“) im Versandprotokoll; es geht nichts hinaus. Seit dem Merge vom
  07.10.2026 melden Anfrage und Erinnerung das auch auf der Seite (502, „konnte nicht
  versendet werden“); die erste Anfrage setzt den Vorgang dabei auf „Angelegt“ zurück. So
  gewollt (Leitfaden: „kein Mailserver“). Wer dort einen Mailserver einträgt, ändert das – und
  `scripts/ux-abnahme-pilot.js` bricht dann ab.
  Compose-Datei und Env-Datei lagen im Scratchpad der Sitzung vom 06.10.2026, nicht im Repo.
  In Git Bash vor `docker exec … /app/…` `MSYS_NO_PATHCONV=1` setzen (sonst wird der Pfad zu
  `C:/Program Files/Git/app/…`).
- **Testdaten Vertragsende:** `node scripts/vertragsende-testdaten.js [--mandant <Nr>]` gegen die
  Dev-DB (Port 5433). Für den Docker-Stapel steht der Aufruf im Kopf des Skripts (Datei in den
  Container kopieren, `TESTDATEN_HOST_ERLAUBT=db`). Es löscht nur T-Vorgänge mit
  `@beispiel.invalid` (Fassung vom 07.10.2026; die erste Fassung löschte alle
  `@beispiel.invalid`-Vorgänge – siehe Protokoll).
- **Arbeitsabläufe mit Agenten** (Ultracode): danach IMMER `git status`, `git log`,
  `git rev-list … origin/ux-umbau...HEAD` prüfen – Agenten dürfen nicht committen oder pushen.
- Lange Python-Heredocs mit Backticks scheitern in der Bash: Skript in den Scratchpad schreiben.

### 0.7 Offen beim Projektverantwortlichen

Antwort auf den Vorschlag vom 08.10.2026 (0.2, Punkt 3): Server-Update von `main` (Anleitung
schreibe ich, ausführen auf dem Server), Termin Prototyp-Tag, die zwei Entscheidungen aus 0.2,
Punkt 3c. Danach: Deploy von U0 + U1 + Pilot (nach Prototyp-Tag und Tag 6–7, mit Ankündigung
an das Personalbüro). Erledigt: Freigabe der Nebenaufgaben (in `main` seit 07.10.2026),
`perf/tagezwischen-direkte-rechnung` (in `main` seit 06.10.2026), Testumgebung ohne
Mailserver („so machen wie im Plan“, 08.10.2026).

## 1. Worum es geht

Das Portal bekommt eine gemeinsame Sprache der Oberfläche: eine Prozessleiste für alle Module,
gruppierte Listen statt Kartenwände, eigene Dialoge statt Browser-Rückfragen, eine
Interaktionsfarbe. Die Fachlogik bleibt unangetastet.

| Dokument | Wofür |
|---|---|
| [ux-ui-plan-2026-09.html](ux-ui-plan-2026-09.html) | Der Plan (Fassung 3): Bewertung, Zielbild mit Mockups, Pakete, Entscheidungen, Leitplanken |
| [u0-feinplan.md](u0-feinplan.md) | Feinplan U0 (gebaut und abgenommen) |
| [u1-feinplan.md](u1-feinplan.md) | Feinplan U1 (gebaut und abgenommen) |
| [pilot-feinplan.md](pilot-feinplan.md) | Feinplan Pilot Vertragsende (freigegeben 02.10.2026) |
| [prototyp-tag-leitfaden.md](prototyp-tag-leitfaden.md) | Leitfaden für den Prototyp-Tag (V0) mit dem Personalbüro |
| [screenshots/pilot/](screenshots/pilot/) | Die zehn Testlagen der neuen Vertragsende-Ansicht in drei Breiten, dazu T04 alt (`scripts/ux-abnahme.js vertragsende`) |
| [screenshots/onboarding/](screenshots/onboarding/) | Die elf Testlagen der neuen Onboarding-Seite in drei Breiten (`scripts/ux-abnahme.js onboarding`, Testdaten `scripts/onboarding-testdaten.js`) |
| `projekt-ux-umbau.md` (diese Datei) | Stand, Protokoll, Abweichungen |
| `CLAUDE.md`, Abschnitt „Oberfläche (UX-Umbau)“ | Die Regeln, die beim Programmieren gelten |
| [screenshots/](screenshots/) | Vorher-Bilder (erzeugt von `scripts/ux-screenshots.js`) und die Musterseite in drei Breiten (`ui-muster-*.png`, erzeugt von `scripts/ux-abnahme.js`) |

## 2. Stand auf einen Blick

| Paket | Inhalt | Stand |
|---|---|---|
| Schritt 0 | Entscheidungen vor U0, Plan committen | **erledigt** 01.10.2026; offen: Paket 3 deployen |
| V0 | Prototyp-Tag mit dem Personalbüro, Testdaten, Screenshot-Skript | **erledigt** 15.10.2026: „in allen Punkten wie im Plan“ – E9, E11, E13 entschieden, am Code des Pilots nichts nachzuziehen (Abschnitt 4) |
| **U0** | Tokens und Basis-Bausteine | **deployt 02.12.2026**; **gebaut und abgenommen** (02.10.2026): alle neun Bausteine, Musterseite, Build grün, Screenshots in drei Breiten, fünf bestehende Seiten bildgleich mit `main`. Gepusht am 02.10.2026. Offen: Tastaturprobe von Hand durch den Projektverantwortlichen, Deploy (Empfehlung: zusammen mit U1) |
| U1 | Rahmen: ein Kopf für alle Seiten, neue Adressen | **deployt 02.12.2026**; **gebaut und abgenommen** (02.10.2026): neue Adressen mit Weiterleitung, ein Kopf im Layout. Gepusht am 02.10.2026. Offen: Deploy zusammen mit U0, Ankündigung an das Personalbüro |
| Pilot | U2 + U4 für Vertragsende, Vorschau-Schalter | **deployt 02.12.2026** (Vorgabe bleibt die alte Ansicht; Rückmeldung bis 16.12.2026); **Feinplan freigegeben** (02.10.2026, [pilot-feinplan.md](pilot-feinplan.md)); **Tag 1 (Regeln) und Tag 2 (Prozessleiste, Reiter, Musterseite) gebaut, durchgesehen und gepusht** (05.10.2026); **Tag 3, erster Teil (Bausteine Hinweis und Textfeld) gebaut** (06.10.2026, vor V0 vorgezogen); **Tag 3 Rest bis 5 gebaut, durchgesehen und gepusht** (07.10.2026: Seite, Dialoge, Schalter, Testdaten – vor V0 auf Wunsch des Projektverantwortlichen); **Prototyp-Tag vorbereitet** (07.10.2026); **Versandergebnis angeschlossen, Codereview behoben** (08.10.2026, Testumgebung bleibt ohne Mailserver); **V0 gelaufen, nichts nachzuziehen** (15.10.2026); **Tag 6 (Abnahme) ohne Befund am Pilot, Ankündigungstext entworfen** (15.10.2026) → **deploybar**; offen: Deploy U0 + U1 + Pilot + Mailtext |
| danach | Reihenfolge laut Plan, Abschnitt 5 | offen |

## 3. Arbeitsweise

- **Branch:** `ux-umbau` (von `main`). Alles zum Umbau landet dort, je Arbeitstag mindestens ein
  Commit. `main` bleibt deploybar; Dinge, die nichts mit dem Umbau zu tun haben, gehen direkt
  nach `main`, danach wird `ux-umbau` mit `git merge main` nachgezogen. Kein Rebase mehr: Er
  ändert die Commit-Kennungen, und dieses Logbuch verweist auf sie (am 01.10.2026 zweimal
  passiert, Abschnitt 8 nennt die gültigen).
- **Nichts wird ohne Auftrag gepusht.** Das Repository ist öffentlich.
- **Vor jedem Push `npm run pruefen`** (Typen, Lint, Tests). Es gibt weder CI noch Git-Hooks,
  und der Docker-Build führt keine Tests aus – Sperrklinke und Kontrasttest greifen nur, wenn
  jemand sie laufen lässt.
- **Je Paket ein Feinplan** in diesem Ordner, vor dem ersten Code: Umfang, Nicht-Umfang,
  Dateien, Tests, betroffene Mail- und Word-Vorlagen, Schema-Delta, Abnahme, Deploy.
- **Je Commit:** Protokoll in Abschnitt 7 ergänzen, Stand in Abschnitt 2 nachziehen,
  Abweichungen vom Plan in Abschnitt 5 eintragen. Regeln, die beim Programmieren gelten,
  gehören zusätzlich in `CLAUDE.md`.
- **Abnahme je Paket:** `npm run test`, `npm run lint`, `npm run build`; Screenshots in 1440,
  1366×768 und 390 px; Tastaturprobe.
- **Kein Modul außer dem Pilot** wird umgestellt, bevor das Personalbüro zwei Wochen mit dem
  Pilot gearbeitet hat (Leitplanke aus dem Plan).

## 4. Entscheidungen

Vollständig mit Begründung und verworfener Alternative im Plan, Abschnitt 6. Hier die Kurzform.

### Vor U0 (alle am 01.10.2026)

| # | Thema | Entschieden |
|---|---|---|
| E1 | Farbregel | CI-Farben nur für CREDO-Linie und Einrichtungen; Zustände aus einer funktionalen Palette; eine Interaktionsfarbe CI-Grau. CI-Freigabe erteilt. |
| E3 | Navigation | Obere Leiste bleibt, höchstens sechs Punkte: Start · Aufgaben · Vorgänge · Personen · BEM · Verwaltung. Module eine Ebene darunter. Seitenliste im Plan, Abschnitt 4 A. |
| E4 | Adressen | Nur der Pfad ändert sich: `/vorgaenge/<modul>/<uuid>`, BEM `/bem/<uuid>`. Die UUID bleibt. `/dashboard/…` leitet dauerhaft weiter (Middleware). |
| E5 | Dunkler Modus | Nein. Portal fest hell (`color-scheme: only light`), Tokens vorbereitet. |
| E6 | Anrede | „du“ nur hinter der Anmeldung (`src/app/(portal)/`), überall sonst „Sie“ – Link-Seiten, Anmeldeseite, **alle** E-Mails, PDFs, Briefe. Es entscheidet der Ort des Textes. Portal-Texte möglichst ohne Anrede. |
| E7 | Schrift | Montserrat für alles; ITC Avant Garde aus dem Token gestrichen. Abweichung vom CI bestätigt; Maßgabe: überall gleiches Aussehen. |
| E10 | Pilotmodul | Vertragsende. Onboarding folgt direkt danach. |

### Zum Feinplan U0 (01.10.2026)

| # | Thema | Entschieden |
|---|---|---|
| F1 | Dialog | Neu auf Radix; die vier Regeln aus `unterlagen/dialog-rahmen.tsx` werden übernommen. Bestehende Dialoge ziehen erst mit U4/U10 um. |
| F2 | `jest-axe` | Ja, als Entwicklungsabhängigkeit. |
| F3 | Musterseite | `/ui-muster`, auch in Produktion, nur `SUPER_ADMIN`, ohne Navigationseintrag. |
| F4 | Zuschnitt U0 | Aufgaben-Badge → Paket 6, Suchfeld → U1, Datumsfeld → erstes Formular, das es braucht. |

### Zum Feinplan U1 (02.10.2026)

| # | Thema | Entschieden |
|---|---|---|
| U1-F1 | Zuschnitt | U1 ändert nur Kopf und Adressen. Seitenkopf-Baustein und einheitliche Breite je Modul mit dessen Paket (Vertragsende im Pilot, übrige U4, Verwaltung U6); Suche nach dem Pilot. |
| U1-F2 | Modulnamen in der Adresse | `onboarding`, `offboarding`, `vertragsende`, `verbeamtung`, `elternzeit`, `mutterschutz` – dauerhaft. Die Anzeigenamen (E11) bleiben offen. |
| U1-F3 | „Formulare“ bei der Sachbearbeitung | Punkt ausblenden – der Kopf zeigt nur, was die Rolle öffnen kann. Keine Berechtigung ändert sich. |
| U1-F4 | Dateien der Module | bleiben unter `dashboard/` liegen, ziehen mit U4 um. |

### Zum Feinplan Pilot Vertragsende (02.10.2026)

| # | Thema | Entschieden |
|---|---|---|
| P-F1 | Vorschau-Schalter | Cookie im Browser, kein Schema-Delta; Vorgabe alte Ansicht. |
| P-F2 | Stornieren | „Vorgang stornieren …“ als kritischer Menüpunkt, nur `HR_EDIT_ROLES`, mit Rückfrage. |
| P-F3 | Abschließen nach „keine Übernahme“ | Ja. Die Rückfrage beim Anlegen sagt, dass ein neuer Offboarding-Vorgang gestartet wird; Verweis zum Offboarding auch im Abschluss-Dialog. Kein „keine Übernahme“ ohne Offboarding. |
| P-F4 | Überschrittenes Vertragsende | kritische Zeile in „Jetzt dran“; Ampel-Funktion unverändert. |
| P-F5 | Rückmeldungen | `mailto:` an `personalbuchhaltung@fes-minden.de`. |
| P-F6 | Klebende Leiste, Kompaktmodus | erst mit Onboarding; im Pilot nur messen (1366×768). |
| P-F7 | `VALID_TRANSITIONS` | in eine reine Datei verschieben, Route und Test lesen dieselbe Tabelle. |
| P-F8 | Statustexte der Pille | sagen, wer dran ist; Liste zeigt bis U3 die alten Texte. Endgültig nach V0. |
| P-F9 | Reihenfolge mit V0 | Tag 1–2 vorher, die Seite danach. |

### Am 06./07.10.2026

| # | Thema | Entschieden |
|---|---|---|
| P-F9b | Seite vor dem Prototyp-Tag | Ja (Projektverantwortlicher, 06.10.2026, nachdem er die Bausteine in Docker gesehen hatte): Tag 3 Rest bis 5 jetzt bauen, hinter dem Schalter; der Prototyp-Tag läuft dann mit der echten Seite in Docker statt mit der Musterseite. Abnahme (Tag 6–7) erst danach. |
| – | Gelöschte Testvorgänge | Zurückholen (07.10.2026, „alles beheben“): die sieben Testvorgänge VE-2026-GYM-001 bis -007 aus der Docker-Kopie wieder in die Dev-Datenbank. |

### Am 15.10.2026 (Prototyp-Tag und DSB)

Der Prototyp-Tag mit dem Personalbüro lief, Rückmeldung des Projektverantwortlichen: „in allen
Punkten wie im Plan“. Damit sind die bis dahin nur angenommenen Festlegungen bestätigt — am Code
des Pilots ist **nichts** nachzuziehen (anders als in 0.4 vorgesehen).

| # | Thema | Entschieden |
|---|---|---|
| – | Texte „Jetzt dran“, Statuspillen | Wie im Feinplan 3.3 und 3.5 gebaut; bleiben unverändert. |
| – | Schritte am Handy (Feinplan 11, offen 1) | Wie gebaut: Punkte in einer Zeile, darunter die Kurzform („Schritt 4 von 5 · Vertrag“). |
| – | Zeichen für einen klickbaren Schritt (offen 2) | Wie gebaut: kein zusätzliches Zeichen. |
| – | „sonst: Offboarding“ nach dem Abschluss (offen 3) | Wie gebaut: bleibt sichtbar. |
| E9 | Dichte der Listen | Wie im Plan: Vorgangsnummer bleibt als schmaler Chip, E-Mail nur im Detail; **kein** Dichte-Schalter „kompakt“, bis HR ihn verlangt. |
| E11 | Modulnamen | Wie im Plan: Onboarding und Offboarding behalten; Dialogtitel angleichen („Neues Onboarding“, „Neues Offboarding“) — gehört zu U3/U4, nicht zum Pilot. |
| E13 | Textbausteine der individuellen E-Mail | Wie im Plan: drei bis fünf, gepflegt vom Personalbüro, ohne Baustein bleibt das Blatt frei; Anlässe wie im Plan genannt (Vertrag zurück, Rückfrage zu Unterlagen, Terminbestätigung) — gehört zum Umbau von Paket 3, nicht zum Pilot. |
| – | Mailtext im Versandprotokoll | DSB hat zugestimmt (15.10.2026). Die fünf Fragen der Mitteilung sind damit beantwortet; geht mit dem Umbau live. |

### Am 16.10.2026 (E2, E8, E12, E14 — die letzten offenen Entscheidungen des Plans)

Vor der Entscheidung wurden die Tatsachen im Code ermittelt (24 Agenten: je Entscheidung ein
Ermittler, danach jede entscheidungsrelevante Aussage einzeln gegengeprüft — 16 von 20 Aussagen
wurden dabei richtiggestellt, meist verfeinert). Der Plan ist von 09/2026, und an mehreren
Stellen stimmten seine Annahmen nicht mehr. **Alle vier Entscheidungen fielen auf die
Empfehlung**, bei E2 mit einer Einschränkung und bei E12 gegen den Plan.

| # | Thema | Entschieden | Was die Tatsachen beigetragen haben |
|---|---|---|---|
| **E2** | Startseite | **Eigene Seite „Start“ — aber ohne die Vorbelegung „Meine Mandanten“.** Reihenfolge nach Kosten: zuerst die Fristen, dann Paket 6, dann der Rest. Vorher zu beheben: der fehlende Mandantenfilter in `/api/dashboard/stats`. | Die wichtigste Korrektur: **Paket 6 wird in BEIDEN Varianten gebraucht** (am 24.09.2026 beauftragt) — E2 entscheidet nur über die Seite, nicht über die 8–8,5 Tage. Die drei Gruppen sind sehr unterschiedlich weit: „Fristen“ ist fast fertig (die Regeln für Vertragsende-Ampel, Elternzeit-Fristen und Mutterschutz-Beginn liegen vollständig vor, es fehlt nur die Abfrage darüber), „nächster Schritt bei HR“ ist halb da (Elternzeit und Mutterschutz haben `getNaechsterSchritt` mit `hrAktion` schon, Onboarding/Offboarding/Verbeamtung kennen kein „bei wem“), „Aufgaben“ fehlt ganz. **Zwei Kosten, die der Plan nicht nennt:** Mutterschutz- und Elternzeit-Aufgaben haben gar kein Fälligkeitsfeld (Schemaänderung), und `ProzessStand` ist Pilot-Zuschnitt — „parallel“, „blockiert“, „Schleife“ und Zeitachse fehlen, also genau das, was Onboarding, Verbeamtung und Elternzeit/Mutterschutz brauchen. **„Meine Mandanten“ ist heute wirkungslos:** `UserOrgAssignment` wird nirgends geschrieben, und alle drei vergebbaren HR-Rollen sind `GLOBAL_ROLES`. |
| **E8** | Personenseite | **Erst auf dem Server zählen, dann entscheiden.** Anleitung und Lesebefehl: [e8-pruefung-personalakten.md](e8-pruefung-personalakten.md) (gibt nur Zahlen aus, gegen Dev getestet). | Die Auflage des Plans („vorher prüfen, ob `Employee` in Produktion gefüllt ist“) ist von hier nicht erfüllbar. In Dev: 0 Personalakten, 0 Anstellungen, kein Vorgang verknüpft. Eine Oberfläche gab es nie — nur `/api/employees`, das keine Seite aufruft; einen LOGA-Import gibt es im Code nicht. Die Zuordnungsregel trägt besser als befürchtet: Personalnummer in **6 von 7** Modulen, und wo sie fehlt (nur Onboarding) greift Stufe 2 über `PersonalData.birthDate` (Pflichtfeld im Fragebogen) — die Stufen ergänzen sich. Zwei Dinge gelten unabhängig vom Ergebnis: `Employee.personalNumber` ist je Person eindeutig, LOGA vergibt je **Anstellung** (gehört an `Employment`, Paket L2 — U8 und L2 zusammen), und `Employee` trägt fertige Beziehungen zu **BEM**, Mutterschutz und Elternzeit; BEM kennt keinen Rollen-Bypass, eine Personenseite darf darüber nichts verraten. |
| **E12** | Reiter „E-Mails“ | **Gegen den Plan: bleibt eigenständig und wird nur neu gezeichnet.** Kein Reiter „Verlauf“. | Drei belegte Gründe. (1) **Die Quellen leben nicht gleich lang:** Das Mailprotokoll wird nach 90 Tagen gelöscht (`email-log-aufbewahrung.ts`), Audit-Zeilen löscht der Produktivcode **nie** (36 von 121 Dev-Zeilen sind älter als 90 Tage). Ein gemeinsamer Zeitstrahl wäre im älteren Teil halb blind — genau bei den langlaufenden Vorgängen, für die man ihn baut. Der neue Knopf „E-Mail ansehen“ wirkt ebenfalls nur 90 Tage (Cascade). (2) **Die Rechte gehen auseinander:** Mails nur `HR_EDIT_ROLES`, Audit-Zeilen an alle `PORTAL_ROLES`. (3) **Die Audit-Einträge sind nicht lesbar gemacht:** Im Vertragsende haben 9 von 10 vorkommenden Aktionsarten keinen deutschen Text. Kosten des Gegenvorschlags: im Kern eine Datei (`mail-protokoll.tsx`, 171 Zeilen). |
| **E14** | Sprache der automatischen Läufe | **Umbenennen wie im Plan:** „Nur anzeigen“ statt „Probelauf“, „Wirklich ausführen“ statt „scharf“. | Betroffen sind **19 sichtbare Stellen in 4 Code-Dateien** (Reiter 11, `dienst.ts` 2, `ausfuehren.ts` 1, `default-email-templates.ts` 5) **plus 8 im Handbuch** inkl. Glossar (die erste Schätzung „29 in 5 Dateien“ war in sich widersprüchlich). Die Alternative ist nicht billiger: „scharf“ kommt im Handbuch **gar nicht** vor, der Erklärtext müsste also ohnehin erst entstehen. Beim Umsetzen zwingend beachten: die zwei Datenbankspalten `probelauf` (`schema.prisma:1270`, `:1295`) **nicht** mitumbenennen (`db push --accept-data-loss` rollte das als „alte löschen, neue anlegen“ aus), und die **Berichtsmail ist mitbetroffen (Betreff inbegriffen)** — auf dem Server braucht die Vorlage `automatischer-lauf-bericht` danach einmal „Text auf Standard zurücksetzen“, sonst bleibt der alte Wortlaut stehen. Kein Test prüft diese Texte, eine halb fertige Umbenennung fällt also durch kein Netz. |

**Nebenbefund, nicht Teil des Umbaus:** Der Reiter „Protokoll“ im Verbeamtungsvorgang liefert und
zeigt die Audit-Einträge **ungefiltert an alle Portal-Rollen** — auch Einrichtungsleitung und
Führungskraft (`src/app/api/civil-service/[id]/route.ts:75`, `:103-106`; Anzeige
`civil-service-detail-content.tsx:468`, `:548`). Gehört geprüft und gehört nach `main`, nicht in
den Umbau.

### Noch offen

| # | Thema | Gebraucht vor |
|---|---|---|
| E8 (Teil 2) | Ja/Nein zur Personenseite — **wartet nur noch auf die Zahlen vom Server** ([e8-pruefung-personalakten.md](e8-pruefung-personalakten.md)) | U8 |
| LOGA (E17, E19, E20, E22) | eigener Strang, siehe `docs/module/loga/` | L0 |

Damit sind **alle Entscheidungen des UX-Plans getroffen**, bis auf den zweiten Teil von E8 (eine
Abfrage auf dem Server) und den LOGA-Strang. U3, U6, U9, U10 und U2/U4 sind frei.

## 5. Abweichungen vom Plan

Jede Stelle, an der die Umsetzung bewusst anders ist als der Plan, mit Grund.

| Wo | Plan | Umsetzung | Grund |
|---|---|---|---|
| Zustandsfarben | `ok #2e7d32`, `wait #b45309`, `info #1d6fa5` | `ok #27702b`, `wait #a34a08`, `info #1a6494` | Auf ihrem `-soft`-Grund erreichten die Planwerte nur 4,0–4,6:1 (nötig 4,5:1, auch auf dem Seitengrund). Die abgedunkelten Werte liegen bei 4,7–5,4:1. `critical` blieb unverändert (5,1:1). |
| Nebentext `ink-2` | `#6b6b67` | `#666662` | In der neutralen Pille (auf `neutral-soft`) nur 4,3:1 auf dem Seitengrund; jetzt 4,6:1. |
| Heller Ton `ink-3` | in den Mockups auch für Beschriftungen | nur für Gesperrtes, Trennzeichen, Zierde | 2,8:1 auf Weiß – kein Textton. Beschriftungen und Platzhalter in Eingabefeldern nehmen `ink-2`. |
| Umfang U0 | Aufgaben-Badge, Suchfeld, Datumsfeld, Datumsfunktion, `toLocaleDateString` ablösen | siehe F4; die Datumsfunktion gibt es schon (`formatDatumDE`), das Ablösen kommt je Modul mit U4 | Bausteine ohne Aufrufer vermeiden; das Ablösen ändert sichtbar das Verhalten (Zeitzone des Geräts bzw. des Containers → deutsche Zeit) und muss je Modul geprüft werden. |
| Emojis | U0: „Emojis aus Navigation und BEM-Bannern entfernen“ | Navigation → U1, BEM-Banner → U4 (BEM) | Beides gehört zu Dateien, die diese Pakete ohnehin umbauen; U0 fasst keine bestehende Seite an. |
| U0 zusätzlich | – | Kontrasttest, Musterseite, `cn()` mit eigenen Größen-Tokens | siehe Feinplan, Abschnitt 5 und 3.3 |
| Sperrklinke | – (nicht im Plan) | Test auf `main`, je Datei, ohne Kommentare | Fachpakete entstehen auf `main`; nur dort verhindert sie neue Altmuster. |
| Sperrklinke bei der Teilung (Onboarding, Tag 0, 04.12.2026) | neue Dateien mit Stand 0 | die elf Dateien aus `detail-content.tsx` tragen deren Altbestand als Stand, Summe je Muster unverändert | Eine Datei lässt sich nicht teilen, ohne ihren Bestand mitzunehmen; die Stände sinken mit den Umbautagen 3–9. |
| Zahlen der Altmuster | 28 `confirm()`, 47 `toLocaleDateString`, 27 Überlagerungen, 146 Inline-SVG | 30 / 72 / 29 / 150 (gemessen 01.10.2026, ohne Kommentare, alle `.ts`/`.tsx`) | Der Plan zählte nur `.tsx`. Echter Zuwachs seit dem 24.09.: +2 `confirm()`, +2 Überlagerungen, +4 SVG, +11 Hex-Farben; `toLocaleDateString` unverändert. Die frühere Erklärung „5 neue confirm(), 27 neue toLocaleDateString“ war ein Zählartefakt. |
| Varianten der Bausteine | – (Feinplan: `class-variance-authority`) | exportierte Tabellen (`BUTTON_FARBEN`, `STATUS_TOENE`) | Kontrasttest und Musterseite müssen Schlüssel und Klassen lesen; `cva` gäbe nur eine Funktion heraus. |
| Hover des kritischen Knopfs | – | eigenes Flächen-Token `critical-hover` | Ein Filter (`brightness`) dunkelt auch die Schrift ab und senkt den Kontrast. |
| `color-scheme` | E5: `light` | `only light` | `light` verhindert erzwungenes Abdunkeln nicht. |
| Gruppentitel-Ebene | – | Vorgabe `h2` | Gruppen stehen direkt unter dem Seitentitel; `h3` verletzte die Überschriften-Reihenfolge. |
| Dialog: Klick daneben | – (Radix schließt dabei) | schließt nicht | Ein halb ausgefülltes Formular ginge durch einen verrutschten Klick verloren; der bestehende Rahmen (`dialog-rahmen.tsx`) schließt dort auch nicht. |
| Dialog: Knöpfe während der Aktion | bestehender Rahmen: `disabled` | `aria-disabled` (über den `Button`) | Der Fokus fällt nicht mehr auf `body`; Regel 7. |
| Toast mit „Rückgängig“ | Erfolg 5 s | 10 s, wenn „Rückgängig“ angeboten wird | Fünf Sekunden reichen zum Lesen, nicht zum Lesen und Entscheiden. |
| Toast-Aufruf | `toast.ok`, `toast.fehler` | dazu `toast.hinweis`; Speicher auf Modulebene statt Hook | Aus jedem Handler rufbar; eine Meldung kurz vor einem Seitenwechsel geht nicht verloren. |
| Schleier des Dialogs | – | eigenes Token `scrim` | Keine fest eingetragene Farbe und kein `/40` in einer Klasse. |
| Segment-Schalter | „Tastatur wie Radix Tabs“ | eigene Auswahlgruppe (`radiogroup`), Pfeiltasten wie bei Reitern | Radix Tabs verweist jeden Reiter auf ein Inhaltsfeld (`aria-controls`); der Schalter filtert eine Liste und hat keines – axe meldete den toten Verweis. |
| Schatten `shadow-overlay` | nur Dialog und Toast | auch das „…“-Menü des Seitenkopfs | Gilt für alles, was über der Seite schwebt. |
| Skelett | „`aria-busy`, kein Text „Lädt…“ nötig“ | `role="status"`, `aria-busy` und EIN Satz nur für Screenreader | Ohne Text erfährt ein Screenreader nicht, dass geladen wird; sichtbar bleibt es bei den Balken. |
| Umfang U1 | Kopf, Breadcrumb, Breite `6xl` überall, Suche (Strg+K) | nur Kopf und Adressen (U1-F1) | Seitenkopf und Breite ändern jede einzelne Seite – das ist der Umbau des Moduls und steht vor dem Pilot nicht an; die Suche hängt an allen sieben Modulen. |
| Ordner der Module | – (E4 nennt nur die Adressen) | Dateien bleiben unter `dashboard/`, neue Adressen über dünne Seiten-Dateien (U1-F4) | Sonst muss jede Änderung von `main` beim Nachziehen von Hand umgelegt werden. |
| Rollennamen | „Rollenname aus `permissions.ts`“ | Tabelle `ROLLEN_NAMEN` in `src/lib/navigation.ts` | `permissions.ts` zieht die Datenbank mit und darf nicht in den Browser; der Kopf ist eine Client-Komponente. |
| Hauptüberschrift | – (Feinplan: „HR-Portal“ ist keine `h1` mehr) | neun Verwaltungsseiten: Seitentitel von `h2` zu `h1`; Vorgangslisten: unsichtbare `h1` | Ohne die `h1` des Kopfs hätten diese Seiten gar keine mehr gehabt. Aussehen unverändert. |
| An- und Abmelden | – | volles Laden der Seite statt Wechsel im Client (`seiteNeuLaden`) | Der Kopf hängt im Layout; ein gemerktes Layout zeigte nach einem Kontowechsel Namen und Punkte des alten Kontos. |
| Fragebogen-Vorschau | – | eigene Ordnergruppe `(portal-ohne-kopf)`, Adresse unverändert | Die Vorschau zeigt den Fragebogen, wie ihn die Person sieht; über das Layout hätte sie den Portal-Kopf bekommen. |
| Rollennamen der Benutzerverwaltung | Feinplan: Zusammenführen mit U6 | schon jetzt aus `rollenName()` | Befund der vierten Durchsicht; sonst hieße dieselbe Person im Kopf „Führungskraft“ und in der Liste „Vorgesetzter“. |
| Prototyp-Tag | „Kein Paket außer U0 startet ohne den Prototyp-Tag“ | gilt ab dem Pilot; U1 darf vorher | U1 ändert nur den Rahmen (Kopf, Breadcrumb, Adressen) und hängt an keiner der Fragen des Prototyp-Tags (E9, E11, E13). |
| Prototyp-Tag, Pilot | wie oben | Tag 1–2 des Pilots (Regeln, Bausteine auf der Musterseite) vor V0, die Seite danach (P-F9) | Nichts davon sieht das Personalbüro; die Musterseite mit der Leiste ist der Klick-Dummy für V0. |
| Prozessleiste: kompakt und klebend | „Sticky mit Kompaktmodus beim Scrollen und unter 640 px“ | unter 640 px kompakt, aber nicht klebend (P-F6); seit Onboarding Tag 2 auf Wunsch (`klebend`) eine Kompaktzeile oben, sobald die Leiste nach oben aus dem Bild ist – `fixed` und gemessen statt `sticky`, nur mit „Jetzt dran“, nur der Hauptknopf | Die Seiten des Vertragsendes sind kurz; der Nutzen zeigt sich erst im Onboarding. `sticky` hinge am Elternelement der Seite; die Leiste selbst bleibt im Fluss, statt zu schrumpfen (kein Springen des Inhalts). |
| Prozessleiste: Zustände | erledigt, aktiv, parallel, kommend, blockiert, übersprungen, verzweigt, Schleife, abgebrochen/pausiert, Zeitachse | erledigt, aktiv, kommend, übersprungen, verzweigt (als Hinweis am Schritt), Ende abgeschlossen/abgebrochen; seit Onboarding Tag 1 auch parallel (`parallelZu`) und Fortschritt am Schritt | Nur was die Module brauchen; der Rest kommt mit dem Modul, das ihn braucht. |
| Rechte im Adapter (Onboarding, Tag 1) | Vertragsende: Adapter liefert Schlüssel, die Seite filtert nach Bearbeitungsrecht | Onboarding-Adapter nimmt `OnboardingRechte` (bearbeiten, prüfen/abschließen, exportieren) und bietet nur Erlaubtes an | F2: Die Sachbearbeitung sieht statt des Knopfs einen eigenen Satz („Prüfen und Abschließen: Personalleitung“) – den kann die Seite aus einem Schlüssel allein nicht bilden. |
| „Neuen Modalitäten-Link senden …“ im Menü (Onboarding, Tag 1) | Feinplan 3.3: Menü je nach Lage | nur ohne gültigen Link | Mit gültigem Link und gleicher Adresse verwendet `/supervisor-link` ihn wieder (keine Mail, kein neuer Token); den Adresswechsel bietet die Gruppe „Führungskraft“ im Reiter Übersicht (Tag 3). |
| Ablauf der Links im Onboarding-Adapter (Tag 1) | Feinplan 3.2: nur der Modalitäten-Link | beide Links; ein Modalitäten-Link ohne Ablaufdatum zählt als abgelaufen | So entscheiden die öffentlichen Gates (`validateMagicToken`, `validateSupervisorToken`). `vorgesetztenLinkAbgelaufen` in `onboarding-spuren.ts` (fehlendes Datum = gültig) bleibt für ihre Aufrufer unverändert; der Adapter hat eigene Funktionen. |
| Reiter | – (Feinplan: Radix Tabs) | Radix Tabs, aber: ein Klick meldet einmal, Tab-Halt folgt der Auswahl, Bild-auf/-ab rollen die Seite | Radix meldet je Klick zweimal, merkt sich den zuletzt fokussierten Reiter und belegt Bild-auf/-ab – alle drei stören, sobald die Seite den Reiter in der Adresse führt. |
| Prototyp-Tag, Pilot Tag 3 | Tag 3 (Bausteine und Seite) nach V0 | Bausteine Hinweis und Textfeld schon vor V0 (Entscheidung 06.10.2026) | Sie hängen an keiner Frage des Prototyp-Tags; die Seite bleibt dahinter. |
| Hinweis: wann angesagt | „`role="alert"` nur, wenn der Hinweis NACH dem Laden neu erscheint“ | ausdrücklich über `ansagen` (nur bei `critical`) | Ob ein Hinweis neu ist, weiß nur die Seite; ein Baustein, der es aus dem ersten Zeichnen erriete, läge beim Wechsel des Reiters falsch. |
| Hinweis: Textfarbe | – | `ink` für Titel und Text | `ink-2` erreicht auf `critical-soft` über dem Seitengrund nur 4,49:1 (gerechnet in `ui-kontrast.test.ts`). |
| Tests von Hinweis und Textfeld | „Regeln in `ui-bausteine.test.tsx`“ | eigene Datei `ui-hinweis-textfeld.test.tsx` | Wie Prozessleiste und Reiter; `ui-bausteine.test.tsx` hat schon 744 Zeilen. |
| Pilot Tag 3 Rest bis 5 | „Die Seite nach dem Prototyp-Tag“ (P-F9) | vor V0 gebaut (P-F9b) | Entscheidung des Projektverantwortlichen: Der Prototyp-Tag gewinnt, wenn das Personalbüro die echte Seite klickt. Die Texte stehen an wenigen Stellen (Adapter, Hinweise, Dialoge) und lassen sich danach billig ändern. |
| Vorstand-Hinweis | Feinplan 3.4: greift bei `vorstandAbgestimmt === false` | nur bei entschiedener Übernahme und laufendem Vorgang | Das Formular speichert den Vermerk schon beim Zwischenspeichern; lehnt die Führungskraft danach ab, stand sonst eine kritische Warnung über einer Ablehnung (Befund der siebten Durchsicht). Nach Abschluss/Storno ist „vor der Vertragserstellung klären“ keine Aufgabe mehr. |
| Kettenbefristung | Feinplan 3.4: immer, wenn die Regel greift | nur bei laufendem Vorgang | Die Grenze betrifft die nächste Befristung; nach Abschluss oder Storno ist nichts mehr zu tun. |
| „Anfrage neu senden“ | Feinplan 3.4 und alte Ansicht: „verwirft begonnene Eingaben der Führungskraft“ | sagt das NICHT | Falsch: `/supervisor-link` legt die Vertragsdaten per `upsert` unverändert an, das Formular füllt sie wieder vor. Zurückgesetzt werden Erinnerungen und der Vorstand-Vermerk. |
| Routen unverändert | Feinplan 4: „alle Routen unter `src/app/api/contract-end/` nicht geändert“ | `GET /api/contract-end/[id]` liefert additiv `renewalData.betriebsstaetteName` | Das Formular speichert die Betriebsstätte als Auswahl (`betriebsstaetteOrgId`); die Ansicht zeigte sonst immer „—“. Nur ein Feld mehr in der Antwort, keine Logik. Die alte Ansicht und der Platzhalter-Resolver haben denselben Fehler (Nebenaufgabe, `b7c8532`). |
| Startreiter | Feinplan 3.4: „Reiter in der Adresse“ | Startwert aus `useSearchParams` in der Ansicht, nicht als Eigenschaft der Seite | Eine Eigenschaft der Seite kennt nur die Adresse des Server-Aufrufs; nach einem Wechsel und Zurück/Vor stünde der alte Reiter da. |
| Handlungen nach einer Handlung | – | gesperrt (`aria-disabled`), bis der neue Stand da ist; nach gescheitertem Neuladen gesperrt mit Hinweis „Die Ansicht ist nicht aktuell“ | Auf dem alten Stand schickte ein zweiter Klick z. B. eine zweite Anfrage (Codereview). |
| Neuer Baustein | – | `Textverweis` (`src/components/ui/textverweis.tsx`) | Die Klassen eines Textverweises standen doppelt (Dialog, Schalter) und liefen auseinander (Codereview). |
| Testdaten-Skript | Feinplan Tag 5: „Testdaten je Status (Skript)“ | `scripts/vertragsende-testdaten.js`, zehn Lagen inkl. abgelaufenem Link, Entfristungsrisiko, DokuBit-Änderung | Lage 10 (DokuBit-Merker bei „Angelegt“) kommt im Betrieb so nicht vor; sie zeigt Hinweis und Überschreitung zusammen. |
| Onboarding Tag 3 | Feinplan 6: Handlungen und Dialoge an Tag 5 | Dialoge (Modalitäten-Link senden/neu senden, neuer Fragebogen-Link, Prüfen, Absagen) und `?tab=` schon an Tag 3 | Ohne sie hätte die neue Seite die alte nicht ersetzen können; die alte Übersicht (Stepper) ist entfallen. Tag 5 bleibt: Nachweis-Kästen als Hinweise, Sperre nach Handlungen prüfen. |
| Onboarding Reiter-Zähler | Feinplan 3.3: Zähler je Reiter | Zahl nur am Reiter Dokumente | Der Baustein `Reiter` kennt nur eine Zahl; die Pille der Nachforderung (gelb/rot) wird zum Hinweis über den Reitern und zur Zeile „Nachweise“ in der Gruppe „Stand“. |
| Onboarding Menü | Feinplan 3.3: Menü aus dem Adapter | dazu „JSON exportieren“ (Verweis) vor dem Absagen | Den Export bot die alte Seite an; er ist kein Schritt des Prozesses und gehört deshalb nicht in den Adapter. |
| Ende der Leiste | `ENDE_NAME`: „Abgeschlossen“, „Abgebrochen“ | zusätzlich `ende: "abgesagt"` („Abgesagt“, Symbol `Ban`) | Ein abgesagtes Onboarding stand sonst als „Abgebrochen“ neben der Pille „Abgesagt“ (Befund Tag 2). |
| Onboarding Checkliste | Feinplan 3.3: „Haken nur mit `CHECKLIST_ROLES`“ | dazu: Aufgaben mit `herkunft` nur `HR_EDIT_ROLES`, bei EXPIRED kein Haken | Genau die Sperren der Route (403 bzw. 409); sonst böte die Seite einen Knopf an, der immer scheitert. |
| Onboarding Nachweise | Feinplan 3.3: „mit einem Knopf („Unterlagen nachfordern …“)“ | Vorrang Dialog → „Zur Nachforderung“ → „Zu den Dokumenten“; „Zur Nachforderung“ entfällt neben dem Dialog | Der Hinweis trägt höchstens einen Knopf; der Dialog führt in den Reiter, in dem die Karte der Nachforderung steht. |
| Kopf des `FormularRahmen` (U5c) | U5a: Speicherstand bzw. Zusatz rechts neben dem Titel | unter 640 px unter der Unterzeile, ab 640 px unverändert | Neben dem Logo blieben am Handy rund 70 px für den Titel; mit „Vorgang 2026-…“ brach er Buchstabe für Buchstabe um (Bilder U5c in 375 px). |
| Balken der Upload-Seite (U5c) | U5-Feinplan 4.7: `sticky` statt `fixed` | dazu `scroll-padding-bottom` an der Wurzel, solange der Balken steht; Dateifeld an der Unterkante seines Knopfs | WCAG 2.4.11: Beim Tabben lag der Fokus auf „Datei hinzufügen: …“ unter dem Balken (Tastaturprobe; mit dem festen Balken vorher ebenso). |
| Sperrgrund im Exit-Interview (U5d.1) | U5-Feinplan 4.8: Wortlaut unverändert | zwei neue Sätze unter „Weiter“: „Bitte stimmen Sie zuerst dem Datenschutzhinweis zu.“, „Noch offen: Frage 1, Frage 2“ | `SchrittFuss` sperrt nie ohne sichtbaren Grund; vorher war „Weiter“ nur grau, und wer eine Pflichtfrage übersehen hatte, fand sie nicht. |
| Zähler der Zeugnis-Bewertung (U5d.1) | U5-Feinplan 4.8: `Fortschritt` als Anzahl | Satz „n von m Kriterien bewertet“ mit Balken im Inhalt | `Fortschritt` kennt nur Schritte; ein Baustein für Anzahlen erst mit dem zweiten Aufrufer (U5d.4). |
| Fußleiste `SchrittFuss` (U5d.1) | U5b: `sticky` am unteren Rand | dazu `scroll-padding-bottom` an der Wurzel, solange sie steht — damit auch in Fragebogen und Modalitäten | WCAG 2.4.11: Beim Tabben lagen Ankreuzfelder des Exit-Interviews unter der Leiste (Tastaturprobe); dieselbe Lücke hatte U5c am Balken der Upload-Seite geschlossen. |
| Bewertungsskala (U5d.1) | `Segment`: Pfeiltasten rundum | an den Enden bleibt die Stufe | Eine Skala hat zwei Enden; von „6“ nach rechts auf „1“ zu springen hieße, die Note ins Gegenteil zu kehren. |
| Sperrgrund in den Elternzeit-Anträgen (U5d.2) | U5-Feinplan 4.8: Wortlaut unverändert | neue Sätze „Noch offen: …“ unter „Weiter“ je Schritt (Feinplan 4.8, „Wie gebaut: U5d.2“) | Wie im Exit-Interview: `SchrittFuss` sperrt nie ohne sichtbaren Grund. |
| Neuer Baustein `Feld` (U5d.2) | U5-Feinplan 4.8: „Datum und Auswahl ohne neuen Baustein, wie die Upload-Seite“ | `src/components/oeffentlich/feld.tsx` (Beschriftung, Pflichtstern, Fehler am Feld); das Feld selbst bleibt `FELD_KLASSE` | Drei Seiten mit zusammen 14 beschrifteten Feldern; einzeln gebaut hätte jede Seite Beschriftung, Stern und Fehlerverknüpfung selbst verdrahtet — genau das war im endgültigen Antrag schiefgegangen (Beschriftungen ohne Bezug). |
| Knöpfe der Leitung (U5d.2) | alte Seite: Genehmigen grün, Ablehnen rot umrandet | `primary` und `secondary` | E1: Zustandsfarben nur für Zustände; eine Entscheidung ist keiner, und Rot läse sich als „gefährlich“. |
| Mindestlänge der Ablehnung (U5d.2) | Wortlaut und Ort unverändert | derselbe Satz, aber am Feld (`aria-invalid`, angesagt) statt im Fehlerkasten | Der Satz betrifft genau ein Feld; der Fehlerkasten bleibt für Fehler der Schnittstelle. |
| Hochrollen beim Schrittwechsel (U5d.2, Code-Review) | alte Elternzeit-Anträge: blieben an der Rollposition | rollen nach oben wie Fragebogen und Exit-Interview | Mit der klebenden Fußleiste drückt man „Weiter“, ohne ans Ende zu rollen; der neue Schritt begänne sonst außerhalb des Bildes. |
| Fragennummer im Namen (U5d.1, Code-Review U5d.2) | Namen der Fragen = Fragetext | „Frage n: …“ für Screenreader (sichtbar unverändert) | Der Sperrgrund nennt offene Fragen nach Nummer; die Nummer im Kreis ist Zierde und wäre sonst nicht zu hören. |
| Hilfe am `Feld` (U5d.3) | U5d.2: `Feld` ohne Hilfe; alte Seiten: Hinweis unter dem Feld (im BEM im Label) | Eigenschaft `hilfe`: Satz zwischen Beschriftung und Feld, in `aria-describedby` vor dem Fehler | Dieselbe Regel wie `Textfeld`; im BEM war der Hinweis Teil des Feldnamens und wurde bei jedem Fokus mit vorgelesen. |
| Fehler am Feld (U5d.3) | U5-Feinplan 4.8: Wortlaut und Ort unverändert | Name (BEM), Passwortregeln und Abweichung (Konto), Länge der Stellenbezeichnung (Vertrag) am Feld, gleicher Wortlaut | Wie die Mindestlänge der Leitung (U5d.2): Ein Satz über genau ein Feld gehört an das Feld; der Kasten bleibt für die Schnittstelle. |
| Entscheidung im Vertragsformular (U5d.3) | alte Seite: zwei Knöpfe mit „✓“/„✕“, Grün/Rot; Vorstandsfrage mit Ja/Nein-Knöpfen im gelben Kasten | Auswahlgruppe „Ihre Entscheidung“ (`auswahlZeile`), Vorstandsfrage als `fieldset` mit Auswahlknöpfen im neutralen Rahmen | Die Knöpfe trugen ihren Zustand nur als Farbe (kein `aria-pressed`); E1: Grün/Rot/Gelb sind Linie bzw. Zustand, keine Entscheidung. |
| Überschrift des Vertragsformulars (U5d.3) | alte Seite: keine Überschrift im Inhalt | `h1` „Weiterbeschäftigung nach dem Vertragsende“ | Jede Seite braucht ihre `h1` (U5a); der Kopf trägt weiter „Vertragsdaten erfassen“. |
| Meldungen des Vertragsformulars (U5d.3) | alte Seite: ein grauer Kasten über der Entscheidung, auch für „Zwischengespeichert.“ | Fehler als `Hinweis` `critical` über den Knöpfen, „Zwischengespeichert.“ als Statusmeldung mit Haken daneben | Wer unten speichert, sah die Meldung oben nicht; Erfolg und Fehler sahen gleich aus. |
| Status-Stepper der Beurteilung (U5d.4, F12) | U5-Feinplan 4.8: Beurteilung mit `Fortschritt` und `SchrittFuss` | `BeurteilungStatusStepper` auf den öffentlichen Seiten ersetzt: „Stand: Bekanntgegeben (Schritt 7 von 9)“ (`beurteilungStandText`) auf Kenntnisnahme und Prüfseite, im Beurteilungsformular nur „Schritt N von 5“ | Neun Stufen in Palettenfarben über einem Formular mit fünf Schritten; im Portal bleibt der Stepper. |
| Freie Wahl im `Fortschritt` (U5d.4) | U5b: Sprung nur zu erreichten Schritten, alle darunter „erledigt“ | `freieWahl` und `erledigt` je Schritt; Fokus nach jedem Sprung auf „Alle Schritte“ | Die Reiter der Beurteilung ließen jeden Schritt öffnen; ein Bogen über mehrere Sitzungen bräuchte sonst viermal „Weiter“. „Erledigt“ für einen leeren Schritt wäre falsch. |
| Prozentanzeige der Beurteilung (U5d.4) | alte Seite: „x/n Kriterien bewertet (y %)“ | „x von n Kriterien bewertet“ als `Anzahlstand` | Zahl und Balken sagen dasselbe; die Prozentzahl war ein dritter Weg, es zu sagen. |
| Ablehnung durch den Server (U5d.4) | alte Seite: nur roter Rahmen an der Voraussetzung | dazu der Satz „Beim Einreichen als nicht erfüllt gemeldet.“ | Ein Rahmen trägt den Zustand nur als Farbe (E1). |
| 75-%-Hinweis (U5d.4) | alte Seite: roter Satz unter dem Feld, sobald die Zahl unter 75 liegt | Fehler am Feld nach dem Verlassen bzw. sofort bei einem geladenen Wert unter 75; ein stehender Hinweis bleibt beim Tippen unter 75 stehen, ein neuer kommt erst beim Verlassen | Beim Tippen von „80“ meldete sich nach der „8“ ein Fehler (Durchsicht), beim Überschreiben eines geladenen Werts ebenso (Code-Review). |
| Speicherstand nach einem Fehler (U5d.4) | alte Seiten und U5d.1: „Gespeichert HH:MM“ vom letzten Erfolg | „Nicht gespeichert“, bis das nächste Speichern gelingt — auch in Exit-Interview und Zeugnis-Bewertung | Der Kopf meldete einen Stand, den es nicht gab (Durchsicht). |
| Noten auf Kenntnisnahme und Prüfseite (U5d.4, F9) | alte Seiten: Ampelfarbe, Wort nur im Tooltip | `NoteMarke`: Zahl neutral, Wort sichtbar, ohne Note „nicht bewertet“ | E1 und F9; vorher stand die Note auf beiden Seiten verschieden. |
| Prüfseite (U5d.4, F13) | U5a: Prüfseite ohne Rahmen (h1 im Kopf mit dem Prüfcode) | `FormularRahmen`, eigene `not-found.tsx` mit Satz für den QR-Code, `error.tsx` mit „Erneut versuchen“, volle Rechtsgrundlage sichtbar | Ein unbekannter Code zeigte die allgemeine 404 mit „Zur Startseite“, ein Ladefehler die Fehlerseite von Next.js. |
| Kein Beurteilungs-Template (U5d.4) | alte Seite: Satz nur in Schritt 2 | `Hinweis` `critical` über jedem Schritt, die `h1` steht trotzdem | Ohne Vorlage hatten die übrigen Schritte keine Überschrift (Durchsicht). |

Die Mockups im Plan zeigen weiter die ursprünglichen Farbwerte; maßgeblich ist `globals.css`.

## 6. Regeln, die schon gelten

Kurzfassung; verbindlich und ausführlich in `CLAUDE.md`, Abschnitt „Oberfläche (UX-Umbau)“.

1. Neue Oberfläche nutzt nur die neuen Tokens (`surface`, `ink`, `action`, `ok`, `wait`,
   `critical`, `info`, …) und – sobald vorhanden – die Bausteine aus `src/components/ui/`.
2. Kein neues `confirm()`, `alert()`, `prompt()`, `toLocaleDateString`/`toLocaleTimeString`,
   keine fest eingetragene Farbe (Hex oder Farbfunktion in einer Klasse, Hex im `style`-Objekt,
   Tailwind-Palettenklasse), keine neue selbst gebaute Überlagerung, kein neues Inline-SVG, kein
   `text-ink-3`. Die Sperrklinke (`ui-sperrklinke.test.ts`, elf Muster, auf `main`) hält den
   Stand je Datei fest; wer ein Altmuster entfernt, schreibt den Stand im selben Commit neu.
3. Farbpaare stehen als exportierte Tabelle im Baustein; der Kontrasttest liest sie von dort.
   Kein `opacity`, kein Filter, kein `/50` in Farbklassen.
4. `ink-3` nie für Text, auch nicht für Platzhalter in Eingabefeldern.
5. Anrede nach E6; Portal-Texte möglichst ohne Anrede.
6. Wer einen Baustein baut oder ändert, trägt ihn auf der Musterseite `/ui-muster` ein und
   prüft seine Regeln in `ui-bausteine.test.tsx` (mit axe).
7. „Gesperrt, während etwas läuft“ heißt `aria-disabled`, nicht `disabled` – der Knopf
   behält den Tastaturfokus. Der `Button` sperrt dann wirklich (auch bei einem mitgegebenen
   `aria-disabled`); wer einen rohen `<button>` so sperrt, muss den Klick selbst abfangen.
8. Jedes Größen-Token (`--shadow-*`, `--text-*`, `--tracking-*`) wird in `src/lib/utils.ts` bei
   tailwind-merge eingetragen.
9. Zeilen, in denen Statuspillen stehen, bekommen keinen getönten Hover (die `-soft`-Töne sind
   halbtransparent und nur auf Karte und Seitengrund gerechnet).
10. Rückfragen und Meldungen kommen aus `ui/dialog.tsx` (`BestaetigungsDialog`) und
    `ui/toast.tsx` – in neuer Oberfläche keine Browser-Rückfrage, kein Hinweisfenster und
    keine eigene Überlagerung. Ein Fehler, zu dem etwas korrigiert werden muss, gehört in den
    Dialog (`fehler`), nicht in einen Toast.

## 7. Protokoll

### 01.10.2026 – Schritt 0 und U0, Tag 1

**Entschieden:** E1, E3, E4, E5, E6, E7, E10 und F1–F4 (Abschnitt 4).

**Dokumente:**
- Plan Fassung 3 mit den Entscheidungen und der Seitenliste (Abschnitt 4 A) committet.
- Feinplan U0 geschrieben und freigegeben.
- Diese Datei angelegt; `CLAUDE.md` um den Abschnitt „Oberfläche (UX-Umbau)“ ergänzt.

**Code (U0, Tag 1):**

| Datei | Änderung |
|---|---|
| `src/app/globals.css` | 19 neue Tokens (Flächen, Tinte, Aktion, vier Zustände mit `-soft`, Schatten für Überlagerungen); `--font-heading` auf Montserrat; `color-scheme: light` |
| `src/lib/ui/kontrast.ts` | neu: Farbe lesen, auf Untergrund legen, Leuchtdichte, Kontrast nach WCAG 2.1 |
| `src/__tests__/lib/ui-kontrast.test.ts` | neu: rechnet jedes Token-Paar der Bausteine auf Karte und Seitengrund |
| `src/__tests__/lib/ui-sperrklinke.test.ts` | neu: sechs Altmuster dürfen nur weniger werden |

**Geprüft:** Die beiden neuen Tests und die gesamte Testsuite; Typprüfung und Lint der neuen
Dateien. Der laufende Entwicklungsserver liefert die neuen Tokens und `color-scheme: light`
aus; die Schrift wird von `next/font` unter dem Namen „Montserrat“ ausgeliefert, das Token
greift also auf jedem Rechner.

**Sichtbare Änderung:** keine. Auch die Schrift ändert sich nirgends: `--font-heading` war
definiert, wurde aber von keiner Seite benutzt (die Aussage „einmal verwendet“ im Plan war
falsch; in der Durchsicht berichtigt).

**Nebenbei, auf `main`:** Reihenfolge der Punkte im Checklisten-Vorlagen-Editor per Ziehen und
Pfeilen (`226338d`, nachgebessert in `2fbc4e4`). Gehört nicht zum Umbau. Im Browser noch nicht
von Hand geprüft.

**Offen aus Schritt 0:** Paket 3 deployen; Termin für den Prototyp-Tag (V0).

### 01.10.2026 – Durchsicht (Code-Review) nach Tag 1

Zehn Befunde, alle behoben, bevor Tag 2 beginnt.

| # | Befund | Behoben in | Wie |
|---|---|---|---|
| 1 | Loslassen auf der Einfügemarke (Zwischenraum) verschob nichts | `main` `2fbc4e4` | Ablageziel ist die ganze Liste; die Zeile meldet nur die Position |
| 2 | `kontrast()` rechnete einen halbtransparenten Hintergrund ohne Untergrund als deckend | `ux-umbau` | Fehler statt falscher Zahl; Test dazu |
| 3 | Sperrklinke übersah Hex-Farben mitten im Wert (`shadow-[0_3px_0_0_#575756]`) | `ux-umbau`, `main` `2fbc4e4` | Muster erweitert, dazu `rgb()` in Klassen und Hex in `style`; die eigene Einfügemarke nutzt jetzt `shadow-primary` |
| 4 | `ink-3` war für Platzhalter freigegeben, die nach WCAG Text sind | `ux-umbau` | Regel verschärft (Platzhalter nehmen `ink-2`); der Test, der den schwachen Kontrast verlangte, ist gestrichen |
| 5 | Exakte Grenzen der Sperrklinke brechen, wenn `main` nachgezogen wird | `ux-umbau` | Verfahren festgelegt: Grenzen im Merge-Commit nachstellen und hier vermerken |
| 6 | Pfeilknopf wurde unter dem Tastaturfokus gesperrt | `main` `2fbc4e4` | `aria-disabled` statt `disabled` |
| 7 | Neuer Punkt in langen Listen mühsam zu platzieren | `main` `2fbc4e4` | „+ Punkt darunter“ an jeder Zeile, übernimmt die Kategorie |
| 8 | `NewItem.orderIndex` nach dem Verschieben falsch und ungenutzt | `main` `2fbc4e4` | Feld entfernt |
| 9 | `createEmptyItem(0)` lief bei jedem Rendern | `main` `2fbc4e4` | träger Startwert |
| 10 | Dokumentation behauptete eine Verwendung von `--font-heading`, die es nicht gibt | `ux-umbau` | Feinplan, Logbuch und Plan berichtigt; Commit-Kennungen nachgetragen |

**Gelernt:** Ein Rebase von `ux-umbau` ändert die Commit-Kennungen, auf die dieses Logbuch
verweist. Ab jetzt wird `main` gemergt (Abschnitt 3).

### 01.10.2026 – U0, Tag 2

**Code:**

| Datei | Inhalt |
|---|---|
| `src/components/ui/button.tsx` | Varianten `primary`, `secondary` (Vorgabe), `ghost`, `critical`; Größen `md`, `sm`; `laedt` (gesperrt über `aria-disabled` + `aria-busy`, bleibt fokussierbar, Text bleibt); `asChild` für `<Link>`; Vorgabe `type="button"` |
| `src/components/ui/statuspille.tsx` | fünf Töne (`ok`, `wait`, `critical`, `info`, `neutral`), Punkt plus Pflichttext |
| `src/components/ui/gruppe.tsx` | `Gruppe` (Beschriftung als Überschrift, benennt den Bereich; Beschreibung; Aktion) und `Zeile` (mit `label`: Beschriftung/Wert, leerer Wert als „—“; ohne: volle Breite) |
| `src/app/(portal)/ui-muster/page.tsx` | Musterseite: Farben, Knöpfe, Statuspillen, zwei Gruppen; nur `SUPER_ADMIN`, kein Navigationseintrag |
| `src/__tests__/components/ui-bausteine.test.tsx` | 26 Tests zu den Regeln der drei Bausteine, je Baustein ein axe-Lauf |
| `package.json` | `jest-axe`, `@types/jest-axe` (nur Entwicklung) |

**Entscheidungen beim Bauen:**
- Ein Testfile für alle Bausteine (`ui-bausteine.test.tsx`) statt eines je Baustein: Sie sind
  klein und werden zusammen verwendet; der axe-Lauf prüft sie auch im Zusammenspiel.
- `critical` wird beim Überfahren dunkler (`brightness-90`), nicht heller. (Berichtigt in der
  zweiten Durchsicht: Der Filter dunkelte auch die Schrift ab, der Kontrast FIEL von 6,57 auf
  6,08. Jetzt eigenes Flächen-Token `critical-hover`, Kontrast 8,2:1.)
- Welcher Fachstatus welchen Ton bekommt, entscheidet nicht die Statuspille, sondern ein
  Katalog je Modul (kommt mit dem Pilot bzw. U3/U4).
- Die Musterseite sichert sich selbst über `getSession()` ab, wie Audit-Log und
  Zeugnis-Vorlagen; die Middleware bleibt unverändert.

**Geprüft:** gesamte Testsuite (180 Suiten, 4.603 Tests), Typprüfung, Lint der neuen Dateien.
Der laufende Entwicklungsserver kompiliert die Seite (ohne Anmeldung Weiterleitung zur
Anmeldeseite) und erzeugt alle Token-Klassen der Bausteine.

**Nicht geprüft:** das Aussehen der Musterseite im Browser – dafür fehlt in der Sitzung die
Anmeldung. Bitte `/ui-muster` einmal als Super-Admin öffnen. `npm run build` lief nicht, weil
im selben Ordner der Entwicklungsserver einer anderen Sitzung läuft.

**Sichtbare Änderung:** nur die neue Seite `/ui-muster`.

### 01.10.2026 – Zweite Durchsicht (Code-Review „max“) nach Tag 2

Zehn Prüfwinkel, 16 Gegenprüfungen, eine Schlussdurchsicht. 15 Befunde gemeldet, dazu fünf
bestätigte Punkte über der Obergrenze. Alle behoben; zwei mit Einschränkung (siehe unten).

| # | Befund | Behoben in | Wie |
|---|---|---|---|
| 1 | Zweiter Klick auf „nach unten“ nahm die Verschiebung zurück; nichts scrollte nach; Meldung „Punkt n“ blieb stehen | `main` `b6e1c8a` | Der Dialog rollt um die Strecke mit, die der Punkt gewandert ist; neues Titelfeld bekommt den Fokus; Meldung verschwindet bei jeder Positionsänderung |
| 2 | Reihenfolge wirkte in Vorgängen nur innerhalb einer Kategorie | `main` `b6e1c8a` | Alle Leser sortieren `orderIndex` zuerst, Kategorie nur bei Gleichstand; Hinweistext im Editor sagt, was gilt |
| 3 | `Button laedt` sperrte nur den eigenen `onClick` | `ux-umbau` | Sperre in der Capture-Phase; `disabled` ohne `pointer-events-none` |
| 4 | `Zeile` und `Statuspille` schnitten lange Inhalte stumm ab | `ux-umbau` | Wert, Beschriftung und Pille brechen um; kein `overflow-hidden` |
| 5 | Sperrklinke sperrte den eigenen Ersatz, zählte Kommentare, übersah Palettenklassen, `prompt(`, Hex nach `}` | `main` `bfb0665` | Neu gebaut: je Datei, ohne Kommentare, elf Muster, `components/ui/` bei Überlagerungen ausgenommen |
| 6 | Marken am Listenrand außerhalb des Ablageziels; Ziel hing am Weg des Zeigers; `dragenter` nicht abgebrochen | `main` `b6e1c8a` | Liste mit Innenabstand als Ziel; Zielposition aus der Stelle des Zeigers; `dragenter` abgebrochen; Marke verschwindet beim Verlassen |
| 7 | Ziehdaten als `text/plain`; Ziehzustand überlebte das Schließen | `main` `b6e1c8a` | Eigener Datentyp; Zustand wird beim Öffnen und nach dem Speichern zurückgesetzt |
| 8 | Fokus fiel nach „Entfernen“ auf `body`; Name von „+ Punkt darunter“ ohne sichtbaren Text | `main` `b6e1c8a` | Fokus auf „Entfernen“ der nachgerückten Zeile; Name beginnt mit „Punkt darunter“ |
| 9 | `{...rest}` überschrieb den Zustand; `asChild` verlor `type`, `disabled` wirkungslos | `ux-umbau` | Zustand nach `rest`; `asChild` + `disabled` wird zur Sperre; ausdrücklicher `type` erreicht das Kind |
| 10 | `Zeile` hielt `false`/`[]` nicht für leer; `Gruppe` verwarf `beschreibung`; Pille ohne Text; `h3` unter `h1` | `ux-umbau` | Leer-Erkennung über den gerenderten Inhalt; Vorgabe `h2`; axe läuft über die echte Musterseite |
| 11 | tailwind-merge hielt `shadow-overlay` für eine Farbe | `ux-umbau` | `extendTailwindMerge` in `utils.ts`, Test gegen `globals.css` |
| 12 | `color-scheme: light` verhinderte erzwungenes Abdunkeln nicht | `ux-umbau` | `only light`; Kommentar berichtigt |
| 13 | Sperrklinke nur auf `ux-umbau`; Jest läuft nie automatisch | `main` `bfb0665` | Test liegt auf `main`; `npm run pruefen`. **Einschränkung:** weiterhin kein CI und kein Hook – der Lauf bleibt ein Handschritt vor dem Push |
| 14 | Kontrast-Absicherung schwächer als behauptet | `ux-umbau` | Paare kommen aus den Bausteinen; `laedt` blendet nicht mehr ab; `critical-hover`; `text-ink-3` in der Sperrklinke; `aufUntergrund` wirft |
| 15 | Dokumentation widersprach Code und Historie | `ux-umbau` | Branchname, `--font-heading`, Zählung, Musterzahl, Schriftskala (jetzt als Tokens), Emojis, axe-Begründung berichtigt |
| + | Screenshot-Skript schnitt hohe Elemente falsch, wartete 60 s ins Leere | `ux-umbau` | `el.screenshot` mit elementbezogenem Ausschnitt; Warten auf den Zustand der Karte; `klick()` wartet. **Einschränkung:** nicht ausgeführt (braucht die Anmeldung); `screenshots/automatische-laeufe.png` ist noch das alte, falsch geschnittene Bild – Marken und Bildtext im Plan passen zu genau diesem Bild und müssen beim Neuerzeugen mitziehen |
| + | `@types/jest-axe` zog ein zweites axe-core nach und deklarierte den Matcher global | `ux-umbau` | Paket entfernt; eigene Typdatei und `axeVerstoesse()` |
| + | Editor-Tests ließen fünf Mutanten durch | `main` `b6e1c8a` | Tests für Identität der Zeile, Zustand nach dem Schließen, Datentyp, Kategorie des Punkts darüber |
| + | Pfeile 20 × 20 px | `main` `b6e1c8a` | 28 px Zielfläche |
| + | Button im Windows-Kontrastmodus ohne Begrenzung | `ux-umbau` | durchsichtiger Rand |

**Widerlegt:** Der Tastaturfokus geht bei „nach unten“ nicht verloren (React stellt ihn wieder
her). Der Punkt wanderte aber aus dem Sichtbereich – das ist Befund 1.

**Geändertes Verhalten, das HR bemerkt:** In Vorgängen stehen die Kategorien der Checkliste
nicht mehr alphabetisch, sondern in der Reihenfolge der Vorlage (also „Vor Arbeitsbeginn“ vor
„Dokumente“). Das gilt sofort auch für bestehende Vorgänge, weil nur die Sortierung beim Lesen
geändert ist. Mail- und Word-Vorlagen sind nicht betroffen; die Aufgabenliste der
Abteilungsmail bleibt nach Fälligkeit sortiert.

**Nicht geprüft:** Verhalten im echten Browser nach den Korrekturen (Ziehen, Mitrollen,
Musterseite) – in der Sitzung fehlt die Anmeldung; `npm run build` lief nicht, weil im selben
Ordner der Entwicklungsserver einer anderen Sitzung läuft.

### 01.10.2026 – U0, Tag 3

**Code:**

| Datei | Inhalt |
|---|---|
| `src/components/ui/dialog.tsx` | `Dialog` auf Radix (gesteuert über `offen`/`onSchliessen`) und `BestaetigungsDialog` (`alertdialog`, Titel, ein Satz, zwei Knöpfe, Variante `critical`). Die vier Regeln des bestehenden Rahmens als Eigenschaften: `gesperrt`, `fehler`, `bestaetigen.sperrGrund`, `fokusZiel` |
| `src/components/ui/toast.tsx` | `toast.ok` / `toast.fehler` / `toast.hinweis` (Speicher auf Modulebene), `ToastAnbieter` auf Radix Toast; Tabelle `TOAST_TOENE` |
| `src/app/(portal)/layout.tsx` | `ToastAnbieter` eingehängt |
| `src/app/globals.css` | Token `scrim` (Schleier hinter dem Dialog) |
| `src/app/(portal)/ui-muster/dialog-muster.tsx`, `page.tsx` | Gruppen „Dialoge“ und „Meldungen“ mit gespielten Aktionen (läuft 1,5 s; die kritische Rückfrage scheitert beim ersten Versuch) |
| `src/__tests__/components/ui-dialog.test.tsx` | 20 Tests: Aufbau, Fokus (Öffnen, Kreisen, Rückkehr, Ersatzziel), Schließen, Sperre, Fehler, Sperrgrund, axe |
| `src/__tests__/components/ui-toast.test.tsx` | 10 Tests: Standzeiten, „Rückgängig“, leerer Text, Doppelte, Höchstzahl, axe |
| `ui-kontrast.test.ts`, `ui-musterseite.test.tsx` | Symbolfarben der Meldungen, Schleier; axe über die Musterseite bei offenem Dialog |

**Entscheidungen beim Bauen** (Abweichungen stehen in Abschnitt 5):
- Der Dialog hat einen festen Fuß (Fehlerzeile, Sperrgrund, „Abbrechen“, Bestätigen). Der
  Aufrufer gibt Texte und Handler, keine eigenen Knöpfe – so sitzen die vier Regeln an einer
  Stelle.
- Fokus beim Öffnen auf „Abbrechen“, nie auf dem bestätigenden Knopf; ein Feld mit
  `data-autofokus` bekommt ihn stattdessen.
- Den Auslöser merkt sich der Dialog selbst (Radix gibt den Fokus ohne eigenen
  `Dialog.Trigger` nicht zurück).
- Die Fehlerzeile nimmt das Farbpaar aus `STATUS_TOENE.critical`; die Meldungen stehen auf
  `card` mit Text in `ink`, nur das Symbol trägt den Ton. Damit ist kein neues Textpaar
  entstanden.
- Dieselbe Meldung zweimal ersetzt die erste; höchstens vier stehen zugleich.
- Die Texte der Musterseite nennen die Browser-Rückfrage und das Hinweisfenster nicht beim
  Funktionsnamen – die Sperrklinke zählte sie sonst als Aufruf.

**Geprüft:** `npm run pruefen` (Typen, Lint, 184 Suiten, 4.714 Tests). Mutationsprobe am
Dialog: Der Test „Klick daneben schließt nicht“ prüfte zunächst nichts (Radix hängt seinen
Horcher erst im nächsten Takt an) und ist berichtigt. Der laufende Entwicklungsserver
kompiliert `/ui-muster`, erzeugt die neuen Klassen und liefert den Meldungsbereich im
Portal-Layout aus.

**Nicht geprüft:** Dialog und Meldungen im echten Browser (Tastaturprobe, Meldung über einem
offenen Dialog, Wischen auf dem Handy) – in der Sitzung fehlt die Anmeldung. Bitte auf
`/ui-muster` als Super-Admin: jede der drei Rückfragen öffnen, Escape während „Wird
gesendet …“, Fokus nach dem Schließen, die vier Meldungen. `npm run build` lief nicht (der
Entwicklungsserver einer anderen Sitzung läuft im selben Ordner).

**Bekannte Grenzen:**
- Öffnet ein Menüpunkt den Dialog (das „…“-Menü kommt an Tag 4), ist der Auslöser beim
  Schließen verschwunden; der Fokus geht dann nur mit `fokusZiel` an eine sinnvolle Stelle.
  Wird an Tag 4 mit dem Seitenkopf geprüft.
- Enter in einem Feld des Dialogs löst nichts aus (die Knöpfe stehen außerhalb des Inhalts).
  Kommt mit dem ersten Formular-Dialog des Pilots, wenn es gebraucht wird.
- Die öffentlichen Link-Seiten haben keinen `ToastAnbieter`.

**Sichtbare Änderung:** nur auf `/ui-muster`. Im Portal hängt ein leerer, unsichtbarer
Meldungsbereich an jeder Seite (auch an der Anmeldeseite).

### 02.10.2026 – Browserprobe zu Tag 3

Auf `/ui-muster` (eigener Entwicklungsserver, als Super-Admin) durchgeklickt: kritische
Rückfrage (Fokus auf „Abbrechen“, Escape während „Wird storniert …“ wirkungslos, Fehlerzeile
bekommt den Fokus, zweiter Versuch schließt, Fokus zurück auf den Auslöser, Meldung mit
„Rückgängig“), Fehler- und Erfolgsmeldungen (Erfolg verschwindet, Fehler bleibt), Dialog mit
Feld (Fokus im Feld, Sperrgrund als Text). Zwei Schönheitsfehler behoben:

- Die Meldungen sprangen beim Öffnen eines Dialogs um die Breite der Bildlaufleiste nach
  rechts. Der Abstand rechts rechnet jetzt `--removed-body-scroll-bar-size` mit (setzt Radix,
  solange der Dialog das Rollen sperrt). Gemessen: rechte Kante vorher und nachher gleich.
- Musterseite: Die Beschriftung „Begründung“ klebte am Fokusrahmen des Feldes.

Nicht geprobt: einfache Rückfrage, Meldungen „Erfolg“ und „Hinweis“, Kreisen mit Tab von
Hand, Wischen auf dem Handy. Das Passwort aus `.env` passt zu keinem Konto der
Entwicklungsdatenbank; dafür gibt es `scripts/dev-passwort-neu.js`.

### 02.10.2026 – U0, Tag 4

**Code:**

| Datei | Inhalt |
|---|---|
| `src/components/ui/seitenkopf.tsx` | `Seitenkopf`: Pfad (Breadcrumb als Eigenschaft, letzter Eintrag = Seite), Titel als `h1` mit `SEITENTITEL_ID` und `tabIndex={-1}`, Unterzeile, Zustand, Primärknopf, „…“-Menü auf Radix Dropdown (`MenuePunkt`: Aktion oder Verweis, `kritisch`, `gesperrt`, Symbol); Tabelle `MENUE_FARBEN` |
| `src/components/ui/segment.tsx` | `Segment`: Auswahlgruppe mit zwei bis fünf Sichten, optional Zähler; Pfeiltasten, Pos1, Ende; Tabelle `SEGMENT_FARBEN` |
| `src/app/(portal)/ui-muster/` | Der Kopf der Musterseite IST jetzt der Seitenkopf (mit Menü und einer Rückfrage aus dem Menü); neue Gruppe „Segment-Schalter“ |
| `src/__tests__/components/ui-seitenkopf.test.tsx` | 15 Tests: Pfad, Titel als Ersatzziel, Menü (Reihenfolge der Ereignisse, Escape, gesperrter Punkt, Dialog aus dem Menü), Segment (Gruppe, Tastatur, Zähler), axe |
| `ui-kontrast.test.ts`, `ui-musterseite.test.tsx` | Paare aus `SEGMENT_FARBEN` und `MENUE_FARBEN`; Kopf und Segment auf der echten Seite |

**Entscheidungen beim Bauen** (Abweichungen stehen in Abschnitt 5):
- **Die Grenze von Tag 3 ist gelöst:** Ein Menüpunkt läuft erst, NACHDEM das Menü geschlossen
  ist und der Fokus wieder auf dem „…“-Knopf liegt (`onCloseAutoFocus`, dann ein Takt). Ein
  daraus geöffneter Dialog merkt sich so den „…“-Knopf und gibt den Fokus dorthin zurück. Im
  Test und im Browser belegt.
- Der Titel ist zugleich das Ersatzziel für den Fokus (`<Dialog fokusZiel={SEITENTITEL_ID}>`).
- Der Kopf liest nichts aus der Adresse (E4); der letzte Pfadeintrag ist nie ein Verweis,
  auch wenn er ein `href` trägt.
- Ein gesperrter Menüpunkt bleibt sichtbar und wird abgeblendet (wie der gesperrte Knopf).
  `text-ink-3` kam dafür nicht in Frage – die Sperrklinke hält die Klasse auf Stand 0.
- Der Segment-Schalter rollt auf schmalen Bildschirmen waagerecht; der Fokusring liegt innen,
  damit ihn der Rollbereich nicht abschneidet. Ein Klick auf die gewählte Sicht meldet nichts.
- axe meldet für das offene Menü `region` (es hängt in einem Portal außerhalb von `main`).
  Das ist eine Empfehlung, kein WCAG-Kriterium; der Test lässt genau diese Regel beim offenen
  Menü aus und prüft das Menü selbst zusätzlich.

**Geprüft:** `npm run pruefen` (Typen, Lint, 185 Suiten, 4.734 Tests). Im Browser auf
`/ui-muster` (1104 px und 375 px): Kopf mit Pfad, Zustand, Primärknopf und Menü; Menü öffnet,
kritischer und gesperrter Punkt sind erkennbar; „Rückfrage aus dem Menü …“ öffnet den Dialog,
Escape schließt, Fokus liegt danach auf „Weitere Aktionen“; Segment wechselt die Sicht. Bei
375 px rutschen die Aktionen unter den Titel, der Segment-Schalter rollt (405 px Inhalt in
311 px), die Seite selbst wird nicht breiter.

**Nicht geprüft:** Pfeiltasten im Menü und im Segment von Hand, Windows-Kontrastmodus (die
Klassen für die gewählte Sicht sind dort ungetestet), `npm run build`.

**Bekannte Grenzen:**
- Menüpunkte ohne Symbol stehen neben solchen mit Symbol nicht in einer Flucht – in einem
  Menü entweder alle mit oder alle ohne Symbol.
- Die Seite hat mit dem alten Portal-Kopf zwei `h1` („HR-Portal“ und den Seitentitel). Das
  bestand schon vorher und fällt mit U1, wenn der Portal-Kopf neu gebaut wird.

**Sichtbare Änderung:** nur auf `/ui-muster`.

### 02.10.2026 – U0, Tag 5

**Code:**

| Datei | Inhalt |
|---|---|
| `src/components/ui/skelett.tsx` | `Skelett`: Ladezustand in der Form von `Gruppe`/`Zeile` (`art` `liste` oder `gruppe`, `zeilen`, `mitTitel`, `label`) |
| `src/components/ui/leerzustand.tsx` | `Leerzustand`: Symbol (lucide), Titel, ein Satz, höchstens ein Knopf; `mitFlaeche` für den Einsatz außerhalb einer Gruppe |
| `src/app/(portal)/ui-muster/` | Abschnitt „Ladezustand“ (Knopf schaltet zwischen Skelett und Inhalt um) und zwei Leerzustände („es gibt noch nichts“, „kein Treffer für den Filter“) |
| `ui-bausteine.test.tsx` | 9 neue Tests zu Skelett und Leerzustand |
| `ui-musterseite.test.tsx` | Ladezustand und Leerzustand auf der echten Seite; neuer Test „Vollständigkeit“: Jede Datei in `src/components/ui/` muss von der Musterseite eingebunden sein |

**Entscheidungen beim Bauen:**
- Das Skelett übernimmt Fläche, Haarlinien und Abstände der Gruppe wörtlich (ein Test
  vergleicht die Klassen). Die Balken sitzen in Kästen mit der Zeilenhöhe des Textes – der
  erste Wurf war je Zeile 2 px zu niedrig, die Seite sprang beim Umschalten um 6 px. Jetzt
  gemessen: Skelett und Inhalt 182 px (Liste) und 134 px (Gruppe), jeweils gleich.
- Die Breiten der Balken wechseln nach festem Muster, nicht zufällig (Server und Browser
  zeichnen dasselbe). Sie pulsieren nur, wenn das System Bewegung erlaubt.
- Der Titel des Leerzustands ist keine Überschrift: Er steht in einer Gruppe, deren Titel
  den Bereich schon benennt.
- Skelett und Leerzustand sind keine Client-Komponenten; sie lassen sich aus
  Server-Komponenten samt Symbol einbinden.
- „Musterseite vollständig“ hält jetzt ein Test fest, nicht die Erinnerung (Regel 6).

**Geprüft:** `npm run pruefen` (Typen, Lint, 185 Suiten, 4.745 Tests). Im Browser auf
`/ui-muster`: Skelett in beiden Formen, Umschalten auf den Inhalt ohne Sprung (Höhen
gemessen), beide Leerzustände.

**Nicht geprüft:** „Bewegung reduzieren“ im System, `npm run build`.

**Nachtrag (Commit danach):** Der Commit von Tag 5 ging hinaus, obwohl der letzte Gesamtlauf
rot war – die Befehle waren mit `;` statt `&&` verkettet. Ursache der roten Tests: Der
axe-Lauf über die ganze Musterseite braucht im vollen Lauf länger als die 5 s Vorgabe (der
Rechner war zusätzlich mit dem Entwicklungsserver belegt, der Gesamtlauf dauerte 80–110 s
statt 40 s); ein Test lief in die Zeitgrenze und riss den nächsten mit („Axe is already
running“). `ui-musterseite.test.tsx` hat jetzt 30 s Zeitgrenze. Danach zweimal in Folge
grün (185 Suiten, 4.745 Tests). In den roten Läufen fielen unter derselben Last auch zwei
Tests auf, die nichts mit dem Umbau zu tun haben (PDF-Export der Checkliste, Waisen der
Nachforderung, beide „Exceeded timeout“); sie sind unverändert und ohne Last grün.

**Sichtbare Änderung:** nur auf `/ui-muster`.

### 02.10.2026 – U0, Tag 6 (Abnahme)

**Abnahme nach Feinplan, Abschnitt 7:**

| # | Punkt | Ergebnis |
|---|---|---|
| 1 | `npm run pruefen`, `npm run build` | beide grün. Der Build lief zum ersten Mal (vorher belegte immer ein fremder Entwicklungsserver den Ordner); `/ui-muster` 31,6 kB. |
| 2 | Musterseite zeigt alle Bausteine; Screenshots in drei Breiten | `screenshots/ui-muster-1440.png`, `-1366.png`, `-390.png` (ganze Seite). Bei keiner Breite ist die Seite breiter als das Fenster. |
| 3 | Fünf bestehende Seiten vorher/nachher gleich | Anmeldung, Onboarding-Liste, Onboarding-Detail, Einstellungen, Fragebogen (Hinweisseite ohne gültigen Link): **Bildpunkt für Bildpunkt gleich** bei 1440 px. Verfahren unten. |
| 4 | Tastaturprobe von Hand | offen – Dialog, Menü und Segment sind per Test und im Browser per Skript geprüft, aber nicht von einem Menschen mit der Tastatur. |

**Verfahren zu Punkt 3** (`scripts/ux-abnahme.js`, neu): Außerhalb der neuen Bausteine und der
Musterseite unterscheidet sich `ux-umbau` von `main` in genau drei Dateien, die bestehende
Seiten erreichen – `globals.css`, `(portal)/layout.tsx`, `lib/utils.ts`. Für „vorher“ wurden
diese drei im laufenden Entwicklungsserver kurz auf den Stand von `main` gesetzt
(`git checkout main -- …`), fotografiert und zurückgesetzt. Gegenprobe: Eine absichtliche
Änderung (`letter-spacing` am `body`) meldet der Vergleich auf allen fünf Seiten.
Einschränkung: Die beiden Diagramme der Onboarding-Liste zeichnet der Browser ohne Fenster
mal klein, mal groß – auch bei zwei Aufnahmen DESSELBEN Stands. Das Paar „vorher“ gegen die
zweite Nachher-Aufnahme ist vollständig gleich; wo es abweicht, liegt die Abweichung allein
im Diagrammbereich. Die Bilder der bestehenden Seiten liegen nicht im Repository (Namen aus
der Entwicklungsdatenbank).

**Bei der Abnahme gefunden und behoben:**
- Bei 390 px brach die Statuspille „Überfällig“ mitten im Wort um („Überfälli-g“), ebenso die
  Beschriftung „Bankverbindung“. Pille und Beschriftung brechen jetzt zwischen den Wörtern
  (`wrap-break-word`); der Wert einer Zeile weicht weiter an jeder Stelle aus. Tests angepasst.

**Neues Skript `scripts/ux-abnahme.js`:** `muster` (Musterseite in drei Breiten), `seiten`
(fünf bestehende Seiten), `vergleich` (Bildpunkte zweier Ordner). Drei Lehren stehen im
Skript: erst warten, bis die nachgeladenen Daten stehen; dann auf die Diagramme; erst dann
Bewegung einfrieren. Für spätere Pakete wiederverwendbar. Braucht `puppeteer-core`
(`npm install --no-save`, steht nicht in `package.json`).

**Anmeldung für die Aufnahmen:** Testkonto `claude-test-admin@beispiel.invalid` der
Entwicklungsdatenbank; sein Passwort wurde dafür mit `scripts/dev-passwort-neu.js` mehrfach
neu gesetzt und nirgends gespeichert.

**Geprüft:** `npm run pruefen` nach der Umbruch-Korrektur; Build; Bilder gesichtet.

**Damit ist U0 gebaut.** Nichts davon ist für das Personalbüro sichtbar (nur `/ui-muster`).

**Als Nächstes:** Tastaturprobe von Hand; Push nach Freigabe; Feinplan U1 (Rahmen: Kopf,
Breadcrumb, neue Adressen) – vor dem ersten Code. Optional vorher ein Code-Review über Tag 3
bis 6.

### 02.10.2026 – Feinplan U1 (Entwurf)

Die Tastaturprobe zu U0 hat der Projektverantwortliche am 02.10.2026 auf `/ui-muster`
gemacht („funktioniert jetzt“ – die Seite hing zuvor kurz, während der Entwicklungsserver neu
übersetzte).

`u1-feinplan.md` geschrieben, nach einer Bestandsaufnahme im Code:
- Der Kopf wird heute von 29 Seiten einzeln eingebunden; „Dashboard“ ist auch im BEM markiert;
  der Rollenname kennt nur drei Rollen (Einrichtungsleitung und Führungskraft heißen
  „Sachbearbeiter“); zwei `h1` je Seite.
- 57 Dateien nennen `/dashboard…` (17 × `redirect`, 9 × `router.push`, 30 × `href`, dazu
  fünf Stellen, die `portalLink` für Mails bauen).
- `/bem/einwilligung` ist eine öffentliche Seite und liegt schon heute unter `/bem` – die
  neue BEM-Adresse darf sie weder schützen noch umleiten.
- Die Anmeldeseite liegt in derselben Layout-Gruppe wie das Portal; für einen Kopf im Layout
  muss sie in eine eigene Gruppe (Adresse bleibt).
- Nebenbefund: „Formulare“ steht bei der Sachbearbeitung im Menü, die Middleware lässt sie
  aber nicht auf `/vorlagen` (Frage F3).

**Vorschlag zum Zuschnitt (weicht vom Plan ab, Frage F1):** U1 ändert nur Kopf und Adressen.
Seitenkopf-Baustein auf den Seiten, einheitliche Breite und Suche kommen mit den
Modul-Paketen bzw. nach dem Pilot – sonst würde U1 jedes Modul anfassen, was die Leitplanke
vor dem Pilot ausschließt.

**Freigegeben am 02.10.2026:** F1–F4 wie vorgeschlagen (Abschnitt 4, „Zum Feinplan U1“).

**Als Nächstes (U1, Tag 1):** `src/lib/adressen.ts` mit Tests, dünne Seiten unter
`/vorgaenge` und `/bem`, Weiterleitung in der Middleware, alle Verweise umstellen,
Wächter-Test.

### 02.10.2026 – U1, Tag 1 (Adressen)

**Code:**

| Datei | Inhalt |
|---|---|
| `src/lib/adressen.ts` | neu, rein: `vorgangPfad`, `vorgangslistePfad`, `bemPfad`, `BEM_STATISTIK_PFAD`, `alteAdresse` (Übersetzung jeder alten Adresse), `istBemPortalPfad`, `istVorgaengePfad`, `unter` |
| `src/app/(portal)/vorgaenge/…` | neu: `page.tsx` (leitet auf die Onboarding-Liste), `[modul]/page.tsx` (Liste mit Reitern), sechs dünne `<modul>/[id]/page.tsx` |
| `src/app/(portal)/bem/…` | neu: `page.tsx`, `[id]/page.tsx`, `statistik/page.tsx` |
| `src/app/(portal)/dashboard/**/page.tsx` | entfernt (10 Dateien); die 48 übrigen Dateien der Module bleiben dort |
| `src/middleware.ts` | alte Adresse → 308 auf die neue, vor allem anderen; Sitzungsprüfung für `/vorgaenge` und `/bem` (ohne `/bem/einwilligung`); BEM-Beauftragte nur `/bem…` |
| 43 Dateien unter `src/app/(portal)/` und `src/components/` | Verweise (`href`, `router.push`, `redirect`) über `adressen.ts` |
| `src/lib/laeufe/bem-fristen.ts`, `dokument-ablauf.ts`, `vertragsende-erinnerungen.ts`, `src/lib/psi-fristen-mail.ts`, `src/lib/unterlagen-onboarding.ts` | `portalLink` der Mails über `adressen.ts` |
| `src/lib/events.ts` | Beispiel-Adressen der Vorschau |
| `src/components/portal-header.tsx` | nur die neuen Adressen und ein Aktiv-Vergleich auf ganze Pfadteile – die Datei entfällt an Tag 2 |
| `src/__tests__/lib/adressen.test.ts` | neu, 50 Tests: Adressen bauen, jede alte Adresse, Middleware, drei Wächter |
| 14 bestehende Testdateien | erwarten die neuen Adressen |
| `scripts/ux-abnahme.js` | neue Adressen |

**Vorgezogen von Tag 3:** Die Modul-Reiter der Vorgangsliste sind schon echte Adressen
(`/vorgaenge/<modul>`), tragen `aria-current="page"` und rollen waagerecht – die Liste
brauchte ohnehin eine neue Seiten-Datei.

**Entscheidungen beim Bauen:**
- Sechs feste Ordner `vorgaenge/<modul>/[id]/` statt eines `vorgaenge/[modul]/[id]/`: Eine
  gemeinsame Seite hätte alle sechs Detailansichten in ein Paket gezogen. Ein Wächter-Test
  hält die Ordner gegen `VORGANGS_MODULE`.
- Die Weiterleitung steht ganz vorn in der Middleware und fragt keine Sitzung ab; das Ziel
  prüft sie selbst.
- Modulnamen aus `?tab=` und aus dem Pfad werden nur über eigene Einträge der Tabelle
  aufgelöst (`Object.hasOwn`) – `?tab=constructor` erfindet keine Adresse.
- `vorgangPfad` und `bemPfad` kodieren die Kennung (`encodeURIComponent`).
- Der Wächter sucht `/dashboard` als ganzen Pfadteil; erlaubt bleiben die Schnittstelle
  `/api/dashboard/…` und der Ordner `(portal)/dashboard/`.

**Geändertes Verhalten:**
- Alle Verweise im Portal und in **neuen** E-Mails zeigen auf die neuen Adressen; alte
  Adressen leiten weiter.
- Die Sammelmail `contract-end-unbearbeitet` verwies bisher auf die Onboarding-Liste
  (`/dashboard`); jetzt auf die Vertragsende-Liste (`/vorgaenge/vertragsende`) – so stand es
  schon im Beispiel der Vorlagen-Vorschau.
- „Dashboard“ im alten Kopf ist nicht mehr markiert, wenn man im BEM ist (Nebenwirkung der
  neuen Adressen; der Kopf selbst kommt an Tag 2).

**Mail-Ereignisse mit neuer Adresse im `portalLink`** (Texte unverändert, niemand muss eine
Vorlage zurücksetzen): `bem-frist-erinnerung`, `dokument-ablauf-warnung`,
`dokument-abgelaufen`, `contract-end-eskalation`, `contract-end-unbearbeitet`,
`psi-deadline-warning` (Liste der Vorgänge), `unterlagen-vollstaendig`,
`unterlagen-frist-verstrichen`. Webhook-Abnehmer bekommen dieselbe neue Adresse.

**Geprüft:** `npm run pruefen` (Typen, Lint, 186 Suiten, 4.795 Tests). Im Browser
(angemeldet): `/dashboard?tab=contract-end` → `/vorgaenge/vertragsende` mit markiertem Reiter;
`/dashboard/<id>?tab=dokumente` → `/vorgaenge/onboarding/<id>?tab=dokumente`;
`/dashboard/bem` → `/bem`; `/vorgaenge` → `/vorgaenge/onboarding`; `/vorgaenge/gibt-es-nicht`
zeigt „Seite nicht gefunden“.

**Nicht geprüft:** die übrigen fünf Detailseiten und die BEM-Statistik im Browser (nur über
Typprüfung und Wächter-Test); Anmeldung als BEM-Beauftragte (nur im Middleware-Test);
`npm run build`; `scripts/ux-screenshots.js` und `handbuch-screenshots.js` nennen noch die
alten Adressen (funktionieren über die Weiterleitung, Umstellung an Tag 3).

**Als Nächstes (U1, Tag 2):** `src/lib/navigation.ts`, `PortalKopf` im Layout, Anmeldeseite
in eigene Gruppe, Kopf aus 29 Seiten entfernen, „Formulare“ für die Sachbearbeitung
ausblenden.

### 02.10.2026 – Dritte Durchsicht (Code-Review „high“) nach U1 Tag 1

Umfang: alles Ungepushte (U0 Tag 3 bis 6, U1 Tag 1). Zehn Befunde, alle behoben.

| # | Befund | Wie behoben |
|---|---|---|
| 1 | Gesperrter Menüpunkt mit Adresse navigierte trotzdem | wird nicht mehr als Verweis gezeichnet |
| 2 | Fehlermeldungen überlebten das Abmelden (Speicher auf Modulebene) | Anbieter räumt beim Aushängen ab; „Abmelden“ räumt zusätzlich ab |
| 3 | Alter Kopf: „BEM“ im Handy-Menü auch auf `/bem-vorlagen` markiert | entfällt mit dem neuen Kopf (eine Aktiv-Regel, ganze Pfadteile) |
| 4 | Meldung bei offenem Dialog mit der Tastatur nicht erreichbar | die Zeit aller Meldungen hält an, solange ein Dialog offen ist |
| 5 | `aria-busy` am Skelett hielt die Ansage zurück | entfernt |
| 6 | Dialog-Beschreibung in einem `<p>`: Absätze/Listen darin ungültig | `div` |
| 7 | „Rückgängig“ bekam das Klick-Ereignis als Argument | Aufruf ohne Argument |
| 8 | `robots.txt` kannte `/vorgaenge/` und `/bem/` nicht | ergänzt |
| 9 | Listen bauten Vorgangsadressen selbst (`detailUrlPrefix` + Kennung) | `detailPfad: (id) => vorgangPfad(…)` |
| 10 | Skripte mit alten Adressen; Wächter sah `scripts/` nicht | vier Skripte umgestellt (auch die n8n-Generatoren), Wächter liest `scripts/` mit |

Zu jedem Befund außer 3 und 8 gibt es einen Test. Commit `8874a30`.

### 02.10.2026 – U1, Tag 2 (Kopf)

**Code:**

| Datei | Inhalt |
|---|---|
| `src/lib/navigation.ts` | neu, rein: `NAVIGATION` (Punkte, Adressen, Rollen), `sichtbarePunkte`, `aktiverPunkt`, `ROLLEN_NAMEN`, `rollenName` |
| `src/components/rahmen/portal-kopf.tsx` | neu: `PortalKopf` auf den neuen Tokens, Menüs auf Radix, Symbole aus lucide, Sprunglink, Handy-Menü, BEM-Zähler; Tabelle `KOPF_FARBEN` |
| `src/components/portal-header.tsx` | entfernt |
| `src/app/(portal)/layout.tsx` | liest die Sitzung, bindet den Kopf einmal ein, `#inhalt` als Ziel des Sprunglinks |
| `src/app/(anmeldung)/login/` | Anmeldeseite in eigener Gruppe ohne Kopf (Adresse bleibt `/login`) |
| 28 Dateien unter `src/app/(portal)/` | Einbindung des Kopfs entfernt (40 Stellen) |
| `src/lib/seite-laden.ts` | neu: `seiteNeuLaden` – volles Laden beim An- und Abmelden |
| `src/app/globals.css` | `.portal-inhalt .min-h-screen` zieht die Höhe des Kopfs ab |
| neun Verwaltungs- und Vorlagenseiten | Seitentitel `h2` → `h1` (gleiche Klassen, gleiches Aussehen) |
| `vorgaenge/[modul]/page.tsx` | unsichtbare `h1` „Vorgänge: <Modul>“ |
| `navigation.test.ts`, `portal-kopf.test.tsx` | neu (38 und 14 Tests) |
| `ui-kontrast.test.ts` | Farbpaare des Kopfs |
| `ui-sperrklinke.stand.json` | zwei Inline-SVG weniger (148) |

**Sichtbare Änderungen – auf JEDER Seite hinter der Anmeldung:**
- Neuer Kopf: schmaler (`6xl`), ruhiger, aktiver Punkt hellgrau hinterlegt statt dunkel
  gefüllt. „Dashboard“ heißt „Vorgänge“. Schloss-Symbol statt Emoji am BEM.
- Rollenname oben rechts für alle Rollen: Administration, HR-Leitung, HR-Sachbearbeitung,
  Einrichtungsleitung, Führungskraft, BEM-Beauftragte:r. Vorher: „Administrator“,
  „HR-Leitung“, sonst immer „Sachbearbeiter“.
- Sachbearbeitung: Im Menü „Vorlagen“ steht nur noch „Brief-Vorlagen“ („Formulare“ führte
  ohnehin zurück zur Liste, U1-F3).
- Am Handy: Menüknopf mit einer Liste statt einer Reihe kleiner Knöpfe.
- Nach dem An- und Abmelden lädt die Seite einmal ganz neu.

**Entscheidungen beim Bauen** (Abweichungen stehen in Abschnitt 5):
- Der Kopf zeigt nur, was die Rolle öffnen kann: `navigation.test.ts` ruft die echte
  Middleware für jeden sichtbaren Punkt jeder Rolle auf.
- Die Seiten tragen weiter `min-h-screen`. Mit dem Kopf darüber wäre jede Seite um dessen
  Höhe zu hoch gewesen; eine Regel in `globals.css` zieht 4 rem + 3 px ab. Gemessen: Kopf
  67 px, Mindesthöhe 653 px bei 720 px Fenster. Entfällt mit dem Umbau der Seiten.
- Ohne Sitzung zeichnet das Layout keinen Kopf; die Seiten leiten selbst zur Anmeldung.
- Die Sitzungswarnung hängt jetzt einmal im Layout statt in jeder Seite.

**Geprüft:** `npm run pruefen` (Typen, Lint, 188 Suiten, 4.852 Tests). Im Browser (als
Super-Admin): Kopf auf Vorgangsliste, Einstellungen, BEM-Vorlagen, Checklisten; Menü
„Verwaltung“ zeigt fünf Punkte, auf `/bem-vorlagen` ist „BEM-Vorlagen“ aktiv und „BEM“
nicht; je Seite genau eine `h1`; keine zusätzliche Bildlaufleiste.

**Nicht geprüft:** An- und Abmelden im Browser (nur im Test – ich melde das Konto des
Projektverantwortlichen nicht ab); die übrigen fünf Rollen im Browser; Handy-Menü und
Aussehen als Bild (das Browser-Fenster war verdeckt, Bilder kamen nicht zustande);
`npm run build`. Alles Teil der Abnahme an Tag 3.

**Bekannte Grenzen:**
- Die Detailseiten von Onboarding, Offboarding und Vertragsende haben keine `h1` mehr (ihr
  Titel ist keine Überschrift). Vertragsende bekommt sie mit dem Pilot, die anderen mit U4.
- Kopf (`6xl`) und Seiteninhalt (`4xl` bis `7xl`) fluchten nicht – wie bisher, nur anders.
- `ROLE_LABELS` der Benutzerverwaltung nennt die Rollen noch anders („Super Admin“,
  „Sachbearbeiter“, „Vorgesetzter“); zusammengeführt wird das mit U6.

**Als Nächstes (U1, Tag 3):** Abnahme – Bilder des Kopfs in drei Breiten, Vergleich der
fünf Seiten (nur der Kopf darf abweichen), je Rolle anmelden, An-/Abmelden, Tastatur,
`npm run build`; HR-Handbücher bleiben bis U4 beim alten Kopf.

### 02.10.2026 – Vierte Durchsicht (Code-Review „high“) nach U1 Tag 2

Umfang: die Korrekturen der dritten Durchsicht und U1 Tag 2. Acht Befunde, alle behoben
(`fed608d`), zu jedem außer der Anmeldeseite ein Test.

| # | Befund | Wie behoben |
|---|---|---|
| 1 | „Abmelden“ ging auch dann zur Anmeldeseite, wenn der Server die Sitzung nicht beendet hatte | erst bei Erfolg; sonst bleibt die Seite stehen und meldet „die Sitzung besteht noch“ |
| 2 | Die Fragebogen-Vorschau bekam über das Layout den Portal-Kopf | eigene Gruppe `src/app/(portal-ohne-kopf)/`, Adresse und Zugang unverändert (Entscheidung des Projektverantwortlichen vom 02.10.2026) |
| 3 | Eine Meldung, die bei schon offenem Dialog entsteht, lief trotz der Pause ab | Pause wird bei jeder Änderung der Liste erneut gemeldet |
| 4 | Früh gemeldete Meldungen gingen im Strict Mode der Entwicklung verloren | Abräumen einen Takt nach dem Aushängen und nur, wenn kein Anbieter mehr hängt |
| 5 | Anmeldeknopf während des Neuladens wieder klickbar | bleibt nach Erfolg gesperrt |
| 6 | Das Logo führte BEM-Beauftragte auf `/vorgaenge` (wird umgeleitet) | `startAdresse(rolle)`: der erste Punkt, den die Rolle sieht |
| 7 | Zweite (und eine dritte, unbenutzte) Tabelle der Rollennamen | Benutzerverwaltung nutzt `rollenName()`; `USER_ROLE_LABELS` entfernt; Wächter-Test |
| 8 | Kein Test für „der Kopf hängt nur im Layout“ | Wächter in `navigation.test.ts` |

**Geändertes Verhalten:** Die Benutzerverwaltung nennt die Rollen jetzt wie der Kopf:
„Administration“ statt „Super Admin“, „HR-Sachbearbeitung“ statt „Sachbearbeiter“,
„Führungskraft“ statt „Vorgesetzter“. Eine unbekannte Rolle zeigt ihren Schlüssel, nicht mehr
„Sachbearbeiter“.

### 02.10.2026 – U1, Tag 3 (Abnahme)

**Abnahme nach Feinplan, Abschnitt 7:**

| # | Punkt | Ergebnis |
|---|---|---|
| 1 | `npm run pruefen`, `npm run build` | beide grün (188 Suiten, 4.869 Tests) |
| 2 | Alte Adressen landen auf den neuen | im Browser: `/dashboard`, `/dashboard?tab=contract-end`, `/dashboard/bem`, dazu (Tag 1) ein Vorgang mit `?tab=dokumente`; alle Zeilen der Tabelle im Test |
| 3 | Bildvergleich bei 1440 px, nur der Kopf darf abweichen | Anmeldung und Fragebogen: gleich. Onboarding-Detail: unterhalb des Kopfs gleich (Kopf 72 → 67 px, Seite 5 px kürzer). Einstellungen: unterhalb des Kopfs gleich bis auf 4 Zeilen direkt darunter – der Schatten des alten Kopfs, den der neue nicht hat – und drei einzelne Bildpunkte. **Onboarding-Liste: nicht bildgleich** (siehe unten). |
| 4 | Kopf in drei Breiten | `screenshots/u1-kopf-1440.png`, `-1366.png`, `-390.png`, `-390-menue.png` |
| 5 | Je Rolle angemeldet | alle sechs Rollen im Browser: sichtbare Punkte, Rollenname, Ziel des Logos und Landeseite stimmen; Sachbearbeitung wird von `/vorlagen` weitergeleitet, BEM-Beauftragte von `/vorgaenge` ins BEM |
| 6 | Tastatur | Sprunglink ist der erste Tab-Halt und führt zu `#inhalt`; Menü öffnet mit Enter, Pfeil bewegt den Fokus, Escape schließt und gibt den Fokus zurück |
| 7 | An- und Abmelden | nach dem Anmelden steht der Kopf sofort da; nach dem Abmelden Anmeldeseite ohne Kopf, `/vorgaenge` führt zur Anmeldung |

Dazu: die Fragebogen-Vorschau hat keinen Portal-Kopf; je Seite genau eine `h1` (geprüft
auf `/checklisten`); die Mindesthöhe der Seite ist um die 67 px des Kopfs gekürzt.

**Onboarding-Liste, nicht bildgleich:** Abweichend sind die beiden Diagramme (wie schon bei
U0 mal klein, mal groß gezeichnet) und in der Tabelle darunter die Lage der Spalten um einen
Bildpunkt. Die Vorher-Aufnahme stammt vom Vormittag; eine frische vom Stand vor U1 gibt es
nicht mehr, weil die Seiten umgezogen sind. Vermutete Ursache: geänderte Daten der
Entwicklungsdatenbank (die Spaltenbreite der Tabelle richtet sich nach dem Inhalt). Nicht
abschließend geklärt; am Aufbau der Liste hat U1 nichts geändert außer den Reitern.

**Neue Skripte:** `scripts/ux-abnahme-u1.js` (Rollen, An-/Abmelden, Tastatur, Adressen,
Bilder des Kopfs – setzt dafür nacheinander die Rolle des Testkontos und stellt
`SUPER_ADMIN` wieder her; nur lokal und nur für `@beispiel.invalid`).
`scripts/ux-abnahme.js vergleich` kann jetzt unterhalb des Kopfs vergleichen (dritter
Parameter: Höhe des alten Kopfs).

**Bei der Abnahme gefunden:**
- Die Vertragsende-Liste ist bei 390 px breiter als das Fenster (Filterzeile, Tabelle). Das
  liegt an der alten Liste, nicht am Kopf (der Kopf ist genau 390 px breit); U3 baut die
  Listen um.

**Nicht geprüft:** die HR-Handbücher (zeigen weiter den alten Kopf, Neubebilderung mit U4);
ein echter n8n-Ablauf mit `portalLink`; Windows-Kontrastmodus.

**Damit ist U1 gebaut.** Sichtbar für das Personalbüro: neuer Kopf, „Vorgänge“ statt
„Dashboard“, neue Adressen (alte leiten weiter), richtige Rollennamen.

**Als Nächstes:** Push nach Freigabe; Deploy von U0 + U1 mit Ankündigung; danach der
Prototyp-Tag (V0) als Voraussetzung für den Pilot Vertragsende (U2 + U4).

### 02.10.2026 – Feinplan Pilot Vertragsende (Entwurf)

[pilot-feinplan.md](pilot-feinplan.md) geschrieben, **nicht freigegeben, kein Code**. Gelesen
dafür: Plan (Abschnitte 4 D, 5, 6, 7), die Detailseite (910 Zeilen), die fünf Routen des
Moduls, Frist- und Warnregeln, Ereignisse, Stand der Sperrklinke.

**Kern des Entwurfs:** Prozessleiste als Baustein mit reinem Datenmodell `ProzessStand` (nur
die Zustände, die Vertragsende braucht) und einem Adapter je Modul; drei weitere Bausteine,
die fehlen (Reiter, Hinweis, Textfeld); neue Ansicht neben der Seiten-Datei, alte bleibt
unverändert; Vorschau-Schalter als Cookie (kein Schema-Delta); keine Mail- und keine
Word-Vorlage betroffen; sieben Tage.

**Befunde am Modul** (Feinplan, Abschnitt 9): `VERTRAG_ERSTELLT` setzt kein Code; Stornieren
gibt es nur in der Route; nach „keine Übernahme“ fehlt der Knopf zum Abschließen; „Anfrage
erneut senden“ setzt ohne Rückfrage zurück; ein überschrittenes Vertragsende zeigt keine Ampel.

**Nachtrag, selber Tag: freigegeben.** Alle neun Fragen entschieden (Abschnitt 4, P-F1 bis
P-F9). Ursprünglich offen waren:

**Offen:** Fragen F1–F9 (Schalter, Stornieren, Abschließen im Ablehnungsstrang, Hinweis bei
überschrittenem Vertragsende, Rückmelde-Adresse, klebende Leiste, Export der Statusübergänge,
Statustexte, Reihenfolge mit V0). Nicht committet.

### 02.10.2026 – Pilot, Tag 1 (Regeln)

**Gebaut** (noch nichts sichtbar):

- `src/lib/prozess/prozess-stand.ts` – Datenmodell der Prozessleiste (`ProzessSchritt`,
  `JetztDran`, `ProzessStand`, `schrittKurzform`).
- `src/lib/prozess/vertragsende.ts` – Adapter (`vertragsendeProzessStand`,
  `vertragsendeMenue`, `vertragsendePille`), Kataloge `VERTRAGSENDE_PILLE` und `MAV_PILLE`.
- `src/lib/contract-end-status.ts` – die Tabelle der Statusübergänge, aus der Route
  `api/contract-end/[id]` hierher verschoben (P-F7); Inhalt unverändert, die Route liest sie
  von dort.
- `src/__tests__/lib/prozess-vertragsende.test.ts` – 31 Tests, darunter die Gegenprobe:
  Jede angebotene Handlung nimmt die zuständige Route auch an.

**Von der Gegenprobe gefunden:** Der erste Entwurf bot „Erinnerung senden“ auch an, wenn der
Vorgang auf „Anfrage beim Vorgesetzten“ steht, ohne dass je eine Anfrage verschickt wurde;
die Route hätte mit 409 abgelehnt. Jetzt ist dann „Anfrage senden“ dran, bei abgelaufenem
Link „Anfrage neu senden“.

**Präzisierungen gegenüber dem Feinplan:** dort in Abschnitt 11 (Frist als eigenes Feld,
Berliner Kalendertage, eigenes Menü, gespiegelte Routenlisten).

**Geprüft:** `npm run pruefen` grün (189 Suiten, 4.900 Tests). Kein Build – es gibt noch
keinen Aufrufer in einer Seite.

**Außerdem aufgefallen, nicht angefasst:** `GET /api/contract-end/[id]` gibt den ganzen
Datensatz zurück, also auch `supervisorToken` (den Magic-Link der Führungskraft) – an alle
`PORTAL_ROLES`, auch an lesende Rollen. Gehört nicht zum Umbau; eigener Punkt für `main`.

**Als Nächstes:** Tag 2 – Bausteine Prozessleiste und Reiter auf der Musterseite.

### 02.10.2026 – Fünfte Durchsicht (Code-Review „high“) nach Pilot Tag 1

Umfang: Tag 1 des Pilots (`9d6baf4`). Acht Befunde, alle behoben, zu jedem ein Test. Die
Befunde waren nicht gegengeprüft (Stufe „high“ ohne Verifikationslauf); jeder hat sich beim
Beheben bestätigt.

| # | Befund | Wie behoben |
|---|---|---|
| 1 | Am Tag des Vertragsendes selbst fehlte die kritische Hervorhebung – die Ampel meldet an diesem Tag schon „außerhalb“, der Tag davor und der Tag danach waren kritisch | „heute“ zählt wie „überschritten“ als kritisch; Test über die Tage +3 bis −3 und zu zwei Uhrzeiten des letzten Tages |
| 2 | Die Pille sagte „Wartet auf Führungskraft“ über einem „Jetzt dran“, das HR zum Senden auffordert (Link abgelaufen oder nie verschickt) | Pille, aktiver Schritt und „Jetzt dran“ lesen EINE Lage (`lageVon`): Pille „Anfrage offen“ bzw. „Link abgelaufen“, der Schritt „Anfrage“ ist wieder aktiv |
| 3 | „… 2× erinnert, zuletzt “ ohne Datum, wenn der Zeitpunkt der letzten Erinnerung fehlt | Ein fehlendes oder unlesbares Datum fällt samt seinem Vorwort weg |
| 4 | Die Gegenprobe prüfte drei Routen gegen KOPIEN ihrer Statuslisten | Listen in `src/lib/contract-end-status.ts`; `/nicht-uebernehmen`, `/supervisor-link` und `/reminder` lesen sie von dort (freigegeben am 02.10.2026, Inhalt unverändert) |
| 5 | Die Gegenprobe kannte keine Lage mit schon verknüpftem Offboarding | 400 Lagen: Status × Stand der Anfrage × Offboarding × vier Nebenlagen; der Adapter bietet kein zweites Offboarding an, sondern führt zum vorhandenen |
| 6 | Der Schritt „Offboarding“ sprang in den Reiter Dokumente | Nur der Schritt „Vertrag“ trägt einen Reiter |
| 7 | Eigene Liste der Pillen-Töne neben der des Bausteins | Typ `StatusTon` aus `statuspille.tsx` (nur als Typ eingebunden) |
| 8 | Ein Test sortierte ein geteiltes Feld an Ort und Stelle | Kopie sortieren |

**Verschieben der Listen, abgesichert:** Zuerst je Route ein Test, der ausgeschrieben
festhält, was sie tut (welcher Status angenommen, welcher abgelehnt wird) – grün gegen die
unveränderten Routen, dann verschoben, wieder grün. Für `/supervisor-link` des Vertragsendes
gab es bisher gar keinen Test (`supervisor-link.test.ts` prüft die Route des Onboardings);
neu ist `contract-end-supervisor-link.test.ts`.

**Über die Befunde hinaus:**

- Bei abgelaufenem Link ist jetzt auch der **Schritt** „Anfrage“ wieder aktiv, nicht nur die
  Pille anders – sonst stünde in der Leiste „Rückmeldung · Führungskraft“ über einem „Jetzt
  dran“ bei HR. Ein Test hält über alle Lagen: Ton `wait` genau dann, wenn die Führungskraft
  dran ist; der aktive Schritt liegt bei dem, der dran ist.
- `VertragsendeStand.supervisorTokenExpiresAt` ist Pflichtfeld: Ein fehlender Wert zählt als
  abgelaufen; eine Liste, die das Feld nicht mitlädt, zeigte sonst jede offene Anfrage als
  abgelaufen.
- **`tageZwischen` ist unter Jest rund hundertmal langsamer als im Betrieb** (gemessen: 11 ms
  gegen 0,12 ms je Aufruf – die Funktion zählt jeden Monat seit dem Jahr 0, und Jest bremst
  solche Schleifen). Die erste Fassung der Gegenprobe lief damit über drei Minuten. Jetzt
  wird jede Lage einmal gerechnet (`PROBEN`): die Datei braucht allein rund 12 s, im
  Gesamtlauf rund 30 s. An der Hilfsfunktion selbst ist nichts geändert (gemeinsamer Code,
  gehört nach `main`).

**Geprüft:** `npm run pruefen` grün (190 Suiten, 4.936 Tests; keine neue Lint-Warnung). Kein
Build und keine Browserprobe: Der Adapter hat noch keinen Aufrufer in einer Seite, und die
drei Routen verhalten sich unverändert (ihre Tests).

**Nicht angefasst:** Dasselbe Statuspaar „Anfrage offen“ steht weiter im Formular der
Führungskraft (`api/vertrag-formular/[token]`) und im Erinnerungslauf; beide lesen die
gemeinsame Liste noch nicht. `GET /api/contract-end` und `GET /api/contract-end/[id]` geben
weiter `supervisorToken` an alle `PORTAL_ROLES` zurück (siehe Tag 1).

**Als Nächstes:** Tag 2 – Bausteine Prozessleiste und Reiter auf der Musterseite.

### 02.10.2026 – Pilot, Tag 2 (Bausteine Prozessleiste und Reiter)

**Gebaut:**

- `src/components/ui/prozessleiste.tsx` – zeichnet einen `ProzessStand`: Schritte als Punkte
  auf einer Linie, darunter „Jetzt dran“ mit Satz, bei wem, Unterzeile, Frist (dringend: Pille
  mit Wort) und den Knöpfen der Seite; am Ende „Abgeschlossen“ bzw. „Abgebrochen“.
- `src/components/ui/reiter.tsx` – `Reiter` und `ReiterInhalt` (Radix Tabs), gesteuert.
- Muster-Dateien `prozessleiste-muster.tsx` (acht Lagen aus dem echten Vertragsende-Adapter,
  festes Datum 26.09.2026) und `reiter-muster.tsx`; beide in `/ui-muster` eingebunden.
- `prozess-stand.ts`: `BEI_NAME` und `ENDE_NAME` (der Baustein führt keine Namen selbst);
  `schrittKurzform` liest `ENDE_NAME`.
- Tests `ui-prozessleiste.test.tsx` (72) und `ui-reiter.test.tsx` (32), Musterseiten-Test
  um beide erweitert; gemeinsamer Token-Leser `src/__tests__/hilfen/farb-tokens.ts` (vorher
  dreimal dieselbe Funktion) und ein Wächter: keine Farbtabelle eines Bausteins ohne Rechnung.

**Wie gebaut:** als Arbeitsablauf mit neun Agenten – je Baustein ein Erbauer und drei
Gutachter (Barrierefreiheit, Hausregeln, Korrektheit und Tests), danach ein Agent, der jeden
Befund zu widerlegen versuchte. Musterseite, Kontrasttest, Korrekturen und Dokumentation
danach von Hand. Git-Stand nach dem Lauf kontrolliert: nichts committet, nichts gepusht, nur
die erlaubten Dateien.

**Sechste Durchsicht (im Arbeitsablauf):** 17 Befunde, nach Gegenprüfung 8 eigenständige
bestätigt – alle behoben, je mit Test; die neuen Tests per Gegenprobe geprüft (Baustein
verfälscht → Test rot).

| # | Befund | Wie behoben |
|---|---|---|
| 1 | Reiter: Ein Mausklick rief `onWechsel` zweimal, sobald die Seite den neuen Wert nicht sofort zurückgibt (Reiter in der Adresse) – zwei Navigationen je Klick | Merker für das laufende Ereignis; der Test verlangt genau einen Aufruf, auch bei abgelehntem und verspätet übernommenem Wechsel |
| 2 | Reiter: Nach einem Wechsel von außen blieb der Tab-Halt auf dem zuletzt fokussierten Reiter – Umschalt+Tab aus dem Inhalt schaltete ungefragt zurück | `tabIndex` hängt an der Auswahl |
| 3 | Reiter: Bild-auf/Bild-ab sprangen zum ersten/letzten Reiter und schalteten den Inhalt um, statt die Seite zu rollen | Die beiden Tasten gehen nicht mehr an Radix |
| 4 | Prozessleiste: `ol` ohne `role="list"` – Safari mit VoiceOver sagt eine Liste ohne Zeichen nicht als Liste an („3 von 5“ entfiele) | `role="list"` |
| 5 | Prozessleiste: „übersprungen“ hing unter 640 px allein am gestrichelten Rand in `ink-3` (2,8:1) | Rand in `ink-2`; Kontrasttest für diesen Rand |
| 6 | Prozessleiste: Der Test hielt nur Punkt und Linie gegen die Farbtabelle – eine fest eingetragene Farbe an Frist oder Unterzeile wäre am Kontrasttest vorbeigelaufen | Test: keine Farbklasse am Markup vorbei an `PROZESS_FARBEN`; je Text sein Eintrag |
| 7 | Die Wörter für das Ende standen zweimal (`ENDE_NAME` und fest in `schrittKurzform`) | `schrittKurzform` liest `ENDE_NAME` |
| 8 | Musterseite: Im Beispiel „Link abgelaufen“ lag die Anfrage drei Wochen vor dem Anlegen | Anlagedatum des Beispiels berichtigt |

Widerlegt bzw. keine Mängel, aber offene Entscheidungen (stehen im Feinplan, Abschnitt 11):
was Sehende unter 640 px von den Schritten noch sehen; kein sichtbares Zeichen für einen
klickbaren Schritt am Handy; „sonst: Offboarding“ nach dem Abschluss.

**Abnahme im Browser** (Chrome über `puppeteer-core`, Testkonto der Entwicklungsdatenbank):

| Punkt | Ergebnis |
|---|---|
| Musterseite in 1440, 1366×768 und 390 px | Bilder neu: `screenshots/ui-muster-*.png`; in keiner Breite ist die Seite breiter als das Fenster |
| Prozessleiste bei 1440, 700 und 390 px | alle acht Lagen angesehen; Titel brechen um, nichts abgeschnitten; bei 390 px Punkte und Kurzform, Knöpfe unter dem Text |
| Höhe der Leiste bei 1440 px | 147 px (beendet) bis 249 px (mit „sonst“ und Frist) |
| Reiter mit der Tastatur | Pfeil rechts, Ende: Auswahl folgt dem Fokus; Bild-auf rollt die Seite (3198 → 2411 px), die Auswahl bleibt; Tab führt in den Inhalt, Umschalt+Tab zurück auf den gewählten Reiter |
| Reiter mit der Maus | ein Klick, ein Wechsel |
| Reiter bei 390 px | die Leiste rollt (421 px Inhalt in 358 px) |
| Schritt als Knopf | per Tab erreichbar, sichtbarer Fokusring (2 px), Enter und Klick melden den Reiter; Tab-Reihenfolge Schritt → Hauptknopf → Nebenknopf |
| Konsole | keine Fehler |

**Nicht geprüft:** Windows-Kontrastmodus (ließ sich in dieser Chrome-Steuerung nicht
nachstellen; die Klassen dafür stehen in beiden Bausteinen und sind getestet, gesehen hat sie
niemand), echter Screenreader, Safari.

**Geprüft:** Typen, Lint, alle Tests grün (192 Suiten, 5.043 Tests; keine neue Lint-Warnung).
Kein Build.

**Aufgefallen:** Solange unter `.claude/worktrees/` Arbeitskopien anderer Sitzungen liegen
(am 02.10. zwei: Token der Führungskraft, `tageZwischen`), nimmt `npm run pruefen` deren
Dateien mit – `tsconfig.json` schließt nur `node_modules` aus, Jest hat keine Ausnahme.
Geprüft wurde deshalb ohne diesen Ordner. Nicht geändert; gehört nach `main`.

**Als Nächstes:** Prototyp-Tag (V0) mit der Musterseite; danach Tag 3 (Bausteine Hinweis und
Textfeld, Detailseite lesend).

### 05.10.2026 – Push und Übergabe

Vor dem Push geprüft: Typen, Lint, alle Tests grün (192 Suiten, 5.043 Tests; ohne
`.claude/`, siehe 0.3). Gepusht: `ux-umbau` mit Feinplan, Tag 1, fünfter Durchsicht, Tag 2 und
diesem Logbuch-Eintrag. Abschnitt 0 für die nächste Sitzung neu geschrieben (Merge von `main`
mit sicheren Konflikten, `tageZwischen`-Branch, Arbeitskopien, Prototyp-Tag, Tag 3–7).

### 05.10.2026 – Merge von `main` (Token-Fix Vertragsende)

`git merge main` holt `6982015` und `3f6d3b0`: Der Token der Führungskraft (`supervisorToken`)
steht in keiner Antwort der HR-Routen mehr (`src/lib/contract-end-antwort.ts`,
`ohneVorgesetztenToken`), dazu die Tests `contract-end-detail.test.ts` und
`contract-end-antwort.test.ts`. Statt der angekündigten sechs Konflikte waren es vier; die Route
`supervisor-link` und der Test `contract-end-reminder-manual` hat Git selbst zusammengeführt.

| Datei | Konflikt | Lösung |
|---|---|---|
| `api/contract-end/[id]/route.ts` | Importzeile | beide: `ohneVorgesetztenToken` (main) und `CONTRACT_END_UEBERGAENGE` (wir) |
| `api/contract-end/[id]/nicht-uebernehmen/route.ts` | Importzeile | beide: `ohneVorgesetztenToken` und `CONTRACT_END_OFFBOARDING_AUS` |
| `contract-end-nicht-uebernehmen.test.ts` | zwei neue Testfälle an derselben Stelle | beide hintereinander (Statusliste; kein Token in der Antwort) |
| `contract-end-supervisor-link.test.ts` | beide Seiten neu angelegt (add/add) | Fassung von `main` als Grundlage, unsere Fälle (Rechte und Mandant, gesperrte und mögliche Status, Listen decken alle Status ab) unverändert dazu; Token-Attrappe einheitlich die von `main` (`geheimer-magic-link-token`, Ablauf 01.11.2026) |

Gegenprobe: Gegenüber `main` bleiben in den Routen nur unsere Statuslisten übrig, gegenüber
`ux-umbau` nur die Änderungen von `main`; kein Testfall einer Seite fehlt.
`supervisorTokenExpiresAt` steht weiter in der Antwort von `GET /api/contract-end/[id]`
(`contract-end-detail.test.ts` prüft es; der Adapter braucht es). Keine Oberfläche des
Vertragsendes liest `supervisorToken`. Typen, Lint und alle Tests grün (194 Suiten, `main`
bringt zwei neue; ohne `.claude/`, siehe 0.3). Die Sperrklinke brauchte keinen neuen Stand.

**Falle beim Prüfen:** `npx jest --testPathIgnorePatterns ".claude" <muster>` nimmt die Muster
dahinter als weitere AUSNAHMEN – es läuft dann alles außer den gesuchten Tests. Mit
Gleichheitszeichen und `--` schreiben: `npx jest --testPathIgnorePatterns=".claude" -- <muster>`.

### 06.10.2026 – `tageZwischen` nach `main`, Merge nach `ux-umbau`

Entscheidung des Projektverantwortlichen: der Branch `perf/tagezwischen-direkte-rechnung`
(`232579e`, `099680d`) kommt nach `main`. Merge-Commit `aea163a` auf `main` (konfliktfrei –
der Branch berührt nur `minijob-fristen.ts` und dessen Test, `main` seit dem Abzweig nur
Vertragsende-Routen), danach `git merge main` in `ux-umbau` (`984fbee`). Der
Jest-Gesamtlauf dauert jetzt rund 34 s statt 100 s. Die Hinweise „kostet unter Jest rund
10 ms je Aufruf“ sind gestrichen (Kommentare über `PROBEN` in `prozess-vertragsende.test.ts`
und über `LAGEN` in `prozessleiste-muster.tsx`, Punkt „Prozess-Stand“ in CLAUDE.md); das
einmalige Rechnen der Lagen bleibt, jetzt begründet damit, dass alle Tests dieselben Stände
prüfen. Der Branch ist gelöscht (in `main` enthalten). Arbeitskopien: siehe 0.2, Punkt 4.

### 06.10.2026 – Pilot, Tag 3, erster Teil (Bausteine Hinweis und Textfeld)

Der Prototyp-Tag hat noch nicht stattgefunden. Entscheidung des Projektverantwortlichen: die
beiden Bausteine, die nicht an seinen Fragen hängen, schon jetzt bauen; an der Seite nichts.

- **`src/components/ui/hinweis.tsx`** – Kasten für eine Aussage über der Arbeit; Töne
  `critical`/`wait`/`info` aus `HINWEIS_TOENE` (Fläche, Text, Symbolfarbe, Standardsymbol:
  `AlertCircle`, `Clock`, `Info`); Titel Pflicht; höchstens ein Knopf; `ansagen` nur bei
  `critical` (dann `role="alert"`, sonst Bereich mit Überschrift); `ebene` wie bei der `Gruppe`.
- **`src/components/ui/textfeld.tsx`** – Beschriftung sichtbar und Pflicht; `hilfe`, `fehler`
  über `aria-describedby` (Reihenfolge Hilfe, Fehler, eigene des Aufrufers); `aria-invalid`
  und roter Rand nur bei nicht leerem Fehler; Typen `text`/`email`/`tel`/`url`; Farben aus
  `TEXTFELD_FARBEN`.
- **Musterseite:** Abschnitt „Hinweise“ (je Ton ein Beispiel aus dem Vertragsende, dazu
  „Speichern versuchen“ → angesagter Hinweis mit „Erneut versuchen“) und Gruppe „Textfeld“
  (Prüfung beim Absenden, stehender Fehler, Platzhalter, gesperrt). Die Titel der Hinweise
  sind `h3`; der Musterseiten-Test verlangte bisher „keine `h3`“ und prüft jetzt die
  eigentliche Regel: keine Ebene übersprungen.
- **Tests:** `ui-hinweis-textfeld.test.tsx` (27 Fälle, axe in jeder Zusammenstellung, Markup
  benutzt die Tabellen); `ui-kontrast.test.ts` rechnet beide Tabellen (Text 4,5:1 auf der
  getönten Fläche über Karte und Seitengrund, Symbole und Ränder 3:1, gesperrtes Feld) und
  hält fest, dass `ink-2` auf den Hinweis-Flächen zu schwach wäre.
- Typen, Lint, alle Tests grün (195 Suiten, 5.116 Tests, 35 s; ohne `.claude/`, siehe 0.3).
  Die Sperrklinke brauchte keinen neuen Stand.

**Lokal in Docker:** Auf Wunsch des Projektverantwortlichen läuft `ux-umbau` als eigener
Docker-Stapel unter `http://localhost:3100`; Aufbau und Fallen in 0.6.

### 06./07.10.2026 – Pilot, Tag 3 Rest bis 5 (Seite, Dialoge, Schalter, Testdaten)

Der Projektverantwortliche hat die Bausteine in Docker angesehen und entschieden, die Seite
schon vor dem Prototyp-Tag zu bauen (P-F9b, Abschnitt 4). Vorgehen: die gemeinsamen
Grundlagen von Hand (`typen.ts`, `aufrufe.ts`, `src/lib/ansicht.ts`,
`src/lib/prozess/vertragsende-hinweise.ts`; im Adapter `tageText` und `entfristungsWarnung`
exportiert), dann ein Arbeitsablauf mit fünf Agenten (Ansicht; Schalter samt Seite;
Regeltests; Testdaten-Skript; danach Seitentest), dann Durchsicht und Codereview.

**Gebaut** (Einzelheiten und Regeln in CLAUDE.md, Abschnitt „Oberfläche“, Punkt „Neue
Detailseite Vertragsende …“):
- Seitenkopf mit Pfad, Name als `h1`, Unterzeile, EINER Pille, Menü „…“; Prozessleiste mit
  „Jetzt dran“ und den Knöpfen; Hinweise über allen Reitern; Reiter Übersicht (Person und
  Vertrag, Führungskraft, Mitarbeitervertretung mit „Stand setzen …“, Offboarding),
  Vertragsdaten (Leerzustand), Dokumente (bestehende Karten), E-Mails (nur `HR_EDIT_ROLES`).
- Sieben Dialoge: Anfrage senden, Anfrage neu senden, Offboarding anlegen, Vertrag erfassen,
  Abschließen (nennt offene Punkte, sperrt nicht), Stornieren (P-F2), Stand der
  Mitarbeitervertretung (Auswahl statt vier sofort speichernder Knöpfe). „Erinnerung senden“
  ohne Rückfrage.
- Laden mit Skelett, Ladefehler als angesagter Hinweis mit „Zur Liste“; nach einer Handlung
  stilles Neuladen.
- Vorschau-Schalter als schmale Zeile über beiden Ansichten; die alte Ansicht ist unverändert.
- `scripts/vertragsende-testdaten.js` mit zehn Lagen; in der Dev-Datenbank angelegt
  (Mandant 712: VE-2026-GSH-T01 bis T10, OFF-2026-GSH-T07).
- Neue Tests: `vertragsende-detail.test.tsx` (Seitentest mit axe, je Lage, Rechte, jeder
  Dialog gegen die Aufruf-Tabelle, Fokus, Reiter, Laden), `vertragsende-ansicht-schalter.test.tsx`,
  `vertragsende-hinweise.test.ts`, `ansicht.test.ts`, `vertragsende-seite-regeln.test.ts`
  (u. a. Gegenprobe der Aufrufe gegen den Quelltext der alten Ansicht), `ui-textverweis.test.tsx`;
  erweitert: `prozess-vertragsende.test.ts`, `contract-end-detail.test.ts`.

**Befund beim Bau:** Die alte Ansicht (und der Feinplan) sagten bei „Anfrage erneut senden“,
begonnene Eingaben der Führungskraft würden zurückgesetzt – stimmt nicht (siehe Abschnitt 5).
Zwei Agenten fanden unabhängig einen Fehler in `reiterAusSuche` (`?tab=constructor` traf
`Object.prototype`) – behoben mit `Object.hasOwn`.

**Siebte Durchsicht** (06.10.2026, vier Blickwinkel – Fachlogik, Barrierefreiheit, Hausregeln,
Zustände –, je ein Skeptiker): 20 Befunde, 13 bestätigt (drei davon derselbe), alle behoben
und von einem weiteren Agenten mit Gegenprobe nachgeprüft: Vorstand-Hinweis ohne Übernahme;
„Link wird ungültig“ bei schon abgelaufenem Link (neu im Adapter:
`fuehrungskraftKannAntworten`); Formatfehler der Adresse nicht angesagt; Überschriften
sprangen in Dokumente/E-Mails von `h1` auf `h3`; Test zum verschwundenen Auslöser prüfte den
falschen Weg; Betriebsstätte immer „—“ (Route additiv); Reiter nach Zurück/Vor falsch;
veralteter Stand nach gescheitertem Neuladen bedienbar; Menü während der Erinnerung bedienbar;
Kettenbefristung nach dem Ende (Kommentar und Test). Verworfen u. a.: „Mail gesendet“, obwohl
die Routen das Versandergebnis verwerfen (bestehende Lücke der Routen → Nebenaufgabe).

**Codereview** (07.10.2026, Stufe „xhigh“): 13 Befunde. 12 behoben und nachgeprüft:
Handlungen während des stillen Neuladens auf altem Stand bedienbar (→ `beschaeftigt`); Dialog
verschwand abrupt bei Ladefehler; Fokus-Merker blieb nach wirkungslosem Laden stehen (→
`ladeStand`); Formatfehler doppelt und bei Wiederholung nicht angesagt (→ `flushSync`);
`<Suspense>` um die Ansicht; Testdaten-Skript löschte alle `@beispiel.invalid`-Vorgänge
(→ nur T-Nummern) und ließ abhängige Zeilen liegen (→ mitgelöscht, Dateien nur unter zwei
Wurzeln); Statuspaar statt `CONTRACT_END_ANFRAGE_OFFEN`; „MAV offen“ dreifach (→ `mavOffen`,
`MAV_PILLE_OFFEN` im Adapter); Anzeigename doppelt (→ `anzeigeName`); Textverweis-Klassen
doppelt (→ Baustein `Textverweis`); falscher Kommentar zu `Secure`. Nicht geändert: die
Tageszahl beim Entfristungsrisiko (Kalendertage, die Regel selbst in Millisekunden) – die Seite
nennt die 30-Tage-Grenze nirgends, die Zahl ist der tatsächliche Abstand.

**Testdaten gelöscht und zurückgeholt:** Der erste Lauf des Testdaten-Skripts (06.10.2026)
löschte – wie damals vorgegeben – alle Vertragsende-Vorgänge mit `@beispiel.invalid`, darunter
sieben ältere Testvorgänge der Modulentwicklung vom 19.06.2026 (VE-2026-GYM-001 bis -007)
samt 24 Protokolleinträgen und 6 Vertragsdaten. Am 07.10.2026 aus der Docker-Kopie (Stand vor
dem Lauf) in einer Transaktion zurückgespielt (Spalten beider Datenbanken vorher verglichen);
die Verknüpfungen zu OFF-2026-GYM-001 und -002 stimmen wieder.

**Nebenaufgaben** (eigene Sitzungen, Abschnitt 0.2 Punkt 4): Betriebsstätte im
Platzhalter-Resolver und in der alten Ansicht (`b7c8532`, wartet auf Freigabe für `main`);
Vertragsende-Routen: Versandergebnis melden, neue Anfrage nach Übernahme-Rückmeldung sperren.

**Mail- und Word-Vorlagen:** keine betroffen. Geprüft: `contract-end-created`,
`contract-end-supervisor-link`, `contract-end-supervisor-reminder`, `contract-end-eskalation`,
`contract-end-unbearbeitet`, die Paketmail der Vertragsverlängerung, `individuelle-mail` – kein
Text und kein Payload-Feld ändert sich; Word-Vorlagen des Moduls `VERTRAGSVERLAENGERUNG`
unverändert (der Platzhalter `{betriebsstaette}` hat denselben Fehler wie die alte Ansicht –
Nebenaufgabe). Niemand muss „auf Standard zurücksetzen“. Kein Schema-Delta.

**Geprüft:** Typen, Lint, alle Tests grün (siehe Commit); Browserprobe im Dev-Server in
1366×768 und 375 px (kein waagerechtes Rollen, Skelett, Daten, Hinweise, keine
Konsolenfehler). Die Sperrklinke brauchte keinen neuen Stand.

### 07.10.2026 – Prototyp-Tag vorbereitet, technische Abnahme

Der Projektverantwortliche hat die neue Seite in Docker angesehen („sieht sehr gut aus“) und
die Vorbereitung des Prototyp-Tags gewählt. Arbeitsablauf mit drei Agenten:

- **Bilder** (`scripts/ux-abnahme.js`, neuer Modus `vertragsende`): T01–T10 in 1440 (ganze
  Seite), 1366×768 (sichtbar und ganz) und 390 px, dazu T04 in der alten Ansicht – 42 JPEGs in
  `screenshots/pilot/`. Alle 30 Aufrufe der neuen Ansicht: genau eine `h1`, keine
  Konsolenfehler, kein waagerechtes Rollen. **Messung bei 1366×768:** Reiterleiste bei
  466–886 px (61–115 %), Ziel ein Drittel (256 px) in keiner Lage erreicht – Portal-Kopf 67,
  Schalter 49, Seitenkopf 114, Prozessleiste 233 (273 mit umbrechender Schrittzeile),
  Reiterleiste 65, Hinweise 94–318 px. Alte Ansicht: Reiter bei rund 290 px. Weitere
  Beobachtungen (alle als Fragen in den Leitfaden): Entfristungsrisiko viermal auf dem ersten
  Bildschirm (T04); die Pille wiegt uneinheitlich (T10 überschritten blau, T04 Risiko rot);
  Schrittzeile „Rückmeldung“ bricht um; am Handy steht „…“ allein in einer Zeile, „E-Mails“ nur
  als „E-M“ sichtbar; Ende eines stornierten Vorgangs ohne Datum; Vorstand-Hinweis bleibt nach
  erfasstem Vertrag stehen; Pille „Storniert“, Leiste „Abgebrochen“.
- **Leitfaden** [prototyp-tag-leitfaden.md](prototyp-tag-leitfaden.md): Vorbereitung
  (Docker, Testdaten, Anmeldung, Schalter), Ablauf (90 min; erst neue, dann alte Ansicht als
  Ausgangswert), sieben Aufgaben, 20 Fragen, Beobachtungsbogen, Hinweise für die Moderation,
  Bilder als Ersatz.
- **Technische Abnahme** (`scripts/ux-abnahme-pilot.js`, neu): zweimal 154 von 154 Prüfungen.
  Rollen (HR-Leitung und Sachbearbeitung mit Knöpfen, Menü, „Stand setzen …“, Reiter E-Mails);
  Tastatur (Sprunglink, Pfad, Menü, Leiste, Reiter mit Pfeiltasten und `?tab=`, Dialog mit
  Fokus auf „Abbrechen“ und zurück); beide Stränge über die neue Ansicht – Anfrage, Erinnerung,
  Formular der Führungskraft (über die öffentliche Route), Vertrag erfassen, MAV-Stand,
  Abschluss; Ablehnung, Offboarding, Abschluss; Stornieren – Status und Protokolleinträge je
  Schritt genau wie von den Routen erwartet; Schalter hin und zurück, zweiter Browser bleibt
  alt. Rolle, Mandantenzuweisung und Testdaten danach zurückgesetzt (geprüft).
- **Befunde der Abnahme** (alter Bestand, nicht geändert): Einrichtungsleitung und
  Führungskraft sehen die Vertragsende-Seite – alt wie neu – gar nicht, auch nicht beim eigenen
  Mandanten (Mandanten-Gate der Middleware, 403 vor `canAccessProcess`); Feinplan 3.8 hatte
  „nur Lesendes“ angenommen – offene Entscheidung zur Freigabe des Gates (Codereview
  01.09.2026). Die Erinnerung von Hand wird ohne Konto protokolliert. Ohne aktiven Mailserver
  stehen Mails als FAILED (nicht SKIPPED) im Versandprotokoll – am Prototyp-Tag rote Zeilen im
  Reiter E-Mails (im Leitfaden angesagt). Der Vorschau-Schalter hat zwei Tab-Halte vor dem Pfad
  (nur im Pilot).
- Kopf des Testdaten-Skripts: Docker-Aufruf auf Mandant 712 angeglichen (wie Logbuch und
  Leitfaden). Logbuch 0.6: Der Mailserver ist in Dev und Docker inaktiv (vorher stand dort
  fälschlich, es gingen echte Mails hinaus).

**Mail- und Word-Vorlagen:** keine betroffen (nur Skripte und Dokumentation).

### 07.10.2026 – Merge von `main` (Nebenaufgaben Vertragsende)

`git merge main` holt die beiden Nebenaufgaben aus eigenen Sitzungen: `b7c8532` (Betriebsstätte
aus der Auswahl des Formulars – Platzhalter-Resolver und alte Ansicht; die GET-Route wortgleich
mit `ux-umbau`, deshalb dort ohne Konflikt) und `6e0e2ce` (Versandergebnis beachten: Anfrage
und Erinnerung antworten bei nicht zugestellter Mail 502/409 mit fertiger Meldung und
`mailStatus`; keine neue Anfrage nach der Antwort der Führungskraft), Merge `4da68f1`.

| Datei | Konflikt | Lösung |
|---|---|---|
| `api/contract-end/[id]/reminder/route.ts` | Importzeile | beide: `CONTRACT_END_ANFRAGE_OFFEN` (wir) und die Versand-Helfer (main) |
| `api/contract-end/[id]/supervisor-link/route.ts` | Importe; `main` hatte die Sperrliste als lokale Kopie in der Route | Liste bleibt in `src/lib/contract-end-status.ts` und bekommt `RUECKMELDUNG_UEBERNAHME`/`RUECKMELDUNG_KEINE_UEBERNAHME` dazu (so im Commit von `main` vorgesehen); lokale Kopie gestrichen; `SCHON_GEANTWORTET` und die Meldungen aus `main` bleiben |
| `contract-end-supervisor-link.test.ts` | Kopf, Vorgang, Listen, Mocks | Fassung von `main`; unsere Fälle (Rechte, gesperrte/mögliche Status) auf das bedingte `updateMany` umgestellt (`where` mit `notIn` der gemeinsamen Liste) |

Gegenprobe: Adapter-Test (`prozess-vertragsende.test.ts`) und Seitentest der neuen Ansicht
unverändert grün – der Adapter bot „Anfrage neu senden“ nach der Rückmeldung nie an. Alle
Vertragsende-Tests grün (16 Suiten, 377 Tests), Typen grün.

### 07./08.10.2026 – Versandergebnis angeschlossen, Testumgebung ohne Mailserver

Auftrag des Projektverantwortlichen: „main holen und anschließen“, danach „so machen wie im
Plan“ – die Testumgebung bleibt OHNE Mailserver (Leitfaden: „Es geht keine Mail hinaus“).
Folge des Merges: Ohne Mailserver scheitern Anfrage und Erinnerung jetzt mit 502 („SMTP ist
nicht konfiguriert …“) statt „gesendet“ zu melden. Die erste Anfrage setzt den Vorgang dabei
auf „Angelegt“ zurück; eine neue Anfrage lässt ihn auf „Anfrage beim Vorgesetzten“ ohne
Versandzeitpunkt – mit neuem, nie zugestelltem Link, der frühere ist tot.

Gebaut (Arbeitsablauf mit Erbauer und Gegenprüfer, danach eigene Nacharbeit):

- **`aufrufe.ts`:** `aufrufen` reicht `mailStatus` in beiden Ergebnissen durch
  (`mailStatusAus`); `anfrageMeldung`/`erinnerungMeldung` sagen bei WEBHOOK „an den Webhook
  weitergegeben (die E-Mail-Vorlage im Portal ist ausgeschaltet)“, sonst wie bisher.
- **Adapter** (`src/lib/prozess/vertragsende.ts`): neue Lage „nicht zugestellt“ –
  Status „Anfrage beim Vorgesetzten“ oder Alt „Entscheidung Übernahme“ MIT Adresse und
  erzeugtem Link (`supervisorTokenExpiresAt`), ohne `supervisorLinkSentAt` (die alte Ansicht
  prüft nur Adresse und Versandzeitpunkt, und nur für den ersten Status; den Link verlangt
  erst das Codereview, siehe unten). Schritt „Anfrage“ aktiv mit Notiz „nicht zugestellt“, Pille „Anfrage nicht
  zugestellt“ (`info`, HR ist dran), „Jetzt dran“ „Anfrage wurde nicht zugestellt – erneut
  senden“ mit der Adresse in der Unterzeile und `anfrage-senden`. Exporte
  `anfrageNichtZugestellt`, `VERTRAGSENDE_PILLE_NICHT_ZUGESTELLT`,
  `ANFRAGE_NICHT_ZUGESTELLT_ZEILE`. Die Gegenprobe gegen die Routen (alle `PROBEN`) bleibt grün.
- **Dialog „Anfrage senden“/„Anfrage neu senden“:** Fehler MIT `mailStatus` → Meldung der
  Route im Dialog, Dialog bleibt offen und bedienbar, die Seite lädt dahinter still neu
  (`onGeaendert` → `dialogGeaendert`). Ab diesem Fehlschlag sagt die Rückfrage „der bisherige
  gilt bereits nicht mehr“ (Befund des Gegenprüfers: vorher stand für den zweiten Versuch
  weiter „wird ungültig“).
- **Seite:** Schließt HR den Dialog, bevor das stille Laden fertig ist, wartet die Seite
  darauf (`dialogAbbrechen`; Befund des Gegenprüfers: der alte Stand war kurz bedienbar, etwa
  „Erinnerung senden“ zu einem toten Link). `aktualisiert` ist dafür ein Zähler
  (`wartetAufStand`) statt eines Merkers – zwei Ladevorgänge können sich überlappen.
  Erinnerung: Fehler als `toast.fehler` mit der Meldung der Route, WEBHOOK mit eigenem Satz.
- **Reiter Übersicht:** „Anfrage vom“ zeigt in dieser Lage die Pille „Nicht zugestellt“
  (`critical`) und kein „Link gültig bis“ (das Datum gehörte zu einem nie zugestellten Link).
- **Tests:** Seitentest (Fehlschlag mit offenem Dialog, zweiter Versuch, Webhook, Erinnerung
  nicht zugestellt, Lage „nicht zugestellt“ mit axe, Abbrechen vor dem neuen Stand), Adapter-
  und Aufruf-Tests. Der Testserver liefert jetzt den Stand vom Moment der Anfrage; der Test
  „jüngerer Stand gewinnt“ lässt die ältere Antwort zuletzt ankommen (Befund des Gegenprüfers:
  vorher lieferten beide Ladevorgänge denselben Stand und bewiesen nichts). Gegenproben: Ohne
  die Änderungen scheitern die neuen Tests (12 von 130 bzw. der Abbrechen-Test).
- **Leitfaden** (Stand 08.10.2026): Aufgaben 4 und 5 prüfen jetzt die Fehlermeldung (Weg,
  Beobachten, Moderation, alte Ansicht), neue Zeile „T03 nach Aufgabe 5“ in der Texttabelle,
  neue Frage 21 („Reicht die Meldung, wenn eine Mail nicht hinausgeht?“), Hinweis „gesendet,
  obwohl nichts hinausgeht“ ersetzt.
- **Technische Abnahme** (`scripts/ux-abnahme-pilot.js`, Arbeitsablauf mit Erbauer und
  Gegenprüfer): umgestellt auf die Testumgebung ohne Mailserver – **213 von 213 Prüfungen**
  (ein Lauf, Exit 0). Strang C prüft jetzt die gescheiterte erste Anfrage (Meldung im Dialog,
  Status zurück auf „Angelegt“), die gescheiterte neue Anfrage (Lage „nicht zugestellt“: Pille,
  „Jetzt dran“, Zeile „Anfrage vom“, Rückfrage „gilt bereits nicht mehr“; der vorher zugestellte
  Link antwortet im Formular mit 410) und die gescheiterte Erinnerung (Fehlermeldung, nichts
  gezählt, kein Protokolleintrag). Damit der Strang weiterläuft, **stellt das Skript die
  Zustellung nach**: nur am T01-Vorgang des Laufs (id, T-Nummer, Testadresse, gespeicherter
  Link, nicht zugestellt – sonst 0 Treffer und Prüfung rot) setzt es Status „Anfrage beim
  Vorgesetzten“ und den Versandzeitpunkt, also das, was die Route bei zugestellter Mail stehen
  ließe. Die Gegenprobe in der alten Ansicht läuft dieselben Schritte (auch „Anfrage erneut
  senden“, das die alte Ansicht ohne Rückfrage anbietet); verglichen werden AuditLog, Aufrufe
  und jetzt auch die Antworten der Routen. Neu geprüft: im Versandprotokoll von T01 genau drei
  FAILED-Zeilen „SMTP ist nicht konfiguriert“ je Strang, kein SENT; Netzfehler des Browsers nur
  die drei erwarteten 502. Die Abbruchprüfungen (Mailserver aktiv, Webhook eingetragen, nicht
  lokal, kein Testkonto) und das Zurücksetzen am Ende sind unverändert.

Bewusst offen gelassen (Entscheidung möglich, nicht verlangt): Scheitert die ERSTE Anfrage,
zeigt die Seite keinen eigenen Hinweis (der Vorgang steht wieder auf „Angelegt“, die Adresse
ist gemerkt – wie in der alten Ansicht). Die Unterzeile „nicht zugestellt“ verweist nicht auf
den Reiter „E-Mails“ (den sehen nicht alle Rollen). Im Menü heißt der Offboarding-Punkt in
dieser Lage „Ohne Anfrage: Offboarding anlegen …“ (es gibt keine gültige Anfrage).

**Codereview** (08.10.2026, Stufe „xhigh“, über `5dd1f16`): 7 Befunde, auf Wunsch des
Projektverantwortlichen alle behoben:

1. **„Nicht zugestellt“ ohne Versandversuch:** Setzt jemand Status und Adresse von Hand
   (`PATCH`, erlaubt), ohne je eine Anfrage zu senden, behauptete die Seite „Die E-Mail an …
   ging nicht hinaus“. Jetzt verlangt die Lage einen erzeugten Link (`supervisorTokenExpiresAt`
   – `/supervisor-link` lässt ihn nach dem Fehlschlag stehen); ohne Link „Anfrage senden“.
2. Adapter-Test für genau diesen Fall; die Kreuzprobe über alle Lagen rechnet den Link mit.
3. Abnahme-Skript: Vor „Erinnerung senden“ schließt es stehende Fehlermeldungen und nimmt nur
   eine Meldung mit dem Anfang der Route an (vorher genügte „Erinnerung“ irgendwo im Text).
4. Abnahme-Skript, Gegenprobe F: prüft jetzt auch Konsolenfehler der alten Ansicht (wie C).
5. `dialoge.tsx`: Der Merker „gespeichert ohne Mail“ lebt nur noch im Anfrage-Dialog (vorher in
   jedem Dialog geführt, aber nur dort gelesen).
6. Adapter: toter Zweig für eine fehlende Adresse in „nicht zugestellt“ entfernt (die Lage gibt
   es nur mit Adresse).
7. `textFeld` (Feld einer Antwort als Text) liegt jetzt einmal in `aufrufe.ts`; `mailStatusAus`
   baut darauf auf, `dialoge.tsx` importiert es.

**Mail- und Word-Vorlagen:** keine betroffen (die Routen und ihre Mails sind unverändert; nur
die Oberfläche liest das Ergebnis).

### 09.10.2026 – Bestandsaufnahme, Fehler auf `main`, Deploy-Anleitung, Merge von `main`

Auftrag des Projektverantwortlichen: „Check, was offen ist und wo wir weitermachen müssen“.
Bestandsaufnahme aller Stränge als Arbeitsablauf (sieben Prüfer gegen Code und Git, ein
Vollständigkeits-Kritiker; 36 offene Punkte). Vier davon waren Fehler im laufenden Portal; auf
die Empfehlung hin („Fehler beheben, dann Anleitung“) direkt auf `main` behoben – sie haben
nichts mit dem Umbau zu tun (Arbeitskopie außerhalb des Projektordners, Branch
`fix/live-fehler-2026-10`, per Fast-Forward nach `main`; je Fehler Erbauer, zwei Gegenprüfer,
Nachbesserung):

- `7c09755` **Seed:** legt nur noch an, was fehlt. Vorher überschrieb jeder Lauf von
  `node prisma/seed.js` gepflegte Mandantennamen und Vorlagen und löschte Checklisten-Punkte,
  Exit-Interview-, Zeugnis- und Beurteilungsvorlagen; CLAUDE.md nannte den Befehl als
  Server-Befehl. Wächter `seed-schutz.test.ts`.
- `e25e071` **Zeitzone:** Datum und Uhrzeit im Server-Code in deutscher Zeit
  (`formatDatumDE`/`formatZeitpunktDE`, neu `{ sekunden: true }`). **Jest rechnet seitdem in
  UTC** (`jest.config.ts`) – vor dem Merge geprüft: `ux-umbau` bestand auch mit `TZ=UTC` alle
  5.370 Tests. Wächter `zeitzone-waechter.test.ts` (in `src/lib`, `src/app/api`, `src/app/verify`).
- `75d8277` **Verbeamtung:** Reiter Dokumente ordnet nach `documentType` zu (las `d.type`).
- `a2e2e64` **Elternzeit:** Upload der Person ersetzt nur ihre eigene Geburtsurkunde.
- `9089b69` **Deploy-Anleitung** `docs/historie/deploy-main-2026-10.md` (f6d3daf → `main`,
  Arbeitsablauf mit Schreiber und drei Gegenprüfern).

Merge `96cbf6a` (`main` → `ux-umbau`): ohne Konflikt, auch der Stand der Sperrklinke passte.
Danach Typen, Lint und **206 Suiten / 5.408 Tests** grün (ohne `.claude/`). An der neuen
Vertragsende-Ansicht ändert sich nichts. Nicht gepusht – wartet auf die Freigabe.

**Mail- und Word-Vorlagen:** Kein Vorlagentext geändert. Nur eingesetzte Datumswerte haben jetzt
eine führende Null (`{{vertragsende}}` in `contract-end-supervisor-reminder` und
`contract-end-eskalation`, Liste in `contract-end-unbearbeitet`; fest im Code: BEM-Einladung,
SMTP-Testmail); Word-Platzhalter `{datum}`/`{jahr}` und alle Datumsplatzhalter rechnen den
Berliner Kalendertag. Neue Vorlage nur `individuelle-mail` (Paket 3, Code-Default).

### 09.10.2026 – Prototyp-Tag vorbereitet (Docker neu, Leitfaden geprüft)

Auftrag des Projektverantwortlichen: „Bereite den Prototyp-Tag vor, starte die lokale
Docker-Umgebung“.

- **Docker-Stapel `hr-portal-lokal` neu gebaut** aus `git archive HEAD` (`8b7b994`); das alte
  Abbild bleibt als `hr-portal-lokal-app:a56e4a1`. Der erste Bau scheiterte an `next/font`
  (Google Fonts lieferte beim Bauen keine brauchbare Antwort; vom Rechner aus kam die Schrift
  einwandfrei, `layout.tsx` unverändert) – der zweite Versuch lief durch. Daraus ein Hinweis in
  der Server-Anleitung (`8c1ef05` auf `main`, Merge `a4d6e7b`): einmal wiederholen, erst beim
  zweiten Fehlschlag STOPP. Start: Schema deckungsgleich, Seed übersprungen, Zeitplaner aus,
  `/api/health` 200; `gotenberg` von Hand gestartet (die App hängt nicht von ihm ab).
- **Testvorgänge** T01–T10 nach Leitfaden, Abschnitt 2, Schritt 3, eingespielt (Fristen ab
  09.10.2026; am Termintag erneut).
- **Alle zehn Lagen im Docker-Stapel** mit `scripts/ux-abnahme.js vertragsende`
  (`BASIS=http://localhost:3100`, Testkonto mit neuem Passwort nur in der Docker-Kopie, nicht
  ausgegeben): genau eine `h1`, keine Konsolenfehler, bei 390 px kein waagerechtes Rollen; die
  42 Bilder in `screenshots/pilot/` neu (Stand `8b7b994`). Messung bei 1366 × 768 unverändert
  (Reiter bei 466–886 px, Ziel 256 px).
- **Leitfaden gegen den Code geprüft** (Arbeitsablauf: drei Prüfer je Teil, je ein
  Gegenprüfer; neun Befunde bestätigt, keiner verworfen, keiner macht eine Aufgabe
  undurchführbar) und berichtigt: beim freien Umschauen „Erinnerung senden“ nicht klicken
  lassen (sendet ohne Fenster und nähme Aufgabe 5 vorweg); die rote Fehlerzeile der ALTEN
  Ansicht verschwindet nach 6 Sekunden (Stoppuhr); T10 zeigt in der Liste schon „Abgelaufen“,
  die alte Detailseite den DokuBit-Kasten; T02 zeigt zusätzlich „Person hat weitere
  Einstellungen“; Knopf und Schritt „Vertrag“ wechseln den Reiter, ohne die Seite zu rollen;
  im Reiter „E-Mails“ heißt es „fehlgeschlagen“, nicht „FAILED“; Abschnitt 7 nennt
  `src/lib/contract-end-versand.ts` für die Meldungen zu Frage 21; Abschnitt 8 sagt, dass die
  Bilder nur den Ausgangszustand zeigen. Dieselben Korrekturen auf der Leitfaden-Seite
  (Artifact, Version 3, Bilder vom 09.10.).

**Mail- und Word-Vorlagen:** keine betroffen.

### 09./12.10.2026 – Deploy von `main` begonnen, Übergabe vor Neustart

Der Projektverantwortliche will `main` deployen („das passt nun alles“). Vorgehen in vier
Etappen festgelegt (A–D, siehe 0.0), Etappe A (Abschnitte 1–2 der Anleitung) am 09.10. im Chat
ausgegeben; bis zur Übergabe am 12.10. kamen keine Ausgaben zurück. Abschnitt 0.0 neu
geschrieben; sonst keine Änderung am Code.

### 14.10.2026 – Mailtext im Versandprotokoll (Nebenstrang, auf `ux-umbau` gebaut)

Wunsch des Projektverantwortlichen: im Reiter „E-Mails“ und im Versandprotokoll den Text sehen,
den die Empfänger bekommen haben. Plan mit Mockups: `docs/module/betrieb/mailtext-im-protokoll-plan.html`
(freigegeben am 14.10.2026). Gebaut auf `ux-umbau`, damit der Dialog die neuen Bausteine nutzt;
deployt wird zusammen mit dem Umbau.

- **Backend (`466662b`, eigener Commit, bei Bedarf allein nach `main` zu übernehmen):** Tabelle
  `email_log_texte`, `mail-text-archiv.ts` (Links ersetzen, fail-closed), `mail-text-dienst.ts`,
  `sendEventEmail` schreibt den Text nach der Zeile. Wer den Backend-Teil früh live will, damit
  schon Texte entstehen, nimmt nur diesen Commit (Schema +1 Tabelle).
- **Routen und Oberfläche (`da1c62e`):** zwei Leseroutinen, Dialog „E-Mail ansehen“ aus `Dialog`,
  `Segment`, `Hinweis`, `Skelett`, Knopf im Reiter und im Versandprotokoll.
- **Geprüft:** alle Suites (ohne die fremden Kopien unter `.claude/worktrees`, siehe 0.3), `tsc`,
  `next lint`; gegen die Entwicklungsdatenbank eine Mail mit echtem Link ausgelöst (FAILED, da
  kein Mailserver): Text 5744 Zeichen ohne Token, Platzhalter und `href="#"` gesetzt, Test-Versand
  und BEM-Ereignis ohne Text; Dialog im Browser (Ansicht, Nur Text, Hinweis „nicht zugestellt“),
  Versandprotokoll in den Einstellungen; Löschen der Zeile entfernt den Text (Cascade, 1 → 0).
- **Abweichungen vom Plan:** die Mandantenprüfung des Reiters liegt jetzt in
  `src/lib/vorgangs-mails-dienst.ts` (Liste und Text nehmen dieselbe; die Sperrklinke in
  `contract-end-antwort.test.ts` führt die Listenroute nicht mehr); der Dialog zeigt kein „Antwort
  an“ (die Adresse steht nicht im Protokoll).
- **Mail- und Word-Vorlagen:** keine betroffen. Nach dem Deploy haben nur neue Mails einen Text.
- **Offen:** Mitteilung an den DSB (Freitexte von HR stehen 90 Tage im Protokoll, Mutterschutz
  eingeschlossen); Handbuch-Abschnitt zum Reiter „E-Mails“ (die Datei hat uncommittete Änderungen
  des Projektverantwortlichen, daher nicht angefasst).

### 15.10.2026 – Mailtext im Versandprotokoll: zwei unabhängige Durchsichten, Handbuch, DSB-Papier

Auftrag: „speichere alles und dokumentiere“. Vor dem Dokumentieren wurde die Umsetzung zweimal
unabhängig durchgesehen (nur lesende Agenten, je Befund drei Skeptiker mit verschiedenem
Blickwinkel; Skripte und Server der Prüfer wurden anschließend geprüft und sind entfernt).

- **Erste Durchsicht (83 Agenten):** Umgehung der Link-Ersetzung, Zugriff, Versandweg, Anzeige,
  Doku. 16 Befunde bestätigt, 10 widerlegt. Code (`4bd6f6b`): APP_URL wird nachsichtig gelesen;
  Entitäten, Backslashes, Abfragewerte und Fragmente werden geprüft; Netz für UUID/Hex; die
  Bereinigung der Ansicht ist eine Positivliste statt Regex-Entfernen (die Regex-Fassung ließ sich
  durch Verschachteln umgehen); Prototyp-Schlüssel im Modulnamen (`__proto__`, `constructor` hoben
  die `vorgangTyp`-Schranke auf); Link-Hinweis nur bei ersetztem Link; FAILED ohne Betreff.
- **Zweite Durchsicht (59 Agenten) gegen die Korrekturen:** 14 Befunde bestätigt, 5 widerlegt.
  Der wichtigste war mein eigener: der neue Anker-Regex in `textAusHtml` war kubisch (Minuten ab
  10 KB, bei jedem Öffnen im Server) und mehrere Regexe quadratisch. Code (`e68d692`): eine
  gemeinsame lineare Zerlegung (`lies`) für Ansicht und „Nur Text“; Attributwerte einmal
  dekodiert und mit maskiertem `&` ausgegeben; `style` nur mit bekannten Funktionen; Logo nur von
  der Portal-Adresse; `<!-->` und selbstschließende Container verschlucken den Rest nicht;
  behaltene Portal-Adressen haben einen erwarteten Aufbau; Slugs mit Jahreszahl sind keine Tokens;
  NUL und lose Surrogate werden vor dem Speichern bereinigt.
- **Widerlegt und trotzdem notiert:** Brief-Mails aus Vorlagen und Kontoeinladungen laufen über
  `sendEmail` am Versandprotokoll vorbei (hatten nie Zeile oder Text; im Handbuch ergänzt). Wird
  `466662b` allein nach `main` übernommen, ersetzt es dort die `/dashboard`-Portal-Links der
  HR-Mails durch den Platzhalter (fail-closed, folgenlos) — erst die neuen Adressen aus `ux-umbau`
  bleiben stehen.
- **Bekannte Grenze:** Liegt der Fokus im Rahmen der Ansicht, erreicht ein Escape das Portal nicht
  (jedes iframe); „Schließen“ und Tab bleiben.
- **Falsche Aussagen berichtigt:** Der Plan nannte den Reiter „nur eigener Mandant“ — alle drei
  HR-Rollen (`GLOBAL_ROLES`) sehen alle Einrichtungen. „Zugangslinks stehen nirgends in der
  Datenbank“ gilt nur für die Kopie; die Tokens liegen in den Vorgangszeilen.
- **Dokumentiert:** Handbuch (Kapitel 3.8 mit zwei neuen Bildern, 12.3, 12.4, FAQ),
  `docs/module/betrieb/mailtext-im-protokoll-dsb-mitteilung.md` (Entwurf, fünf Fragen an den DSB),
  Plan, CLAUDE.md. Bilder entstanden mit Puppeteer gegen die Entwicklungsdatenbank (Beispieldaten
  `beispiel.invalid`, danach gelöscht).
- **Geprüft:** komplette Suite 210 Suites / 5782 Tests, `tsc`, `next lint` für die geänderten
  Dateien. Am 15.10.2026 nach ausdrücklicher Freigabe gepusht (`ux-umbau` `e8e4571..7e815f0`, darunter die zuvor lokal gebliebenen Commits `7ebb336` und `150b2b1`); nicht deployt.
- ~~**Offen:** DSB-Mitteilung abstimmen (Fragen a bis e)~~ — **der DSB hat am 15.10.2026
  zugestimmt.** Damit entfällt auch die Frage, ob `466662b` und `e68d692` früh allein nach `main`
  gehen: der Nebenstrang geht mit dem Umbau live.

### 15.10.2026 – Prototyp-Tag gelaufen, DSB einverstanden, `main` gemergt

Der Projektverantwortliche meldet: Der DSB hat der Speicherung des Mailtexts zugestimmt, der
Prototyp-Tag mit dem Personalbüro lief, und zwar „in allen Punkten wie im Plan“. Damit sind V0
abgeschlossen und die Entscheidungen E9, E11 und E13 gefallen (Abschnitt 4, „Am 15.10.2026“) —
**am Code des Pilots ist nichts nachzuziehen**; E11 und E13 betreffen spätere Pakete.

- **Merge `origin/main` (`5595cf7`) in `ux-umbau`:** 19 Commits von `main`, darunter „Ausstattung
  & Zugänge“ (A1–A4, am 14.10.2026 deployt) und der Offboarding-Routen-Fix. Vier Konflikte, alle
  „beides behalten“: `CLAUDE.md` (Mailtext-Absatz aus `ux-umbau`, die Variablen-Zeile von `main`
  als Obermenge — sie nennt zusätzlich die Ausstattungs-Freitexte und `betreffOhne`),
  `einstellungen-content.tsx` (beide Importe: Mailtext-Dialog und Ausstattungs-Katalog),
  `offboarding-detail-content.tsx` (Kopfkommentar aus `ux-umbau` — der Kopf kommt seit U1 aus dem
  Layout —, Ausstattungs-Absatz von `main`), `ui-sperrklinke.test.ts` (`svg` gesamt 149 nach
  Paket A4).
- **Vier Nacharbeiten, die erst die Tests des Umbaus zeigten** (der Merge selbst war sauber):
  1. `ausstattungPortalLink` baute die Adresse von Hand (`/dashboard/<id>?tab=checklist`) und
     verstieß gegen den Wächter aus U1. Jetzt
     `${getBaseUrl()}${vorgangPfad("onboarding", id, "checkliste")}` — genau so hatte es der
     Ausstattungs-Feinplan 1.10 für den Merge vorgemerkt, mit einem Hinweis im Quelltext. Die
     beiden Erwartungen in `ausstattung-lauf.test.ts` ziehen mit. **Der Wächter liest auch
     Kommentare:** Die alte Adresse darf dort nicht einmal als Beispiel stehen.
  2. Fünf Testsuiten von `main` (`abschluss-dialog`, `ausgaben-karte`, `ausstattung-karte`,
     `brief-vorlagen-listen`, `rueckgaben-karte`) mockten `@/components/portal-header` — die
     Datei gibt es seit U1 nicht mehr (der Kopf hängt im Layout). Mock entfernt; sonst läuft die
     ganze Suite nicht an.
  3. Sperrklinke `svg`: Stand 149 (von `main`) gegen Ist 147. Die Stände **je Datei** sind
     unverändert, nur die Summe sinkt, weil der Umbau an anderen Stellen Inline-SVG ersetzt hat.
     `gesamt` im Test nachgezogen, `stand.json` unberührt.
  4. Nach dem Merge zuerst `npm run db:generate` (siehe unten).
- Die neuen Mails der Ausstattung laufen über `sendEventEmail` und bekommen damit ohne
  Zusatzarbeit einen Text im Protokoll.
- **Nach dem Merge zuerst `npm run db:generate`** — der Merge brachte neue Schema-Felder
  (`arbeitsortId`, `mitAusstattung`, `ausgabeId`, `zustand`, `herkunft`,
  `weitereBeschaeftigung`), und `tsc` meldete sie mit dem alten Prisma-Client als 60 Fehler.
- Geprüft nach 0.3 (ohne die fremden Arbeitskopien): `tsc` grün, `next lint` nur die bekannten
  Warnungen, Jest grün. Mit `npm run pruefen` scheitert ein Test in
  `.claude/worktrees/ausstattung-zugaenge` — fremde Kopie, siehe 0.0.
- Nebenbei festgestellt: Alle sechs Arbeitskopien unter `.claude/worktrees/` sind inzwischen in
  `main`, darunter PR #3 (`1b4a9b1`, Offboarding-Routen) — der ist damit live und sein PR kann
  geschlossen werden.

### 15.10.2026 – Pilot, Tag 6: Abnahme (Feinplan Abschnitt 7)

Alle sieben Punkte gelaufen, **ohne Befund am Pilot**. Der Ankündigungstext (Tag 7) steht als
Entwurf in [pilot-ankuendigung.md](pilot-ankuendigung.md).

| Punkt | Ergebnis |
|---|---|
| 1 `pruefen` + `build` | tsc grün, `next lint` nur bekannte Warnungen, **256 Suiten / 8240 Tests**, `npm run build` grün |
| 2 alte Ansicht unverändert | Statt des Bildvergleichs der **Quelltext-Vergleich gegen `origin/main`** – belastbarer, weil Vorher-Bilder fehlen und ein Bildvergleich inzwischen auch `main`-Änderungen zeigte. Die alte Ansicht unterscheidet sich um **genau drei U1-Dinge**: `PortalHeader` entfernt (hängt im Layout), Adressen über `vorgangPfad`/`vorgangslistePfad`, die alte `page.tsx` durch die Weiche ersetzt. Keine Fachlogik, kein Layout. Dazu Teil D des technischen Skripts (Schalter hin und zurück, zweiter Browser bleibt alt) |
| 3 Bilder und Höhe | `scripts/ux-abnahme.js vertragsende`: 42 Bilder neu (zehn Lagen × drei Breiten plus T04 alt), genau eine `h1`, keine Konsolenfehler, kein waagerechtes Rollen. **Messung siehe unten** |
| 4–7 Stränge, Rollen, Tastatur, Schalter | `scripts/ux-abnahme-pilot.js`: **213 Prüfungen, alles in Ordnung**; Teil E hat Rolle, Mandantenzuweisung und die zehn Lagen zurückgesetzt, die übrigen sieben Testvorgänge unberührt |

**Die Höhenmessung bei 1366×768 ist der Eingangswert für P-F6, kein Befund am Pilot.** Der Plan
sagt das Drittel (256 px) für den **Kompaktmodus** zu („Derselbe Modus greift am Laptop beim
Scrollen, damit Kopf, Leiste und Reiter auf 768 px Höhe nicht mehr als ein Drittel belegen. In
V0 wird das bei 1366×768 nachgemessen"), und genau dieser Modus ist mit P-F6 **aus dem Pilot
heraus** entschieden („erst mit Onboarding; im Pilot nur messen“). Gemessen wurde also wie
beauftragt — und die Zahlen sagen etwas Nützliches für U2:

| Lage | Unterkante Reiterleiste | ohne Hinweise | Pille / Hinweise |
|---|---|---|---|
| T09 Storniert | 466 px (61 %) | 466 px | günstigster Fall |
| T08 Abgeschlossen | 506 px (66 %) | 506 px | |
| T01/T03 Anfrage | 528 px (69 %) | 528 px | der Normalfall |
| T05, T07 | 542 px (71 %) | 542 px | |
| T06 Abgelehnt | 568 px (74 %) | 568 px | |
| T02 | 622 px (81 %) | 528 px | ein Hinweis |
| T10 | 642 px (84 %) | 528 px | ein Hinweis |
| **T04** Übernahme, Vertrag offen | **886 px (115 %)** | 568 px | **drei Hinweise** – die Reiter liegen unter dem sichtbaren Bereich |

Aufschlüsselung im Normalfall (T01): Kopf 67 · Schalterzeile 116 · Seitenkopf 230 ·
Prozessleiste 463 · Reiterleiste 528. **Die Prozessleiste allein nimmt 233 px** – sie ist der
Hauptposten, nicht die Hinweise. Die Schalterzeile (49 px) entfällt mit der Vorschauphase.
Daraus folgt für U2: Ohne Kompaktmodus ist das Drittel-Ziel **in keiner Lage** erreichbar, auch
nicht im günstigsten. Bei T04 kommt dazu, dass das Entfristungsrisiko dreifach steht (Pille,
„Jetzt dran“, Hinweis) – beides dem Projektverantwortlichen vorzulegen, wenn U2 ansteht.

Zwei Befunde des technischen Skripts betreffen **nicht** den Pilot, sondern das Mandanten-Gate:
Einrichtungsleitung und Führungskraft bekommen auch MIT Zuweisung des Mandanten 403 von
`GET /api/contract-end/[id]` (die Allowlist der Middleware lässt nur `/api/auth` durch), beide
Ansichten zeigen denselben Ladefehler. Bekannt und außerhalb des Umbaus (Weg C, siehe 0.0).

### 15.10.2026 – Pilot, Tag 6: Durchsicht (Code-Review) der Merge-Naht

**Nachgeholt.** Die Abnahme oben war ohne die Durchsicht, die Feinplan Abschnitt 6 für Tag 6
ausdrücklich verlangt („Abnahme: … Durchsicht (Code-Review)“) — auf Nachfrage des
Projektverantwortlichen gemerkt und nachgeholt, bevor „deploybar“ stehen bleibt.

Angelegt auf das Risiko, das an diesem Tag wirklich neu ist: die Naht zwischen `main` und
`ux-umbau`. Sieben Blickwinkel (Merge-Naht · Mailtext-Archiv × neue Mails von `main` ·
Adressen nach U1 · UI-Regeln im neuen `main`-Code · Pilot-Code · Deploy-Bereitschaft ·
Zusammenspiel), jeder Befund danach von drei Skeptikern mit verschiedenen Linsen
(Korrektheit · Ausfallpfad · Relevanz) zum Widerlegen vorgelegt; ein Befund überlebt nur,
wenn höchstens einer ihn widerlegt. 61 Agenten, nur lesend; Git-Stand danach kontrolliert.

**18 Befunde, 2 bestätigt, 16 widerlegt — und beide bestätigten bestanden schon auf `main`.
Der Merge selbst und der Pilot kamen ohne Befund durch.**

| Befund | Schwere | Stimmen | Behoben |
|---|---|---|---|
| `npm run pruefen` läuft über 1331 fremde Testdateien aus `.claude/worktrees/` und ist damit immer rot (`moduleNameMapper` zeigt auf das aktuelle `src/`, die alten Tests laufen gegen den neuen Code) | mittel | 3/3 | ja — `testPathIgnorePatterns: ["/node_modules/", "/\\.claude/"]` in `jest.config.ts`. Damit ist Abschnitt 0.3 erledigt: `npm run pruefen` ist wieder DIE Prüfung. Nachgezählt: 1587 Suiten insgesamt, 1331 fremd, alle 256 eigenen unter `src/__tests__` |
| Der rote Wächter-Hinweis der Abteilungskarte steht mit 3,95:1 auf getöntem Grund (zwei halbtransparente Töne stapeln sich; auf Weiß allein 4,14:1, auch zu wenig) | niedrig (Finder: mittel) | 2/3 | ja — `text-credo-rot` → `text-foreground` plus Rand in `ausstattung/nachtrag-hinweis.tsx`, genau wie das Geschwister `NachtragHinweis` darüber. Die übrigen `credo-rot`-Stellen der Ausstattung bleiben: CLAUDE.md duldet die alten Zustandsfarben bis zum Umbau des Moduls |

**Was die Gegenprobe aussortiert hat**, als Beleg dafür, dass die Linsen arbeiten: Der Befund
„fünf Portal-Seiten haben seit U1 keine `h1`“ fiel, weil die Seiten sie sehr wohl haben — nur
nicht in der Komponente, die der Finder gelesen hatte, sondern in `vorgaenge/[modul]/page.tsx`
(`<h1 className="sr-only">Vorgänge: <Modul></h1>`); eine der fünf Dateien ist sogar toter Code.
Der Befund „ein Deploy nach der Lauf-Uhrzeit führt alle offenen Läufe sofort aus“ fiel, weil das
die getestete und zugesicherte Eigenschaft ist (`laufFaellig`, Regel 5) — und weil die Läufe
zustandsbasiert rechnen: Ein Lauf um 07:06 löscht genau die Zeilen, die er um 07:00 gelöscht
hätte. Die Zeitplaner-Dateien sind zwischen `origin/main` und HEAD ohnehin byte-identisch.

**Eine Empfehlung umgesetzt, obwohl der Befund fiel:** Alle drei Skeptiker hielten die
DSB-Mitteilung für sachlich richtig (Abschnitt 2 sagt generisch „Freitext aus dem jeweiligen
Vorgang“, und die Aufzählung in Abschnitt 3 ist ausdrücklich auf „Freitexte von HR“ verengt) —
empfahlen aber unabhängig voneinander denselben Nachtrag. Er steht jetzt drin: ein eigener Punkt
für die Freitexte von Führungskräften und zuständigen Stellen samt den Feldern aus „Ausstattung
& Zugänge“, mit dem Hinweis, dass die Aufzählung nicht abschließend ist. Die Zustimmung des DSB
bleibt davon unberührt; das Papier sagt damit, was es tatsächlich deckt.

**Nicht behoben, bewusst:** Die Durchsicht nennt drei Dinge, die außerhalb dieses Deploys
liegen und in ihr Paket gehören — die n8n-Generatoren unter `scripts/` bauen weiter alte
Adressen (der Wächter liest `scripts/` nicht rekursiv), die Offboarding-Detailseite liest `?tab=`
aus der Adresse nicht (U4 des Moduls), und die Farbtabellen der rund 20 neuen
Ausstattungs-Dateien erreicht kein Wächter (Kontrast-Test deckt nur `src/components/ui/` ab).
Alle drei bestanden schon auf `main`.

### 16.10.2026 – Die letzten vier Entscheidungen des Plans (E2, E8, E12, E14)

Nach dem Push von `ux-umbau` (`1bee0d7`) hat der Projektverantwortliche „erst die offenen
Entscheidungen klären" gewählt — die wirtschaftlichste Reihenfolge, weil danach U3, U6, U9, U10
und U2/U4 frei sind und keine Arbeit mehr auf eine Rückfrage wartet.

Vorgehen: Zuerst die Vorschläge des Plans gelesen, dann **die Tatsachen im Code ermittelt** statt
den Annahmen von 09/2026 zu folgen — vier Ermittler parallel, danach jede entscheidungsrelevante
Aussage einzeln gegengeprüft (24 Agenten, nur lesend). **16 von 20 Aussagen stellte die
Gegenprobe richtig**, und zwar überwiegend nicht als Fehler, sondern als Verfeinerung, die die
Entscheidung besser macht: Bei E2 etwa fiel so auf, dass Paket 6 in beiden Varianten gebraucht
wird (die Entscheidung ist also viel kleiner als gedacht) und dass eine der drei Datengruppen
fast fertig ist; bei E8, dass die Zuordnung über die Personalnummer in sechs von sieben Modulen
trägt und nur das Onboarding sie nicht hat.

Die vier Entscheidungen samt Begründung stehen in Abschnitt 4 („Am 16.10.2026"). Kurz:
E2 Seite „Start" ohne die wirkungslose Mandanten-Vorbelegung · E8 erst auf dem Server zählen
(Anleitung [e8-pruefung-personalakten.md](e8-pruefung-personalakten.md)) · **E12 gegen den Plan**:
kein Reiter „Verlauf", weil Mailprotokoll (90 Tage) und Handlungsprotokoll (unbegrenzt) nicht
gleich lang leben und ein gemeinsamer Zeitstrahl bei alten Vorgängen irreführend wäre ·
E14 umbenennen, mit zwei Auflagen (Datenbankspalten `probelauf` nicht anfassen, Berichtsmail auf
dem Server zurücksetzen).

Kein Code geändert. Nebenbefund für `main`: Der Verbeamtungs-Reiter „Protokoll" zeigt
Audit-Einträge ungefiltert allen Portal-Rollen (Abschnitt 4, Fußnote).

### 16.10.2026 – Drei Zugriffs-Korrekturen (nicht Umbau, fahren aber mit)

**Gehören fachlich nicht zum Umbau** — sie sind direkt auf `main` entstanden und von dort in
`ux-umbau` gemergt. Hier nur, damit der Deploy sie nennen kann und die nächste Sitzung weiß,
woher die Änderungen an den Routen kommen. Die vollständige Begründung steht jeweils im Commit
und im Gedächtnis-Eintrag „Audit-Protokoll Datenzuschnitt".

Angefangen hat es als Nebenbemerkung in der Durchsicht des Pilots: Der Reiter „Protokoll" im
Verbeamtungsvorgang zeige die Audit-Einträge allen Portal-Rollen. Daraus wurde eine Kette.

| Commit | Merge | Was |
|---|---|---|
| `c8b9c6e` | `e6db330` | **Protokoll bei Verbeamtung und Vertragsende** nur noch für `HR_EDIT_ROLES` (bedingtes Prisma-`include`). Dazu `NUR_HR_TABS` in der Verbeamtungs-Ansicht: Die Oberfläche gated den Reiter „E-Mails" schon, hatte „Protokoll" aber an beiden Stellen vergessen |
| `1cffbba` | `457f3f6` | **Offboarding und Onboarding.** GET bleibt dort bei `PORTAL_ROLES` — die Offboarding-Ansicht ist ausdrücklich zum Lesen gebaut, eine Beschränkung hätte diesen Zugang zerstört. Also feldweise: Protokoll nur HR, Abfindung nur `FINANCIAL_ROLES` (**erste Verwendung dieser Liste im Code**, sie war toter Code), und die Aufgaben-Links der Abteilungen über die neue reine Funktion `ohneLinkSchluessel` — der Token steckte an **drei** Stellen |
| `b474d8a` | `b12a1e9` | **Verbeamtung ist reine HR-Arbeit** (Entscheidung des Projektverantwortlichen): GET auf Detail- und Listenroute prüft `HR_EDIT_ROLES`. Und der eigentliche Fund: **vier Handler hatten gar keine Rollenprüfung** und keiner prüfte den Mandanten — `POST …/application` (erzeugt und überschreibt einen lebenden Magic-Link und gibt ihn zurück), `GET/POST …/documents`, `GET/DELETE …/documents/[docId]`. Damit waren die amtsärztlichen Zeugnisse **jedes Trägers** herunterladbar und löschbar (Art. 9 DSGVO). Dazu gab die Liste `applicationToken` für bis zu `limit` Vorgänge heraus, und ihr `groupBy` lief ohne `where` |
| `98d0697` | `c82ffec` | **Korrektur an `b474d8a`: n8n war doppelt ausgeschlossen.** Die vier Handler hatten vorher gar keine Prüfung, das Dienstkonto `SERVICE` kam also durch — meine Sperre schnitt es mit 403 ab, und `canAccessProcess` hätte zusätzlich 404 gegeben (für `n8n-service` steht in `UserOrgAssignment` nichts). Dass der Weg gewollt ist, steht in denselben Dateien: Beide nehmen `n8n-service` im Protokolleintrag ausdrücklich auf. Jetzt `[...HR_EDIT_ROLES, "SERVICE"]`, Mandant nur für Benutzer-Sitzungen. `application` bleibt gesperrt — dort wäre n8n immer am Fremdschlüssel gescheitert (500), 403 ist ehrlicher |

**Für den Deploy wichtig:** Kein Schema-Delta, keine Umgebungsvariable, keine Vorlage. Für
**Benutzerkonten** verliert niemand etwas: Die beiden Rollen, die bei der Verbeamtung jetzt
ausgeschlossen sind (`EINRICHTUNGSLEITUNG`, `VORGESETZTER`), lassen sich gar nicht vergeben. Für
das Personalbüro ändert sich nichts Sichtbares — die Ankündigung braucht die Korrekturen nicht zu
erwähnen.

**Für das Dienstkonto stimmte dieser Satz zuerst NICHT**, und so fiel es auf: Beim Nachtragen
dieses Eintrags wollte ich „niemand verliert etwas“ belegen und stieß auf `SERVICE` — den
n8n-Schlüssel. Die vier Handler hatten vorher gar keine Rollenprüfung, n8n kam also durch; meine
Sperre hätte es mit 403 abgeschnitten, und die neue Mandantenprüfung zusätzlich mit 404. Berichtigt
mit `98d0697` (Zeile oben). **Lehre für die nächste Zugriffsänderung: `SERVICE` gehört
ausdrücklich auf die Liste der zu prüfenden Aufrufer, auch wenn es kein Mensch ist** — und ein
Blick in den Protokollcode derselben Datei verrät, ob das Dienstkonto dort vorgesehen war.

**Was offen bleibt, und zwar hier im Umbau:** Die Modulliste
(`(portal)/vorgaenge/[modul]/page.tsx`, gibt es nur auf diesem Branch) zeigt allen Portal-Rollen
alle Module. Eine Führungskraft sähe also einen Reiter „Verbeamtung", der jetzt eine
Fehlermeldung bringt. Keine Sicherheitsfrage, eine Anzeigefrage — beim nächsten Umbau-Schritt
für Nicht-HR ausblenden.

**Drei Lehren, die über diese Korrekturen hinausgehen** (ausführlich im Gedächtnis):
1. **Bei einem Zugriffs-Befund alle Routen des Moduls durchzählen**, nicht nur die gemeldete
   Stelle. Die gemeldete war hier jedes Mal die harmloseste.
2. **Eine Prisma-Attrappe muss `include`-treu sein**, sonst sichert ein Test nur die Abfrage und
   nicht die Antwort. `offboarding-einstellung.test.ts` ignoriert `include` völlig,
   `abteilungs-fake-db.ts` ist include-**additiv** — in beiden lässt sich „nicht abgefragt" nicht
   von „leer" unterscheiden. Diese Falle ist an einem Tag zweimal zugeschlagen.
3. **Jeden Wächter gegen die Scheinkorrektur prüfen:** Fix zurücknehmen (muss rot werden) und die
   Variante „Schranke nur in der Antwort statt in der Abfrage" einbauen (muss auch rot werden).

**Zwei eigene Fehler, berichtigt und hier festgehalten**, weil sie sonst als stilles Aufweichen
erscheinen: Ein Kommentar behauptete ungeprüft „die Verbeamtung hat keine Nicht-HR-Ansicht"
(entfernt), und `civil-service-detail.test.ts` sicherte vormittags `200` für Nicht-HR zu, also
das Gegenteil der späteren Entscheidung (umgeschrieben; der Dateikopf erzählt beide Schritte).

### 19.10.2026 – Merge von `main` (Self-Service S0, Kachel-Fix), Abnahme auf dem Windows-Rechner

**Ziel des Projektverantwortlichen:** den Pilot diese Woche fertig machen bis zum Pull Request
samt Ablaufplan; gemergt und deployt wird erst NACH Etappe 1 von S0 (Ablaufplan
`docs/historie/deploy-selfservice-s0-2026-10.md`, Reihenfolge „erst S0, dann UX“). Bis Etappe 1
darf auf `main` nur Doku landen (dort 3.2).

**Neuer Klon.** Gearbeitet wird in `C:\Users\driesen.FES\Projekte\HR_Portal_CREDO` (außerhalb von
OneDrive). Der Ordner `HR_Portal_CREDO-main` in OneDrive ist nur ein ZIP-Stand ohne `.git`.

**Merge `8f4f064`** (`main` bis `5fc31bd`): drei Konflikte — `CLAUDE.md` (beide Zeilen der
Befehle), `docs/README.md` (der Zweig hatte die Datei mit CRLF eingecheckt, deshalb Konflikt über
die ganze Datei; aufgelöst als Fassung von `main` plus Abschnitt UX-Umbau und Zeile zu den
Zugriffs-Korrekturen) und `src/components/portal-header.tsx` (bleibt gelöscht). Nachgezogen:
„Personen“ in `NAVIGATION` (nur HR-Rollen, zwischen Vorgänge und BEM — Reihenfolge nach E3), die
S0-Seite ohne `PortalHeader`, Titel als `h1`, Weiterleitung über `vorgangslistePfad()`. Ein Test
von S0 (`personalstamm-n8n-stapel.test.ts`) suchte „```js\n“ und scheiterte an der
CRLF-Arbeitskopie unter Windows — er normalisiert jetzt. `npm run pruefen` 271 Suiten / 8619
Tests, `npm run build` grün. Beide Anker (`a43aa25`, `0e1d8de`) sind enthalten.

**Abnahme** gegen eine eigene lokale Datenbank `credo-hr-db-ux` (Port 5436, Werte neu erzeugt;
die vorhandene `credo-hr-db-dev` blieb unberührt): Seite „Personen“ mit den Testdaten aus
Übergabe S0 8.3 (5 angelegt, 2 übersprungen, 2 Zweifelsfälle, 2 Fehler — wie dokumentiert),
genau ein Kopf, „Personen“ aktiv. Befund dabei: nach dem `h1` folgte `h3` — „Zu prüfen“ ist
jetzt `h2`, die Gruppentitel in `zu-pruefen.tsx` `h3` (Klassen unverändert). Pilot:
`scripts/ux-abnahme-pilot.js` **213 Prüfungen in Ordnung**, Kopf: `scripts/ux-abnahme-u1.js`
**26 in Ordnung** (Erwartung der Punkte um „Personen“ ergänzt; die vier Bilder `u1-kopf-*.png`
sind neu und zeigen den Punkt). Ein Lauf von `ux-abnahme-u1.js` brach einmal mit „Cannot read
properties of null (reading 'scrollWidth')“ ab (Zeile 195 fragt den Kopf ab, bevor er da ist) —
Zeitproblem des Skripts, beim nächsten Lauf grün.

**Zwei Fallen auf Windows** (auch in `docs/entwicklung/lokale-umgebung.md`, Abschnitt 9):
`openssl rand` unter Git Bash endet auf CRLF — Werte, die man mit `$(openssl …)` in die `.env`
schreibt, tragen ein unsichtbares `\r`; die Shell schneidet es beim Einlesen ab, Next.js und
Prisma nicht (Folge hier: Seed-Passwort und Webhook-Geheimnis passten nicht). Und
`puppeteer-core` steht nicht in `package.json`: für die Abnahme-Skripte mit
`npm install --no-save puppeteer-core@24`.

### 02.12.2026 – Deploy von U0, U1, Pilot und Mailtext

Nach Etappe 1 von S0 (am Vormittag) `main` mit dem Protokoll von Etappe 1 in `ux-umbau` gemergt, die
Platzhalter ‹E1› des Ablaufplans gefüllt, PR #8 gemergt (`94aef59`, „Create a merge commit“) und am
selben Tag deployt: Image `ab4327b364fe`, Schema nur `+ email_log_texte`, Stillstand rund 4,5 Minuten,
alle Prüfungen von 1 bis 5.3 wie im Plan. Entscheidungen des Auftraggebers: Etappe 2 von S0 nach
diesem Deploy, Maß „Klicks je Top-Aufgabe“ fällt weg, Lauf „Wartung“ mit dem Deploy einschalten.
Kurzmail an das Personalbüro, Rückmeldung bis 16.12.2026. Protokoll: Ablaufplan, Kopf.

### 03.12.2026 – Pilot entschieden: neue Vertragsende-Ansicht ist die einzige

Rückmeldung des Personalbüros vor der Frist: „alles in Ordnung und sehr gut so“. Entscheidung des
Auftraggebers: keine Übergangszeit. Zweig `ux-vertragsende-vorgabe` entfernt die alte Ansicht, den
Vorschau-Schalter samt Cookie und die Gegenproben gegen die alte Ansicht (Tests
`vertragsende-seite-regeln`, `vorgangs-mails`; Abschnitte D und F von `scripts/ux-abnahme-pilot.js`,
Vergleichsbilder in `scripts/ux-abnahme.js`). Seitentest jetzt `vertragsende-seite.test.tsx`.
Sperrklinke: confirm 24, datum 50, palette 1306. Neu: Handbuch `docs/handbuch/vertragsende-neu.html`
(alt → neu, mit Bildern T04 aus der Abnahme, ohne Schalterzeile). Geht mit dem Deploy von U5a/U5b.

### 03.12.2026 – Ablaufplan U5 und Probe vor dem Deploy

Ablaufplan `docs/historie/deploy-ux-u5-2026-12.md` (PR #16, gemergt), Code-Stand `3742dca`, ohne
Schemaänderung. Probe auf `main` `2c40fed`: `npm run build` grün. Dev-Server:

- **Adressen:** Link-Seiten antworten mit 200, `/dashboard/contract-end/…` mit 308, `/vorgaenge` ohne
  Anmeldung mit 307.
- **Vertragsende** (`scripts/ux-abnahme.js vertragsende`): T01–T10 in 1440, 1366 und 390. Je Seite
  genau eine h1, keine Konsolenfehler, kein waagerechtes Rollen, Maße wie im Pilot.
- **Link-Seiten** (Testvorgänge `@beispiel.invalid`, 1366 und 390):
  - ungültiger Fragebogen- bzw. Modalitäten-Link: „Dieser Link ist nicht gültig“;
  - abgegebener Fragebogen: Statusseite „Ihr Fragebogen ist eingegangen“;
  - offener Fragebogen: Tippen speichert nach der Pause (PUT 200 mit `x-entwurf`), der Kopf meldet
    „Gespeichert …“;
  - Modalitäten auf „Zusätzliche Angaben“: wie vorgesehen ohne Entwurf.

  Einzige Konsolenmeldung: die erwartete 404 der Schnittstelle beim ungültigen Link. Die Rückfrage beim
  Springen mit ungespeicherten Eingaben ist nicht im Browser geprüft, nur durch die Tests
  (`fragebogen-schrittleiste`, `modalitaeten-entwurf`).

### 04.12.2026 – 6.1 vom Deploy des 02.12. ohne Befund

Mailtext: 10 Texte, keiner zu einer übersprungenen, Test- oder BEM-Mail, keine Kennung außerhalb
`/vorgaenge/<modul>/<id>`, kein Fehler im Log; „Text ansehen“ in Ordnung, Logo erscheint. Lauf „Wartung“:
Das Einschalten vom 02.12. war nicht gespeichert, nachgeholt am 03.12.; erster Lauf nach Zeitplan am
04.12. um 03:30, OK, 24 Zeilen des Versandprotokolls gelöscht. Protokoll im Ablaufplan vom 02.12.

### 04.12.2026 – Deploy U5a, U5b, Vertragsende nur neu

Vom 07./08.12. vorgezogen, nach dem Ablaufplan `deploy-ux-u5-2026-12.md`, erfolgreich. Repo `a625732`, Code-Stand
`3742dca`, Image `5650fab6544a`, kein Schema-Delta (Vorschau und Start „bereits deckungsgleich“),
Stillstand rund 2 Minuten, Sicherung `vor-deploy-ux-u5-manuell.sql`. Rückfall-Etikett
`hr-portal-app:7d595e5` = `ab4327b364fe`. HR per Mail informiert, Handbuch als PDF.

### 04.12.2026 – Onboarding: Feinplan freigegeben, Vorab-Fix, Tag 0 (Teilung)

Feinplan `onboarding-feinplan.md` mit den Entscheidungen F1–F10 (PR #20). Vorab-Fix (PR #21): Notizen-Route
mit `PORTAL_ROLES` und `canAccessProcess`, Prüfen/Abschließen serverseitig nur `ADMIN_ROLES`.
Tag 0 (Zweig `ux-onboarding-teilung`): `dashboard/[id]/detail-content.tsx` (4.198 Zeilen) per Skript in
elf Dateien neben der Seite `vorgaenge/onboarding/[id]/` geteilt, die drei Nachbardateien per `git mv`
mitgenommen. Beleg: Alle 3.866 nicht leeren Code-Zeilen stehen als Multimenge unverändert in den neuen
Dateien; neu sind nur Kopfkommentare, Importe und `export` vor 25 Deklarationen. Sperrklinke neu
geschrieben, Summe je Muster gleich (1, 20, 69, 10). **Bewusste Ausnahme von „neue Dateien Stand 0“:** Die
neuen Dateien tragen den Altbestand der geteilten Datei als Stand (etwa `symbole.tsx` 8 Inline-`<svg`,
`reiter-dokumente.tsx` 31 Palettenklassen) — anders lässt sich eine Datei nicht teilen; die Stände sinken mit
den folgenden Tagen des Umbaus. `npm run pruefen` grün; Durchsicht mit
Gegenprüfung (16 Agenten) fand nur zwei veraltete Pfade in CLAUDE.md (nachgezogen). Bekannt und
bewusst unverändert: `maskSensitive` (jetzt `bausteine.tsx`) war schon vorher ungenutzt.

### 07.12.2026 – Onboarding, Tag 1 (Regeln)

PR #22 (Tag 0) gemergt. Zweig `ux-onboarding-tag1`:
- `prozess-stand.ts` additiv: `JetztDranBei` mit `PERSON` und `PERSON_UND_FUEHRUNGSKRAFT`, `parallelZu`,
  `fortschritt`, `parallelAktiv`; `schrittKurzform` nennt zwei parallele Schritte („Schritte 2 und 3 von 6 ·
  Fragebogen, Modalitäten“). Das Vertragsende bleibt unverändert (sein Test liest jetzt `BEI_NAME`).
- Adapter `src/lib/prozess/onboarding.ts`: elf Lagen (`onboardingLage`), sechs Schritte, „Jetzt dran“, Menü,
  Pille (`ONBOARDING_PILLE`, Feinplan 3.4), Rechte (Abschnitt 5). Abschluss erst nach der Prüfung, leere
  Checkliste zählt als erledigt (Befund 5).
- Übergänge der PATCH-Route in `src/lib/onboarding-status-wechsel.ts` (`statusWechselGesperrt`,
  `NUR_LEITUNG_STATUS`, `istHrStatusWechsel`); die Route liest sie, Verhalten unverändert (ihre Tests grün).
- `prozess-onboarding.test.ts`: jede Lage, EXPIRED aus jeder Lage, Altfall, Gegenprobe gegen PATCH,
  `/supervisor-link`, `/abteilungen` und Export für vier Rollen, ein Ort je Handlung, Frist aus Wächter und
  Dienstbeginn.
- Durchsicht (11 Agenten, Befunde gegengeprüft): sechs bestätigt und behoben – abgelaufener
  **Fragebogen-Link** (neue Lage, HR dran, kein toter Link zum Kopieren; offene Frage F11 im Feinplan),
  Modalitäten-Link ohne Ablaufdatum gilt als abgelaufen (wie das Gate), „neu senden“ nicht bei gültigem Link,
  CSV-Export ohne Bedingung, Abschluss bleibt bei Absage nach Abschluss erledigt, Fragebogen-Altfall
  („in Bearbeitung“ statt „nicht begonnen“). Die Route hielt der Durchsicht ohne Befund stand.
- `DetailData` um `tokenExpiresAt` und `lastEmployeeReminderAt` ergänzt (kamen schon per Spread).

### 07.12.2026 – Onboarding, Tag 2 (Prozessleiste)

PR #23 (Tag 1) gemergt. **F11 entschieden: HR darf einen neuen Fragebogen-Link senden** – eigener Schritt 2b
vor Tag 5 (Feinplan, Abschnitt 11). Zweig `ux-onboarding-tag2`, nur `src/components/ui/prozessleiste.tsx`,
Test und Musterseite:
- **Parallel:** zwei aktive Schritte mit gegenseitigem `parallelZu` bekommen eine Klammer unter den Titeln
  (Raster mit gleich breiten Spalten, im Fluss) mit „Schritte 2 und 3 laufen parallel, in beliebiger
  Reihenfolge“ (`parallelSatz`; unter 640 px nur „parallel“, der Satz `max-sm:sr-only`). Die Strecke
  zwischen ihnen ist gestrichelt; das Wort für Screenreader nennt den Nachbarn („aktuell, parallel zu
  Schritt 3“). Einer aktiv oder `parallelZu` einseitig: wie bisher.
- **Fortschritt** in der Unterzeile hinter der Zuständigkeit („Person · 7/10“).
- **Kompaktzeile** (`klebend`, F4): Ist die Leiste nach oben aus dem Bild (`IntersectionObserver`), steht
  oben eine Zeile mit Punkten, Kurzform, „Jetzt dran“, Dringlichkeit und dem Hauptknopf; `fixed`, so breit
  wie die Leiste (gemessen, folgt `resize`), nur im DOM, solange sie zu sehen ist, nur mit `jetztDran`.
  Das Vertragsende bleibt ohne (P-F6).
- `PROZESS_FARBEN` um `klammer` und `kompakt`; Kontrast gerechnet (Satz AA, Punkte der Kompaktzeile 3:1).
- Musterseite: Abschnitt „Prozessleiste mit parallelen Schritten“ aus dem echten Onboarding-Adapter
  (sechs Lagen, eine davon für die Sachbearbeitung); die erste Leiste schaltet die Kompaktzeile per Knopf.
- Durchsicht (17 Agenten, vier Blickwinkel, jeder Befund gegengeprüft): alle zehn bestätigt und behoben –
  Fokus fiel beim Zurückrollen auf `body` (jetzt auf den Knopf in „Jetzt dran“ bzw. die Leiste,
  `tabIndex={-1}` nur mit `klebend`); die feste Zeile verdeckte beim Tabben hochgerollte Elemente (jetzt
  `scroll-padding-top` an der Wurzel, solange sie steht, WCAG 2.4.11); ein Sprung von unterhalb nach oberhalb
  meldete sich nicht (`rootMargin` nach unten unbegrenzt); ausgewertet wurde der älteste statt der neueste
  Eintrag; die Lage folgte nur `resize` (jetzt auch `scroll`, `ResizeObserver`, gemessen vor dem Zeichnen);
  Punkte im Kontrastmodus gleich (jetzt Systemfarben); am Handy mehrzeilig (jetzt nur Kurzform und Knopf,
  unter 30rem Höhe gar nicht); der Bogen der Klammer reichte bis an die Spaltenränder (jetzt Punktmitte zu
  Punktmitte); fehlende Tests (Wegfall von `klebend`/„Jetzt dran“); Abschnitt 11 des Feinplans ans Ende.
  Mutationsprobe: Entfernt man einen der Fixes, fällt der zugehörige Test.
- Browserprobe `/ui-muster` (Headless-Chrome gegen den Dev-Server, 1440, 1366×768, 390 px): kein
  waagerechtes Rollen, keine Konsolenfehler; der Bogen der Klammer reicht auf 2 px genau von Punkt 2 zu
  Punkt 3; die Kompaktzeile steht bündig über der Leiste (38 px hoch, am Handy 76 px), `scroll-padding-top`
  wird gesetzt und beim Zurückrollen mit der Zeile wieder entfernt.
- Für Tag 3 vermerkt: Ein abgesagter Vorgang zeigt am Ende der Leiste „Abgebrochen“ (`ENDE_NAME`), die
  Pille „Abgesagt“ (F6) – das Wort am Ende braucht dort einen eigenen Text.

### 07.12.2026 – Onboarding, Tag 3 (Seite: Kopf, Leiste, Hinweise, Übersicht, Modalitäten)

Zweig `ux-onboarding-seite` (Tag 3 bis 5 gemeinsam, PR erst, wenn die neue Seite alles kann, was die alte
konnte). Die alte Detailansicht ist ersetzt, nicht neben ihr gebaut (F5: kein Schalter):
- **Seite** `detail.tsx` nach dem Muster des Vertragsendes: Seitenkopf (Name als einzige `h1`, Unterzeile
  „Einrichtung · Arbeitsort … · Nummer · Dienstbeginn …“, Pille aus `onboardingPille`), Menü aus
  `onboardingMenue` (ohne Bearbeitungsrecht nur Verweise: CSV, JSON), `Prozessleiste klebend`, Reiter mit
  deutschen Namen in der Adresse (`?tab=`, alte englische Namen gelten weiter; „Vorgesetzter“ heißt
  „Modalitäten“). Laden, Sperre und Fokus wie beim Vertragsende (`handlungenFrei`, `beschaeftigt`,
  `ladeNr`, Seitentitel als Ersatzziel). Rechte rechnet `page.tsx` (`OnboardingRechte`).
- **Hinweise** `src/lib/prozess/onboarding-hinweise.ts` (rein, getestet): Nachforderung (gelb → info,
  rot → wait), Wächter der Abteilungsaufgaben (critical), offener Nachtrag (info), Absage an informierte
  Stellen (wait, nur EXPIRED); je mit Knopf zum Reiter.
- **Übersicht** `ReiterUebersicht`: Gruppen Person (mit Arbeitsort), Führungskraft (einziger Knopf „An
  andere Adresse senden …“ nur bei gültigem Link), Stand (ersetzt die vier Kacheln), Notizen (Fehler jetzt
  als Toast, bisher verschluckt). **Modalitäten** `ReiterModalitaeten` in vier Gruppen, Leerzustand,
  Ausstattungskarte darunter.
- **Dialoge** `dialoge.tsx` + `aufrufe.ts` schon heute (Abweichung, Abschnitt 5): Modalitäten-Link senden
  bzw. an andere Adresse, neuer Fragebogen-Link (Rückfrage „Der bisherige wird sofort ungültig – auch wenn
  die Person gerade ausfüllt“; bei FAILED/SKIPPED Meldung „Link kopieren und selbst weitergeben“, Entscheid
  07.12.2026), Prüfen (nennt offene Pflichtnachweise), Absagen; Abschließen über den bestehenden
  `AbschlussDialog`; „Abteilungen informieren …“ wechselt in die Checkliste und öffnet dort den Dialog.
- `ende: "abgesagt"` in `ProzessStand` und Prozessleiste (Befund Tag 2).
- Entfernt, weil verwaist: Stepper-Schritte und Spuren-Chips aus `uebersicht-schritte.ts` (nur die
  Kurzleiste des Reiters Dokumente bleibt bis Tag 5), `Card`, `SpurenChips`, `StatusMiniCard`, zwei Symbole,
  `LinkMeldung`; ihre Tests. Sperrklinke nachgezogen (Hex −6, Palette −5, Inline-`<svg` −3,
  `toLocale…` −1).
- Tests: Seitentest `onboarding-detail.test.tsx` (jede Rückfrage schickt denselben Aufruf wie
  `onboardingAufruf`, Rechte, `?tab=`, axe), `onboarding-reiter-uebersicht.test.tsx`,
  `prozess-onboarding-hinweise.test.ts`, Helfer `onboardingRechte` gegen `permissions.ts` gehalten; die
  Tests der Karten (Abschluss, Ausgaben, Ausstattung, Nachforderung) laufen jetzt gegen die neue Seite.
- Durchsicht (9 Agenten, vier Blickwinkel, jeder Befund gegengeprüft): drei bestätigt und behoben — lesende
  Rollen konnten Fragebogen- und Modalitäten-Link nicht mehr kopieren (die alte Seite bot es allen; jetzt
  im Menü auf aktuellem Stand, ohne Bearbeitungsrecht); der Knopf „Zur Checkliste“/„Zu den Dokumenten“ eines
  Hinweises verschwand mit dem Klick und der Fokus fiel auf `body` (bleibt jetzt stehen); der Titel des
  Wächters behauptete „weiß noch nicht Bescheid“ auch bei nur offenem Nachtrag (Titel jetzt je Lage). Zwei
  verworfen (`mailVersand: null` des Modalitäten-Links praktisch nicht erreichbar).
- Offen für Tag 4/5: Reiter Fragebogen und Checkliste neu, die beiden Nachweis-Kästen über den Reitern
  als Hinweise, Kurzleiste im Reiter Dokumente durch die Prozessleiste ersetzen.

### 07.12.2026 – Onboarding, Tag 4 (Reiter Fragebogen und Checkliste)

Auf `ux-onboarding-seite` (Tag 3 als `1c044af` gepusht; der Auftraggeber hat die Seite im Dev-Server
angesehen: „viel besser als vorher“):
- **Fragebogen** `ReiterFragebogen`: Gruppe „Fragebogen“ mit dem Stand der Spur und dem einen Knopf
  „Daten bearbeiten …“ (nur Bearbeitungsrecht auf aktuellem Stand, gesperrt während des Ladens);
  Erklärung des Arbeitnehmers als Gruppe (Zeitpunkt in deutscher Zeit), fehlt sie bei eingereichtem
  Fragebogen, ein Hinweis; die zehn Abschnitte als Gruppen ohne Nummern und ohne Emojis (Kinder je eine
  Zeile statt Tabelle, Straße/Hausnummer und PLZ/Ort zusammengefasst); Leerzustand „Noch keine Angaben“.
  RV-Fristen-Karte und Bearbeiten-Dialog unverändert. Fortschrittsbalken und Status-Pille entfallen (Leiste
  und Gruppe „Stand“ sagen es).
- **Checkliste** `ReiterCheckliste`: Fortschritt als `progressbar`, Aufgaben als `Gruppe` je Kategorie
  (`orderIndex` zuerst, gruppiert nach erstem Auftreten). Der Haken folgt der Route: nur `CHECKLIST_ROLES`
  (neues Seitenrecht `abhaken`, `SeitenRechte` in `typen.ts` — der Adapter kennt die Checkliste nicht),
  Aufgaben mit `herkunft` nur `HR_EDIT_ROLES`, bei abgesagtem Vorgang kein Haken (Notiz bleibt); ohne Recht
  steht der Stand ohne Knopf. Die alte Seite bot den Haken jeder Rolle an und lief dann in 403/409.
  Notiz-Knopf mit `aria-expanded`, Fokus nach „Abbrechen“/„Speichern“ zurück auf ihn. Farben aus Tokens
  (`HAKEN_FARBEN`, im Test gerechnet). Die beiden Karten unverändert (Tag 7–9).
- Entfernt, weil verwaist: `bausteine.tsx`, zwei Symbole, `formatDateTime`. Sperrklinke nachgezogen (Hex −8,
  Palette −10, Inline-`<svg` −2).
- Tests: `onboarding-reiter-checkliste.test.tsx` (16), `onboarding-reiter-fragebogen.test.tsx` (10); die
  Karten-Tests laufen gegen den neuen Reiter (Schreibweisen „fällig …“, „33 %“).
- Durchsicht (6 Agenten, drei Blickwinkel, Gegenprobe): einer bestätigt und behoben — ein offener
  Notizeditor blieb beim Reiterwechsel offen und zog beim Zurückkehren den Fokus aus der Reiterleiste
  (`autoFocus` beim Neueinhängen); er schließt jetzt mit dem Reiter (Seitentest). Zwei verworfen; den einen
  (Ort der Erklärung fiel ohne Zeitpunkt weg, im Betrieb nicht erreichbar) trotzdem mitgenommen.

### 07.12.2026 – Onboarding, Tag 5 (Nachweise als Hinweise, Kurzleiste, Sperre)

Auf `ux-onboarding-seite` (Tag 4 als `faef8c5` gepusht). Dialoge und `?tab=` waren schon an Tag 3 vorgezogen.
- **Nachweise als `Hinweis`** über allen Reitern, vor den übrigen Hinweisen: „Nachweis abgelaufen“
  (`critical`) bzw. „… läuft in Kürze ab“ (`wait`) und „Offene Nachweise“ (`wait`). Regeln, Sätze und
  Vorauswahl unverändert (`nachweisLagen`, `verlaengerungVorauswahl`, `offeneNachweiseAktion`). Je Hinweis
  **ein** Knopf (Baustein-Regel): der Dialog („Unterlagen nachfordern …“, „Unterlagen ergänzen …“,
  „Verlängerten Nachweis anfordern …“), sonst „Zur Nachforderung“, sonst „Zu den Dokumenten“ — der Dialog
  wechselt ohnehin in den Reiter mit der Karte. Jeder Knopf mit eigenem `key`, damit aus „Unterlagen
  nachfordern …“ nach dem Anfordern ein neues Element wird (sonst gäbe der Dialog den Fokus an
  „Zur Nachforderung“ statt an die Karte). Der Verweis bleibt auch im Reiter Dokumente stehen (wie die
  übrigen Hinweise). Ohne Palettenfarben, ohne „⚠“.
- **Kurzleiste „Sie sind hier“** im Reiter Dokumente entfernt (die Prozessleiste steht darüber), mit ihr
  `uebersicht-schritte.ts` und ihr Test; CLAUDE.md nachgezogen.
- **Sperre nach Handlungen:** Der Knopf zum Nachfordern im Hinweis steht mit Bearbeitungsrecht da und ist
  gesperrt, solange die Seite `beschaeftigt` oder der Stand nicht aktuell ist (der Satz zum Weg bleibt der
  der Rolle); `nachfordern` selbst prüft `handelnGesperrt` (gilt auch für den Knopf der Karte).
  Die alten Karten (Dokumente, Abteilungen, Ausstattung) behalten ihr eigenes stilles Neuladen; die beiden
  Karten der Checkliste bekommen die Sperre mit ihrer Neuzeichnung (Tag 7–9), die Dokument-Karten mit U10.
- Tests: Seitentests (Ton, Lage vor den Reitern, ein Knopf, ohne Recht, nach gescheitertem Neuladen),
  Komponententests (Ton, gesperrt, ein Verweis); bestehende Tests auf die neuen Beschriftungen.
- **Personengruppe** (Fragebogentyp) als Zeile in der Gruppe „Person“ (`PERSONENGRUPPEN`); die alte Seite
  zeigte ihn als Rohwert im Kopf, die neue bis dahin gar nicht.
- Durchsicht (9 Agenten; Blickwinkel Gleichstand mit der alten Seite `ab3c7e6`, Nachweis-Hinweise, Sperre;
  Gegenprobe): zwei bestätigt und behoben — fehlende Personengruppe; nach gescheitertem Neuladen sprach der
  Hinweis HR wie eine Rolle ohne Recht an (Satz hing an `handlungenFrei` statt am Recht). Drei verworfen
  (der Knopf der Nachforderungskarte tut bei nicht aktuellem Stand nichts — so gewollt, der Hinweis „nicht
  aktuell“ mit „Neu laden“ steht darüber; die Karte wird mit U10 neu gezeichnet).

### 07.12.2026 – Onboarding, Tag 6 (Testdaten, Abnahme in drei Breiten, Rollen, Tastatur)

Auf `ux-onboarding-abnahme` (Tag 3–5 mit PR #26 in `main`, `55da7b6`).
- **Testdaten** `scripts/onboarding-testdaten.js`: elf erfundene Vorgänge `<Jahr>-<Kuerzel>-T01 … T11`
  (Mandant 712, sonst `--mandant`), je einer pro Lage aus Feinplan 3.2 und für jeden Hinweis aus 3.3 —
  Fragebogen läuft ohne Modalitäten-Link, beide Links abgelaufen, beide Spuren parallel, je eine Spur offen,
  Masernschutz fehlt, Aufenthaltstitel abgelaufen bzw. läuft ab, Wächter („Stellen wissen noch nicht
  Bescheid“), abgeschlossen, abgesagt mit informierter Stelle. Daten relativ zu heute; Muster und Schutz wie
  `vertragsende-testdaten.js` (nur lokal, nur Testadresse UND T-Nummer, Löschen und Anlegen in EINER
  Transaktion, Protokoll und Ausgaben ohne Kaskade mitgelöscht, Dateien nur unter festen Wurzeln und erst
  nach dem Commit; Platzhalter-PDF je Nachweis). IBAN, SV-Nummer und Steuer-ID bleiben leer.
- **Bilder** (`scripts/ux-abnahme.js onboarding`, der Modus `vertragsende` dafür verallgemeinert):
  44 Bilder in `screenshots/onboarding/`. In allen 33 Aufrufen genau eine `h1`, keine Konsolenfehler, bei
  390 px kein waagerechtes Rollen. **Messung 1366×768:** Reiterleiste bei 417–485 px (54–63 %) ohne
  Hinweise, mit einem Hinweis bis 687 px (89 %) — wie beim Vertragsende ist das Drittel oben auf der Seite
  nicht erreichbar (Leiste ~240 px). Neu gemessen: die **Kompaktzeile** (F4, `klebend`), für die der Plan das
  Drittel zusagt — 38–58 px (5–8 %); T10/T11 ohne „Jetzt dran“ ohne Zeile (gewollt).
- **Sichtung der Bilder** (Workflow, 11 Lagen je eine Sichtung, jeder Befund mit Gegenprobe): zwei
  bestätigt und behoben —
  - Die Zeile **„Arbeitsort“** fiel in allen Lagen aus dem Raster der Gruppe „Person“ (eigene, kleinere
    Beschriftung, höhere Zeile, alter Knopf „Ändern…“): `ArbeitsortFeld` zeichnet jetzt nur den Wert in
    `Zeile label="Arbeitsort"`, „Ändern …“ als `Button` (`ghost`, `sm`, mit negativem Rand, damit die Zeile
    so hoch bleibt), Statusmeldung nur für Screenreader, der Dialog per Portal ins Dokument (sonst erbte er
    die rechtsbündige, fette Wertspalte). Fokus-Ersatz ist der Wert.
  - Der Titel des Nachweis-Hinweises stand bei zwei Nachweisen in der Einzahl: jetzt „Nachweise
    abgelaufen“ / „Nachweise laufen in Kürze ab“, gezählt in der Lage, die den Titel bestimmt.
  Verworfen: der Knopf „An andere Adresse senden …“ steht im Kopf der Gruppe einige Pixel über der
  Überschrift (Verhalten des Bausteins `Gruppe`); „offene Nachweise als Zahl“ fehlt nicht (Feinplan 3.2).
- **Rollen und Tastatur** (`scripts/ux-abnahme-onboarding.js`, nur lesend, 41 Prüfungen grün): HR-Leitung
  mit „Als geprüft markieren …“; Sachbearbeitung ohne Prüfen/Abschließen, mit dem Satz der Personalleitung
  (F2), aber mit „Neuen Modalitäten-Link senden …“; Einrichtungsleitung und Führungskraft (Antwort
  simuliert) nur lesend — kein Knopf, kein Reiter E-Mails, im Menü nur Kopieren bzw. Export
  (`EXPORT_ROLES`); fremder Mandant: „Vorgang konnte nicht geladen werden“. Tastatur: Sprunglink → Pfad →
  Menü → Leiste → „Jetzt dran“ → Reiter, Pfeile/Pos1 mit `?tab=`, Menü und Dialoge mit Fokus auf
  „Abbrechen“ und zurück zum Auslöser. Wie beim Vertragsende bekommen Einrichtungsleitung und Führungskraft
  auch MIT Zuweisung 403 vom Mandanten-Gate (bekannt, außerhalb des Umbaus, Weg C).
- **Seitentest** `onboarding-seite.test.tsx`: Anmeldung, die vier Rechte aus den Rollenlisten, Suspense.
- Durchsicht (4 Blickwinkel, Gegenprobe je Befund): zwei bestätigt und behoben — die Testdaten schrieben
  `filePath` ohne `uploads/` (und unter Windows mit „\“), „Herunterladen“ hätte 404 geliefert, jetzt
  `uploads/<vorgang>/<datei>.pdf` wie der Bestand; die Rollenprobe meldete „ohne Zugriff“ falsch rot, wenn das
  Testkonto dem Mandanten schon vorher zugewiesen war (jetzt übersprungen und genannt). Verworfen: die
  Bestätigung „Arbeitsort gespeichert.“ nur für Screenreader (sichtbar ist der neue Wert), der negative Rand
  von „Ändern …“ bei Umbruch (rein kosmetisch, Rahmen unsichtbar).
- `npm run pruefen`: grün bis auf einen Zeitüberlauf in `checklisten-editor.test.tsx` im Gesamtlauf (Datei
  unberührt, einzeln 34/34 grün).

### 08.12.2026 – Onboarding, Tag 7 (Karte „Aufgaben für Abteilungen“, beide Module)

Auf `ux-onboarding-karten` (Tag 6 mit PR #27 in `main`, `7f495ae`). Aufteilung der Tage 7–9 (Feinplan,
Punkt 8): Tag 7 Abteilungskarte und Dialog, Tag 8 Ausstattungskarte samt Ausgaben-Zeilen, Tag 9
Offboarding-Abnahme in drei Breiten.
- **Neuer Baustein `Menue`** (`src/components/ui/menue.tsx`), aus dem Seitenkopf herausgelöst (Regeln
  unverändert, `MENUE_FARBEN` zieht mit, der Seitenkopf re-exportiert); neu `groesse`, `gesperrt` und
  `ausrichtung` (`start`, wenn der Knopf links in der Zeile steht — sonst klappte das Menü über den
  Kartenrand). Auf der Musterseite in „Gruppe als Liste“. **`Gruppe`** nimmt `titelId` (Fokusziel).
- **Karte** `abteilungen-karte.tsx` neu gezeichnet: `Gruppe`/`Zeile`, `Statuspille` über
  `ABTEILUNG_PILLE_TON`, Hinweise als `ZeilenHinweis` (Symbol je Ton, Text in `ink`), Leerzustand mit
  Verweis auf die Checklisten-Vorlagen (nur Admin). Erinnern/Erneut senden/Nachtrag ohne Rückfrage, mit
  Toast; „Link kopieren“ und „Link erneuern …“ ins „…“-Menü der Zeile (Kopieren meldet sich per Toast,
  ohne Zwischenablage mit der Adresse zum Abschreiben). Sperrzeit als sichtbarer Text statt Tooltip, am
  Knopf über `aria-describedby`; gesperrt heißt `aria-disabled`. Link erneuern und Absage als
  `BestaetigungsDialog`, „Abteilungen informieren“ als `Dialog` (fester Fuß, Sperrgrund
  `KEINE_EMPFAENGER`, während des Versands schließt nichts).
- **Meldungen:** Erfolg und Fehler zeigt die Seite (Onboarding und Offboarding) als Toast
  (`abteilungsMeldungMelden`); der gelbe Hinweis („Nicht informiert: …“) bleibt in der Karte mit
  „Ausblenden“. `PILL_FARBEN`/`AktionsMeldungen` bleiben bis U10 für die Unterlagen-Karte.
- Weggefallen: `ZuordnungEmpfohlenHinweis` (jetzt eine Zeile der Karte), ebenso die eigenen
  Escape-Horcher des Dialogs. Der Satz des Servers bei abgelaufenem Link nennt jetzt das Menü
  („Über „…“ und „Link erneuern …““).
- Sperrklinke: zwei Dateien ohne Altmuster, Summen 137→135, 1276→1266, 26→24, 115→114.
- Tests: Karte (88) und Dialog auf die neue Zeichnung umgestellt (Menü per Tastatur, Toasts als Spione,
  `aria-disabled`, sichtbare Sperrzeit), neue Tests für `Menue` und `Gruppe titelId`.
- **Bilder** (nur lesend, drei Breiten): Onboarding laufend (Wächter, Dialog) und abgesagt (Absage,
  Menü) ohne Befund, bei 390 px kein waagerechtes Rollen. Das Offboarding hat in der
  Entwicklungsdatenbank keinen Austritt mit Abteilungsaufgaben — seine Bilder kommen mit Testdaten an
  Tag 9; bis dahin prüfen die Komponententests dieselbe Karte.
- **Durchsicht** (Workflow, vier Blickwinkel — Verhalten, Barrierefreiheit, Bausteine, Tests —, jeder Befund
  gegengeprüft, 18 Agenten): elf bestätigt (zwei doppelt), alle behoben —
  - Fokus fiel auf `body`, wenn der Auslöser mit dem neuen Stand verschwand: nach dem letzten Informieren
    (Dialog jetzt mit `fokusZiel` = Kartentitel), nach „Nachtrag senden“ (die Karte fängt den Fokus im
    nächsten Takt auf) und bei „Ausblenden“ des Hinweises.
  - „Link erneuern“ hatte keinen Ladezustand mehr: `Menue` bekommt `laedt` (Ladesymbol statt der Punkte);
    während einer Aktion ist das Menü jeder Zeile gesperrt.
  - Ein Fehler-Toast blieb neben dem Erfolg des zweiten Versuchs stehen: `abteilungsMeldungMelden` schließt
    den letzten Fehler-Toast, bevor es meldet (wie früher die eine Leiste).
  - Der Hinweis „Nicht informiert: …“ entstand mit seiner Live-Region und wurde oft nicht angesagt: eigene,
    immer vorhandene `role="status"`-Region (nur für Screenreader).
  - Kommentar zu `offen` im Dialog und Doku zu `PILL_FARBEN` (nutzt auch der Offboarding-Stepper)
    berichtigt; Tests für `ausrichtung`, `laedt` und die Fokusregeln ergänzt.
  Verworfen: drei Test-Befunde (Seitenlogik als Kopie im Test, Menü-Sperre ungetestet, Farbe des
  Wächters nicht mehr geprüft — die Tonprüfung steht am `data-ton` bzw. an der Pille).
- **Code-Review** (`/code-review`): keine Fehler, zwei Kleinigkeiten, beide behoben — „Link kopieren“ war
  während jeder laufenden Aktion gesperrt (jetzt nur „Link erneuern …“); `ZeilenHinweis` stand außerhalb
  von `ui/` und damit außerhalb des Kontrasttests: jetzt Baustein `src/components/ui/zeilen-hinweis.tsx`
  mit `ZEILEN_HINWEIS_TOENE` (Kontrast- und Markup-Test, Musterseite bei den Hinweisen).
- `npm run pruefen`: grün (8955 Tests).

### 08.12.2026 – Onboarding, Tag 8 (Karte „Ausstattung & Zugänge“ samt Ausgaben)

Auf `ux-onboarding-ausstattung` (Tag 7 mit PR #28 in `main`, `cf1b114`).
- **Karte** `ausstattung-karte.tsx` neu gezeichnet: `Gruppe` (Kartentitel als Fokusziel) mit einer `Zeile`
  je Stelle (`h4`), Stand der Aufgabe als `Statuspille` über `AUSSTATTUNG_STAND_TON` (offen `wait`,
  erledigt `ok`, entfällt `neutral`; „Eilt“ als Pille `critical`), Vorlauf-Warnung, Adresslücke und
  Zustandssatz als `ZeilenHinweis`, leer als `Leerzustand`. Im Kopf „Position hinzufügen…“, „Hinweis an
  eine Stelle…“ im „…“-`Menue` daneben (zwei Knöpfe drückten den Titel bei 390 px zusammen); der
  Einleitungssatz steht in der ersten Zeile statt im Kopf. Knöpfe als `Button`, gesperrt `aria-disabled`;
  die Textspalte einer Zeile hat `basis-64`, damit Pille und Knöpfe auf dem Handy darunter rutschen.
- **Meldungen:** die eigene Leiste der Karte entfällt — Ergebnis als Toast (`ausstattungMeldungMelden`:
  nur das letzte Ergebnis, ein Fehler-Toast bleibt, bis das nächste ihn schließt), ein Fehler zu einem
  offenen Dialog im Dialog. Verschwindet ein Auslöser mit dem neuen Stand, bekommt der Kartentitel im
  nächsten Takt den Fokus; bleibt er (abgelehntes „Zur Kenntnis genommen“), behält er ihn.
- **Dialoge:** die fünf der Karte (`ausstattung-dialoge.tsx`) und die fünf der Ausgaben
  (`ausgaben-dialoge.tsx`) von `DialogRahmen` auf den Baustein `Dialog`; Felder in `TEXTFELD_FARBEN`,
  „Weiteres Stück“, „Stück weglassen“, „Hinweis entfernen…“ als `Button`, der Hinweis zur
  Gebäudewirtschaft als `ZeilenHinweis`. **`Dialog`** bekommt `mitPflichtfeldern` (Zeile „* Pflichtfeld“
  im Fuß) und exportiert `Pflicht` (Sternchen, nur Zierde); Test und Musterseite dazu.
- **Ausgaben-Zeilen** (`ausgaben-zeile.tsx`): Stücke auf `surface`, Knöpfe als `Button`, „Übergabe nicht
  vermerkt“ als `ZeilenHinweis`. `ProtokollZeile` zeichnet mit Tokens und nimmt `className` (Vorgabe
  `mt-3`) — sie steht auch im Reiter „Rückgaben“ des Offboardings und in der Upload-Karte, die damit
  dieselbe Optik bekommen (Feinplan, Punkt 8: beide Module).
- Sperrklinke: unverändert (die Dateien standen schon auf 0).
- Tests: Karte und Ausgaben auf Toast-Spione und `aria-disabled` umgestellt, Menü per Tastatur; neu: nur
  das letzte Ergebnis als Toast, kein Menü ohne Stelle ohne Hinweis, Pflichtfeld-Zeile des Dialogs.
- **Bilder** (drei Breiten): auf dem fiktiven Dev-Vorgang (laufend) über die Karte drei Katalogpositionen,
  eine freie Position mit „Zurückgeben“ und ein Hinweis angelegt (keine Mail); Karte, „Position
  hinzufügen“, „Bearbeiten“, „Streichen“ und „Übergabe vermerken“ ohne Befund nach den zwei Korrekturen
  für 390 px; abgesagter Vorgang „nur noch lesbar“ mit Leerzustand. Offboarding-Bilder an Tag 9.
- **Durchsicht** (Workflow, vier Blickwinkel, jeder Befund gegengeprüft, 10 Agenten): kein Befund
  bestätigt, sechs verworfen (Gebäudewirtschaft-Satz nur noch 5 s als Toast — steht vorher im Dialog;
  Optik von `ProtokollZeile` im Offboarding — beauftragt; getrennte Fehler-Merker je Karte — gewollt;
  drei Testlücken, zwei davon trotzdem ergänzt).
- **Code-Review** (`/code-review`): keine Fehler, sechs Kleinigkeiten. Behoben: Nach einer
  Dialog-Aktion sprang der Fokus erst auf den Kartentitel, dann zurück auf den Auslöser (der Ersatzsprung
  läuft jetzt nur nach Direktaktionen); der Klassenstring der Felder stand doppelt in beiden
  Dialog-Dateien (jetzt `FELD_KLASSE` aus `textfeld.tsx`); der Sperrgrund eines gebundenen Stücks hing an
  keinem Knopf (`aria-describedby`, Altbestand). Bewusst gelassen: „Streichen…“/„Entfernen…“ ohne Rot
  (`Button` kennt nur das gefüllte `critical`, das in jeder Zeile zu laut wäre; die Rückfrage ist rot),
  `ProtokollZeile` im Offboarding (beauftragt, s. o.), ein Fehler-Merker je Karte (ein Fehler der einen
  Karte wird durch den Erfolg der anderen nicht überholt).
- `npm run pruefen`: grün (8959 Tests).

### 08.12.2026 – Onboarding, Tag 9 (Abnahme der geteilten Karten im Offboarding)

Auf `ux-onboarding-offboarding` (Tag 8 mit PR #29 in `main`, `a969256`). Umfang nach dem Feinplan
(Punkt 8, „Bewusst nicht in diesem Paket“): Im Offboarding zieht nur mit, was beide Module teilen —
die Karte „Aufgaben für Abteilungen“ (Tag 7) im Reiter Checkliste und die Zeile „Unterschriebenes
Rückgabeprotokoll“ (`ProtokollZeile`, Tag 8) im Reiter „Rückgaben“. Die Karte „Ausstattung & Zugänge“
gibt es nur im Onboarding; im Offboarding stehen die Rücknahmeaufgaben weiter als Checklistenpunkte.
Reiter „Rückgaben“, Dialog „Einstellung zuordnen …“, Kopf und Reiter des Austritts bleiben für U4
Offboarding. Am Vortag angekündigt war auch das Neuzeichnen des Reiters „Rückgaben“ — das gehört nicht
zu Punkt 8 und ist zurückgestellt.
- **Testdaten** `scripts/offboarding-testdaten.js`: drei erfundene Austritte samt Einstellung mit
  Ausgaben (Dienst-iPad, Schlüssel, Zugang), Nummern `OFF-<Jahr>-<Kuerzel>-A01` … `A03` bzw.
  `<Jahr>-<Kuerzel>-A<NN>` — die Skripte für Onboarding und Vertragsende löschen nur `…-T<NN>`, dieses nur
  `…-A<NN>`, keines räumt das andere ab. A01 neu angelegt (Zuordnung empfohlen), A02 Übergabe läuft
  (Stellen informiert, Link der Gebäudewirtschaft abgelaufen, Buchhaltung nicht informiert, iPad zurück),
  A03 abgeschlossen. Schutz wie die anderen Skripte (nur lokale Datenbank, Löschen nur mit Testadresse
  und A-Nummer, eine Transaktion, Dateien nur unter festen Wurzeln). Die Stellen-Links tragen
  `.invalid`-Adressen; weichen die eingetragenen Abteilungsadressen ab, zeigt die Karte „Adresse
  geändert“ — wie im Betrieb.
- **Abnahme** (Punkt 7; Bilder nur lokal, sie zeigen Namen aus der Dev-Datenbank): je Austritt Reiter
  Checkliste und Rückgaben in 1440, 1366 und 390 px; am laufenden Austritt „Abteilungen informieren“
  (Dialog, nicht gesendet), „…“-Menü der Zeile, „Link erneuern …“ (Rückfrage, nicht bestätigt; Fokus
  danach wieder auf „…“) und „Erinnern“ (scheitert ohne Mailserver, Fehler als Toast, Zeile „Versand
  fehlgeschlagen“). Ohne Befund an den geteilten Karten.
- **Befund, behoben:** Bei 390 px rollte die Seite im Reiter „Rückgaben“ 213 px waagerecht, sobald die
  Tabelle Knöpfe hat — die unsichtbaren Bezüge der Knöpfe (`MitBezug`, `sr-only` = absolut) hingen am
  Seitenrand statt im Rollrahmen der Tabelle. Seit A4 so, nicht durch Tag 8. Behoben mit `relative` am
  Rahmen (`rueckgaben-karte.tsx`), Test auf die Ursache (jsdom rechnet kein Layout).
- **Beobachtet, offen (U4):** Der abgeschlossene Austritt bietet im Reiter „Rückgaben“ noch „Gegenstand
  hinzufügen …“ an (die Karte sperrt nur bei CANCELLED); die alte Seite fragt `zeugnis-bewertung` ab und
  bekommt ohne Bewertung 404 (Konsolenfehler bei jedem Laden).
- **Ungeklärt, zur Entscheidung:** Im ersten Abnahmelauf kam an `POST /api/offboarding/[id]/department-links`
  ein „Abteilungen informieren“ an (Protokoll `DEPARTMENT_LINKS_SENT`, Testkonto), obwohl das Skript nur
  „Erinnern“ klickte (`{"aktion":"erinnern",…}`). Es war der erste Aufruf der Route im laufenden
  Entwicklungsserver (Übersetzung von 2507 Modulen), die Antwort brach durch die nächste Navigation ab.
  Zweimal nachgestellt, auch mit neu übersetzter Route: Es kam jedes Mal „erinnern“ an. Vermutung: Der
  Body ging beim ersten Übersetzen verloren, und die Route liest einen **leeren** Body als „informieren“
  (die Oberfläche schickt dafür immer `{}`). Betroffen war nur ein Testvorgang; hinaus ging nichts (kein
  Mailserver). Ob ein leerer Body künftig 400 sein soll, ändert den Vertrag der Route und ist keine
  Frage des Umbaus.
- **Durchsicht** (Workflow, drei Blickwinkel — Löschumfang des Skripts, Daten gegen die Regeln des
  Codes, Fix und Doku —, jeder Befund gegengeprüft, 6 Agenten): einer bestätigt und behoben — in A03
  lagen Rücknahmen und Rückgaben nach dem Abschluss und die Fälligkeit auf heute (im Betrieb unmöglich:
  nach COMPLETED nimmt der Link nichts an; `ruecknahmeAufgabe` rechnet ab dem Tag der Zuordnung). Zwei
  verworfen (Löschen nach Über-Kreuz-Zuordnung von Hand; Wortlaut „beide geteilten Karten“ stammt aus
  dem Feinplan — nach der Probe durch den Auftraggeber oben richtiggestellt: geteilt ist im Offboarding
  nur die Abteilungskarte samt Protokollzeile).
- `npm run pruefen`: grün (8960 Tests).

### 08.12.2026 – Onboarding, Tag 10 (Durchsicht, Handbuch, Probe)

Auf `ux-onboarding-abschluss` (Tag 9 mit PR #30 in `main`, `af574de`). Durchsicht des ganzen Pakets seit dem
letzten Deploy (`a625732..af574de`, 99 Dateien) per Workflow aus sieben Blickwinkeln (Aufrufe alt gegen neu,
Adapter, Routen und Sicherheit, Seite, geteilte Karten, Bausteine, Doku), jeder Befund von einem eigenen
Agenten gegengeprüft (19 Agenten): 12 gemeldet, 9 bestätigt (alle niedrig), 3 verworfen. Behoben:
1. **Titel des Fristhinweises** (`onboarding-hinweise.ts`): Eine informierte Stelle mit offenem Nachtrag hieß
   „weiß noch nicht Bescheid“, sobald ihre Zeile einen zweiten Hinweis trug (der Wächter steht VOR ihm,
   gezählt wird jetzt nur der Teil vor „ · “); dazu kein doppelter Schlusspunkt mehr.
2. **Neuer Fragebogen-Link** (Route): Scheiterte der Merker `lastEmployeeReminderAt` nach dem Versand, kam
   500 — obwohl Token gewechselt und Mail hinaus. Jetzt nur geloggt, Antwort 201.
3. **Karten im Reiter Checkliste:** Sie bekommen `handlungenFrei` (ohne aktuellen Stand nur lesend), ihre
   Aktionen prüfen die Sperre der Seite (Hinweis „Bitte kurz warten – der neue Stand wird geladen.“;
   Ausstattung mit neuem Ausgang `gesperrt`, damit die Karte nicht zusätzlich einen Fehler meldet), und ein
   verworfenes Laden erfüllt sich erst mit dem jüngeren — `bisZumStand` gab die Knöpfe sonst auf dem alten
   Stand frei.
4. **„JSON exportieren“** war ein `next/link` auf die API und öffnete das JSON samt IBAN, SV-Nummer und
   Steuer-ID als Seite; jetzt wie früher ein Download (`<a download>`), Route unverändert.
5. **Doppelter Bereich „Ausstattung & Zugänge“** (Karte und Kategorie): die Kategorie heißt neben der Karte
   „Aufgaben: Ausstattung & Zugänge“ (axe `landmark-unique`).
6. **Reiter Dokumente** ohne h2 (h1 → h3): `sr-only`-h2 wie bei Checkliste und E-Mails.
7. **Fokus nach „Abschließen“ aus der Kompaktzeile:** Die Leiste sucht ihr Fokusziel jetzt erst nach dem
   Commit (`queueMicrotask`) — vorher fand das Aufräumen noch den ALTEN Knopf in „Jetzt dran“, der Fokus fiel
   mit ihm auf `body` (zeigte erst der Test). Liegt das Ziel außerhalb des Bildes, rollt der Fokus es hinein.
8. und 9. **CLAUDE.md** beschrieb noch die alte Seite (Karte „Vorgesetzten-Link“, `SchrittAktionen`,
   `aktionenAuchKommend`, Stepper im Onboarding, Fortschritt in der Karte) und den abgelaufenen
   Fragebogen-Link als „ohne Handlung“ — umgeschrieben.

Verworfen: Modalitäten-Link meldet ohne Versandstatus „gesendet“ (Altverhalten, nur jetzt sichtbar);
angefangene Notiz geht beim Reiterwechsel verloren (Reiter hängen bewusst aus, wie beim Vertragsende); die
verwaiste Option `aktionenAuchKommend` am Stepper (bleibt bis U4 Offboarding, Feinplan Abschnitt 4).
Die Korrekturen selbst noch einmal gegengeprüft (7 Agenten): 3 bestätigt und behoben — die doppelte Meldung
bei gesperrten Ausstattungsaktionen (daraus der Ausgang `gesperrt`) und zwei Sätze im Handbuch (Arbeitsort
gesperrt ab „Link erzeugt“ bzw. „geprüft“; was Rollen ohne Bearbeitungsrecht noch können).
Danach `/code-review` (5 Meldungen): behoben, dass „Abteilungen informieren“ bei gesperrter Seite den Dialog
schloss, ohne zu senden (die Karte bekommt `false` zurück und lässt den Dialog offen). Nicht übernommen:
JSON-Export speichert eine Fehlerseite (so schon der alte Knopf `<a download>`), Haken und Notiz während des
Ladens (der Reiter sperrt sie über `gesperrt`), rote Zeile ohne Wächter (`hinweisTon: "rot"` setzt nur der
Wächter), Fokus beim Aushängen der ganzen Leiste (die Seite hängt sie nie aus, sie behält den alten Stand).
- **Handbuch** `docs/handbuch/onboarding-neu.html` (Muster Vertragsende: von oben nach unten, „Wo finde ich
  …?“ alt → neu, neu, gleich), Bild der neuen Ansicht aus der Abnahme (T03, erfundene Daten), eingetragen in
  `docs/README.md`.
- Probe durch den Auftraggeber (F1): freigegeben am 08.12.2026. `npm run pruefen`: grün (8970 Tests),
  `npm run build`: grün. Ablaufplan `docs/historie/deploy-ux-onboarding-2026-12.md` (gegengeprüft,
  ein Befund: F2 ändert für HR nichts, die alte Oberfläche zeigte die Knöpfe schon nur der Leitung).
- **Deployt am 08.12.2026** (Code-Stand `254ab22`, Repo `33c26df`, Image `3ca2a7245940…`, ohne
  Schemaänderung, Vorlage `onboarding-created` zurückgesetzt; Protokoll im Kopf des Ablaufplans).

### 08.12.2026 – Kleinigkeiten nach dem Onboarding-Deploy

Auf `fix/kleinigkeiten-nach-onboarding` (von `main` `0c000c3`). Drei offene Punkte, je mit Test:
1. **Leerer Body an den Abteilungsrouten** (offen aus Tag 9): `POST /api/offboarding/[id]/department-links`
   und `POST /api/onboarding/[id]/abteilungen` lasen einen leeren Body (und `null`) als „informieren“. Jetzt
   heißt nur `{}` „informieren“, alles, was kein Objekt ist, 400 „Ungültige Eingabe“ — im Schema
   (`aktionVorverarbeiten`, `validations/abteilungsaufgaben.ts`), damit die Reihenfolge 403 vor 400 bleibt.
   Die Oberfläche schickte schon immer `{}`; nachgezogen: die Dienst- und Routentests, die den leeren Body
   als Kurzform nutzten, und `scripts/ausstattung-probe-a4.js`.
2. **Sicherheitsköpfe an der 308-Weiterleitung** (UX-Plan 10, Punkt 3): Die Köpfe der Middleware stehen in
   `sicherheitskoepfeSetzen` und gelten für die durchgereichte Antwort UND die Weiterleitung.
3. **n8n-Generatoren** (UX-Plan 10, Punkt 6): `/dashboard/<modul>/` → `/vorgaenge/<modul>/`; der Wächter
   in `adressen.test.ts` liest `scripts/` jetzt rekursiv.
Offen bleibt UX-Plan 10, Punkt 10 (drei gespeicherte Mailvorlagen mit `/dashboard`-Link): Handgriff in der
Vorlagenverwaltung, kein Code.
Durchsicht per Workflow (drei Blickwinkel, jeder Befund gegengeprüft, 6 Agenten): 3 bestätigt und behoben —
zwei Mail-Testdateien riefen „informieren“ noch mit leerem Body auf, `README.md` und ein Kommentar in
`validations/unterlagen.ts` nannten den alten Vertrag. `npm run pruefen`: grün (8973 Tests).

### 10.12.2026 – Rückmeldung des Personalbüros: Kacheln der Vorgangslisten

Auf `fix/listen-kacheln` (von `main` `0c000c3`). Vier Punkte aus einer Mail des Personalbüros nach den Updates:
1. **Offboarding „Abgebrochen“ (3) und Verbeamtung „Abgeschlossen“ (1): Liste nach dem Klick leer.** Die
   gemeinsame Liste (`process-dashboard.tsx`) blendete `COMPLETED`/`CANCELLED`/`REJECTED` im Browser als
   „Archiv“ aus — auch wenn genau diese Kachel gewählt war. Jetzt nur noch ohne gewählte Kachel
   (`sichtbareZeilen`).
2. **Elternzeit: alle Kacheln 0, der Vorgang verschwand beim Klick.** Jede Kachel zählte genau EINEN Status;
   „Antrag versandt“ hatte keine. Dasselbe bei Vertragsende (Anfrage, Rückmeldungen, Vertrag unterschrieben),
   Mutterschutz („BAD abgeschlossen“) und Verbeamtung (Phase I außer „Entwurf“, Abgelehnt, Abgebrochen).
   Kacheln tragen jetzt `statuses` (Summe als Zahl, Filter `?status=A,B`); die Routen lesen die Liste über
   `statusBedingung` (`src/lib/status-filter.ts`, Unbekanntes fällt weg statt 500). Test
   `process-dashboard-kacheln.test.tsx`: Die Kacheln jedes Moduls decken jeden Wert des Prisma-Enums genau
   einmal ab. Die Kachel „Frist!“ der Verbeamtung (`OVERDUE`, kein Status — zählte immer 0) ist durch
   „Abgelehnt oder abgebrochen“ ersetzt. Offboarding und Vertragsende zählten über ALLE Vorgänge ohne Filter
   (Mandant, Einrichtung, Suche); jetzt wie Verbeamtung und Elternzeit mit den Filtern der Liste, ohne Status.
3. **Elternzeit: Vorgang erst nach Verlassen des Moduls wieder da** — Folge von 2.; die Kachel lässt sich
   erneut anklicken (jetzt mit `aria-pressed`) oder über „Filter zurücksetzen“ lösen.
4. **„Jetzt dran“ ohne Knopf** (Rolle Administration): kein Fehler — der Vorgang wartete auf Person und
   Führungskraft; der Handbuchauszug „Erinnerung senden“ stammt aus dem Vertragsende-Handbuch.
   `onboarding-neu.html` sagt jetzt ausdrücklich, dass es dann keinen Knopf gibt.
Nebenbefund, nicht behoben: Die Verbeamtung zeigt „CSV“ mit `exportEndpoint: "/api/civil-service/export"`,
die Route gibt es nicht (404).
Durchsicht per Workflow (drei Blickwinkel, Gegenprüfung, 9 Agenten): 3 bestätigt und behoben — der Test
`civil-service-liste-zaehler.test.ts` erwartete noch einen einzelnen Status (mit einem Wert, den es nicht gibt),
der Handbuchsatz galt nur für den Fragebogen (jetzt mit dem Weg für die Führungskraft), Kommentare nannten
die Testdatei mit falscher Endung. `npm run pruefen`: grün (8987 Tests).

- **Deployt am 10.12.2026** zusammen mit den Kleinigkeiten vom 08.12. (PRs #33, #34; Code-Stand `034dcc2`,
  Repo `2811073`, Image `0c4f2c9a866e…`, ohne Schemaänderung; Ablaufplan mit Protokoll
  `docs/historie/deploy-listen-kacheln-2026-12.md`, gegengeprüft — ein Befund: nach einem Rückfall offene
  Tabs neu laden). `/code-review` über `254ab22..2811073` vor dem Deploy: kein neuer Fehler; fünf ältere
  bzw. kleine Punkte stehen als nächster kleiner Fix in der Übergabe (Abschnitt „Stand … — hier
  weitermachen“, Punkt 6).

### 10.12.2026 – Kleiner Fix nach dem Deploy: Filter der Vorgangslisten

Auf `fix/listen-filter` (von `main` `737ff9e`). Die Punkte aus den Reviews vom 10.12.2026 (Übergabe
UX-Umbau, Punkt 6), je mit Test:
1. **Einrichtung nur innerhalb der erlaubten.** `?organizationId=` überschrieb in allen fünf Listen den
   Mandantenfilter (`where.organizationId = …` nach `orgFilter`). Jetzt `mandantBedingung` (neu
   `src/lib/listen-filter.ts`): eine fremde Einrichtung ergibt eine leere Liste. Auch im
   Offboarding-Export (der hatte gar keinen Mandantenfilter; heute nur globale Rollen).
2. **Zeitraum in Berliner Kalendertagen** (`zeitraumBedingung`): `gte` Beginn des Tages „von“, `lt` Beginn
   des Tages nach „bis“ — vorher `setHours(23, 59, 59, 999)` in UTC. Unlesbar = 400 statt 500. Mutterschutz
   und Elternzeit lesen `from`/`to` jetzt überhaupt (Anlage, `createdAt`); bisher wirkte der Zeitraum dort nicht.
3. **CSV der Verbeamtung:** neue Route `GET /api/civil-service/export` (`HR_EDIT_ROLES`, Filter wie die
   Liste, `select` ohne Token, Antragsdaten, Voraussetzungen, Besoldung).
4. **Abteilungsrouten:** nur ein ganz leeres `{}` heißt „informieren“; ein Objekt ohne `aktion` mit anderen
   Feldern (`{ departmentKey }`) ist „Unbekannte Aktion.“ (400).
5. **Liste:** eine späte Antwort auf eine ältere Abfrage wird verworfen (`anfrageNr`); „Archiv anzeigen“
   ist bei gewählter Kachel gesperrt, mit Grund im Titel.
6. **Aus der Durchsicht:** `GET /api/offboarding/analytics` rechnet den Zeitraum ebenso (sonst zählte die
   Statistik über der Liste eine andere Menge; unlesbar = 400). Einen Mandantenfilter bekommt sie bewusst
   nicht (lässt den n8n-Schlüssel zu, mandantenbeschränkte Rollen sperrt die Middleware). Die Verbeamtung
   nennt keinen `analyticsEndpoint` mehr — `/api/civil-service/analytics` gab es nie, der Knopf „Analytics
   anzeigen“ zeigte nur einen Fehler. Ein Test verlangt für jede Route einer Listen-Konfiguration eine `route.ts`.
Offen bleibt für U4: Archiv serverseitig filtern, tote `offboarding-dashboard-content.tsx`.

### 14.12.2026 – U5c: Aufgabenseite der Abteilungen und Upload-Seite

Auf `ux-u5c` (von `main` `498e036`), Feinplan [u5-feinplan.md](u5-feinplan.md), Abschnitt 4.7;
F5 (Fehler bleibt bis zur nächsten Aktion) und F6 (Unterbausteine mit umbauen) am selben Tag entschieden.

1. **Aufgabenseite** (`src/components/abteilungsaufgaben/aufgaben-seite.tsx`, beide Module): im
   `FormularRahmen` mit „n / m erledigt“ im Kopf; `Gruppe` „Vorgang“ und „Nur für …“, Fortschritt in
   `action`, offene Aufgaben je Kategorie eine `Gruppe` (Titel `h4`), erledigte und entfallene je eine
   `Gruppe` (Titel `h3`); Fälligkeit als `Statuspille` (`info` bzw. `critical` „Überfällig seit …“);
   Haken mit `Check`/`Minus` aus `HAKEN_FARBEN` (exportiert, im Kontrasttest); „Nur noch zum
   Nachlesen“ als `Hinweis` `info`; Fehler als angesagter `Hinweis` `critical`, der stehen bleibt (F5,
   Test mit 60 s Uhr).
2. **Unterbausteine** (F6): `link-seite-teile.tsx` (Bemerkung, „Eilt“ `critical`, „Entfällt“
   `neutral` als `Statuspille` — damit auch im Reiter Checkliste —, Angaben als `dl` mit Haarlinien),
   `ausgabe-vermerk.tsx` und `ruecknahme-auswahl.tsx` mit `Button`, `FELD_KLASSE` und Tokens.
3. **Upload-Seite** (`src/components/unterlagen/upload-seite.tsx`): eigener Kopf entfällt, Vorgangsnummer
   im `kopfZusatz`; Unterlagen in der `Gruppe` „Angeforderte Unterlagen“, Stand als `Statuspille` aus
   `UNTERLAGE_STAND_TON`; Original, Begründung, „voll“ als `ZeilenHinweis`; „Entfernen“ `ghost`;
   Dateiknopf in den Farben von `Button` `secondary`; Frist als `Hinweis` `info`, „alles übermittelt“
   `wait`; Balken `sticky` in der Spalte, ohne Schatten; Datenschutzhinweise mit `Textverweis`, Wortlaut
   unverändert.
4. **Abweichungen** (Abschnitt 5): Kopf des `FormularRahmen` am Handy, `scroll-padding-bottom` unter dem
   Balken.
5. **Prüfung:** Tests beider Seiten unverändert bis auf Klassenprüfungen (Überschriftenebene `h3`,
   `data-ton` statt Palettenklasse, `sticky` statt `fixed`); neu axe über offen, erledigt, nur lesen,
   ohne Aufgaben, überfällig, Fehler (Aufgabenseite) und Arbeitsansicht, Fehler, Bestätigung, nur lesen,
   alles übermittelt (Upload-Seite), Töne je Stand, freigehaltener Rand am Balken. Sperrklinke: beide
   Dateien 0 (hexKlasse 125, farbfunktionKlasse 0, palette 1188, svg 111).
6. **Testdaten und Bilder:** `scripts/onboarding-testdaten.js` mit Lage 12 (Nachforderung mit je einer
   Unterlage pro Stand, informierte IT-Stelle; die Links nur auf der Konsole). Bilder `u5c-…` in 375,
   768 und 1440 px (Upload-Seite, Aufgabenseite Onboarding und Offboarding, abgeschlossen) unter
   `screenshots/u5/`, dazu ein Fensterbild am Handy mit angedocktem Balken; je Bild genau eine `h1`,
   keine Konsolenfehler, kein waagerechtes Rollen. Tastaturprobe im Browser (Fokus sichtbar, nicht unter
   dem Balken).

Offen: Bilder ans Personalbüro (Feinplan, Abschnitt 9), PR und Deploy nach dem Deploy des Listenfilters.

### 14.12.2026 – U5d.1: Exit-Interview und Zeugnis-Bewertung

Auf `ux-u5d1` (von `ux-u5c` `552cc35`), Feinplan [u5-feinplan.md](u5-feinplan.md), Abschnitt 4.8;
F7 (vier Teilstufen), F8 (Fehler bleibt bis zur nächsten Aktion) und F9 (Skalen neutral, ohne Ampel)
am selben Tag entschieden.

1. **Tests vor dem Umbau:** `exit-interview-seite.test.tsx` (18) und `zeugnis-bewertung-seite.test.tsx`
   (19) beschreiben die alten Seiten — Laden, Hauptweg mit Adresse, Methode und Body jedes Aufrufs,
   Entprellung, Vorbelegung, Fehler — und laufen nach dem Umbau unverändert.
2. **Baustein `Bewertungsskala`** (`src/components/oeffentlich/bewertungsskala.tsx`): Auswahlgruppe mit
   Namen je Stufe, Pfeiltasten ohne Rundlauf, gewählte Stufe in `action` mit fetter Zahl, Sterne mit
   Vorschau; `SKALA_FARBEN` im Kontrasttest, der Wächter schaut jetzt auch in `components/oeffentlich/`.
3. **Exit-Interview:** `FormularRahmen` mit Speicherstand, `Fortschritt`, Schrittkarte mit `h1` und
   `SchrittFuss` (Sperrgrund, Abschnitt 5); Fragen nummeriert, Ankreuzgruppen als `fieldset`, Skalen und
   Textfeld mit der Frage benannt; Zusammenfassung je Kategorie eine `Gruppe`; Fehler als angesagter
   `Hinweis`, der stehen bleibt (F8).
4. **Zeugnis-Bewertung:** `FormularRahmen` mit Speicherstand, Kopfdaten als `dl`, letzter Arbeitstag über
   `formatDatumDE`, Zähler im Inhalt, Kategorien als Akkordeon (`h2` mit Knopf), Noten über die
   `Bewertungsskala` ohne Ampel, „Einreichen“ als `Button` `primary` mit Sperrgrund; Fehler wie oben.
5. **Prüfung:** neu axe über Einwilligung, Kategorie, Zusammenfassung, Fehler (Exit-Interview) und
   Bogen, Kommentar offen, Fehler, eingereicht (Zeugnis), F8 mit falscher Uhr, Namen der Gruppen.
   Sperrklinke: beide Dateien 0 (palette 1158, svg 107, datum 48). Tastaturprobe im Browser (375 und
   1440 px): Fokus immer sichtbar, nach der Änderung an `SchrittFuss` (Abschnitt 5) nie unter der
   Leiste.
6. **Testdaten und Bilder:** `scripts/offboarding-testdaten.js` gibt A02 Exit-Interview und
   Zeugnis-Bewertung; Bilder `u5d1-…` in 375, 768 und 1440 px unter `screenshots/u5/`.
7. **Befund im Bestand** (Feinplan 4.8): Die Zeugnis-Seite zeigt bei der Berufsgruppe immer
   „Nicht-Pädagogisch“ — sie vergleicht mit einem Wert, den das Enum nicht kennt.

Offen: Entscheidung zum Befund, PR nach dem Merge von PR #38, Bilder ans Personalbüro.

### 15.12.2026 – U5d.2: Elternzeit (Antrag, endgültiger Antrag, Leitung)

Auf `ux-u5d2` (von `ux-u5d1` `c9659ad`), Feinplan [u5-feinplan.md](u5-feinplan.md), Abschnitt 4.8
(„Wie gebaut: U5d.2“). PR #38 (U5c) ist seit dem 15.12.2026 in `main`.

1. **Tests vor dem Umbau:** `elternzeit-antrag-seite.test.tsx` (21), `elternzeit-antrag-endg-seite.test.tsx`
   (16) und `elternzeit-leiter-seite.test.tsx` (12) beschreiben die alten Seiten — Laden und die vier
   Zustände, jede Prüfung je Schritt, Höchstzahl der Abschnitte, Feriensperrfrist, Hochladen, Adresse,
   Methode und Body jedes Aufrufs, Fehler — und laufen nach dem Umbau unverändert. Die Tests des
   endgültigen Antrags finden die Felder auch ohne verknüpfte Beschriftung (alter Stand).
2. **Bausteine:** neu `Feld` (`src/components/oeffentlich/feld.tsx`, Tests in `oeffentlich-rahmen.test.tsx`);
   `DATEI_KNOPF` aus der Upload-Seite nach `src/components/oeffentlich/datei-knopf.ts`.
3. **Vorläufiger Antrag:** `FormularRahmen`, `Fortschritt` (5 Schritte), Schrittkarte mit `h2`,
   `SchrittFuss` mit Sperrgrund; Abschnitte als `fieldset`, Feriensperrfrist als `Hinweis` `wait`,
   Einwilligung Wort für Wort.
4. **Endgültiger Antrag:** dasselbe Muster (3 Schritte), Beschriftungen jetzt verknüpft, Dateiknopf mit
   angesagtem Stand, Zusammenfassung mit Datum über `formatDatumDE`; Bestätigung und Einwilligung Wort für
   Wort.
5. **Leitung:** `Gruppe` für Zeiträume und Entscheidung, Daten über `formatDatumDE`, Anmerkung mit
   Beschriftung, Mindestlänge am Feld, Knöpfe `primary`/`secondary` mit Ladezustand.
6. **Prüfung:** neu axe über jeden Schritt samt Fehler (alle drei Seiten), Sperrgrund in Worten, benannte
   Gruppen, Stand des Hochladens, Haupt- und Nebenknopf der Leitung. Sperrklinke: alle drei Dateien 0
   (svg 106, datum 46). Im Browser (Entwicklungsserver, Testdaten): alle drei Seiten bis zum Absenden
   in 1440 px, die Schnittstellen nahmen jeden Body an; Tastaturprobe in 375 und 1440 px: nichts unter
   der Leiste, Fokus überall sichtbar — an den Datumsfeldern zeichnet Chrome den Ring am Kalendersymbol
   selbst. Dabei gefunden und behoben: „Genehmigen“ hatte die Vorgabe `secondary` des `Button`.
7. **Testdaten und Bilder:** `scripts/elternzeit-testdaten.js` (neu, drei Lagen `EZ-…-T01` bis `T03`);
   19 Bilder `u5d2-…` in 375 und 1440 px unter `screenshots/u5/`.
8. **Befund im Bestand** (Feinplan 4.8): Eine Anmerkung zur Genehmigung geht verloren.
9. **Code-Review über `ux-u5d1` und `ux-u5d2`** (15 Befunde, einer davon vor dem Merge zu beheben):
   Behoben sind Ziehen und Ablegen (neuer Baustein `DateiAblage`, auch auf der Upload-Seite — seit U5c
   öffnete Chrome eine hineingezogene Datei im Tab), der vom klebenden Kopf verdeckte Fokus
   (`scroll-padding-top` im `FormularRahmen`; im Browser vorher 3 von 20 Schritten verdeckt, danach
   keiner), die hörbare Fragennummer im Exit-Interview, das Hochrollen der Elternzeit-Anträge, die
   hängende Sternvorschau auf Touch-Geräten, die Sprache der Kommentare im Exit-Interview und das
   Abräumen erzeugter Briefe im Testdaten-Skript. Im Browser geprüft: Ablage in 375 und 1440 px (Ring,
   Hochladen), Umschalt+Tab auf Zeugnis-Bewertung und Exit-Interview, Hochrollen in 375 px.
   Offen zur Entscheidung: Enter-Taste in den Formularen, sieben Befunde im Bestand (Feinplan 4.8).

Offen: Entscheidung zum Befund und zu den Befunden des Code-Reviews, Rücksprache zu den Rechtstexten mit
Ersatzschreibung, PR nach dem PR von `ux-u5d1`, Bilder ans Personalbüro.

### 15.12.2026 – U5d.3: BEM-Einwilligung, Kontoeinrichtung, Vertragsformular

Auf `ux-u5d3` (von `ux-u5d2` `2515965`), Feinplan [u5-feinplan.md](u5-feinplan.md), Abschnitt 4.8
(„Wie gebaut: U5d.3“). PR #39 (`ux-u5d1`) ist offen, `ux-u5d2` gesichert ohne PR.

1. **Tests vor dem Umbau:** `bem-einwilligung-seite.test.tsx` (19), `konto-einrichten-seite.test.tsx` (19)
   und `vertrag-formular-seite.test.tsx` (29) beschreiben die alten Seiten — Laden und Zustände, jede
   Prüfung vor dem Absenden, Adresse, Methode und Body jedes Aufrufs, Fehler der Schnittstelle,
   Bestätigungsdialog — und laufen nach dem Umbau unverändert; die eine nachgezogene Strukturprüfung
   (Pflichtstern der Vorstandsfrage) ist in einem eigenen Arbeitsbaum gegen den alten Code nachgeprüft
   (67 von 67).
2. **Bausteine:** `Feld` mit `hilfe` (Test in `oeffentlich-rahmen.test.tsx`); `auswahlZeile` aus dem
   Exit-Interview nach `src/components/oeffentlich/auswahl-zeile.ts`.
3. **BEM-Einwilligung:** Name, Ansprechperson und Wunsch zur Vertrauensperson als `Feld`, Hinweis auf
   die weiteren Formulare als `ZeilenHinweis`, Fehler der Schnittstelle als `Hinweis`, Datenschutzhinweis
   als Bereich mit `h2`; Einwilligungstext und Datenschutzhinweis Wort für Wort.
4. **Kontoeinrichtung:** verknüpfte Beschriftungen, Regeln als Hilfe, Fehler am Feld, `primary` statt
   Blau der Linie.
5. **Vertragsformular:** `h1`, Entscheidung und Vorstandsfrage als Auswahlgruppen, Felder der
   Mandanten-Konfiguration als `Feld`, Hinweise als `ZeilenHinweis` `wait`, Meldungen über den Knöpfen,
   Knöpfe `primary`/`secondary` mit Ladezustand, Datum über `formatDatumDE`.
6. **Prüfung:** axe über alle Zustände der drei Seiten, Pflichtsterne, Beschreibungen, Haupt- und
   Nebenknopf. Sperrklinke: alle drei Dateien 0 (datum 45, palette 1157). Im Browser (Entwicklungsserver,
   Testdaten): BEM bis zur Ablehnung, Konto bis zum gesetzten Passwort (1440 px), Vertrag bis zum
   Zwischenspeichern und zu beiden Pflichtfeld-Meldungen in allen drei Breiten; Tastaturprobe in 375 und
   1440 px ohne Befund (am Datumsfeld zeichnet Chrome den Ring am Kalendersymbol, wie in U5d.2). Dabei
   gefunden und behoben: Die BEM-Knöpfe waren auf dem Handy flachgedrückt (`flex-1` in der Spalte, jetzt
   `sm:flex-1`); „Passwort einrichten“ und „Verbindlich absenden“ hatten die Vorgabe `secondary` des
   `Button`.
7. **Testdaten und Bilder:** `scripts/bem-testdaten.js` (neu, `BEM-…-T01`, `T02` und ein Konto einer
   externen BEM-Beauftragten); das Vertragsformular mit Lage `T02` aus `vertragsende-testdaten.js`. 38
   Bilder `u5d3-…` in 375, 768 und 1440 px unter `screenshots/u5/`.
8. **Zeitgrenze der axe-Tests:** Im Gesamtlauf von `npm run pruefen` überschritten drei axe-Tests über
   mehrere Zustände die 5 s der Vorgabe (Vertragsformular, dazu Zeugnis-Bewertung aus U5d.1 und
   vorläufiger Elternzeit-Antrag aus U5d.2 — einzeln liefen alle grün). Die axe-Tests aller acht
   Link-Seiten aus U5d haben jetzt 30 s, wie `onboarding-detail` und `ui-musterseite`. In `ux-u5d1`
   (PR #39) und `ux-u5d2` fehlt das noch; es kommt mit diesem Zweig.

Offen: PR nach den PRs von `ux-u5d1` und `ux-u5d2`, Bilder ans Personalbüro, danach U5d.4 (Verbeamtung,
Prüfseite).

### 17.12.2026 – U5d.4: Verbeamtung (Antrag, Beurteilung, Kenntnisnahme, Prüfseite)

Auf `ux-u5d4` (von `ux-u5d3` `c83c558`), Feinplan [u5-feinplan.md](u5-feinplan.md), Abschnitt 4.8
(„Wie gebaut: U5d.4“), Fragen F10–F13 vor dem Bau entschieden (Abschnitt 10). Stand der Zweige: PR #40
(`ux-u5d2` samt `ux-u5d1`) offen, `ux-u5d3` gesichert ohne PR.

1. **Tests vor dem Umbau:** vier Charakterisierungstests (Antrag, Beurteilung samt Referenz,
   Kenntnisnahme, Prüfseite) mit nachgebautem `fetch` bzw. Lader, eigener Commit; nach dem Umbau grün,
   nachgezogen nur Strukturprüfungen und die Abweichungen aus Abschnitt 5.
2. **Bausteine:** `Anzahlstand` und `NoteMarke` (neu), `Fortschritt` mit `freieWahl`/`erledigt` und Fokus
   nach dem Sprung, `beurteilungStandText` (`src/lib/beurteilung-status.ts`, eigener Test).
3. **Seiten:** Antrag mit klebendem Fuß (eigener, nicht `SchrittFuss`: Enter hätte eingereicht),
   Sperrgrund und Pillen; Beurteilung mit Schrittüberschrift als `h1`, Noten über die `Bewertungsskala`,
   Auswahlgruppen ohne Farbknöpfe, Sperrgründe; Kenntnisnahme und Prüfseite als `Gruppe`/`Zeile` ohne
   Ampel; Prüfseite mit `not-found.tsx`, `error.tsx`, `layout.tsx`. Rechtstexte, Selbsterklärungen (F10),
   Aufrufe, Entprellung und Datenzuschnitt unverändert (je Seite per Skript gegen `HEAD` verglichen).
4. **Fehler im Bestand gefunden und behoben:** Die öffentliche Prüfseite (QR-Code im Beurteilungs-PDF)
   stürzt im Betrieb bei jedem Aufruf ab — `getClientIp` las den Header-Adapter von `await headers()` als
   `Request` („kopf.get is not a function“). Seit `86f632b` (07.09.2026), also in jedem ausgerollten
   Stand und in allen Rückfall-Images. Fix in `src/lib/rate-limit.ts` mit Test gegen den echten Adapter;
   eigener Commit, derselbe als PR #41 von `main` (Gegenprobe an der Seite von `main`: ohne Fix 62 von 69
   Tests rot, mit Fix grün; unabhängige Gegenprüfung aller 116 Aufrufe). Erst die Browserprobe zeigte es,
   weil die Tests `headers()` mit einem blossen `Headers` nachbauten.
5. **Durchsicht** (sechs Blickwinkel, jeder Befund gegengeprüft): bestätigt und behoben — Datenschutzsatz
   zurück in den Fuß, 75-%-Hinweis erst nach dem Verlassen, „Nicht gespeichert“ nach einem Fehler (auch
   U5d.1), Fokus nach einem Sprung, verdecktes Feld hinter dem wachsenden Fuß, `h1` ohne Vorlage, eine
   gemeinsame Notenmarke, Tests für „erledigt“, gesperrte Sprünge, wachsenden Fuß, Zeitablauf und
   Zustandsfarben; Testdaten ohne echten Namen auf der Prüfseite. Verworfen: vier.
6. **Prüfung:** Sperrklinke palette 1049, svg 102 (alle Dateien der vier Seiten 0); `npm run pruefen`
   grün (301 Suiten, 9620 Tests). Im Browser alle Zustände in 375, 768 und 1440 px, Tastaturprobe ohne
   neuen Befund, Sperrseite der Bremse (Bündel aus dem Browser heraus, weil Node und Chrome `localhost`
   über verschiedene Adressen erreichen und je Adresse gezählt wird).
7. **Testdaten und Bilder:** `scripts/verbeamtung-testdaten.js` (`PSI-…-T01` bis `T05`); 36 Bilder
   `u5d4-…` unter `screenshots/u5/`.
8. **Code-Review vor dem Push** (17.12.2026, neun Befunde: vier durch den Umbau — ein Fehler, drei
   Kleinigkeiten —, fünf im Bestand): behoben — die
   Zusammenfassung der Beurteilung zeigt Zeitpunkte wie im Feld (über `formatZeitpunktDE`
   umgerechnet stand außerhalb der deutschen Zeit eine andere Uhrzeit da, am Abend ein anderer Tag);
   derselbe Hinweis bei einem zweiten Versuch wird wieder angesagt (Kontoeinrichtung, BEM-Einwilligung,
   Vertragsformular, nach der Gegenprüfung auch die Stellungnahme der Elternzeit-Leitung, `flushSync`);
   der Zähler einer zu langen Stellenbezeichnung wird nicht mehr bei
   jedem Tastendruck angesagt (`Feld` mit `ansagen={false}`); der 75-%-Hinweis meldet sich
   erst beim Verlassen, ein stehender bleibt beim Tippen unter 75 stehen (spät melden, früh
   zurücknehmen). Je Befund ein Test, der ohne die Änderung rot ist (Mutationsprobe), danach eine
   unabhängige Gegenprüfung aus drei Blickwinkeln; `npm run pruefen` grün (301 Suiten, 9627 Tests). Fünf Befunde im Bestand gehören zu F11 (Liste im
   Feinplan); zuerst die Datumsfelder der Beurteilung, die bei jedem erneuten Öffnen und Speichern um
   den Abstand zur UTC früher werden (im Winter eine, im Sommer zwei Stunden). Offen, schon auf `main`:
   Die Upload-Seite „Unterlagen nachreichen“ (U5c) sagt dieselbe abgewiesene Datei beim zweiten
   Versuch nicht an — eigener kleiner Fix.

Offen: F11 (Logikfehler im Bestand, Liste im Feinplan) als eigener Fix-PR; PR nach PR #40 und dem von
`ux-u5d3`; Bilder ans Personalbüro; PR #41 mergen und in den nächsten Deploy (ein Rückfall bringt den
Absturz zurück).

## 8. Branches und Commits

| Branch | Commit | Inhalt |
|---|---|---|
| `main` | `226338d` | Checklisten: Reihenfolge der Punkte ändern |
| `main` | `2fbc4e4` | Checklisten: Befunde der Durchsicht |
| `ux-umbau` | `37b452b` | Plan Fassung 3 mit Entscheidungen, Screenshots, Screenshot-Skript |
| `ux-umbau` | `9e347d7` | U0 Tag 1: Tokens, Kontrast, Sperrklinke; Feinplan; Projektstand; CLAUDE.md |
| `ux-umbau` | `bd58ec5` | Befunde der Durchsicht: Kontrast, Sperrklinke, `ink-3`, Dokumentation |
| `ux-umbau` | `924f79d` | U0 Tag 2: Button, Statuspille, Gruppe und Zeile, Musterseite, `jest-axe` |
| `main` | `bfb0665` | Sperrklinke je Datei und ohne Kommentare; `npm run pruefen` |
| `main` | `b6e1c8a` | Checklisten: Reihenfolge wirkt im Vorgang; Verschieben, Ziehen, Fokus |
| `ux-umbau` | `656e80d` | Merge von `main` (Stand der Sperrklinke passte ohne Änderung) |
| `ux-umbau` | `c364f3a` | Befunde der zweiten Durchsicht an Bausteinen, Tokens, Tests, Skript, Dokumentation |
| `ux-umbau` | `7511540` | Logbuch: Push vom 01.10.2026 |
| `ux-umbau` | `9153727` | U0 Tag 3: Dialog, Bestätigungsdialog, Toast, Anbieter im Portal-Layout |
| `ux-umbau` | `1097424` | Browserprobe zu Tag 3: Meldungen springen nicht mehr, Abstand auf der Musterseite |
| `ux-umbau` | `17a2f3d` | U0 Tag 4: Seitenkopf mit Pfad und Menü, Segment-Schalter |
| `ux-umbau` | `8e530b0` | U0 Tag 5: Skelett, Leerzustand, Musterseite vollständig |
| `ux-umbau` | `c5afbc0` | Zeitgrenze des Musterseiten-Tests (axe über die ganze Seite) |
| `ux-umbau` | `7778752` | U0 Tag 6: Abnahme, Screenshots, `scripts/ux-abnahme.js`, Umbruch in Pille und Zeile |
| `ux-umbau` | `c66f451` | Feinplan U1 (Entwurf) |
| `ux-umbau` | `44ea9e3` | Feinplan U1 freigegeben (F1–F4) |
| `ux-umbau` | `bbaa2c4` | U1 Tag 1: neue Adressen, Weiterleitung, Verweise über `adressen.ts` |
| `ux-umbau` | `8874a30` | Befunde der dritten Durchsicht |
| `ux-umbau` | `96d7720` | U1 Tag 2: ein Kopf im Layout, Navigationstabelle, Anmeldeseite in eigener Gruppe |
| `ux-umbau` | `fed608d` | Befunde der vierten Durchsicht |
| `ux-umbau` | `9f9ceac` | U1 Tag 3: Abnahme, Bilder des Kopfs, `scripts/ux-abnahme-u1.js` |
| `ux-umbau` | `fbac12d` | Logbuch: Push vom 02.10.2026, Kennung nachgetragen |
| `ux-umbau` | `ea65ba9` | Übergabe nach U1 |
| `ux-umbau` | `f87fb38` | Feinplan Pilot Vertragsende, freigegeben (F1–F9) |
| `ux-umbau` | `9d6baf4` | Pilot Tag 1: Prozess-Stand, Adapter Vertragsende, Statusübergänge in eigener Datei |
| `ux-umbau` | `5975909` | Befunde der fünften Durchsicht; Statuslisten der HR-Routen in `contract-end-status.ts` |
| `ux-umbau` | `61b817f` | Pilot Tag 2: Bausteine Prozessleiste und Reiter, Musterseite, Token-Leser, Befunde der sechsten Durchsicht |
| `ux-umbau` | `fc487e5` | Übergabe nach Pilot Tag 2 |
| `main` | `6982015`, `3f6d3b0` | Vertragsende: `supervisorToken` nicht mehr in den Antworten der HR-Routen; Sperrklinke |
| `ux-umbau` | `9edb97f` | Merge von `main` (Token-Fix Vertragsende) |
| `main` | `aea163a` | Merge von `perf/tagezwischen-direkte-rechnung` (`232579e`, `099680d`) |
| `ux-umbau` | `984fbee` | Merge von `main` (`tageZwischen`) |
| `ux-umbau` | `c09908d` | Pilot Tag 3, erster Teil: Bausteine Hinweis und Textfeld |
| `ux-umbau` | `fc33b53` | Pilot Tag 3 Rest bis 5: neue Detailseite Vertragsende, Dialoge, Schalter, Testdaten, Textverweis; siebte Durchsicht und Codereview |
| `ux-umbau` | `978c8da` | Prototyp-Tag vorbereitet: Leitfaden, Bilder der Testlagen, technische Abnahme |
| `main` | `b7c8532`, `6e0e2ce`, `4da68f1` | Vertragsende: Betriebsstätte aus der Auswahl des Formulars; Versandergebnis beachten, keine neue Anfrage nach der Antwort |
| `ux-umbau` | `2325435` | Merge von `main` (Nebenaufgaben Vertragsende) |
| `ux-umbau` | `5dd1f16` | Versandergebnis angeschlossen (Lage „nicht zugestellt“, Dialog, Meldungen), Leitfaden und technische Abnahme ohne Mailserver |
| `ux-umbau` | `a56e4a1` | Befunde des Codereviews: „nicht zugestellt“ nur mit erzeugtem Link, Skript, Aufräumen |
| `ux-umbau` | `d703ac0` | Übergabe vor Neustart (Stand 08.10. abends) |
| `main` | `7c09755`, `e25e071`, `75d8277`, `a2e2e64` | Fehler im laufenden Portal: Seed nur anlegen; Zeitzone im Server-Code (Jest in UTC); Verbeamtung Dokumente; Elternzeit Geburtsurkunde |
| `main` | `9089b69` | Deploy-Anleitung `docs/historie/deploy-main-2026-10.md` |
| `ux-umbau` | `96cbf6a` | Merge von `main` (Fehlerbehebungen, Deploy-Anleitung) |
| `ux-umbau` | `8b7b994` | Logbuch: Bestandsaufnahme, Fehler auf `main`, Merge |
| `main` | `8c1ef05` | Deploy-Anleitung: Hinweis bei vorübergehendem `next/font`-Fehler |
| `ux-umbau` | `a4d6e7b` | Merge von `main` (Hinweis `next/font`) |
| `ux-umbau` | `e8e4571` | Prototyp-Tag vorbereitet: Docker neu gebaut, Leitfaden gegen den Code geprüft, Bilder neu |
| `ux-umbau` | `466662b`, `da1c62e` | Mailtext im Versandprotokoll: Backend (eigener Commit), Routen und Dialog |
| `ux-umbau` | `fb8ec05`, `4bd6f6b`, `e68d692` | Mailtext: Doku, Korrekturen der ersten Durchsicht, Korrekturen der zweiten Durchsicht |
| `ux-umbau` | `7443ea8` | Logbuch: Push vom 15.10.2026 nachgetragen |
| `ux-umbau` | `24dbeb6` | Merge von `main` (`5595cf7`, Ausstattung & Zugänge, Offboarding-Routen) samt vier Nacharbeiten; V0 und DSB im Logbuch |
| `ux-umbau` | `5169eb1` | Pilot Tag 6: Abnahme (213 Browser-Prüfungen, 42 Bilder, Höhenmessung), Ankündigungstext, Logbuch |
| `ux-umbau` | `87c5df3` | Durchsicht der Merge-Naht nachgeholt: `npm run pruefen` wieder grün (`.claude/` aus Jest), Kontrast des Wächter-Hinweises, Nachtrag im DSB-Papier |

| `ux-umbau` | `162cf30` | Entscheidungen E2, E8, E12, E14 samt ermittelten Tatsachen; Server-Prüfung für E8 |

| `main` | `c8b9c6e`, `1cffbba`, `b474d8a`, `98d0697` | Drei Zugriffs-Korrekturen plus die n8n-Berichtigung (nicht Umbau, siehe Abschnitt 7) |
| `ux-umbau` | `68df3f9`, `4f2901b`, `1b58cf1`, `6897b28` | Die Merges von `main` dazu |
| `ux-umbau` | `8f4f064` | Merge von `main` bis `5fc31bd` (Self-Service S0 `a43aa25`, Kachel-Fix `0e1d8de`, Doku vom 17./18.10.): drei Konflikte, „Personen“ in der Navigation, S0-Seite ohne alten Kopf |

Kennungen werden jeweils im nächsten Commit nachgetragen (ein Commit kann seine eigene nicht
enthalten); `git log --oneline main..ux-umbau` zeigt den aktuellen Stand.

Gepusht nach Freigabe: am 01.10.2026 `main` bis `b6e1c8a` und `ux-umbau` bis `7511540`; am 02.10.2026 `ux-umbau` bis `9f9ceac` (U0 Tag 3 bis 6, U1 vollständig, vier Durchsichten). Nicht deployt; ein Deploy von `main` bringt neben der Checklisten-Änderung auch Paket 3 mit (zwei neue Tabellen). Am 05.10.2026 gepusht: `ux-umbau` bis einschließlich des Logbuch-Commits vom 05.10.2026 (Feinplan des Pilots `f87fb38`, Pilot Tag 1 `9d6baf4`, fünfte Durchsicht `5975909`, Pilot Tag 2 `61b817f`). Am 06.10.2026 gepusht: `main` bis `aea163a` (Token-Fix Vertragsende, `tageZwischen`) und `ux-umbau` bis einschließlich des Commits „Pilot Tag 3, erster Teil“ (beide Merges von `main` darin). Am 07.10.2026 gepusht: `ux-umbau` bis einschließlich des Commits „Pilot Tag 3 Rest bis 5“ (`fc33b53`) und danach der Commit „Prototyp-Tag vorbereitet“. Am 08.10.2026 gepusht (Auftrag „so machen wie im Plan“): der Merge `2325435` und der Commit „Versandergebnis angeschlossen“ (`5dd1f16`), danach die Befunde des Codereviews (`a56e4a1`) und die Übergabe vor dem Neustart. Uncommittet bleiben der LOGA-Abschnitt in `docs/README.md` und
`docs/module/loga/` (eigener Strang).

Am 15.10.2026 gepusht: `ux-umbau` bis `7e815f0` (Mailtext im Versandprotokoll samt zwei Durchsichten, Handbuch, DSB-Papier; vorher `e8e4571`). Nicht deployt. Uncommittet blieben `docs/README.md` und `docs/module/loga/` (LOGA-Strang).

### 07.12.2026 – Onboarding, Schritt 2b (neuer Fragebogen-Link, F11)

Entschieden: eigener Satz in der Einladung, immer an die hinterlegte Adresse, angeboten bei abgelaufenem
Link („Jetzt dran“) und bei gültigem (Menü). Zweig `ux-onboarding-fragebogen-link` (auf Tag 2):
- Route `POST /api/onboarding/[id]/fragebogen-link`, Merker `neuer_link` in `einladungMailFelder` und in der
  Vorlage `onboarding-created`, Katalogbeispiel, Protokoll-Beschriftung `FRAGEBOGEN_LINK_NEU`.
- Adapter: Handlung `fragebogen-link-neu-senden`; die Lage „Fragebogen-Link abgelaufen“ hat jetzt einen Knopf
  statt des Satzes „Vorgang absagen und neu anlegen“. Gegenprobe gegen die Route erweitert.
- Abweichung vom Vorschlag: `lastEmployeeReminderAt` = jetzt statt `null`, erst nach zugestellter Mail
  (Feinplan, Abschnitt 11).
- Durchsicht (9 Agenten, drei Blickwinkel, jeder Befund gegengeprüft): drei bestätigt und behoben — der
  Merker der Erinnerung stand auch bei gescheiterter Mail (der Lauf hätte eine Woche geschwiegen), die
  Musterseite kannte die neue Handlung nicht (Typfehler), `{{neuer_link}}` fehlte in der Variablenliste der
  Vorlage; drei verworfen.
- Deploy: „Text auf Standard zurücksetzen“ für `onboarding-created` (Feinplan, Abschnitt 8).
- Knopf und Dialog kommen mit der Seite (Tage 3 und 5).
- Code-Review (PR #25, `/code-review`): sechs Befunde. Entschieden: kein Rückbau des Tokens bei
  FAILED/SKIPPED (klar warnen statt zurückrollen), Webhooks auf `onboarding-created` per Vorab-Prüfung
  beim Deploy statt eigenem Ereignis. Behoben: Kommentar und Doku sagten, der nächste Lauf stelle den
  neuen Link nach FAILED zu — er tut es nur bei fälligen Vorgängen; der Erinnerungslauf setzt seinen
  Merker jetzt bedingt auf den gelesenen Token (sonst überschriebe eine gleichzeitige Erinnerung mit
  dem alten Link den Merker des neuen); „Jetzt dran“ ohne Bearbeitungsrecht nur „Fragebogen-Link ist
  abgelaufen“. Offen bis Tag 3/5: Handlung auf der Seite verdrahten.
