# U5 Öffentliche Formulare – Feinplan

Stand 02.12.2026 · gehört zu [ux-ui-plan-2026-09.html](ux-ui-plan-2026-09.html), Abschnitt 4 E
(Öffentliche Formulare) und Abschnitt 5 (Paket U5) · Branch `ux-u5` (von `main`) · Status:
**freigegeben am 02.12.2026** (F1–F4, Abschnitt 10); U5a im Bau · Stand und Protokoll:
[projekt-ux-umbau.md](projekt-ux-umbau.md)

## 1. Ziel

Die Seiten, die man über einen Link aus einer E-Mail öffnet, sehen Menschen, die das Portal nie
zuvor gesehen haben: neue Beschäftigte, Führungskräfte, Abteilungen, Lehrkräfte, Eltern in
Elternzeit, BEM-Personen. Nach U5 gilt für alle diese Seiten:

- **ein Rahmen**: CREDO-Wortmarke, Titel, für wen, Speicherstand, Fortschritt in Worten — einmal
  gebaut statt zehnmal kopiert;
- **ein Fortschrittsmuster**: Balken plus „Schritt x von y · Titel“, alle Schritte hinter
  „Alle Schritte“ (statt Pillen, die aus dem Bild laufen);
- **Fehlerseiten mit Ausweg**: „Dieser Link ist abgelaufen. Bitte wenden Sie sich an die
  Personalabteilung: <Antwortadresse>“ statt „Link nicht gueltig · Token abgelaufen“;
- **Sie-Anrede, Umlaute, keine rohen Fehlertexte** der Schnittstelle (E6);
- die neuen Bausteine (`Button`, `Gruppe`, `Hinweis`, `Textfeld`, `Dialog`, `Skelett`) statt
  eigener Knöpfe und Karten; kein `window.confirm`.

Die Fachlogik bleibt (Leitplanke des Umbaus): Gates in `auth.ts`, Spuren-Abgleich, Tokens,
Bremsen, Datenzuschnitt der Link-Seiten, Versandwege.

## 2. Bestand (Inventur vom 02.12.2026)

Es sind **17 öffentliche Token-Seiten**, nicht zwölf wie im Plan. Keine nutzt einen Baustein aus
`src/components/ui/`.

| # | Seite | Wer | Umfang heute | Speichern |
|---|---|---|---|---|
| 1 | `/fragebogen/[token]` | neue Beschäftigte | ~6.900 Zeilen in 13 Dateien | je Schritt bei „Weiter“ |
| 2 | `/modalitaeten/[token]` | Führungskraft | 1.963 Zeilen in EINER Datei | je Schritt bei „Weiter“ |
| 3 | `/exit-interview/[token]` | Ausscheidende | 1.137 | je Schritt |
| 4 | `/zeugnis-bewertung/[token]` | Führungskraft | 982 | je Note, entprellt |
| 5 | `/civil-service-application/[token]` | Lehrkraft | 902 | je Feld, entprellt |
| 6 | `/civil-service-assessment/[token]` | Schulleitung, Referenz | 2.051 | je Feld, entprellt |
| 7 | `/civil-service-acknowledgement/[token]` | Lehrkraft | 710 | einmal |
| 8 | `/verify/civil-service-assessment/[…]` | jeder (QR im PDF) | 661 | nur lesen |
| 9 | `/elternzeit-antrag/[token]` | Beschäftigte | 812 | einmal |
| 10 | `/elternzeit-antrag-endg/[token]` | Beschäftigte | 598 | Upload + einmal |
| 11 | `/elternzeit-leiter/[token]` | Einrichtungsleitung | 243 | einmal |
| 12 | `/bem/einwilligung/[token]` | BEM-Person | 286 | einmal |
| 13 | `/konto-einrichten/[token]` | neue Portal-Konten | 175 | einmal |
| 14/15 | `/onboarding-tasks`, `/offboarding-tasks` | Abteilungen | 1.052 (gemeinsam) | je Haken |
| 16 | `/unterlagen/[token]` | Person (Paket 4) | 1.383 | je Datei |
| 17 | `/vertrag-formular/[token]` | Führungskraft | 669 in EINER Datei | „Zwischenspeichern“ |

