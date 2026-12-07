# Onboarding – Feinplan (U2 + U4 für das Onboarding)

Stand 04.12.2026 · gehört zu [ux-ui-plan-2026-09.html](ux-ui-plan-2026-09.html), Abschnitt 4 D
(Prozessleiste, parallele Schritte), Abschnitt 5 (Pakete U2 und U4, Schritt 8) ·
Muster: [pilot-feinplan.md](pilot-feinplan.md) (Vertragsende, seit 03.12.2026 einzige Ansicht) ·
Status: **freigegeben am 04.12.2026** (F1–F10 und Probetermin entschieden, Abschnitt 10) ·
Stand und Protokoll: [projekt-ux-umbau.md](projekt-ux-umbau.md)

## 1. Ziel

Die Detailseite eines Einstellungsvorgangs (`/vorgaenge/onboarding/<uuid>`) bekommt dasselbe
Gerüst wie das Vertragsende:
- Seitenkopf mit einer Statuspille;
- Prozessleiste mit „Jetzt dran“;
- Hinweise über allen Reitern;
- Reiter in der Adresse;
- Gruppen statt Karten;
- Dialoge statt Handlungen ohne Rückfrage.

Das Onboarding ist das meistgenutzte Modul und die größte Seite des Portals: `detail-content.tsx`
hat 4.198 Zeilen, die Übersicht war laut Plan 1.760 px hoch. Neu gegenüber dem Pilot sind drei
Dinge:

1. **Zwei Spuren laufen parallel.** Fragebogen der Person und Modalitäten der Führungskraft (Abschnitt
   „Onboarding: zwei Spuren“ in CLAUDE.md). Die Prozessleiste braucht dafür den Zustand
   „parallel“, den der Pilot bewusst ausgelassen hat.
2. **Eine dritte Partei: die Person.** „Jetzt dran“ kann bei der Person, bei der Führungskraft
   oder bei beiden liegen.
3. **Die Checkliste mit Abteilungen und Ausstattung.** Es sind die größten Karten des Portals.
   Sie werden in diesem Paket neu gezeichnet (F10), ihre Fachlogik bleibt. Weil sie mit dem
   Offboarding geteilt sind, ändert sich ihr Aussehen dort mit (2, „Im Paket“, Punkt 8).

**Nicht das Ziel:** Fachlogik ändern. Die Gates der Spuren, `statusAbgleichen`, die Links der
Abteilungen, der Ausstattungs-Abschluss (409 `AUSSTATTUNG_OFFEN`), die Läufe und die Mails bleiben,
wie sie sind (Leitplanke des Umbaus).

## 2. Umfang

### Im Paket

1. **Prozessstand mit „parallel“ und „Person“:** Typen erweitern, ohne den Vertragsende-Adapter zu ändern (3.1).
2. **Adapter Onboarding:** reine Funktion Vorgang → `ProzessStand` (3.2). Er löst den Stepper ab
   (`onboardingWorkflowSchritte`), die reinen Regeln aus `uebersicht-schritte.ts` werden wiederverwendet.
3. **Prozessleiste:** zeichnet zwei parallele Schritte (Klammer, Satz „laufen parallel“) und,
   falls F4 so entschieden wird, klebt sie beim Rollen als eine Zeile oben.
4. **Neue Detailseite:** Kopf, Leiste, Hinweise, Reiter, Gruppen, Dialoge (3.3).
5. **Teilung der Datei** `detail-content.tsx` in Dateien je Reiter neben der Seite (3.6). Das
   verlangt der Plan schon für U4 („ohne die Teilung kostet jede Änderung doppelt“).
6. **Statuskatalog:** Fachstatus → Text und Ton (3.4).
7. **Tests, Abnahme, Sperrklinke, Handbuch:** „Onboarding: Was ist neu?“, wie beim Vertragsende.
8. **Karten „Ausstattung & Zugänge“ und „Aufgaben für Abteilungen“ neu gezeichnet (F10):**
   `Gruppe`/`Zeile`, `Statuspille`, `Button`, `Dialog`/`BestaetigungsDialog` statt
   `DialogRahmen` und eigener Überlagerungen (Abteilungen informieren, Link erneuern), Farb-Tokens
   statt Palettenklassen. Die Zeilen, Aktionen und Texte kommen weiter fertig aus
   `abteilungsZeilenBauen` bzw. `ausstattungsUebersichtBauen` – nur die Zeichnung ändert sich. Die
   Mailaktionen der Abteilungen (Erinnern, Erneut senden, Nachtrag) bleiben ohne Rückfrage (sie
   verwerfen nichts), bekommen aber einen Toast. Gilt für Onboarding **und** Offboarding; das
   Offboarding wird mit abgenommen.
9. **Vorab-Fix (F2, F9), eigener PR vor Tag 0:** Notizen-Route mit Rollenliste und
   `canAccessProcess`; `PATCH /api/onboarding/[id]` verlangt für `REVIEWED` und `COMPLETED`
   `ADMIN_ROLES` (SUPER_ADMIN, HR_LEITUNG) statt `HR_EDIT_ROLES` – so, wie die Oberfläche es
   schon immer zeigt. `EXPIRED` bleibt `HR_EDIT_ROLES` (F3).

### Bewusst nicht in diesem Paket

