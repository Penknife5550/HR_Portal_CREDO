# UX-Umbau „Klarer Weg“ — Übergabe zur Deploy-Vorbereitung

> **Stand:** 02.12.2026 · Pull Request [#8](https://github.com/Penknife5550/HR_Portal_CREDO/pull/8)
> gemergt (`94aef59`) · Code-Stand `7d595e5` · **deployt am 02.12.2026** (Protokoll im Kopf von
> [`deploy-ux-umbau-2026-10.md`](deploy-ux-umbau-2026-10.md)) · 6.1 und Wartung am 04.12.2026 ohne Befund · **U5a, U5b, Vertragsende nur neu deployt am
> 04.12.2026** (Code-Stand `3742dca`, [`deploy-ux-u5-2026-12.md`](deploy-ux-u5-2026-12.md)) · **Onboarding neu
> deployt am 08.12.2026** (Code-Stand `254ab22`, [`deploy-ux-onboarding-2026-12.md`](deploy-ux-onboarding-2026-12.md)) · **Kacheln der
> Vorgangslisten und Kleinigkeiten deployt am 10.12.2026** (Code-Stand `034dcc2`, [`deploy-listen-kacheln-2026-12.md`](deploy-listen-kacheln-2026-12.md))
> **Arbeitsblock:** 19./20.10.2026 auf dem Windows-Rechner (Klon unter
> `C:\Users\driesen.FES\Projekte\HR_Portal_CREDO`, außerhalb von OneDrive)
> **Zweck:** In einer neuen Sitzung — auf diesem oder einem anderen Rechner — ohne Vorwissen
> weitermachen: was steht, was entschieden ist, was in welcher Reihenfolge als Nächstes kommt, und
> was nur auf diesem Rechner liegt.

## Stand 02.12.2026 nach dem Deploy — hier weitermachen

**Wo die Arbeit steht.**

- **Deployt am 02.12.2026, 11:22 UTC** (Stillstand rund 4,5 Minuten): Server auf `main` `94aef59`,
  Code-Stand `7d595e5`, Image `ab4327b364fe…`, Schema nur `+ email_log_texte`. Abschnitte 1 bis 5.3
  ohne STOPP, Browserprobe ohne Befund (Einzelpunkte nicht gemeldet). Kurzmail an das Personalbüro
  statt der Ankündigung aus `pilot-ankuendigung.md`; Rückmeldung zum Pilot bis **16.12.2026**.
  Protokoll, Sicherungen und Ausgangsstand im Kopf des Ablaufplans.
- **Rückfall (Stand 10.12.2026):** vom laufenden Code-Stand `034dcc2` nur auf `hr-portal-app:254ab22`
  (Ablaufplan Listen-Kacheln 7.3), erst von dort Stufe für Stufe weiter (`3742dca`, `7d595e5`, `0e1d8de`,
  dann S0) — CLAUDE.md, „Feste Anker für Deploy und Rückfall“. Die frühere Zeile „nur auf
  `hr-portal-app:0e1d8de`“ galt nur am 02.12.2026.

**Nächste Schritte, in dieser Reihenfolge:**

1. ~~6.2 Lauf „Wartung“~~ **erledigt** (Probelauf 02.12.2026 wie erwartet; scharf erst ab 03.12.2026, erster Lauf 04.12.2026 ohne Befund). Am selben
   Tag 43 Onboarding-, 6 Offboarding- und 7 Vertragsende-Testfälle gelöscht (Nachtrag im Protokoll des Ablaufplans).
2. ~~6.1~~ **erledigt 04.12.2026 ohne Befund** (Protokoll im Ablaufplan). ~~Deploy U5a, U5b und
   Vertragsende nur neu~~ **erledigt 04.12.2026** (`deploy-ux-u5-2026-12.md`, Rückfall auf
   `hr-portal-app:7d595e5`). Beobachten: erste Abgaben von Fragebogen und Modalitäten (Plan 6.1).
3. Offen nach dem Deploy (Plan 10): drei Mailvorlagen mit festem `/dashboard`-Link (Punkt 10).
   ~~308 ohne Sicherheitsköpfe (Punkt 3)~~ **deployt am 10.12.2026** (5.3 des Ablaufplans
   Listen-Kacheln: die Weiterleitung trägt jetzt auch `strict-transport-security`).
4. ~~S0-Plan 10, Punkte 11 und 13~~ **erledigt 02.12.2026** (n8n-Exporte aus Git, Testskripte gelöscht,
   eigener Testschlüssel). Den S0-Plan
   Abschnitt 7, 8.1 und 8.4 auf den neuen Stand bringen (Rückfall stufenweise, Code-Stand `7d595e5`,
   Image `ab4327…`), dann Etappe 2 von S0 nach den Freigaben F1–F11, nicht am selben Tag wie ein
   anderer Deploy.
5. ~~Entscheidung Pilot~~ **erledigt 03.12.2026** (neue Vertragsende-Ansicht ist die einzige).
   ~~Onboarding-Ansicht (Feinplan)~~ **deployt am 08.12.2026** (Feinplan Tage 0–10, PRs #20–#31,
   Handbuch `docs/handbuch/onboarding-neu.html`; Ablaufplan `deploy-ux-onboarding-2026-12.md`, Rückfall
   auf `hr-portal-app:3742dca`). Beobachten: erster neuer Fragebogen-Link, erste Prüfung und Abschluss
   durch die Leitung, erste Absage (Plan 6.1). Als Nächstes: U5c, U5d, U4 (übrige Module), Etappe 2
   von S0 (eigener Tag). ~~Offen aus Tag 9: leerer Body an `department-links` = „informieren“~~ —
   behoben samt zwei Punkten aus UX-Plan 10 (3: Sicherheitsköpfe an der 308-Antwort, 6: n8n-Generatoren)
   im Zweig `fix/kleinigkeiten-nach-onboarding` (Logbuch, 08.12.2026), **deployt am 10.12.2026**
   zusammen mit den Kacheln der Vorgangslisten (Rückmeldung des Personalbüros, PR #34; Ablaufplan
   `deploy-listen-kacheln-2026-12.md`, Code-Stand `034dcc2`, Rückfall auf `hr-portal-app:254ab22`).
   Offen bleibt UX-Plan 10, Punkt 10 (drei Mailvorlagen, Handgriff in der Vorlagenverwaltung).
6. ~~**Nächster kleiner Fix**~~ **gebaut am 10.12.2026** im Zweig `fix/listen-filter` (Logbuch,
   10.12.2026: `src/lib/listen-filter.ts`, Route `civil-service/export`), mit PR #36 in `main` (`498e036`,
   Code-Stand `4dbdf00`), wirksam mit dem nächsten Deploy — Ablaufplan
   [`deploy-listen-filter-2026-12.md`](deploy-listen-filter-2026-12.md), Rückfall auf `hr-portal-app:034dcc2`.
   Die Punkte (aus den Reviews vom 10.12.2026, alles älter als dieser Stand):
   `?organizationId=` überschreibt in den fünf Listenrouten den Mandantenfilter (heute nicht ausnutzbar,
   vor jeder Freigabe dieser Routen für mandantenbeschränkte Rollen beheben); Datumsfilter „bis“ in UTC
   und ungültiges Datum = 500 (Offboarding, Vertragsende, Verbeamtung, Export); Mutterschutz und
   Elternzeit ignorieren `from`/`to`; CSV-Knopf der Verbeamtung ohne Route (404); an den
   Abteilungsrouten gilt ein Objekt ohne `aktion` weiter als „informieren“ (nur `{}` sollte es sein);
   eine späte Antwort der Liste überschreibt eine neuere; „Archiv anzeigen“ wirkt bei gewählter Kachel
   nicht (Darstellung). Danach U5c, U5d, U4 (darin: Archiv serverseitig filtern, tote
   `offboarding-dashboard-content.tsx`), Etappe 2 von S0.