Befunde, die U5 behebt:

- Die Lade-/Fehler-/Fertig-Karte (Claim-Logo, Kreis mit Inline-SVG, h1, `CredoLinie`) steht in
  14 Seiten kopiert; Fragebogen- und Modalitäten-Kopf (Zähler, Balken, Pillen) sind fast
  zeichengleich doppelt.
- Drei eigene CREDO-Linien: BEM baut sie aus Hex-Klassen, das Vertragsformular hat eine lokale
  Kopie mit Hex im `style`, die Kontoeinrichtung hat gar keine.
- „Link nicht gültig“ in neun Seiten, „Link nicht gueltig“ in fünf, BEM sagt „Hinweis“. Nur der
  Fragebogen nennt die Personalabteilung; keine Seite nennt eine Adresse.
- Exit-Interview und Zeugnis: Wer den Link nach dem Absenden erneut öffnet, landet auf der
  Fehlerkarte (die Schnittstelle antwortet 410 „bereits abgeschlossen“), nicht auf einem Dank.
- `window.confirm` im Vertragsformular (`page.tsx:333`), die einzige Stelle der öffentlichen
  Seiten.
- Sperrklinke: zusammen rund 330 Palettenklassen, 60 Hex-Klassen, 60 Inline-SVG, 3 × `fixed
  inset-0` in diesen Dateien — Verify (`audit-view.tsx`, 74) und Upload-Seite (57) am meisten.

## 3. Umfang und Zuschnitt in Stufen

17 Seiten in einem Zug wären ein Zweig über Wochen, der mit jedem Merge von `main` neu
ausgerichtet werden muss. Deshalb **vier Stufen, jede für sich mergebar und deploybar**:

| Stufe | Inhalt | Seiten | Aufwand |
|---|---|---|---|
| **U5a Rahmen** | Bausteine `FormularRahmen`, `LinkZustand` (Laden, Fehler, Fertig), `Fortschritt`, `oeffentlicherKontakt()`; alle 17 Seiten auf Rahmen und Fehler-/Fertig-Zustände umstellen; Texte vereinheitlichen; `window.confirm` → `Dialog`. Innenleben der Formulare bleibt. | alle | 3–4 Tage |
| **U5b Fragebogen und Modalitäten** | Fortschritt „Schritt x von y“, „Alle Schritte“, Zusammenfassung als Gruppen mit „Ändern“, feldweises Speichern mit Uhrzeit, Fußleiste mit Sperrgrund; Modalitäten in Schritt-Dateien teilen; Statusseite nach der Abgabe (Abschnitt 3.5) | 1, 2 | 5–7 Tage |
| **U5c Abteilungslinks und Unterlagen** | `aufgaben-seite.tsx` und `upload-seite.tsx` innen auf `Gruppe`/`Zeile`, `Statuspille`, `Hinweis`, `Button`; Palettenklassen raus | 14, 15, 16 | 2–3 Tage |
| **U5d übrige Formulare** | Fortschrittsmuster und Bausteine im Innenleben; Exit-Interview/Zeugnis zeigen nach dem Absenden den Dank statt der Fehlerkarte | 3–13, 17 | 3–4 Tage |

Zusammen **13–18 Tage** (Plan: 6–8 für zwölf Seiten ohne Statusseite und ohne Zuschnitt).
Empfehlung: U5a zuerst — kleinstes Risiko, sofort sichtbar für alle Außenstehenden, und jede
weitere Stufe baut darauf auf.

### Bewusst nicht in U5

- Neue Inhalte, Felder oder Schritte in einem Formular; Änderungen an Schnittstellen außer dem,
  was Abschnitt 3.4 und 3.5 nennen.