| Was | Kommt mit | Grund |
|---|---|---|
| Karten im Reiter Dokumente (Vorlage erstellen, Dokumentenpaket, Individuelle E-Mail, Unterlagen nachfordern, Protokoll-Upload) | U10 | Sie werden mit vier Modulen geteilt. Sie stehen im alten Aussehen in der neuen Seite, wie beim Vertragsende. |
| Inhalt des Fragebogens (die Felder je Schritt) | – | Der Reiter zeigt die Felder in `Gruppe`/`Zeile`; die Abschnitte und Feldnamen bleiben. |
| Bearbeiten der Fragebogen-Daten (`EditPersonalDataModal`) | eigener Schnitt | 307 Zeilen Formular; es bekommt nur den `Dialog`-Rahmen, wenn F8 es so entscheidet. |
| Vorgangsliste und Dialog „Neuer Vorgang“ | U3 | eigenes Paket |
| Gruppe „Verlauf“ aus dem Audit-Protokoll, Personenseite | U10, U8 | wie im Pilot |
| Übrige Teile der Offboarding-Seite (Kopf, Stepper, Reiter) | U4 Offboarding | nur die beiden geteilten Karten ziehen mit (Punkt 8) |

### Nicht angefasst

Alle Routen unter `src/app/api/onboarding/` (außer dem Vorab-Fix, Punkt 9), `onboarding-spuren.ts`,
`onboarding-status-abgleich.ts`, `abteilungsaufgaben*.ts`, `ausstattung*.ts`, `ausgaben*.ts`,
`unterlagen*.ts`, die Läufe, alle Mail- und Word-Vorlagen. Kein Prisma-Schema.

## 3. Was gebaut wird

### 3.1 `ProzessStand` erweitern

`src/lib/prozess/prozess-stand.ts`, rein, ohne Uhr. Nur additive Erweiterungen, so dass der
Vertragsende-Adapter und seine Tests unverändert bleiben:

- `JetztDranBei` bekommt `"PERSON"` und `"PERSON_UND_FUEHRUNGSKRAFT"`. `BEI_NAME` bekommt
  dazu „Person“ und „Person und Führungskraft“.
- `ProzessSchritt` bekommt `parallelZu?: string`, den Schlüssel des Nachbarschritts. Zwei
  Schritte mit gegenseitigem `parallelZu` zeichnet die Leiste als Klammer mit dem Satz „Schritte
  2 und 3 laufen parallel, in beliebiger Reihenfolge“. Den Satz gibt es nur, wenn **beide aktiv**
  sind; das ist die heutige Regel aus `process-workflow-stepper.tsx`, und sie wird als Test
  übernommen.
- `fortschritt?: string` am Schritt („7/10“), damit die Leiste den Stand der Spur zeigt.
- `schrittKurzform` nennt bei zwei aktiven Schritten beide („Schritte 2 und 3 von 6 ·
  Fragebogen, Modalitäten“).

### 3.2 Adapter Onboarding

`src/lib/prozess/onboarding.ts`: `onboardingProzessStand(vorgang, jetzt)` mit enger
Eingabeschnittstelle. `SchritteStand` aus `uebersicht-schritte.ts` reicht fast aus. Es liest
**nur die Spuren-Funktionen** (`mitarbeiterAbgesendet`, `vorgesetzteAbgesendet`,
`bereitZurPruefung`, `modalitaetenFortschritt`), nie `isComplete`, wie heute.

Sechs Schritte: **Einladung · Fragebogen ∥ Modalitäten · Prüfen · Checkliste · Abschluss.**

| Lage | Leiste | Jetzt dran | bei | Knopf (nur Bearbeitungsrecht) |
|---|---|---|---|---|
| Kein Modalitäten-Link, kein HR-Status | Fragebogen aktiv („x/10“), Modalitäten aktiv | „Modalitäten-Link an die Führungskraft senden“ · Unterzeile: Stand des Fragebogens | HR | **Modalitäten-Link senden …** (Dialog mit Adresse) |
| Link abgelaufen (oder ohne Ablaufdatum), Modalitäten offen | wie oben | „Modalitäten-Link ist abgelaufen – neuen senden“ | HR | **Neuen Link senden …** (Rückfrage: der alte gilt nicht mehr) |
| Fragebogen offen, **Fragebogen-Link** abgelaufen (Tag 1, Befund der Durchsicht) | Fragebogen aktiv, „Link abgelaufen“ | „Fragebogen-Link ist abgelaufen – neuen senden“ · „Fragebogen 3/10 · abgelaufen am …“ | HR | „Neuen Fragebogen-Link senden …“ (F11, Schritt 2b, Abschnitt 11) |
| Link gültig, beide Spuren offen | beide aktiv, parallel | „Wartet auf Fragebogen und Modalitäten“ · „Fragebogen 7/10 · Modalitäten Schritt 2 von 5“ | Person und Führungskraft | – (Menü: „Fragebogen-Link kopieren“, „Modalitäten-Link kopieren“) |
| nur der Fragebogen offen | Modalitäten erledigt, Fragebogen aktiv | „Wartet auf den Fragebogen“ · „seit n Tagen eingeladen, zuletzt erinnert am …“ | Person | – |
| nur die Modalitäten offen | Fragebogen erledigt, Modalitäten aktiv | „Wartet auf die Modalitäten“ · „Link an … seit TT.MM.“ | Führungskraft | – |
| `bereitZurPruefung` | beide erledigt, Prüfen aktiv | „Angaben und Dokumente prüfen“ · offene Nachweise als Zahl | HR | **Als geprüft markieren …** (Rückfrage) – nur `ADMIN_ROLES` (F2); die Sachbearbeitung sieht den Satz mit „Prüfen und Abschließen: Personalleitung“ ohne Knopf |
| `REVIEWED`, Checkliste offen | Prüfen erledigt, Checkliste aktiv („3/12“) | „Checkliste abarbeiten“ · „n Stellen noch nicht informiert“ bzw. „alle Stellen informiert“ | HR | **Abteilungen informieren …**, wenn eine Stelle informierbar ist, sonst **Zur Checkliste** |
| `REVIEWED`, Checkliste erledigt oder leer | Checkliste erledigt, Abschluss aktiv | „Vorgang abschließen“ · offene Ausstattung als Satz | HR | **Abschließen …** (bestehender `AbschlussDialog`, mit 409 `AUSSTATTUNG_OFFEN`) – nur `ADMIN_ROLES` (F2) |
| `COMPLETED` | alles erledigt | – | – | – (`ende: "abgeschlossen"`) |
| `EXPIRED` | bis zum letzten erreichten Schritt | – | – | – (`ende: "abgebrochen"`; Hinweis „Absage an informierte Stellen“, wenn welche informiert sind) |