7. **U5c gebaut am 14.12.2026** im Zweig `ux-u5c` (Logbuch, 14.12.2026; Feinplan U5, Abschnitt 4.7):
   Aufgabenseite der Abteilungen und Upload-Seite „Unterlagen nachreichen“ auf den Bausteinen, Bilder
   unter `docs/module/ux-ui/screenshots/u5/`. Pull Request #38 ist offen. Als Nächstes: Bilder ans
   Personalbüro, Merge, Deploy erst nach dem Deploy des Listenfilters (Ablaufplan in PR #37), ohne
   Schemaänderung und ohne Mailvorlage. Danach U5d, U4, Etappe 2 von S0.
8. **U5d geplant und U5d.1 gebaut am 14.12.2026** (Feinplan U5, Abschnitt 4.8; Logbuch, 14.12.2026):
   die zwölf übrigen Link-Seiten in vier Teilstufen mit je eigenem Zweig und PR (F7) — U5d.1
   Exit-Interview und Zeugnis-Bewertung (Zweig `ux-u5d1` auf `ux-u5c`, gebaut), U5d.2 Elternzeit, U5d.3
   BEM, Konto, Vertrag, U5d.4 Verbeamtung und Prüfseite. Je Stufe zuerst Charakterisierungstests der
   alten Seite. Der PR von `ux-u5d1` erst nach dem Merge von PR #38. Offen: ein Altfehler der
   Zeugnis-Seite (Berufsgruppe, Feinplan 4.8).
9. **U5d.2 gebaut am 15.12.2026** im Zweig `ux-u5d2` auf `ux-u5d1` (Logbuch, 15.12.2026; Feinplan U5,
   Abschnitt 4.8, „Wie gebaut: U5d.2“): vorläufiger und endgültiger Elternzeit-Antrag und Stellungnahme
   der Leitung auf den Bausteinen, neuer Baustein `Feld`, Testdaten `scripts/elternzeit-testdaten.js`.
   PR #38 ist seit dem 15.12.2026 in `main`; als Nächstes der PR von `ux-u5d1` (nach einem Merge von
   `main`), dann der von `ux-u5d2`, dann U5d.3 (BEM, Konto, Vertrag). Offen: Befund „Anmerkung zur
   Genehmigung geht verloren“ (Fachlogik), Rücksprache zu den Rechtstexten mit Ersatzschreibung.
   Nach dem Code-Review behoben (Logbuch, Punkt 9): Ziehen und Ablegen (`DateiAblage`, auch
   Upload-Seite), Fokus unter dem klebenden Kopf, Kleinigkeiten. Offen zur Entscheidung: Enter-Taste in
   den Formularen und sieben Befunde im Bestand (Feinplan U5, 4.8, „Nach dem Code-Review, offen“).