- Der Kopf hinter der Anmeldung (U1) und die Detailseiten (U4).
- E-Mail-Texte (U9) — auch wenn der Fehlertext auf die Mail verweist.
- `src/app/page.tsx` (Startseite ohne Anmeldung) und `not-found.tsx`: nur, wenn in U5a Zeit
  bleibt; sie haben kein Token.

## 4. Was gebaut wird (U5a im Einzelnen, U5b–d in Grundzügen)

### 4.1 Bausteine in `src/components/oeffentlich/`

Neuer Ordner, weil diese Bausteine Fachbegriffe kennen (Personalabteilung, Link) — `ui/` bleibt
fachfrei. Farben nur aus Tokens, Tabellen exportiert und im Kontrasttest (Regel des Umbaus).

- **`FormularRahmen`**: Seitenhintergrund `surface`, Kopf mit CREDO-Logo (`credo_logo.svg`,
  ein Format), Titel des Formulars (`h1` der Seite), Zeile „für <Name> · <Einrichtung>“
  (optional), rechts der Speicherstand (`speicherstand`: `leer` · `speichert` · `gespeichert`
  mit Uhrzeit aus `formatZeitpunktDE` · `fehler`, als `role="status"`), darunter die CREDO-Linie
  (die eine `credo-linie.tsx`, deren fünf Hex-Werte auf Tokens umziehen); Fuß mit
  Verantwortlichem und Datenschutz-Verweis, soweit die Seite ihn heute hat. Breite einheitlich
  (`max-w-3xl`), am Handy ohne seitliche Ränder. Kein `sticky` außer der Fußleiste der Formulare
  (U5b).
- **`LinkZustand`**: die drei Ganzseiten-Zustände im Rahmen — `laedt` (`Skelett`, kein
  Drehkreis), `fehler` (Titel und Satz aus einem Katalog, Antwortadresse, Knopf „Erneut versuchen“
  nur bei Netzfehler), `fertig` (Haken, Titel, ein Satz, optional Zeitpunkt und Bestätigungs-ID).
  Ersetzt die 14 kopierten Karten.
- **`Fortschritt`**: Balken plus „Schritt x von y · Titel“ in Worten; optional ein
  Klappbereich „Alle Schritte“ mit Liste (erledigt/aktuell/kommt). Für Zähler-Formulare
  (Zeugnis „bewertet“, Antrag „Voraussetzungen“) dieselbe Komponente mit `art="anzahl"`.

### 4.2 Fehlertexte: ein Katalog

`src/lib/oeffentliche-links.ts` (rein, client-sicher): Gründe `UNBEKANNT`, `ABGELAUFEN`,
`ERSETZT`, `ZURUECKGEZOGEN`, `VORGANG_BEENDET`, `BEREITS_ABGEGEBEN`, `NETZ` → Titel und Satz.
Beispiel `ABGELAUFEN`: „Dieser Link ist abgelaufen“ / „Bitte wenden Sie sich an die
Personalabteilung, wenn Sie noch etwas einreichen möchten.“ Die Seiten bilden die heutigen
Schnittstellen-Antworten (Statuscode, Text) auf einen Grund ab — die Schnittstellen bleiben
unverändert. Paket 4 (`unterlagen.ts`) hat seine fünf Titel schon; sie gehen in den Katalog
über, ohne den Wortlaut zu ändern.

### 4.3 Antwortadresse auf der Fehlerseite

`oeffentlicherKontakt()` liest `SmtpConfig.replyToEmail` (wie `hrPostfach` in
`abteilungsaufgaben-uebergaenge.ts`). Weil die Einstiegsseiten heute Client-Komponenten sind,
bekommt jede öffentliche Route ein dünnes Server-`layout.tsx`, das die Adresse an den Rahmen
gibt — keine neue Schnittstelle, kein Token nötig. Ohne gepflegte Adresse steht nur „… an die
Personalabteilung“. Frage F2.

### 4.4 Kleine Korrekturen, die U5a mitnimmt