Regeln des Adapters:

- **Parallel heißt beide Spuren, sonst nichts.** Prüfen und Checkliste werden nie gleichzeitig
  aktiv (wie in CLAUDE.md, „Gleichzeitig aktiv sind nur die beiden SPUREN“).
- **Abschluss erst nach der Prüfung.** Heute wird der Schritt „Abschluss“ aktiv, sobald die
  Checkliste erledigt ist, auch vor `REVIEWED` (Befund 5); und bei leerer Checkliste nie. Nachher
  ist er nur bei `REVIEWED` aktiv: so, wie die Route `COMPLETED` erlaubt.
- **Was der Adapter anbietet, muss die Route annehmen.** Ein Test prüft jede Lage gegen die
  Bedingungen der Route `PATCH /api/onboarding/[id]` (REVIEWED nur bei `bereitZurPruefung`,
  COMPLETED nur aus REVIEWED) und gegen `/supervisor-link` (nicht nach Abgabe der Modalitäten,
  nicht bei HR-Status). Die Bedingungen liegen schon in reinen Dateien (`onboarding-spuren.ts`).
  Wo nicht, werden sie wie beim Vertragsende in eine reine Datei gezogen (`CONTRACT_END_*`).
- **„Abteilungen informieren …“ ist der Knopf in „Jetzt dran“.** Er öffnet den bestehenden Dialog
  der Abteilungskarte im Reiter Checkliste. Vor der Prüfung bleibt er erreichbar, wie heute
  (`aktionenAuchKommend`), aber nur im Menü.
- **Dringlichkeit** kommt nur aus vorhandenen Regeln: Wächter der Abteilungen
  (`waechterHinweis`: weniger als 7 Tage bis zur frühesten Fälligkeit) → `critical`; Vertragsbeginn
  in weniger als 7 Tagen bei offener Spur → `wait`. Keine neue Fristregel.

### 3.3 Die neue Detailseite

Aufbau wie beim Vertragsende, Breite `max-w-6xl`:

1. **Seitenkopf.**
   - Pfad: „Vorgänge › Onboarding › Name“; Titel = Name (Vorname Nachname, ohne Namen die E-Mail).
   - Unterzeile: „Einrichtung · Arbeitsort (nur bei Abweichung) · ON-2026-… · Dienstbeginn TT.MM.JJJJ“.
   - Eine Statuspille (3.4).
   - Menü „…“:
     - Fragebogen-Link kopieren, Modalitäten-Link kopieren;
     - CSV für LOGA;
     - „Vorgang als abgesagt markieren …“ (F3);
     - je nach Lage die Nebenhandlungen.

   Die beiden farbigen Knöpfe des heutigen Kopfs („Als geprüft markieren“ blau, „Vorgang
   abschließen“ grün) entfallen. Ihre Handlungen stehen in „Jetzt dran“.
2. **Prozessleiste** mit „Jetzt dran“ (F4: klebend mit Kompaktzeile).
3. **Hinweise** über allen Reitern, nur die zutreffenden:

   | Hinweis | Ton | Quelle (unverändert) |
   |---|---|---|
   | Nachweise laufen ab / abgelaufen | critical / wait | heute `NachweisFristenWarnung` über jedem Reiter |
   | Offene Nachweise (Pflichtdokumente fehlen) | wait | heute `OffeneNachweiseKasten` |
   | Abteilung: früheste Fälligkeit in < 7 Tagen, nicht informiert | critical | `waechterHinweis` |
   | Ausstattung nach Abgabe geändert, Nachtrag offen | info | Änderungsliste |
   | Vorgang abgesagt, Absage an n Stellen noch offen | wait | `EXPIRED` + Links mit `sentAt` ohne `abgesagtAm` |

   Die beiden heutigen Kästen werden zu je einem `Hinweis` mit einem Knopf („Unterlagen
   nachfordern …“). Ihre Regeln (`nachweisLagen`, `verlaengerungVorauswahl`) bleiben.