10. **U5d.3 gebaut am 15.12.2026** im Zweig `ux-u5d3` auf `ux-u5d2` (Logbuch, 15.12.2026; Feinplan U5,
    Abschnitt 4.8, „Wie gebaut: U5d.3“): BEM-Einwilligung, Kontoeinrichtung und Vertragsformular auf den
    Bausteinen, `Feld` mit Hilfe, `auswahlZeile` geteilt, Testdaten `scripts/bem-testdaten.js`. PR #39
    (`ux-u5d1`) ist offen; Reihenfolge: PR #39, dann `ux-u5d2`, dann `ux-u5d3` — je nach einem Merge von
    `main`. Danach U5d.4 (Verbeamtung, Prüfseite). Offen wie bei U5d.2: Rücksprache zu den Rechtstexten,
    Bilder ans Personalbüro.
11. **U5d.4 gebaut am 17.12.2026** im Zweig `ux-u5d4` auf `ux-u5d3` (Logbuch, 17.12.2026; Feinplan U5,
    Abschnitt 4.8, „Wie gebaut: U5d.4“; F10–F13 entschieden): Antrag, Beurteilung samt Referenz,
    Kenntnisnahme und Prüfseite der Verbeamtung auf den Bausteinen, neue Bausteine `Anzahlstand` und
    `NoteMarke`, Testdaten `scripts/verbeamtung-testdaten.js`. Damit ist U5d gebaut. Stand der PRs: #39
    gemergt, **#40** (`ux-u5d2`) offen; danach `ux-u5d3` und `ux-u5d4`, je nach einem Merge von `main`.
    **Wichtig für den nächsten Deploy:** Die öffentliche Prüfseite der Beurteilung (QR-Code im PDF)
    stürzt im Betrieb bei jedem Aufruf ab („kopf.get is not a function“ in `getClientIp`), seit
    `86f632b` (07.09.2026) — in jedem ausgerollten Stand und in allen Rückfall-Images. Der Fix ist
    **PR #41** von `main` (Zweig `fix/pruefseite-client-ip`); derselbe Commit liegt in `ux-u5d4`, der
    spätere Merge von `main` dort geht ohne Konflikt. Der Ablaufplan des nächsten Deploys nennt ihn, und
    ein Rückfall bringt den Absturz zurück. Offen:
    F11 — Logikfehler im Bestand der Verbeamtungsseiten als eigener Fix-PR (Liste im Feinplan), Bilder
    ans Personalbüro, Rücksprache zu den Rechtstexten.

Darunter der Stand vom Vormittag des 02.12.2026 (vor dem Deploy).

## Stand 02.12.2026 vor dem Deploy (überholt)

**Wo die Arbeit steht.**

- **Etappe 1 von S0 ist am 02.12.2026 gelaufen** (Protokoll im Kopf von
  [`deploy-selfservice-s0-2026-10.md`](deploy-selfservice-s0-2026-10.md)): Server auf `main` `5fc31bd`,
  Code-Stand `0e1d8de`, Image `7eb037c5658b`, S0 ruhend, Lauf `wartung` aus.