- Vertragsformular: `window.confirm` → `BestaetigungsDialog` mit „Verbindlich absenden“.
- BEM-Einwilligung und Vertragsformular: eigene Linien und Hex-Farben → Rahmen.
- Kontoeinrichtung: bekommt Logo und Linie.
- Exit-Interview, Zeugnis-Bewertung: „bereits abgeschlossen“ (410) wird `fertig` statt `fehler`.

### 4.5 Statusseite unter dem Fragebogen-Link (U5b)

Nach der Abgabe zeigt der Link statt „Fragebogen bereits eingereicht“ eine Statusseite, die nur
sagt, was das Portal sicher weiß (Plan, Abschnitt E): eingegangen am …, Bestätigung; Stationen
„Prüfung durch die Personalabteilung“ (läuft / erledigt), „Unterlagen“ (Datum, sobald ein
Dokumentenpaket versendet ist), „Erster Arbeitstag“ (erst nach HR-Prüfung); offene Nachweise mit
Knopf „Nachreichen“ (führt zur bestehenden Nachforderung, sofern eine läuft). Keine
Dauer-Zusage. Dafür liefert `GET /api/fragebogen/[token]` nach der Abgabe zusätzlich einen
schmalen Block `stand` (nur Zeitstempel und Ja/Nein, keine Personaldaten darüber hinaus). Ein
Ablauftext je Mandant („üblich sind …“) ist im Plan vorgesehen, kommt aber erst, wenn das
Personalbüro ihn schreibt — bis dahin bleibt die Stelle leer. Frage F3.

**Gebaut (U5b, 03.12.2026, Abweichung vom Plan):** Regeln rein in `src/lib/fragebogen-stand.ts`
(`fragebogenEingereicht` für Route und Seite, `fragebogenStandBauen`, `fragebogenStationen`),
Seite `src/app/fragebogen/[token]/status-seite.tsx`. Kein Knopf „Nachreichen“: Der Link einer
Nachforderung liegt nur als Hash in der Datenbank (Paket 4, Regel 2) — die Seite nennt bei einer
Nachforderung, die auf die Person wartet (Position angefordert oder zurückgewiesen — nicht, während HR
Übermitteltes prüft), die Frist und verweist auf die E-Mail; nach Ablauf der Frist ohne „bis zum …“.
Die Zeile „Unterlagen“ erscheint nur mit einem Dokumentenpaket an die Adresse des Vorgangs
(`DokumentenVersand`, `empfaengerAbweichend: false`, letzter Versand — nicht das Auslauffeld
`starterPacketSentAt`), der erste Arbeitstag nur nach der Prüfung und nur aus eingereichten
Modalitäten. `stand` wird nur nach der Abgabe gelesen; scheitert das Lesen, ist er `null`, und die
Seite zeigt die schlichte Fertig-Karte. COMPLETED erreicht die Seite nicht: Der Link eines
abgeschlossenen Vorgangs antwortet wie bisher 410.
Nach der Abgabe liefert der GET außerdem keine Angaben der Person mehr (`personalData: null`, weder
gelesen noch entschlüsselt) — vorher gingen bis zum Ablauf des Links alle Angaben samt IBAN,
SV-Nummer und Steuer-ID hinaus, obwohl die Seite sie nicht zeigte.

### 4.6 Feldweises Speichern (U5b)

Fragebogen und Modalitäten speichern entprellt (1 s) nach jeder Änderung über den bestehenden
PUT, nach dem Muster der Verbeamtung (`flushSave`/`scheduleSave`, Merker in einer Ref), dazu
sofort vor jedem Schrittwechsel und vor dem Absenden. Anders als dort wird beim Verlassen der
Seite (`pagehide`) ein offener Stand noch gesendet. Die Rückfrage „Eingaben gehen verloren“
entfällt. Die Schritte arbeiten mit React Hook Form; angeschlossen wird über `watch` im Formular.
Gates und Spuren-Abgleich bleiben, die Bremsen der PUT-Routen werden vorher geprüft (ein Feld
= ein PUT je Sekunde). Frage F4.