4. **Reiter.** Der Reiter steht in der Adresse (`?tab=`); die deutschen Aliasse gelten weiter:

   | Reiter | heute | Inhalt nachher |
   |---|---|---|
   | Übersicht | Übersicht | Gruppen „Person“ (Name, E-Mail, Einrichtung, Arbeitsort mit „Ändern …“), „Führungskraft“ (Adresse, Link gültig bis, Stand der Modalitäten, **ein** Ort für „Link senden/erneuern …“), „Stand“ (Fragebogen, Modalitäten, Nachweise, Checkliste je eine Zeile), Notizen |
   | Fragebogen | Fragebogen-Daten | die Abschnitte als `Gruppe`/`Zeile`; „Daten bearbeiten …“ und RV-Fristen wie heute |
   | Modalitäten | Vorgesetzter | die Angaben der Führungskraft als Gruppen; Kostenstellen; Ausstattung lesend |
   | Dokumente | Dokumente | die bestehenden Karten, unverändert (2) |
   | Checkliste | Checkliste | Ausstattungs- und Abteilungskarte neu gezeichnet (Punkt 8); die Aufgabenliste mit `Gruppe` je Kategorie, Haken nur mit `CHECKLIST_ROLES` (wie die Route) |
   | E-Mails | E-Mails | unverändert, nur `HR_EDIT_ROLES` |

   „Vorgesetzter“ heißt nachher „Modalitäten“ (F7): Die Führungskraft ist eine Person, der Reiter
   zeigt ihr Formular. Die Karte „Status-Übersicht“ mit vier Kacheln entfällt; ihr Inhalt steht in
   der Leiste und in der Gruppe „Stand“.
5. **Laden und Fehler:** `Skelett`, gescheitertes Laden als `Hinweis`. Nach jeder Handlung ist die
   Seite gesperrt, bis der neue Stand da ist (Muster des Pilots, `beschaeftigt`/`handlungenFrei`).
   Rückmeldungen per `toast`; Fehler, die etwas zu korrigieren haben, im Dialog.

**Dieselbe Handlung, ein Ort.** Heute gibt es den Vorgesetzten-Link an drei Stellen mit drei
Beschriftungen, „Abteilungen informieren“ an zwei Stellen, „Dokumente versenden“ an zwei, „Unterlagen
nachfordern“ an drei und „Zu den Dokumenten“ doppelt. Nachher gilt: entweder Knopf in „Jetzt dran“
oder Menüpunkt oder Knopf in genau einer Gruppe. Die Karten der Reiter behalten ihre eigenen Knöpfe.

**Dialoge:**

| Handlung | Heute | Nachher |
|---|---|---|
| Modalitäten-Link senden | Feld + „Generieren“ in der Karte, ohne Rückfrage | Dialog mit `Textfeld` (Adresse), Knopf „Link senden“ |
| Neuen Modalitäten-Link senden | ohne Rückfrage, obwohl der alte Link ungültig wird | Rückfrage, die genau das sagt; Adresse änderbar |
| Als geprüft markieren | ohne Rückfrage | `BestaetigungsDialog` („Angaben geprüft?“, nennt offene Nachweise als Text, sperrt nicht) |
| Abschließen | `AbschlussDialog` (DialogRahmen) | bleibt, ausgelöst aus „Jetzt dran“ |
| Vorgang als abgesagt markieren (F3) | gibt es nicht | `BestaetigungsDialog`, kritisch: nennt Folgen (Links der Person und der Führungskraft tot, Löschfrist beginnt, Absage an Stellen danach per Knopf) |
| Notiz speichern | Fehler verschluckt | Fehler als Toast |

### 3.4 Katalog: Fachstatus → Ton

Dieselbe Regel wie beim Vertragsende: `wait` = wartet auf jemand anderen, `info` = HR ist dran,
`ok` = erledigt, `neutral` = beendet ohne Ergebnis. Wer dran ist, kommt aus der Lage, nicht aus
dem Status allein (wie `vertragsendePille`).

| Lage | Text der Pille | Ton |
|---|---|---|
| Kein Modalitäten-Link oder Link abgelaufen | Modalitäten-Link offen | info |
| Fragebogen-Link abgelaufen | Fragebogen-Link abgelaufen | info |
| beide Spuren offen | Wartet auf Person und Führungskraft | wait |
| nur Fragebogen offen | Wartet auf Fragebogen | wait |
| nur Modalitäten offen | Wartet auf Führungskraft | wait |
| `bereitZurPruefung` | Bereit zur Prüfung | info |
| `REVIEWED`, Checkliste offen | Geprüft · Checkliste offen | info |
| `REVIEWED`, Checkliste erledigt | Bereit zum Abschluss | info |
| `COMPLETED` | Abgeschlossen | ok |
| `EXPIRED` | Abgesagt | neutral |

`EXPIRED` heißt heute „Abgelaufen“. Gemeint ist laut Ausstattung E-A20 die Absage (der Vorgang
findet nicht statt). Die Liste behält bis U3 ihre Texte (F6).

### 3.5 Sprache

Wie im Pilot:
- ohne Anrede bzw. „du“;
- „Führungskraft“ statt „Vorgesetzter“;
- `formatDatumDE`;
- keine Großschreibung als Betonung, keine Emojis.

Die Fehler mit ASCII statt Umlaut in sichtbaren Texten werden mitbehoben („Modalitaeten-Link“,
„Sachbezuege“, „Roemisch-Katholisch“, „Zurück zum Dashboard“).

### 3.6 Dateien

| Was | Ort |
|---|---|
| Seite (dünn) | `src/app/(portal)/vorgaenge/onboarding/[id]/page.tsx` (gibt es) |
| Ansicht, je Reiter eine Datei | daneben: `detail.tsx`, `reiter-uebersicht.tsx`, `reiter-fragebogen.tsx`, `reiter-modalitaeten.tsx`, `reiter-dokumente.tsx`, `reiter-checkliste.tsx`, `dialoge.tsx`, `typen.ts`, `aufrufe.ts` |
| Reine Regeln | `src/lib/prozess/onboarding.ts`, `onboarding-hinweise.ts`; `uebersicht-schritte.ts` liefert weiter `spurenChips`/`onboardingKurzschritte`, bis kein Aufrufer mehr da ist |
| Was andere Dateien aus `detail-content.tsx` importieren (`OffeneNachweiseKasten`, `NachweisFristenWarnung`, `AblaufAbzeichen`, `KostenstellenAufteilung`, `fristAenderungUebernehmen`, `verlaengerungVorauswahl`, `reiterAusSuche`) | zieht in eigene Dateien, bevor `detail-content.tsx` gelöscht wird (Aufrufer per `grep` prüfen) |
| Alte Ansicht `dashboard/[id]/detail-content.tsx` | entfällt nach F1 sofort oder mit dem Ende des Schalters |