- Die Nachführung von Etappe 1 (Doku-PR #9 nach `main`, Zweig `docs/deploy-s0-etappe1`) ist in
  `ux-umbau` gemergt; seit `7d595e5` kam nur Doku dazu, die festen Stände (Abschnitt 3) gelten.
- **Die Platzhalter `‹E1: …›` des UX-Plans sind gefüllt** (Kopf, 1.1, 1.2, 1.5, 2.1, 3.1, 4.1, dazu 1.1
  `temp/` und `vorlagen-update.sql` als bekannte Reste, 1.8 Stand der Läufe).

**Entscheidungen des Auftraggebers vom 02.12.2026** (UX-Plan 0):

- **Punkt 2:** Etappe 2 von S0 kommt **nach** diesem Deploy (rechte Spalte in Abschnitt 8).
- **Punkt 5:** Das Maß „Klicks je Top-Aufgabe“ **fällt weg** (10, Punkt 2 entfällt).
- **Punkt 6:** Der Lauf „Wartung“ wird **mit diesem Deploy scharf eingeschaltet** (6.2 ist Pflicht) —
  er trägt die 90-Tage-Zusage an den DSB für die Mailtexte.

**Nächste Schritte, in dieser Reihenfolge:**

1. Doku-PR #9 auf GitHub mit „Create a merge commit“ mergen (Auftraggeber).
2. Termin festlegen: Dienstag bis Freitag, 10–12 Uhr; HR am Vortag informieren (Textvorschlag im
   Plan, „Zeitfenster“).
3. Am Deploy-Tag: PR #8 aus dem Entwurf holen, auf dem Entwicklerrechner die Prüfzeile aus UX-Plan 0,
   Punkt 1 laufen lassen, mit „Create a merge commit“ mergen.
4. Deploy nach dem UX-Plan (Abschnitte 1 bis 6, mit 6.2 „Wartung“), danach trägt Claude das Protokoll
   ein (Plan, Abschnitt 9).
5. Erst danach auf `main`: S0-Plan 10, Punkte 11 und 13 (n8n-Exporte, Altlasten); dann Etappe 2 von S0
   nach den Freigaben F1–F11.
6. Zwei Wochen Rückmeldung zum Pilot.

Der Abschnitt darunter ist der Stand vom 20.10.2026.

## Stand 20.10.2026 (überholt durch den Stand vom 02.12.2026)

**Wo die Arbeit steht.**

- `main` ist am 19.10.2026 in `ux-umbau` gemergt (`8f4f064`, `main` bis `5fc31bd`: Self-Service S0,
  Kachel-Fix `0e1d8de`, Doku). Danach die Abnahme nach dem Merge (`7d595e5`: Seite „Personen“ im
  neuen Kopf, Überschriften, Stolpersteine unter Windows) und die Doku zum Deploy (`eab3054`).
- **Abnahme grün** (19./20.10.2026): `npm run pruefen` 271 Suiten / 8619 Tests, `npm run build`,
  Browser-Abnahme Pilot 213 Prüfungen und Kopf 26 Prüfungen (Logbuch
  [`projekt-ux-umbau.md`](../module/ux-ui/projekt-ux-umbau.md), Abschnitt 7, „19.10.2026“).
- **Ablaufplan fertig und geprüft:** [`deploy-ux-umbau-2026-10.md`](deploy-ux-umbau-2026-10.md) mit
  Generalprobe beider Images und zwei Prüfrunden (35 und 22 Befunde, alle umgesetzt; Prüfprotokoll
  [`codereview-deploy-ux-umbau-2026-10.md`](codereview-deploy-ux-umbau-2026-10.md)). **Noch nicht
  ausführbar:** Er braucht Werte aus dem Protokoll von Etappe 1 von S0 (Platzhalter `‹E1: …›`, Liste in
  seinem Abschnitt 0, Punkt 1).
- **PR #8 ist ein Entwurf**, damit der Merge-Knopf gesperrt bleibt. Gemergt wird erst **nach Etappe 1
  von S0** und nur mit **„Create a merge commit“** (der Plan prüft den festen Stand `7d595e5`).
- Ankündigung an das Personalbüro auf dem Stand: [`pilot-ankuendigung.md`](../module/ux-ui/pilot-ankuendigung.md).

**Entscheidungen des Auftraggebers vom 19.10.2026:**

- Erst S0 Etappe 1, dann dieser Deploy; Ziel der Woche war „Pilot bereit, Deploy später“ (erreicht).
- Die alten Adressen leiten **dauerhaft** (308) weiter — hinnehmen, kein neuer Code-Stand (Plan 0,
  Punkt 3).
- **Mit dem DSB ist alles geklärt und freigegeben** (Plan 0, Punkte 7 und 8). Eine Frist für die
  Aufbewahrung der Sicherungen steht nicht im Repo; trägt der Auftraggeber sie nach, gehört sie in
  Plan 10, Punkt 4, und als datierter Vermerk an die DSB-Mitteilung.

**Nächste Schritte, in dieser Reihenfolge:**

1. **Etappe 1 von S0** nach [`deploy-selfservice-s0-2026-10.md`](deploy-selfservice-s0-2026-10.md)
   (eigener Ablauf; Einstieg: Übergabe S0, Abschnitt „Stand … — hier weitermachen“). Bis dahin auf
   `main` nur Doku; auch auf `ux-umbau` nach `7d595e5` nur Doku.
2. **Mit der Nachführung von Etappe 1** (Claude, auf `main` über einen Doku-PR):
   - In den S0-Plan, Abschnitt 10, und den Altlasten-Satz der CLAUDE.md schreiben: Die Punkte 11
     (n8n-Exporte aus Git) und 13 (Altlasten in Testskripten) kommen erst **nach dem UX-Deploy** auf
     `main` (UX-Plan 0, Punkt 1).
   - In der Übergabe S0 (Abschnitte 7 und 8.1) den Stand von `ux-umbau` nachführen (PR #8).
3. **`main` in `ux-umbau` mergen** — nur per Merge (lokal `git merge origin/main` oder „Resolve
   conflicts“ auf GitHub), **nie per Rebase** (sonst fehlt `7d595e5`). Ein Konflikt in `CLAUDE.md`
   (Abschnitt „Laufende Arbeit“) ist wahrscheinlich; beide Seiten behalten. Danach `npm run pruefen`.
4. **Platzhalter `‹E1: …›` füllen** (Kopf, 1.1, 1.2, 1.5, 2.1, 3.1, 4.1 des UX-Plans) aus dem Protokoll
   von Etappe 1 und **die festen Stände nachrechnen** (Abschnitt 3 unten). Kam nach `7d595e5` doch
   Code dazu: alle Zahlen neu, die Generalprobe wiederholen (Abschnitt 4), das Prüfprotokoll ergänzen.
5. Vor dem Termin klären (UX-Plan 0): **Punkt 2** (Etappe 2 von S0 vor oder nach diesem Deploy) und
   **Punkt 5** (Ausgangswerte des Prototyp-Tags oder das Maß fallen lassen). HR am Vortag informieren
   (Textvorschlag im Plan, „Zeitfenster“).
6. **PR #8 aus dem Entwurf holen**, auf dem Entwicklerrechner die Prüfzeile aus UX-Plan 0, Punkt 1
   laufen lassen, dann mit „Create a merge commit“ mergen.
7. **Deploy** nach dem UX-Plan (Abschnitte 1 bis 6), danach trägt Claude das Protokoll ein und führt
   die Liste „Nach dem Update (Claude)“ nach (Plan, Abschnitt 9).
8. **Zwei Wochen Rückmeldung** zum Pilot, dann die Entscheidung „neue Ansicht wird Vorgabe, Onboarding
   folgt“ (Feinplan Pilot, Abschnitt 8).

**Offen, ohne den Deploy aufzuhalten:**

- **Handbuch-Text** (`docs/handbuch/handbuch.html`): Kopf, Startseite („Dashboard“), Rollennamen und
  Adressen sind ab dem Deploy falsch — mit oder kurz nach dem Deploy nachführen (nur Doku, darf auch
  vorher auf `ux-umbau`). Auftrag für eine eigene Sitzung: den Text auf `NAVIGATION`, `ROLLEN_NAMEN`
  und `startAdresse` in `src/lib/navigation.ts` und die Adressen aus `src/lib/adressen.ts` bringen; die
  Bilder nicht ersetzen (nur ein Hinweis, wo ein Bild den alten Kopf zeigt); die Vertragsende-Ansicht
  nicht beschreiben; `git diff` nur unter `docs/handbuch/`; nicht committen ohne Freigabe.
- **Gendersprache:** ob Paarformen in neuen Texten gehen, entscheidet der Auftraggeber (CLAUDE.md,
  Hausregeln). Daran hängt der Rollenname „BEM-Beauftragte:r“ (UX-Plan 10, Punkt 9; eigener kleiner
  Fix). Die Ankündigung kommt mit neutralen Wörtern ohne diese Entscheidung aus.
- Weitere Punkte nach dem Deploy: UX-Plan, Abschnitt 10.

---

## 1 · Was in diesem Arbeitsblock entstand

| Commit | Datum | Inhalt |
|---|---|---|
| `8f4f064` | 19.10.2026 | Merge von `main` (bis `5fc31bd`) in `ux-umbau`: S0 samt Seite „Personen“, Kachel-Fix, Doku; Konflikte in `CLAUDE.md` und `docs/README.md` aufgelöst, alter Kopf `portal-header.tsx` entfernt |
| `7d595e5` | 19.10.2026 | Abnahme nach dem Merge: „Personen“ in `NAVIGATION` (nur HR-Rollen), Seite „Personen“ ohne eigenen Kopf, Überschriften `h1`/`h2`/`h3`, Testanpassungen, Abnahme-Skript U1, Bilder `u1-kopf-*.png`, Stolpersteine unter Windows in `lokale-umgebung.md` — **Code-Stand des Deploys** |
| `eab3054` | 19.10.2026 | Ablaufplan UX-Deploy, Prüfprotokoll, Ankündigung, Einträge in `docs/README.md`, Logbuch und CLAUDE.md; Entscheidungen vom 19.10. |
| PR #8 | 20.10.2026 | Entwurf nach `main`, Beschreibung mit „Nicht mergen vor Etappe 1“, an die Sitzung gebunden; vor dem Push `npm run pruefen` grün |

## 2 · Dokumente

| Dokument | Inhalt |
|---|---|
| [`deploy-ux-umbau-2026-10.md`](deploy-ux-umbau-2026-10.md) | Ablaufplan: Abschnitt 0 (was, Dauer, Zeitfenster, Entscheidungen), 1–5 (Server Befehl für Befehl), 6 (Folgetag, Wartung), 7 (Rückfall nur auf `hr-portal-app:0e1d8de`), 8 (Zusammenspiel mit Etappe 2), 9 (Protokoll, „Nach dem Update“), 10 (offen) |
| [`codereview-deploy-ux-umbau-2026-10.md`](codereview-deploy-ux-umbau-2026-10.md) | Prüfprotokoll: Generalprobe (Runde 0), drei Prüfer mit Gegenprüfung (Runde 1), Abschlussprüfung (Runde 2), verworfene Teilvorschläge, Restrisiken, Entscheidungen |
| [`pilot-ankuendigung.md`](../module/ux-ui/pilot-ankuendigung.md) | Mail an das Personalbüro mit Checkliste; verschickt erst nach der Probe im Browser (Plan 5.4/5.5) |
| [`projekt-ux-umbau.md`](../module/ux-ui/projekt-ux-umbau.md) | Logbuch des Umbaus, Abschnitt 0.0 „Hier anfangen“, Protokoll je Arbeitstag |
| [`mailtext-im-protokoll-dsb-mitteilung.md`](../module/betrieb/mailtext-im-protokoll-dsb-mitteilung.md) | Mitteilung an den DSB zum Mailtext (abgestimmt 15.10.2026, unverändert) |
| [`deploy-selfservice-s0-2026-10.md`](deploy-selfservice-s0-2026-10.md) | Vorbedingung: Etappe 1 von S0 |

## 3 · Feste Stände und wie man sie nachrechnet

| Was | Wert |
|---|---|
| S0-Schema (Anker) | `a43aa25cdb6bae53f5ddda3c9a8b303ac422d13c` |
| Code-Stand Etappe 1 (Anker, Rückfall-Image `hr-portal-app:0e1d8de`) | `0e1d8de8cf0d5b714c059140b9f2f09552eb00d1` |
| Code-Stand dieses Deploys (neuer Anker) | `7d595e551b1edb6acbe5509165ce43ebcd4a15ae` |
| `0e1d8de..7d595e5` | 71 Commits, 14 Merges (6 davon schon mit Etappe 1 auf dem Server; neu 65 mit 12 Merges) |
| Betriebsdateien `0e1d8de..7d595e5` | `package-lock.json` 120/3, `package.json` 1/0 (nur `jest-axe`), `prisma/schema.prisma` 21/0, `public/robots.txt` 2/0, `src/middleware.ts` 22/5 |
| Schema-Delta | +1 Tabelle `email_log_texte` mit Fremdschlüssel `ON DELETE CASCADE` auf `email_logs`; keine Datenmigration (13 Merker bleiben) |

Nachrechnen im Repo (nach dem Merge von `main` in `ux-umbau`), alle Zeilen müssen ihre Meldung zeigen:

```bash
git merge-base --is-ancestor 7d595e551b1edb6acbe5509165ce43ebcd4a15ae HEAD && echo "7d595e5 enthalten"
git diff --quiet 7d595e5 HEAD -- . ':!docs' ':!CLAUDE.md' ':!README.md' && echo "nach 7d595e5 nur Doku"
git rev-list --count 0e1d8de..7d595e5; git rev-list --count --merges 0e1d8de..7d595e5
git diff --numstat 0e1d8de 7d595e5 -- docker-compose.yml Dockerfile entrypoint.sh package.json package-lock.json .env.production.example .dockerignore next.config.ts prisma/schema.prisma prisma/seed-check.js prisma/seed.ts public src/middleware.ts src/instrumentation.ts
```

Erwartet: die beiden Meldungen, `71` und `14`, die fünf Zeilen der Tabelle. Weicht etwas ab, ist
nach `7d595e5` Code dazugekommen: dann den Plan mit Claude auf einen neuen Code-Stand heben (alle
Stellen mit `7d595e5`, Zahlen in 3.2, Vorschau in 3.4), die Generalprobe wiederholen und eine neue
Runde im Prüfprotokoll anlegen.

## 4 · Generalprobe wiederholen (nur wenn nötig)

Nötig nur, wenn sich der Code-Stand ändert. Sie lief am 19.10.2026 mit Docker Desktop unter Windows
(Ergebnisse: Prüfprotokoll, Runde 0). Das Skript liegt nicht im Repo (ein Skript außerhalb von `docs/`
hielte die Prüfung „nur Doku“ an); zum Wiederholen in eine Datei **außerhalb des Repos** kopieren und
aus dem Repo-Ordner aufrufen. Es legt nichts im Repo an, verschickt keine Mails (`ZEITPLANER_AKTIV=false`,
kein Mailserver) und erzeugt seine Geheimnisse selbst.

```bash
#!/usr/bin/env bash
# Aufruf aus dem Repo-Ordner: bash /pfad/generalprobe.sh <alter-hash> <neuer-hash> <arbeitsordner-ausserhalb>
set -u
ALT=${1:?alter Stand}; NEU=${2:?neuer Stand}; P=${3:?Arbeitsordner}
mkdir -p "$P"; NET=hr-probe
log() { echo "[$(date -u +%H:%M:%S)] $*" | tee -a "$P/ablauf.log"; }
bereit() { for i in $(seq 1 120); do docker logs "$1" 2>&1 | grep -q "Ready in" && return 0; [ "$(docker inspect -f '{{.State.Running}}' "$1" 2>/dev/null)" = true ] || return 1; sleep 2; done; return 1; }
aufraeumen() { docker rm -f probe-alt probe-neu probe-alt2 probe-db >/dev/null 2>&1; docker network rm "$NET" >/dev/null 2>&1; }
: > "$P/ablauf.log"; aufraeumen
log "Build alt"; git archive --format=tar "$ALT" | docker build -t hr-portal-probe:alt - > "$P/build-alt.log" 2>&1 || exit 1
log "Build neu"; git archive --format=tar "$NEU" | docker build -t hr-portal-probe:neu - > "$P/build-neu.log" 2>&1 || exit 1
docker network create "$NET" >/dev/null
PW=$(openssl rand -hex 16 | tr -d '\r\n')
docker run -d --name probe-db --network "$NET" -e POSTGRES_USER=probe -e POSTGRES_PASSWORD="$PW" -e POSTGRES_DB=hr_portal postgres:16-alpine >/dev/null
for i in $(seq 1 30); do docker exec probe-db pg_isready -U probe -d hr_portal >/dev/null 2>&1 && break; sleep 1; done
{ printf 'DATABASE_URL=postgresql://probe:%s@probe-db:5432/hr_portal?schema=public\n' "$PW"
  for v in JWT_SECRET ENCRYPTION_KEY BEM_ENCRYPTION_KEY; do printf '%s=%s\n' "$v" "$(openssl rand -hex 32 | tr -d '\r\n')"; done
  printf 'CRON_SECRET=%s\nAPP_URL=https://hr.example.invalid\nZEITPLANER_AKTIV=false\nNODE_ENV=production\n' "$(openssl rand -hex 24 | tr -d '\r\n')"; } > "$P/probe.env"
unset PW
vorschau() { docker run --rm --network "$NET" --env-file "$P/probe.env" --entrypoint sh "$1" -c 'npx prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel ./prisma/schema.prisma --script' > "$2" 2>/dev/null; }
log "1. alt erstmals (Schema + Seed)"; docker run -d --name probe-alt --network "$NET" --env-file "$P/probe.env" --tmpfs /backups:rw,mode=1777 hr-portal-probe:alt >/dev/null; bereit probe-alt; docker logs probe-alt > "$P/1-alt-start.log" 2>&1; docker rm -f probe-alt >/dev/null
log "2. Vorschau neu (wie Plan 3.4)"; vorschau hr-portal-probe:neu "$P/2-vorschau-delta.sql"
log "3. neu mit Entrypoint"; docker run -d --name probe-neu --network "$NET" --env-file "$P/probe.env" --tmpfs /backups:rw,mode=1777 hr-portal-probe:neu >/dev/null; bereit probe-neu; sleep 5; docker logs probe-neu > "$P/3-neu-start.log" 2>&1
for p in /dashboard '/dashboard?tab=contract-end' /dashboard/bem /vorgaenge /bem/einwilligung/probe; do echo "== $p"; docker exec probe-neu curl -s -o /dev/null -D - -H 'Host: hr.fes-credo.de' -H 'X-Forwarded-Proto: https' "http://localhost:3000$p" | grep -i -E '^(HTTP|location|cache-control)' | tr -d '\r'; done > "$P/3-kopfzeilen.txt"
docker rm -f probe-neu >/dev/null
log "4. Vorschau Rückfall (wie Plan 7.3 Schritt 5)"; vorschau hr-portal-probe:alt "$P/4-rueckfall-delta.sql"
log "5. Rückfall: alt mit Entrypoint (Weg A)"; docker run -d --name probe-alt2 --network "$NET" --env-file "$P/probe.env" --tmpfs /backups:rw,mode=1777 hr-portal-probe:alt >/dev/null; bereit probe-alt2; docker logs probe-alt2 > "$P/5-rueckfall-start.log" 2>&1
aufraeumen; rm -f "$P/probe.env"; log "FERTIG — danach: docker image rm hr-portal-probe:alt hr-portal-probe:neu"
```

Auswerten gegen den Plan: `2-vorschau-delta.sql` (3.4), `3-neu-start.log` (4.3), `3-kopfzeilen.txt`
(5.3), `4-rueckfall-delta.sql` (7.3 Schritt 5), `5-rueckfall-start.log` (7.3 Schritt 11). Auf einer
leeren Datenbank erscheinen beim zweiten Start drei Migrationszeilen (MINIJOB, Masernschutz,
Betriebsnummern) — ein Kunstprodukt des ersten Starts, auf dem Server nicht zu erwarten
(Prüfprotokoll, Runde 0). Der Build dauert ohne Zwischenspeicher je Image 6 bis 7 Minuten; beide
Images belegen zusammen rund 1,8 GB.

## 5 · Wiedereinstieg

### 5.1 Zweige und Pull Requests

| Zweig | Stand |
|---|---|
| `main` | `5fc31bd` (PR #7, Doku nach PR #6), davor `82b58ce` (PR #6, Kachel-Fix `0e1d8de`) |
| `ux-umbau` | seit 02.12.2026 mit `main` und dem Protokoll von Etappe 1 (Merge von `docs/deploy-s0-etappe1`), gepusht; PR #8 (Entwurf) nach `main`; Code-Stand weiter `7d595e5` |

- Auf dem Windows-Rechner ist `gh` angemeldet (`Penknife5550`); PR #8 ist an die Sitzung gebunden.
  Es gibt **keine CI** — `npm run pruefen` vor jedem Push ist die Prüfung. Auto-fix ist aus (den
  Konflikt nach Etappe 1 löst man bewusst per Merge).
- Commit und Push nur auf ausdrückliche Freigabe; das Repo ist öffentlich.

### 5.2 Auf einem anderen Rechner (etwa dem Mac)

```bash
git fetch origin && git switch ux-umbau && git pull --ff-only
```

Dann „Lies `docs/historie/uebergabe-ux-umbau-2026-10-20.md`“. Auf `main` führt die CLAUDE.md über den
Eintrag „UX-Umbau“ zum Zweig und zum Logbuch, Abschnitt 0.0, das hierher verweist. Der lokale
Mac-Klon hat womöglich noch den alten Stand von `ux-umbau` (16.10.2026): erst ziehen, dann arbeiten.
Die Einrichtung ohne Werte steht in [`lokale-umgebung.md`](../entwicklung/lokale-umgebung.md); die
Stolpersteine unter Windows dort in Abschnitt 9.

### 5.3 Was nur auf dem Windows-Rechner liegt

| Was | Wo | Bedeutung und Ersatz |
|---|---|---|
| Datenbank `credo-hr-db-ux` (Port 5436) mit Daten der Abnahme, darunter die Testlagen T01–T10 und ein Testkonto auf `@beispiel.invalid` mit Rolle SUPER_ADMIN | Docker | nur für die Abnahme-Skripte; auf einem anderen Rechner neu aufsetzen (`lokale-umgebung.md`, Abschnitte 4 bis 7; Testdaten mit `scripts/vertragsende-testdaten.js`). Daneben läuft `credo-hr-db-dev` (Port 5433) |
| `.env` im Repo-Ordner | per `.gitignore` ausgeschlossen | Werte nie übertragen, je Rechner neu erzeugen (`lokale-umgebung.md`, Abschnitt 5) |
| `.claude/launch.json` (Vorschau `hr-portal-dev`, Port 3000) | per `.gitignore` ausgeschlossen | neu anlegen (`lokale-umgebung.md`, Abschnitt 8) |
| Passwörter der lokalen Konten (Admin und Testkonto) | nur lokal gesetzt | neu setzen mit `scripts/dev-passwort-neu.js` |
| `puppeteer-core` für die Abnahme-Skripte | `node_modules`, ohne Eintrag in `package.json` | `npm install --no-save puppeteer-core@24` |
| Gedächtnis von Claude für dieses Projekt | Benutzerordner von Claude auf diesem Rechner | enthält nur Arbeitshinweise (etwa zu Zeilenenden); maßgeblich ist das Repo |
| Rohdaten der Prüfungen und der Generalprobe | temporäre Ablage der Sitzung | nicht nötig; maßgeblich sind Prüfprotokoll und Plan. Die Probe-Images sind gelöscht |

### 5.4 Stolpersteine dieses Arbeitsblocks

- **Zeilenenden:** Die Arbeitskopie steht in CRLF (`core.autocrlf=true`), neu angelegte Dateien
  oft in LF; beides ist in Ordnung, ins Repository kommt LF (`git grep --cached -I -l -P '\r$'` leer).
  Wer Doku per Skript ändert, normalisiert vor dem Suchen auf LF und schreibt im Stil der Datei zurück.
- **Merge von `main`:** Konflikte in Doku-Dateien, die auf `ux-umbau` mit CRLF committet waren, ließen
  sich am besten lösen, indem man die LF-Fassung von `main` nimmt und die Zusätze des Zweigs von Hand
  einsetzt (Logbuch, 19.10.2026).
- **Abnahme im Browser-Bereich der App:** Ist der Bereich ausgeblendet, scheitern Klicks; Formulare
  dann per Skript (`requestSubmit()`) und Seiten über den Text lesen.