**Gebaut (U5b, Abweichung vom Plan):** Feldweise speichern nur die Schritte, deren Eingaben ganz
in React Hook Form liegen — Persönliche Angaben, Adresse, Bank, Steuer, Ausbildung
(`ENTWURF_SCHRITTE` in `src/app/fragebogen/[token]/entwurf.ts`, Wächter
`fragebogen-entwurf.test.ts`: kein `useState` in diesen Dateien). Dort springt die Leiste ohne
Rückfrage, die Eingabe gilt sofort lokal und geht ohne `currentStep` hinaus. Die übrigen Schritte
behalten „Weiter“ und die Rückfrage: Sozialversicherung (Kinderzeilen in eigenem Zustand),
Beschäftigung (die gesendeten Kategorien LÖSCHEN beim Server Zeilen — ein halber Stand dürfte nie
hinaus), Masern, Rente (`rvEntscheidungAm` und `rvMerkblattGelesenAm` setzt der Server beim
Speichern als Nachweis) und die Zusammenfassung. Pause 1,5 s statt 1 s: Die PUT-Route teilt sich
die Bremse `tokenRateLimiter` (20 je Minute und IP); ein 429, ein Netzfehler oder ein 5xx
behält den Stand und versucht es nach 10 s erneut, der Kopf zeigt bis dahin „Nicht gespeichert“.
Ein 400 (etwa ein geleerter Pflichtname, eine halbe IBAN) lässt die bemängelten Felder weg und
schickt den Rest; geprüft werden sie bei „Weiter“. „Weiter“ verwirft Gesammeltes und wartet eine
laufende Sendung ab, damit nie ein älterer Stand nach einem neueren ankommt. Modalitäten folgen.

## 5. Betroffene Dateien (U5a)

- neu: `src/components/oeffentlich/formular-rahmen.tsx`, `link-zustand.tsx`, `fortschritt.tsx`;
  `src/lib/oeffentliche-links.ts`; `src/lib/oeffentlicher-kontakt.ts`; je Route ein
  `layout.tsx` (16, `unterlagen` hat schon eins).
- geändert: die 17 Einstiegsseiten (`page.tsx`) bzw. Formulare dort, wo Kopf und Zustände
  stehen; `src/components/credo-linie.tsx` (Tokens); `aufgaben-seite.tsx` und
  `upload-seite.tsx` nur Kopf und Zustände (Innenleben in U5c).
- Sperrklinken-Stand: sinkt; Stand nachziehen, nie anheben.

## 6. Tests

- Je Baustein Regeln und axe (`axeVerstoesse`), Kontrast der Farbtabellen, Aufnahme in die
  Musterseite `/ui-muster` (Vollständigkeitstest).
- `oeffentliche-links.test.ts`: jeder Grund hat Titel und Satz, keine ASCII-Umschreibungen
  („ue“), Sie-Form.
- Je Seite ein Test der Abbildung Schnittstellen-Antwort → Grund (bestehende Seitentests
  erweitern, wo es welche gibt).
- Wächter: keine öffentliche Seite mehr mit eigener Fehlerkarte (Suche nach „Link nicht
  gültig“ außerhalb des Katalogs), kein `credo_logo_claim.svg` mehr außerhalb des Rahmens.
- Browserprobe `scripts/ux-abnahme-u5.js`: je Seite gültiger, abgelaufener und unbekannter Link
  in drei Breiten (Bilder nach `docs/module/ux-ui/screenshots/u5/`), Tastatur; braucht
  Testdaten je Formular (vorhandene Testskripte prüfen, sonst nach dem Muster
  `vertragsende-testdaten.js`).

## 7. Reihenfolge U5a

1. Katalog und Kontakt (rein, Tests).
2. Rahmen, Zustand, Fortschritt auf der Musterseite.
3. Fragebogen und Modalitäten (meistgenutzt) umstellen, Browserprobe.
4. Die übrigen 15 Seiten, je Seite ein Commit.
5. Durchsicht, Sperrklinke, `npm run pruefen`, `npm run build`, Bilder vorher/nachher.