**Tag 0 ist eine reine Teilung** der heutigen Datei in Reiter-Dateien, ohne sichtbare Änderung,
mit einem Bildvergleich vorher/nachher (`scripts/ux-abnahme.js vergleich`). Erst danach wird
umgebaut. So bleibt jeder Schritt prüfbar (F5).

### 3.7 Umstieg

Siehe F1. Beim Vertragsende lief die neue Ansicht zwei Wochen neben der alten. Das Personalbüro
hat sie früher angenommen.

## 4. Betroffene Dateien

| Datei | Änderung |
|---|---|
| `src/lib/prozess/prozess-stand.ts` | additiv (3.1) |
| `src/lib/prozess/onboarding.ts`, `onboarding-hinweise.ts` | neu, rein |
| `src/components/ui/prozessleiste.tsx` | Zustand „parallel“, Fortschritt, ggf. Kompaktzeile (F4); Musterseite und Kontrast nachziehen |
| `src/app/(portal)/vorgaenge/onboarding/[id]/*` | neu (3.6) |
| `src/app/(portal)/dashboard/[id]/*` | geteilt, dann entfernt |
| `src/components/process-workflow-stepper.tsx` | entfällt, wenn das Offboarding ihn nicht mehr braucht (heute nutzt es ihn ebenfalls → bleibt bis U4 Offboarding) |
| `scripts/vertragsende-testdaten.js` → Gegenstück `scripts/onboarding-testdaten.js` | Testvorgänge je Lage (nur `@beispiel.invalid`, nur lokal) |
| `scripts/ux-abnahme.js` | Modus `onboarding`: Lagen in drei Breiten, Höhenmessung |
| `CLAUDE.md`, `projekt-ux-umbau.md`, Handbuch `docs/handbuch/onboarding-neu.html` | Regeln, Protokoll, alt → neu |

**Mail-Vorlagen:** keine betroffen. `portalLink` zeigt weiter auf `/vorgaenge/onboarding/<id>`
(mit `?tab=`). **Word-Vorlagen, Webhooks, Schema:** keine Änderung.

## 5. Tests

- **`prozess-onboarding.test.ts`:** jede Lage aus 3.2 als Fall, dazu:
  - parallel nur bei zwei offenen Spuren;
  - Altfall „Zeitstempel gesetzt, `isComplete` fehlt“;
  - Abschluss nur bei REVIEWED;
  - leere Checkliste;
  - EXPIRED aus jeder Lage;
  - **Gegenprobe:** jede angebotene Handlung wird von der Route angenommen.
- **Katalog:** jede Lage hat Pille und Ton; Ton `wait` genau dann, wenn jemand anderes als HR dran ist.
- **Prozessleiste:** parallele Klammer und Satz nur bei zwei aktiven Schritten (Test aus
  `process-workflow-stepper.test.tsx` übertragen); `parallelZu` gegenseitig; Kompaktzeile (F4) mit axe.
- **Seitentest** (jsdom, axe):
  - je Lage die richtige Handlung;
  - ohne Bearbeitungsrecht keine Knöpfe, kein Reiter E-Mails;
  - jeder Dialog sendet denselben Aufruf wie die heutige Seite (Methode, Adresse, Körper);
  - `?tab=` mit alten und neuen Namen;
  - genau eine `h1`.
- **Bestehende Tests** der Spuren, Abteilungen, Ausstattung, Unterlagen, Dokumente bleiben grün –
  sie belegen, dass keine Fachlogik berührt wurde. Komponententests, die heute auf
  `detail-content.tsx` zielen, werden auf die neuen Dateien umgezogen, nicht gelöscht.
- **Sperrklinke:** neue Dateien Stand 0; der Stand von `detail-content.tsx` (heute rund 61
  Palettenfarben, 10 Inline-SVG) fällt mit der Datei.

## 6. Reihenfolge

| Tag | Arbeit | Ergebnis |
|---|---|---|
| vorab | Vorab-Fix Notizen und Rollen für Prüfen/Abschließen (2, Punkt 9), eigener PR mit Tests | Sicherheitslücke zu |
| 0 | Teilung `detail-content.tsx` in Reiter-Dateien, ohne sichtbare Änderung; Bildvergleich | Grundlage, eigener PR (F5) |
| 1 | `ProzessStand` erweitern, Adapter Onboarding, Katalog, Gegenprobe gegen die Routen | Regeln stehen |
| 2 | Prozessleiste: parallel, Fortschritt, Kompaktzeile (F4); Musterseite, Kontrast | Leiste auf `/ui-muster` |
| 2b | Neuer Fragebogen-Link (F11, Abschnitt 11), eigener PR | Route, Mail, Handlung im Adapter |
| 3 | Seite: Kopf, Leiste, Hinweise, Reiter Übersicht und Modalitäten; vorgezogen: Dialoge, `?tab=` (Logbuch, Abschnitt 5) | neue Ansicht zeigt einen Vorgang und ersetzt die alte |
| 4 | Reiter Fragebogen und Checkliste (Aufgabenliste), Einbindung der bestehenden Karten | alle Reiter |
| 5 | Handlungen und Dialoge, `?tab=`, Sperre nach Handlungen | kann alles, was die alte kann |
| 6 | Testdaten je Lage, Seitentest, Abnahme in drei Breiten, Rollen, Tastatur | Befunde |
| 7–9 | Abteilungskarte und Ausstattungskarte neu gezeichnet (Punkt 8), für beide Module; deren Komponententests nachgezogen; Offboarding mit abgenommen | einheitliche Checkliste |
| 10 | Durchsicht (Code-Review), Befunde beheben, Handbuch, CLAUDE.md, Logbuch; Probe durch den Auftraggeber (F1) | deploybar |