## 8. Abnahme

- Jede der 17 Seiten mit gültigem, abgelaufenem und unbekanntem Link in 375, 768 und 1440 px:
  gleicher Kopf, gleiche Fehlerseite mit Adresse, kein Emoji, keine ASCII-Umlaute.
- Formular ausfüllen und absenden auf Fragebogen, Modalitäten, Abteilungslink, Unterlagen,
  Vertragsformular — Audit-Protokoll gleich wie vorher (die Fachlogik ist unberührt).
- Tastatur und Screenreader-Ansagen (Speicherstand, Fehler).

## 9. Deploy

Je Stufe ein Pull Request nach `main` und ein eigener Deploy nach den festen Ankern
(`CLAUDE.md`, „Feste Anker für Deploy und Rückfall“). U5a ändert kein Schema; ein Rückfall auf den
Stand davor ist deshalb ohne Schemaabgleich möglich. Nicht am selben Tag wie Etappe 2 von S0.
Bekannt machen: Die Seiten gehen an Außenstehende — dem Personalbüro vorher Bilder zeigen, damit
es Rückfragen einordnen kann.

## 10. Fragen vor dem Bau – entschieden am 02.12.2026

| # | Frage | Entscheidung |
|---|---|---|
| F1 | Zuschnitt in vier Stufen, U5a zuerst? | **ja** |
| F2 | Antwortadresse (`replyToEmail`) auf öffentlichen Fehlerseiten zeigen? Sie ist dann für jeden mit irgendeinem Link-Format lesbar (es ist das HR-Postfach, kein persönliches). | **ja** |
| F3 | Statusseite unter dem Fragebogen-Link in U5b, ohne Ablauftext bis das Personalbüro einen liefert? | **ja** |
| F4 | Feldweises Speichern in Fragebogen und Modalitäten (U5b)? | **ja** |

## 11. Fortschritt

| Datum | Stand |
|---|---|
| 02.12.2026 | Inventur der 17 Seiten, Feinplan; F1–F4 entschieden, Branch `ux-u5` |
| 02.12.2026 | **U5a gebaut:** Bausteine in `src/components/oeffentlich/` (`FormularRahmen`, `LinkZustand`, `KontaktAnbieter`/`kontakt-layout`), Katalog `oeffentliche-links.ts`, `oeffentlicher-kontakt.ts`; je Route ein `layout.tsx` (16), Zustände aller Seiten außer Verify umgestellt (Verify: `h1` steckt im Kopf mit dem Prüfcode, kommt mit U5d); CREDO-Linie auf Marken-Tokens; Vertragsformular `BestaetigungsDialog`; Kontoeinrichtung und Elternzeit-Leitung im Rahmen; BEM-Einwilligung ohne Hex/Palette. Sperrklinke gesunken (confirm 27, hexKlasse 161, hexStyle 0, palette 1332, svg 126). Wächter `oeffentliche-links-waechter.test.ts`. `npm run pruefen` (274 Suiten, 8671 Tests) und `npm run build` grün. Offen: Browserprobe `scripts/ux-abnahme-u5.js`, Bilder. `Fortschritt` (4.1) kommt mit U5b, nicht schon in U5a. |
| 02.12.2026 | **U5b, Teil 1:** Baustein `Fortschritt` (Balken, „Schritt x von y · Titel“, aufklappbar „Alle Schritte“ mit Zustand je Zeile in Worten) ersetzt die Schrittpillen in Fragebogen und Modalitäten; beide im `FormularRahmen` mit Speicherstand und Uhrzeit, Schrittitel ist die `h1`, Fehler als angesagter `Hinweis`; Modalitäten mit `BestaetigungsDialog` „Verbindlich absenden“. Sperrklinke gesunken (Überlagerung 28, hexKlasse 159, palette 1320, svg 122). |
| 02.12.2026 | **U5b, Teil 2:** feldweises Speichern im Fragebogen für fünf Schritte (4.6, Abweichung dort). Tests der Schrittleiste auf das neue Verhalten umgeschrieben (Sprung nimmt mit, Pause, Sammeln, 400 ohne bemängelte Felder, 429 mit Wiederholung, „Weiter“ ersetzt, Zurück); die Rückfrage bleibt in der Sozialversicherung belegt. |
| 02.12.2026 | **U5b, Teil 3:** Baustein `SchrittFuss` (`src/components/oeffentlich/schritt-fuss.tsx`): „Zurück“ und „Weiter“ kleben am unteren Rand, ein `sperrGrund` sperrt „Weiter“ (`aria-disabled`, fokussierbar) und steht als Text daneben, per `aria-describedby` am Knopf; alle Fragebogen-Schritte nutzen ihn (der Rahmen der Schrittkarte hat dafür kein `overflow-hidden` mehr). Zusammenfassung: Abschnitte als `Gruppe`/`Zeile` ohne die alten Ziffern, je mit „<Abschnitt> ändern“ (nur für Schritte der Vorlage, die schon erreicht sind); Absenden mit „Noch offen: Ort, Erklärung bestätigen, Datenschutz zustimmen“ — fehlende Pflichtunterlagen sperren bewusst nicht (der Klick nennt sie einzeln, Rentenbefreiung mit eigenem Hinweis); Rückfrage als `BestaetigungsDialog` „Jetzt absenden“; Einleitung und Kasten „Diese Nachweise fehlen noch“ als `Hinweis`. Rückfrage vor dem Sprung ebenfalls als `BestaetigungsDialog` (Text ohne das falsche „erst mit Weiter“), Sperrgrund in eigener Zeile über den Knöpfen. Sperrklinke gesunken (Überlagerung 26, hexKlasse 153, palette 1315, svg 121). Erklärung und Datenschutz behalten vorerst ihr Innenleben (offen in U5b). |
| 03.12.2026 | **U5b, Teil 4:** „Erklärung des Arbeitnehmers“ und „Datenschutzerklärung und Einwilligung“ als `Gruppe`/`Zeile`; Ort als `Textfeld` (Hilfe „Gehört zu Ihrer Unterschrift. Das Datum setzt das Portal beim Absenden.“ statt des gestrichelten Datumsfelds); Haken mit `accent-action`; Meldungen des Absendeversuchs als angesagter `Hinweis`. Wortlaut der Erklärung unverändert (versioniert, Unterschriftsersatz, Test hält die Abschnitte gegen `AKTUELLE_ERKLAERUNG`); Datenschutztext inhaltlich unverändert, nur Umlaute statt ae/oe/ue. Nebenbei: Auswahl „Dokumentenart“ der Upload-Karte mit ihrem Label verbunden (axe `select-name`). Sperrklinke: svg 120. |
| 03.12.2026 | **U5b, Teil 5:** Statusseite nach der Abgabe (Abschnitt 4.5): `GET /api/fragebogen/[token]` liefert nach der eigenen Abgabe den Block `stand` (Zeitstempel, Kalendertage, Ja/Nein); Seite mit Stationen als `Gruppe`/`Zeile` und `Statuspille` („läuft“ / „erledigt am …“), Hinweis auf eine laufende Nachforderung mit Frist. Tests: `fragebogen-stand.test.ts`, `fragebogen-spur.test.ts`, `link-seiten-eingereicht.test.tsx` (axe). |
| 03.12.2026 | **U5b, Teil 6 — Modalitäten:** `page.tsx` (1851 Zeilen) reine Verschiebung in `steps/stelle.tsx`, `arbeitszeit.tsx`, `verguetung.tsx`, `zusatz.tsx`, `zusammenfassung.tsx` und `hilfen.tsx` (gemeinsame Hilfen; Seite jetzt 369 Zeilen). Fußleiste `SchrittFuss` in allen Schritten samt „Ausstattung & Zugänge“ (`overflow-hidden` der Karte entfernt, Innenabstand am Handy p-4); bei den Kostenstellen sichtbarer Sperrgrund „Die Anteile der Kostenstellen müssen zusammen genau 100 % ergeben.“; Zusammenfassung „Verbindlich absenden“ ohne Hex-Grün. Feldweises Speichern für Stelle, Arbeitszeit, Vergütung — die Mechanik liegt jetzt EINMAL in `src/components/oeffentlich/entwurf-speicher.ts` (`useEntwurfSpeicher`, `useEntwurf`), der Fragebogen nutzt denselben Baustein (Verhalten unverändert). „Zusätzliche Angaben“ (Kostenstellen-Zeilen, `[]` löscht) und „Ausstattung“ (eigene Tabellen) speichern weiter erst mit „Weiter“. Bekannt, unverändert: Der Sprung zurück über „Alle Schritte“ verwirft in diesen beiden Schritten Ungesendetes ohne Rückfrage (wie vorher). Tests `modalitaeten-entwurf.test.tsx`, Sperrgrund in `modalitaeten-kostenstellen.test.tsx`. Sperrklinke: hexKlasse 151. |
| 03.12.2026 | **U5b, Teil 7 — Nacharbeit nach der Browserprobe:** Statusseite: Erledigtes als Text mit Haken im Textfluss statt als Pille (am Handy brach „erledigt am …“ in der Pille um), „läuft“ bleibt Pille. Erklärung: Aufzählung in `ink` wie der Fließtext. Kostenstellen der Modalitäten in den Bausteinen (`Textfeld` mit verknüpfter Beschriftung — vorher Beschriftungen ohne `htmlFor` —, `Button`, `Hinweis`, Summe mit Symbol statt nur Farbe, „Entfernen“ nennt die Zeile); `Textfeld` kennt dafür `type="number"`. axe über den Block in `modalitaeten-kostenstellen.test.tsx`. Sperrklinke: palette 1314. Danach die übrigen Felder des Schritts als Gruppe „Vertragliche Regelungen“ (Probezeit mit „Dauer in Monaten“, Urlaubstage als `Textfeld`, Ankreuzfelder in `action` mit Fehler über `aria-describedby`, Zusatzvereinbarungen mit verknüpfter Beschriftung, Sammelfehler als `Hinweis`); axe über den ganzen Schritt. |
| 03.12.2026 | **U5b, Teil 8 — Befunde aus dem Code-Review des Zweigs:** (1) Feldweises Speichern prüft jedes Feld vor dem Senden gegen das Schema des Schritts (`ungueltigeFelder`): Eine halbe IBAN oder ein geleertes Pflichtfeld geht nie hinaus. Ein schon durchlaufener Schritt speichert nur als Ganzes (`ganzOderGar`), sonst führte ein Sprung an seiner Prüfung vorbei. Ein Sprung bzw. „Zurück“ mit Zurückgehaltenem fragt nach („Eingaben auf dieser Seite gehen verloren“), in Fragebogen und Modalitäten. Was der Server bemängelt, wird lokal zurückgesetzt, der Kopf meldet „Nicht alles gespeichert“; bis zu drei Runden nach einem 400. (2) Ein Generationszähler verhindert, dass ein Wiederholungsversuch von vor „Weiter“ den neueren Stand überschreibt. (3) Entwürfe tragen den Kopf `x-entwurf: 1` und haben eigene Bremsen (`entwurfIpRateLimiter` 120/min vor dem Token, `entwurfLinkRateLimiter` 30/min je Vorgang), damit sie hinter einer gemeinsamen IP „Weiter“ und Absenden nichts wegnehmen; der Server ignoriert `currentStep` bei Entwürfen. (4) BEM-Einwilligung: Knöpfe aus `Button`, Felder ohne `credo-blau`. „Zurück“ in den Modalitäten speichert abhängige Felder (befristet → Ende) wie gehabt für den Schritt, auf dem die Person steht — bewusst. |