Elf Tage plus der Vorab-Fix (etwa ein halber Tag). Der Plan nennt für U2 + U4 der übrigen Module
zusammen 10–13; durch F10 kommen die zwei geteilten Karten dazu. Je Tag ein Commit auf einem Zweig `ux-onboarding`,
in `main` per Pull Request.

## 7. Abnahme

1. `npm run pruefen` und `npm run build` grün.
2. Nach Tag 0: bildgleich mit dem Stand davor.
3. Jede Lage aus 3.2 in 1440, 1366×768 und 390 px. Bei 1366×768 wird die Höhe von Kopf, Leiste
   und Reiterleiste gemessen; Ziel des Plans: höchstens ein Drittel (beim Vertragsende ~62 %,
   angenommen).
4. Ein Vorgang ganz durch (Dev-Datenbank): anlegen → Modalitäten-Link → Fragebogen und Modalitäten
   über die Links (zuerst Modalitäten, dann Fragebogen, und umgekehrt) → prüfen → Abteilungen
   informieren → Aufgaben über den Link abhaken → abschließen. Dazu ein zweiter Vorgang bis zur
   Absage. Gleiche Einträge im Audit-Protokoll wie über die alte Seite.
5. Rollen: HR-Leitung, Sachbearbeitung (kein Prüfen/Abschließen, F2), Einrichtungsleitung, Führungskraft, fremder Mandant.
7. Offboarding: Abteilungs- und Ausstattungsteile eines Austritts (Informieren, Erinnern, Link erneuern, Rückgaben) in drei Breiten, bestehende Offboarding-Tests grün.
8. Probe durch den Auftraggeber an der Testumgebung (F1), danach Deploy.
6. Tastatur: Kopf → Menü → Leiste → Reiter → Dialog → zurück zum Auslöser.

## 8. Deploy

Kein Schema-Delta, keine Umgebungsvariable. Eine Vorlage ist zurückzusetzen: `onboarding-created`
(„Text auf Standard zurücksetzen“, Abschnitt 11 — sonst fehlt beim neuen Fragebogen-Link der Satz, dass
der bisherige nicht mehr gilt). Vorher lesend prüfen, ob ein Webhook auf `onboarding-created` aktiv ist —
jeder neue Fragebogen-Link löst ihn ein zweites Mal aus, als wäre der Vorgang neu angelegt (Code-Review
07.12.2026): `SELECT event, url, "isActive" FROM webhook_configs WHERE "isActive" AND event = 'onboarding-created';`.
Gibt es einen Treffer, vor dem Deploy mit dem Auftraggeber klären (eigenes Ereignis oder Webhook anpassen). Der Vorab-Fix kann mit dem
nächsten Deploy oder mit Tag 0 hinausgehen. Ablaufplan nach dem
Muster von `deploy-ux-u5-2026-12.md` (Rückfall auf das Image davor, ohne Datenverlust). Vorher das
Personalbüro mit dem Handbuch informieren; Rückmeldungen wie im Pilot.

## 9. Befunde beim Lesen des Moduls

Belegt am 04.12.2026 (`detail-content.tsx`, Routen):

1. **„Als geprüft markieren“ und „Vorgang abschließen“ sieht nur `SUPER_ADMIN`/`HR_LEITUNG`**
   (`isAdmin`, Z. 747), die Route erlaubt beides allen `HR_EDIT_ROLES`. Die Sachbearbeitung kann
   also, sieht aber keinen Knopf und keinen Grund (F2).
2. **Absagen (`EXPIRED`) gibt es in der Oberfläche nicht.** Die Route kann es, und daran hängen
   der Absage-Block der Abteilungen, die Löschfrist der Ausgaben und der Freitexte. Ein
   Wiedereröffnen gibt es nicht (F3).
3. **Notizen-Route ohne Rollen- und Mandantenprüfung** (`api/onboarding/[id]/notes`, nur
   `getSession`). Steht schon in CLAUDE.md als offen. In der Oberfläche sieht jede Rolle das
   Feld, Fehler werden verschluckt (F9).
4. **Der Stepper bietet weder „Prüfen“ noch „Abschließen“ an**, obwohl die Schritte so heißen; die
   Knöpfe stehen nur im Kopf.
5. **Abschluss-Schritt:** aktiv, sobald die Checkliste erledigt ist, auch vor der Prüfung; bei
   leerer Checkliste nie (3.2 behebt das in der Anzeige).
6. **Vorgesetzten-Link an drei Orten** mit drei Beschriftungen; ein neuer Link macht den alten
   ungültig und verschickt eine Mail, ohne Rückfrage.
7. **Zwei Dialogarten:** `DialogRahmen` (Abschluss, Arbeitsort, Nachforderung, Ausstattung,
   Protokoll, Absage) und eigene Überlagerungen (Paketversand, Individuelle E-Mail, Abteilungen
   informieren, Link erneuern, Daten bearbeiten). Die Mailaktionen der Abteilungen (Erinnern,
   Erneut senden, Nachtrag) laufen ohne Rückfrage, sie bleiben in diesem Paket so (geteilte Karte).
8. **Texte:** ASCII statt Umlaut an vier sichtbaren Stellen; „Zurück zum Dashboard“ führt zur
   Vorgangsliste; Kopfkommentar nennt 4 statt 6 Reiter.
9. **Doppelte Rechnungen:** `checklistFortschritt` aus zwei Quellen (Zustand und Daten), die nach
   einem lokalen Haken kurz auseinanderlaufen; Bearbeitungsrecht mehrfach neu gerechnet statt
   `darfBearbeiten`.

## 10. Fragen vor dem Bau

**Entschieden am 04.12.2026 (Auftraggeber, im Gespräch):**

| # | Entscheidung |
|---|---|
| F1 | Direkt umstellen mit Handbuch, kein Vorschau-Schalter. Vorher probiert der **Auftraggeber selbst** die Seite an der Testumgebung aus. |
| F2 | **Nur Leitung und Admin** prüfen und schließen ab (Vier-Augen). Die Route wird auf dieselbe Regel festgezogen (Vorab-Fix). |
| F3 | Ja: „Vorgang als abgesagt markieren …“ für `HR_EDIT_ROLES`, mit Rückfrage. |
| F4 | Ja: klebende Leiste mit Kompaktzeile. |
| F5 | Ja: Tag 0 als eigener PR. |
| F6 | Ja: Pillentexte nach Lage, „Abgesagt“ statt „Abgelaufen“. |
| F7 | Ja: „Modalitäten“ und „Fragebogen“. |
| F8 | Nur den Dialog-Rahmen tauschen. |
| F9 | Vorab als eigener Fix. |
| F10 | **Abweichend von der Empfehlung:** Ausstattungs- und Abteilungskarte werden gleich mit neu gezeichnet, für Onboarding und Offboarding (2, Punkt 8). |

**Seit Tag 1 (07.12.2026):**

| # | Frage | Stand |
|---|---|---|
| F11 | **Fragebogen-Link erneuern?** Nach `MAGIC_LINK_EXPIRY_HOURS` (Standard 30 Tage) ist der Link der Person tot, der Erinnerungslauf schreibt nicht mehr, und keine Route erzeugt einen neuen (anders als beim Modalitäten-Link). Die neue Ansicht sagt es offen („Fragebogen-Link ist abgelaufen“, HR dran); die alte Seite zeigte den Fall gar nicht. | **Entschieden am 07.12.2026: HR darf einen neuen Link senden.** Das ist Fachlogik (Route, Mail) und wird ein **eigener kleiner Schritt vor Tag 5** (eigener PR, Abschnitt 11), damit Tag 5 den Knopf in „Jetzt dran“ nur noch einhängt. Gebaut in Schritt 2b (Abschnitt 11). |

Die Tabelle darunter ist der Stand vor der Entscheidung vom 04.12.2026.

| # | Frage | Empfehlung |
|---|---|---|
| F1 | **Umstieg:** wieder ein Vorschau-Schalter für zwei Wochen (alte und neue Ansicht nebeneinander), oder gleich umstellen mit Handbuch, wie zuletzt beim Vertragsende entschieden? | **Gleich umstellen**, aber vorher ein Prototyp-Termin mit dem Personalbüro an der Docker-Testumgebung. Ein Schalter hieße, 4.198 Zeilen alte Seite zwei Wochen parallel zu pflegen; der Rückweg ist das alte Image ohne Datenverlust. |
| F2 | **„Als geprüft markieren“ und „Abschließen“ auch für die Sachbearbeitung** (die Route erlaubt es, Befund 1)? Oder bleibt beides bewusst bei Leitung und Admin (Vier-Augen)? | Fachliche Entscheidung. Bleibt es bei Leitung/Admin: Die Sachbearbeitung sieht in „Jetzt dran“ den Satz mit „wartet auf die Personalleitung“, ohne Knopf. Dann sollte auch die Route das verlangen (eigener kleiner Fix). |
| F3 | **„Vorgang als abgesagt markieren …“** als kritischer Menüpunkt (Befund 2)? Die Route kann es; es wäre eine Handlung, die es in der Oberfläche bisher nicht gibt. Wiedereröffnen bleibt ausgeschlossen. | Ja, nur `HR_EDIT_ROLES`, mit Rückfrage, die die Folgen nennt. Sonst bleiben abgesagte Einstellungen offen stehen. |
| F4 | **Klebende Leiste mit Kompaktzeile beim Rollen** (im Pilot vertagt, F6 dort)? | Ja, hier lohnt sie sich (lange Reiter Checkliste und Fragebogen). Ein halber Tag. |
| F5 | **Tag 0 als reine Teilung** der Datei, eigener PR, ohne sichtbare Änderung? | Ja. Kleiner Diff je Schritt, Fehler beim Umbau sind dann von Fehlern der Teilung zu trennen. |
| F6 | **Pillentexte nach Lage** (3.4: „Wartet auf Führungskraft“ statt „Vorgesetzter offen“, „Abgesagt“ statt „Abgelaufen“). Die Liste zeigt bis U3 weiter die alten Texte. | Ja, wie beim Vertragsende. |
| F7 | **Reiter „Vorgesetzter“ → „Modalitäten“**, „Fragebogen-Daten“ → „Fragebogen“? Alte `?tab=`-Namen bleiben gültig. | Ja. |
| F8 | **„Daten bearbeiten“** (eigenes Modal, 307 Zeilen) jetzt in den `Dialog`-Rahmen ziehen oder im alten Aussehen lassen? | Nur den Rahmen tauschen (Fokus, Escape, Sperre wie überall), das Formular bleibt. |
| F9 | **Notizen-Route absichern** (Rollenliste und `canAccessProcess`): vorab als eigener kleiner Fix, getrennt vom Umbau? | Ja, vorab. Es ist eine Sicherheitslücke (der n8n-Schlüssel liest die Notizen jeder Einstellung), kein Oberflächenthema. |
| F10 | **Ausstattungs- und Abteilungskarte** im alten Aussehen in der neuen Seite lassen (sichtbar uneinheitlich, wie die Dokumente-Karten im Pilot)? | Ja. Sie werden mit dem Offboarding geteilt und bekommen ihren eigenen Schnitt. |

## 11. Neuer Fragebogen-Link (F11, Schritt 2b)

Entschieden am 07.12.2026: eigener Satz in der Einladung, immer an die hinterlegte Adresse, angeboten bei
abgelaufenem Link in „Jetzt dran“ und bei gültigem im Menü. Gebaut auf dem Zweig
`ux-onboarding-fragebogen-link`:

- **Route** `POST /api/onboarding/[id]/fragebogen-link` (kein Body): nur `HR_EDIT_ROLES` (403),
  `canAccessProcess` (unbekannt und fremd = dieselbe 404), nur solange `darfMitarbeiterSchreiben` gilt
  (Fragebogen offen, auch nicht im Altfall `isComplete`, kein HR-Status — sonst 409
  `MELDUNG_FRAGEBOGEN_LINK_GESPERRT`).
- **Neuer Token** (`generateToken`, `getTokenExpiryDate`), der alte ist tot: bedingtes `updateMany` auf
  den gelesenen Token und die offene Spur (trifft es nichts: 409 `MELDUNG_GERADE_GEAENDERT`, keine Mail).
  Gespeicherte Angaben hängen am Vorgang und bleiben. Status unberührt. AuditLog `FRAGEBOGEN_LINK_NEU`
  im selben Commit (`warAbgelaufen`, `gueltigBis` — kein Token, keine Adresse).
- **Erinnerung:** abweichend vom Vorschlag `lastEmployeeReminderAt` = jetzt statt `null` — aber erst nach
  dem Versand und nur bei SENT/SKIPPED (dieselbe Regel wie der Lauf, `merkerSetzen`), bedingt auf den
  neuen Token. Der Anker des Laufs (`invitedAt`) ist bei einem abgelaufenen Link längst alt; mit `null` käme
  die erste Erinnerung schon am nächsten Morgen. So zählt die zugestellte Einladung als Kontakt. Scheitert
  die Mail, stellt der Lauf den neuen Link nur zu, wenn der Vorgang ohnehin fällig ist (eingeladen vor mehr
  als 7 Tagen, letzte Erinnerung älter als 7 Tage) — HR gibt ihn dann selbst weiter. Der Lauf setzt seinen
  Merker seit dem Code-Review bedingt auf den gelesenen Token.
- **Mail** nach dem Commit über `triggerWebhooks("onboarding-created", einladungMailFelder(…, { neuerLink:
  true }))` an die hinterlegte Adresse; Name aus dem Fragebogen vor dem am Vorgang (wie im
  Erinnerungslauf). Merker `neuer_link` (`"ja"`/`""`, Schlüssel immer da): Kasten „Neuer Link: Ihr bisheriger
  Link zum Personalfragebogen gilt nicht mehr … Was Sie schon eingetragen haben, bleibt gespeichert.“
  Antwort 201 `{ data: { tokenExpiresAt, mailVersand } }`; ein Fehlschlag rollt nichts zurück (HR kopiert
  den Link dann aus dem Menü). **Entschieden am 07.12.2026 nach dem Code-Review:** so bleiben, kein
  Rückbau bei FAILED/SKIPPED — ein SMTP-Timeout meldet FAILED auch bei angenommener Mail, ein Rückbau machte
  dann den zugestellten Link tot. Der alte Link ist sofort tot, auch für eine Person, die gerade ausfüllt;
  die Rückfrage sagt das vorher, die Meldung nach FAILED/SKIPPED nennt „Link kopieren und selbst
  weitergeben“.
- **Adapter:** Handlung `fragebogen-link-neu-senden` (Recht `bearbeiten`). Lage „Fragebogen-Link
  abgelaufen“: „Jetzt dran“ „Fragebogen-Link ist abgelaufen – neuen senden“ mit dem Knopf; mit gültigem
  Link steht sie im Menü hinter „kopieren“. Die Gegenprobe prüft beides gegen die Route.
- **Oberfläche:** Knopf, Menüpunkt und Rückfrage („Der bisherige Link wird sofort ungültig, auch wenn die
  Person gerade ausfüllt. Gespeicherte Angaben bleiben.“) kommen mit der Seite (Tage 3 und 5). Ohne
  Bearbeitungsrecht sagt „Jetzt dran“ nur „Fragebogen-Link ist abgelaufen“ (Code-Review).
- **Deploy:** „Text auf Standard zurücksetzen“ für `onboarding-created`, sonst fehlt der Kasten (die
  gespeicherte Vorlage kennt `{{#neuer_link}}` nicht; die Einladung beim Anlegen bleibt gleich). Vorher die
  Webhook-Prüfung aus Abschnitt 8 (entschieden 07.12.2026: Vorab-Prüfung statt eigenem Ereignis).
