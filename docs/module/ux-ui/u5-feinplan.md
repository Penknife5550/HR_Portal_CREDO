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

### 4.7 U5c im Einzelnen (Feinplan vom 14.12.2026)

**Seiten:** die Aufgabenseite der Abteilungen (`/onboarding-tasks/[token]` und
`/offboarding-tasks/[token]`, eine Komponente `src/components/abteilungsaufgaben/aufgaben-seite.tsx`)
und die Upload-Seite „Unterlagen nachreichen“ (`/unterlagen/[token]`,
`src/components/unterlagen/upload-seite.tsx`). Laden und Fehler stehen seit U5a im Rahmen; U5c baut
die Arbeitsansicht. Branch `ux-u5c` (von `main`).

**Was bleibt (Leitplanke):** jeder Aufruf und seine Reihenfolge, Bremsen, Datenzuschnitt, die
Behandlung je Statuscode, Fokusführung, die Texte und die `data-*`-Kennungen, an denen die Tests
hängen. Es ändern sich Anordnung, Bausteine und Farben — und als einziges Verhalten, wie lange ein
Fehler auf der Aufgabenseite steht (F5).

**Beide Seiten:**

- Die Arbeitsansicht steht im `FormularRahmen` (Breite `normal`). Kopf: Titel („Aufgaben für Ihre
  Abteilung“ bzw. „Unterlagen nachreichen“), Unterzeile Name · Einrichtung, rechts `kopfZusatz`
  („3 / 5 erledigt“ — Wortlaut wie bisher — bzw. die Vorgangsnummer). Der eigene klebende Kopf mit „HR-Portal“ entfällt;
  die `h1` bleibt im Inhalt.
- **Ein Satz für die Töne:** `info` = die Person auf der Seite ist dran, `wait` = die
  Personalabteilung ist dran, `critical` = überfällig, abgewiesen, eilt, `ok` = erledigt,
  angenommen, `neutral` = entfällt (wie im Vertragsende: `info` = wer die Seite sieht, ist dran).
  Keine CI-Farbe als Zustand (E1): „Eilt“ verliert `credo-rot`, die grünen Knöpfe werden `action`.
- Knöpfe aus `Button`, Felder mit `FELD_KLASSE` bzw. `Textfeld`, Symbole aus `lucide-react`,
  Hinweise in einer Zeile als `ZeilenHinweis`, über der Arbeit als `Hinweis`.
- Die Fußzeile (Gültigkeit, verantwortliche Stelle, Datenschutz, ©) steht als letzter Block im
  Inhalt, Wortlaut unverändert.

**Aufgabenseite:**

- `Gruppe` „Vorgang“ mit `Zeile`n (Person, Einrichtung mit „Arbeitsort: …“ darunter, Bezugsdatum,
  Countdown),
  `Gruppe` „Nur für <Abteilung>“ (Zusatzfelder, Angaben, Hinweis der Führungskraft), darunter der
  Fortschritt als Balken in `action` auf `neutral-soft` wie im Baustein `Fortschritt`.
- Offene Aufgaben je Kategorie eine `Gruppe` (Kategorie als Titel, `ebene` 3 unter der `h2`
  „Offene Aufgaben (n)“), je Aufgabe eine `Zeile`: Haken, Titel (`h4`), Fälligkeit als
  `Statuspille` (`info` „Fällig TT.MM.JJJJ“, `critical` „Überfällig seit …“), „Eilt“ `critical`,
  „Entfällt“ `neutral`, darunter Hinweis aus der Vorlage, Bemerkung, Übergabe bzw. Rücknahme,
  Kommentar. Erledigte und entfallene Aufgaben je eine `Gruppe`.
- Der Haken bleibt ein Knopf mit `aria-pressed`: Rand `ink-2`, gesetzt `action` mit `Check`
  (statt Inline-SVG in Grün), entfallen `Minus` auf `neutral-soft`. Das kurze Aufleuchten nach dem
  Abhaken nur mit `motion-safe`, in `ok`.
- „Alle Aufgaben erledigt“ als ruhiger Block mit Haken in `ok` (wie `LinkZustand` „fertig“) statt
  des grünen Kastens. „Nur lesen“ als `Hinweis` `info` („Nur noch zum Nachlesen“).
- Fehler einer Aktion als `Hinweis` `critical` mit `ansagen` („Das hat nicht geklappt“); er **bleibt stehen bis zur nächsten
  Aktion**, statt nach fünf Sekunden zu verschwinden (F5).
- Die Unterbausteine (F6): `BemerkungKasten`, `EiltKennzeichen`, `EntfaelltKennzeichen`,
  `AngabenEintraege` (`src/components/ausstattung/link-seite-teile.tsx` — die beiden Kennzeichen
  zeigt auch der Reiter Checkliste im Portal über `aufgabe-zusatz.tsx`), `AusgabeVermerk` und
  `RuecknahmeAuswahl` (`src/components/ausgaben/`) auf Tokens und Bausteine.

**Upload-Seite:**

- `Gruppe` „Angeforderte Unterlagen“ mit einer `Zeile` je Unterlage: Bezeichnung als `h3` (bleibt
  Fokusziel nach „Entfernen“), Stand als `Statuspille` (OFFEN und BEREIT `info`, ZURUECKGEWIESEN
  `critical`, UEBERMITTELT `wait`, ANGENOMMEN `ok`, ENTFAELLT `neutral`). Der farbige Kreis mit
  „+ ! ✓ –“ entfällt, die Pille sagt den Stand in Worten.
- Original, Begründung der Zurückweisung, „Unterlage voll“ und Fehler als `ZeilenHinweis` (Fehler
  weiter mit `role="alert"`); Dateiliste in der Zeile, „Entfernen“ als `Button` `ghost` `sm`. Das
  Dateifeld bleibt ein verstecktes `input` mit sichtbarem Label (Kamera UND Dateiauswahl am
  Handy), gezeichnet wie ein `Button` `secondary`.
- Frist als `Hinweis` `info` (Titel „Frist“, Satz vom Server mit hervorgehobenem Datum, Countdown);
  „alles übermittelt“ als `Hinweis` `wait`; „alles geprüft“ (nur lesen) und die Bestätigung nach dem
  Übermitteln als ruhiger Erledigt-Block, Fokus wie bisher.
- Der Balken mit „Unterlagen übermitteln“ klebt (`sticky bottom-0`) in der Inhaltsspalte statt
  `fixed` über die ganze Breite: kein Schatten (Schatten nur für Dialog, Toast, Menü), kein
  Freiraum `pb-52` mehr; der Knopf ist `Button` `primary`.
- Die Datenschutzhinweise bleiben `<details>`, Wortlaut unverändert (Abstimmung mit dem DSB).

**Tests:** `aufgaben-seite.test.tsx` und `unterlagen-upload-seite.test.tsx` bleiben die Messlatte
(Abläufe, Texte, `data-*`), nur Klassenprüfungen ziehen nach. Neu je Seite axe über die
Arbeitsansicht (offen, erledigt, nur lesen, Fehler) und die Tabelle der Töne je Stand (exportiert,
im Kontrasttest — der Wächter verlangt es). Die Sperrklinke sinkt; Ziel in beiden Dateien 0.

**Testdaten und Browserprobe:** Abteilungslinks liefern `scripts/onboarding-testdaten.js` und
`scripts/offboarding-testdaten.js` schon. Für die Upload-Seite gibt es keine: `onboarding-testdaten.js`
bekommt eine Lage mit Nachforderung (je Stand eine Unterlage); den Link gibt das Skript nur auf der
Konsole aus, weil die Datenbank nur den Hash des Tokens kennt. Bilder in 375, 768 und 1440 px nach
`docs/module/ux-ui/screenshots/u5/`, Tastatur von Hand.

**Wie gebaut (14.12.2026) — Abweichungen von oben:**

- **Kopf des Rahmens am Handy.** Neben dem Logo blieben für den Titel rund 70 px, sobald rechts ein
  Zusatz stand („Vorgang 2026-…“), und er brach Buchstabe für Buchstabe um (Befund der Bilder in
  375 px). `FormularRahmen` stellt Speicherstand bzw. Zusatz deshalb unter 640 px unter die
  Unterzeile, ab 640 px bleibt alles wie in U5a. Trifft auch Fragebogen, Modalitäten (Speicherstand)
  und Elternzeit-Leitung (Vorgangsnummer).
- **Fokus nicht unter dem Balken (WCAG 2.4.11).** Solange der Balken der Upload-Seite steht, hält
  `scroll-padding-bottom` an der Wurzel seine Höhe frei (wie `scroll-padding-top` der klebenden
  Prozessleiste); das unsichtbare Dateifeld sitzt an der Unterkante seines Knopfs. Vorher (auch mit dem
  festen Balken) lag der Fokus auf „Datei hinzufügen: …“ beim Tabben unter dem Balken.
- **Unterlage als Abschnitt.** Je Unterlage eine `section` mit `h3` in der `Gruppe` statt des
  Bausteins `Zeile` — sie bleibt eine benannte Region (Tests und Screenreader finden sie über den
  Namen).
- **Ebene der Aufgabentitel.** Offene Aufgaben `h4` (unter der Kategorie als `h3`), erledigte und
  entfallene `h3` (ihre `Gruppe` hat keinen Titel) — sonst meldet axe `heading-order`.
- **Töne.** `UNTERLAGE_STAND_TON` (Upload-Seite) ordnet nur Töne zu, deren Farben `STATUS_TOENE`
  schon im Kontrasttest hat; geprüft wird die Zuordnung im Test der Seite. Im Kontrasttest neu:
  `HAKEN_FARBEN` der Aufgabenseite (Rand, Fläche und Symbol je Zustand ≥ 3:1).
- **Testdaten.** Lage 12 hat außer der Nachforderung eine informierte IT-Stelle mit überfälliger
  Aufgabe; das Skript nennt beide Links (Upload- und Aufgabenseite).

**Deploy:** eigener Pull Request und eigener Deploy nach den festen Ankern, nach dem Deploy des
Listenfilters; ohne Schemaänderung, ohne Mailvorlage. Vorher Bilder ans Personalbüro (Abschnitt 9):
Die Seiten gehen an Abteilungen und Beschäftigte.

**Aufwand:** 3 Tage (2–3 laut Zuschnitt, dazu die Testdaten der Upload-Seite).

### 4.8 U5d im Einzelnen (Feinplan vom 14.12.2026)

**Seiten:** die zwölf übrigen Link-Seiten (Nummern 3–13 und 17 aus Abschnitt 2). U5a hat nur ihre
Zustände (Laden, Fehler, Fertig) in den Rahmen geholt; die Arbeitsansicht ist noch Eigenbau.
Je Teilstufe ein Zweig (`ux-u5d1` … `ux-u5d4`); `ux-u5d1` liegt auf `ux-u5c` (braucht den Kopf des
Rahmens am Handy aus U5c), sein Pull Request erst, wenn PR #38 in `main` ist.

**Inventur vom 14.12.2026:**

| Seite | Dateien (Zeilen) | Altmuster (Sperrklinke) | Kopf heute | Speichern |
|---|---|---|---|---|
| Exit-Interview | `exit-interview-form.tsx` (951) | palette 25, svg 3 | eigener, `h1` „HR-Portal“ | je Schritt (PUT), Absenden (POST) |
| Zeugnis-Bewertung | `zeugnis-bewertung-form.tsx` (779) | palette 5, svg 1, datum 1 | eigener, `h1` „HR-Portal“ | je Note entprellt, Absenden |
| Verbeamtung: Antrag | `application-form.tsx` (738) | palette 30, svg 3 | eigener; Fuß `fixed` | je Feld entprellt, Absenden |
| Verbeamtung: Beurteilung | `assessment-form.tsx`, `reference-form.tsx`, `steps/*` (1.855) | palette 1, svg 1 | eigener | je Feld entprellt, Absenden |
| Verbeamtung: Kenntnisnahme | `acknowledgement-form.tsx` (511) | palette 1 | eigener | einmal |
| Prüfseite (QR im PDF) | `audit-view.tsx`, `page.tsx` (661) | palette 76 | eigener, `h1` mit Prüfcode | nur lesen |
| Elternzeit: Antrag | `elternzeit-antrag-form.tsx` (658) | — | eigener | einmal |
| Elternzeit: endgültiger Antrag | `elternzeit-antrag-endg-form.tsx` (443) | svg 1 | eigener | Upload + einmal |
| Elternzeit: Leitung | `page.tsx` (201) | datum 2 | Rahmen (U5a) | einmal |
| BEM-Einwilligung | `einwilligung-content.tsx` (264) | — | Rahmen (U5a) | einmal |
| Kontoeinrichtung | `setup-content.tsx` (181) | — | Rahmen (U5a) | einmal |
| Vertragsformular | `page.tsx` (648) | palette 1, datum 1 | Rahmen (U5a) | „Zwischenspeichern“, Absenden |

Zusammen palette 139, svg 9, datum 4 (`toLocaleDateString`) — dazu rund 450 alte Tokens
(`text-foreground`, `text-muted-foreground`, `bg-primary` …), die die Sperrklinke nicht zählt.

**Befunde, die U5d behebt:**

- Acht Arbeitsansichten zeichnen ihren Kopf selbst; zwei davon (Exit-Interview, Zeugnis) tragen
  „HR-Portal“ als `h1`, die eigentliche Überschrift ist eine `h2`.
- Eine Fehlermeldung verschwindet nach 5 s: Exit-Interview, Zeugnis, Beurteilung (wie die
  Aufgabenseite vor F5).
- Bewertungsknöpfe zeigen die Auswahl nur über Farbe und Größe: Sterne und Punkte (0–10) im
  Exit-Interview, Noten 1–6 in der Zeugnis-Bewertung. Ein Screenreader hört nicht, was gewählt ist;
  die Noten und die Punkte in der Zusammenfassung sind zudem ampelfarbig (Palette).
- Ersatzschreibungen in sichtbaren Texten, vor allem im Verbeamtungsantrag („Antrag auf
  Uebernahme ins Planstelleninhaberverhaeltnis“, „pruefen“, „koennen“) und in der Elternzeit
  („Uebertragung“, „waehrend“, „Bestaetigung & Absenden“), vereinzelt in BEM, Konto, Vertrag.
- Der Fuß des Verbeamtungsantrags liegt `fixed` über der ganzen Breite (wie der Balken der
  Upload-Seite vor U5c).
- **Für keine der zwölf Seiten gibt es einen Komponententest** — nur ihre Zustände hält der
  Wächter `oeffentliche-links-waechter.test.ts`.

**Zuschnitt in vier Teilstufen** (je eigener Zweig und Pull Request, jede für sich deploybar):

| Stufe | Seiten | Wer sie sieht | Aufwand |
|---|---|---|---|
| U5d.1 | Exit-Interview, Zeugnis-Bewertung | Ausscheidende, Führungskräfte | 2 Tage |
| U5d.2 | Elternzeit: Antrag, endgültiger Antrag, Leitung | Beschäftigte, Einrichtungsleitung | 1,5 Tage |
| U5d.3 | BEM-Einwilligung, Kontoeinrichtung, Vertragsformular | BEM-Person, neue Konten, Führungskraft | 1 Tag |
| U5d.4 | Verbeamtung: Antrag, Beurteilung (fünf Schritte, Referenz), Kenntnisnahme; Prüfseite | Lehrkraft, Schulleitung, jeder mit dem QR-Code | 3 Tage |

Dazu je Stufe ein halber Tag für die Tests vorab: zusammen etwa **9–10 Tage** statt 3–4 aus
Abschnitt 3 (die Inventur kannte Umfang und fehlende Tests noch nicht). Reihenfolge nach
Häufigkeit und Risiko: zuerst die Seiten, die viele Außenstehende sehen, zuletzt die Verbeamtung
mit Rechtstexten und öffentlicher Prüfseite. Frage F7: **so entschieden** (14.12.2026).

**Was bleibt (Leitplanke wie U5c):** jeder Aufruf und seine Reihenfolge, die Entprellung des
Speicherns, Datenzuschnitt, Behandlung je Statuscode, Fokusführung, `data-*`-Kennungen und der
**Wortlaut** — mit einer Ausnahme: Umlaute statt Ersatzschreibung (Ziel des U5, Abschnitt 1).
Rechtstexte (Belehrungen, Einwilligungen, Datenschutz, `legal-box.tsx` der Beurteilung) bleiben
Wort für Wort, auch wo sie Ersatzschreibungen haben — sie ändern sich nur nach Rücksprache.

**Je Seite dasselbe Rezept wie U5c:**

- Arbeitsansicht im `FormularRahmen` (Speicherstand, wo die Seite speichert); der eigene Kopf
  entfällt, die Überschrift des Schritts bzw. der Seite ist die `h1` im Inhalt.
- Mehrschrittige Formulare (Exit-Interview, Beurteilung) mit `Fortschritt` und `SchrittFuss` wie der
  Fragebogen; Zähler-Formulare (Zeugnis „n von m bewertet“, Antrag „Voraussetzungen“) mit
  `Fortschritt` als Anzahl. Feste Füße werden `sticky` mit `scroll-padding-bottom` (wie U5c).
- `Gruppe`/`Zeile`, `Textfeld` bzw. `FELD_KLASSE` (Datum und Auswahl ohne neuen Baustein, wie die
  Upload-Seite), `Button`, `Hinweis`/`ZeilenHinweis`, `Statuspille`, `lucide-react`; Datum aus
  `formatDatumDE`.
- **Bewertungsskalen** (Frage F9, **entschieden 14.12.2026: neutral, ohne Ampel**): ein Baustein `Bewertungsskala` in `src/components/oeffentlich/` —
  eine Auswahlgruppe (`radiogroup`, Pfeiltasten wie `Segment`), die gewählte Stufe in `action` und in
  Worten („Note 2: gut“, „4 von 5 Sternen“); für Sterne, Punkte 0–10 und Noten 1–6. Ohne Ampelfarben:
  Zahl und Wort tragen den Wert, Zustandsfarben bleiben Zuständen vorbehalten (E1).
- Fehler einer Aktion als angesagter `Hinweis` `critical`, der bis zur nächsten Aktion stehen bleibt
  (Frage F8, wie F5; **entschieden 14.12.2026**).

**Tests:**

1. **Vor dem Umbau** je Seite ein Charakterisierungstest mit nachgebautem `fetch`: Laden, der
   Hauptweg bis zum Absenden (Adresse, Methode und Body jedes Aufrufs), Fehler der Schnittstelle,
   „bereits abgegeben“. Eigener Commit vor dem Umbau; danach muss er unverändert grün sein — nur
   Strukturprüfungen ziehen nach (wie in U5c).
2. Danach axe über die Arbeitsansicht (offen, Fehler, Zusammenfassung bzw. nur lesen), die Tabellen
   der Töne, `Bewertungsskala` in der Musterprüfung der Bausteine; Sperrklinke je Datei auf 0.

**Testdaten und Bilder:** Für diese Seiten gibt es kein Testdaten-Skript. Je Stufe eines nach dem
Muster `vertragsende-testdaten.js` (nur lokale Datenbank, nur `@beispiel.invalid` mit Testnummer,
Links nur auf der Konsole). Bilder in 375, 768 und 1440 px nach `screenshots/u5/` (`u5d-…`),
Tastaturprobe im Browser.

**Deploy:** je Stufe ohne Schemaänderung und ohne Mailvorlage; ob einzeln oder gesammelt, wird beim
Deploy entschieden (feste Anker wie immer). Vor dem ersten Deploy die Bilder ans Personalbüro
(Abschnitt 9).

**Wie gebaut: U5d.1 (14.12.2026) — Abweichungen von oben.** Exit-Interview und Zeugnis-Bewertung im
`FormularRahmen`, Baustein `Bewertungsskala` (`src/components/oeffentlich/bewertungsskala.tsx`).

- **Zähler der Zeugnis-Bewertung im Inhalt**, nicht als `Fortschritt`: „n von m Kriterien bewertet“
  mit Balken über den Kategorien; der Kopf trägt den Speicherstand. `Fortschritt` kennt nur Schritte —
  eine Anzahl-Art kommt erst mit dem zweiten Aufrufer (Antrag der Verbeamtung, U5d.4).
- **Sperrgrund unter „Weiter“ im Exit-Interview** (neue Sätze): „Bitte stimmen Sie zuerst dem
  Datenschutzhinweis zu.“ bzw. „Noch offen: Frage 1, Frage 2“ — `SchrittFuss` sperrt nie ohne Grund;
  vorher war der Knopf nur grau.
- **Speicherstand im Kopf des Exit-Interviews** (vorher keiner); die Unterzeile nennt die Einrichtung
  statt „HR-Portal“.
- **Zeugnis-Bewertung:** der Kopf einer Kategorie ist eine `h2` mit Knopf (`aria-expanded`), Schnitt und
  Zähler darin mit Wort für Screenreader; die Beschreibung steht unter dem Knopf. „Kommentar …“ ist ein
  Knopf mit `aria-expanded`, das Feld heißt „Kommentar zu <Kriterium>“. Einreichen ist bis zur letzten
  Note `aria-disabled` mit dem Hinweis als Beschreibung.
- **Skala ohne Rundlauf**: Pfeiltasten wählen die nächste bzw. vorige Stufe, an den Enden bleibt sie
  (anders als das `Segment`). Sterne voll in `action`, leer in `ink-2` — kein Gelb.
- **Datenschutztext des Exit-Interviews** im Kasten per Tastatur erreichbar (`tabIndex`, Bereich mit
  Namen), sonst ließe er sich ohne Maus nicht rollen.
- **Wächter der Farbtabellen** (`ui-kontrast.test.ts`) schaut jetzt auch in `src/components/oeffentlich/`.
- **`SchrittFuss` hält seine Höhe per `scroll-padding-bottom` frei** (wie der Balken der Upload-Seite):
  Die Tastaturprobe fand im Exit-Interview Ankreuzfelder unter der klebenden Leiste. Die Änderung sitzt
  im Baustein und gilt damit auch für Fragebogen und Modalitäten (U5b). Ankreuzfragen tragen ihren
  Abstand außen am `fieldset` (innen läge er unter der `legend`).
- **Testdaten:** `scripts/offboarding-testdaten.js` gibt Lage A02 ein Exit-Interview und eine
  Zeugnis-Bewertung (Schnappschuss aus den Vorlagen der Datenbank, wie die Routen ihn bauen; Links nur
  auf der Konsole).
- **Befund (Bestand, nicht behoben):** Die Zeugnis-Seite schreibt bei der Berufsgruppe „Pädagogisch“
  nur für den Wert `PAEDAGOGISCH`, den das Enum `ZeugnisJobGroup` nicht kennt (`LEHRKRAFT`, `ERZIEHER`,
  `VERWALTUNG`, `SCHULLEITUNG`, `SONSTIGES`) — bei echten Daten steht dort immer „Nicht-Pädagogisch“.
  Das Portal nimmt `ZEUGNIS_JOB_GROUP_LABELS` (`src/lib/constants.ts`). Seit der ersten Fassung so.

**Wie gebaut: U5d.2 (15.12.2026) — Abweichungen von oben.** Vorläufiger Antrag, endgültiger Antrag und
Stellungnahme der Leitung im `FormularRahmen` (Kopf „Vorgang <Nummer>“ wie die Upload-Seite); die
beiden Anträge mit `Fortschritt`, Schrittkarte (`h2` mit dem Namen des Schritts) und `SchrittFuss`.

- **Neuer Baustein `Feld`** (`src/components/oeffentlich/feld.tsx`): Beschriftung mit `<label for>`,
  Pflichtstern als Zierde, `required`, Fehler unter dem Feld (`aria-describedby`, `aria-invalid`,
  angesagt). Für Datum, Auswahl und mehrzeiligen Text, die `Textfeld` nicht kennt — das Feld selbst
  baut die Seite mit `FELD_KLASSE`. Er bleibt in `oeffentlich/`, bis ein Portal-Dialog ihn braucht.
- **`DATEI_KNOPF` geteilt** (`src/components/oeffentlich/datei-knopf.ts`): Der Knopf „Datei wählen“ der
  Upload-Seite (U5c) gilt jetzt auch für die Geburtsurkunde; die Upload-Seite importiert ihn von dort.
- **Sperrgrund unter „Weiter“** (neue Sätze, wie im Exit-Interview): je Schritt „Noch offen: …“ mit
  denselben Bedingungen wie vorher (`offenePunkte` neben `canProceed`/`canNext`) — etwa „PLZ (5 Ziffern)“,
  „Zeitraum in Abschnitt 2 (Bis liegt vor Von)“, „Stunden/Woche in Abschnitt 1 (höchstens 32)“,
  „Geburtsurkunde“, „Einwilligung zum Datenschutz“. Vorher war der Knopf nur grau.
- **„Zurück“ im ersten Schritt ausgeblendet** statt grau (wie Fragebogen und Exit-Interview).
- **Beschriftungen, die es vorher nicht gab:** „Begründung zur Feriensperrfrist“ und „Anmerkung“
  (Leitung) hatten nur einen Platzhalter; im endgültigen Antrag waren die Beschriftungen nicht mit den
  Feldern verknüpft (Screenreader hörten nur „Eingabe“). Abschnitte sind `fieldset` mit `legend`,
  „Entfernen“ heißt für Screenreader „Abschnitt n entfernen“, die Auswahl Ja/Nein ist eine benannte
  Gruppe.
- **Geburtsurkunde:** Dateifeld unsichtbar, sein Label ist der Knopf („Geburtsurkunde wählen“ bzw.
  „Andere Datei wählen“); der Stand („Wird hochgeladen...“, Pille „Hochgeladen: <Name>“ in `ok`) steht in
  einem Bereich `role="status"` und wird angesagt. Annahme der Typen (`accept`) und Aufruf unverändert.
- **Datum in deutscher Schreibweise:** Die Zusammenfassung des endgültigen Antrags zeigte das
  Geburtsdatum roh („2026-11-03“), die Leitung ihre Zeiträume über `toLocaleDateString` — jetzt beide über
  `formatDatumDE`.
- **Leitung:** Zeiträume und Entscheidung als `Gruppe`; „Genehmigen“ `primary`, „Ablehnen“ `secondary`
  (vorher grün und rot umrandet — eine Entscheidung ist kein Zustand, E1); der gewählte Knopf zeigt den
  Ladezustand, der andere ist so lange gesperrt. Der Hinweis „Bitte mind. 10 Zeichen Begründung
  angeben.“ steht am Feld statt im Fehlerkasten; Fehler der Schnittstelle bleiben ein angesagter
  `Hinweis` `critical`.
- **Feriensperrfrist** als `Hinweis` `wait` je Abschnitt (vorher gelber Kasten mit „⚠“).
- **Rechtstexte unverändert** (Leitplanke): die beiden Einwilligungen zum Datenschutz und die
  Bestätigung „Ich bestaetige, dass meine Angaben vollstaendig und wahrheitsgemaess sind.“ — mit ihren
  Ersatzschreibungen, bis zur Rücksprache. Alle übrigen Texte mit Umlauten.
- **Testdaten:** `scripts/elternzeit-testdaten.js` (neu) legt je Seite einen Vorgang an
  (`EZ-<Jahr>-<Kuerzel>-T01` bis `T03`, Links nur auf der Konsole, wiederholbar — ein abgesendetes
  Formular öffnet sich nach dem nächsten Lauf wieder). Die lokale Datenbank kennt keine Schulferien;
  den Hinweis zur Feriensperrfrist prüfen deshalb nur die Komponententests.
- **Befund (Bestand, nicht behoben):** Wer genehmigt, verliert eine eingetippte Anmerkung — die Seite
  schickt `ablehnungGrund` nur beim Ablehnen, und die Schnittstelle kennt kein Feld für eine Anmerkung
  zur Genehmigung. Der Platzhalter nennt die Anmerkung „optional“. Beheben hieße Schnittstelle und
  Schema ändern (Fachlogik, nicht U5).
- **Nach dem Code-Review (15.12.2026), behoben:** (1) Eine hineingezogene Datei kam nicht mehr an — das
  unsichtbare Dateifeld ist kein Ablageziel, Chrome öffnete die Datei im Tab, die Seite war weg (auch
  die Upload-Seite seit U5c). Neuer Baustein `DateiAblage` (`src/components/oeffentlich/datei-ablage.tsx`)
  um den Knopf: nur gezogene Dateien, derselbe Weg wie die Auswahl, während des Hochladens abgefangen
  ohne Annahme, Ring als Rückmeldung. (2) Der klebende Kopf (`kopfKlebt`: Fragebogen, Modalitäten,
  Exit-Interview, Zeugnis-Bewertung) verdeckte beim Rückwärts-Tabben den Fokus — der Rahmen hält seine
  Höhe jetzt per `scroll-padding-top` frei, wie die Fußleiste unten. (3) Exit-Interview: Die Nummer der
  Frage ist hörbar („Frage 2: …“), weil der Sperrgrund offene Fragen nach Nummer nennt. (4) Beide
  Elternzeit-Anträge rollen beim Schrittwechsel nach oben (wie Fragebogen und Exit-Interview). (5) Die
  Sternvorschau endet mit jeder Wahl (Touch-Geräte kennen kein `mouseleave`). (6) Kommentare des
  Exit-Interviews einheitlich deutsch. (7) `elternzeit-testdaten.js` löscht auch erzeugte Briefe der
  Testvorgänge samt Dateien.
- **Nach dem Code-Review, offen zur Entscheidung** (Bestand bzw. Ablauf, nicht behoben): Enter auf
  einem Ankreuz-, Auswahl- oder Datumsfeld schaltet seit dem `<form>` den Schritt weiter, auf der
  Einwilligung sendet es (wie im Fragebogen); Zeugnis-Bewertung reicht ein, auch wenn das letzte
  Speichern noch läuft oder scheiterte; Exit-Interview geht nach gescheitertem Speichern weiter;
  Berufsgruppe der Zeugnis-Bewertung zeigt immer „Nicht-Pädagogisch“; endgültiger Antrag lässt Absenden
  während eines Ersatz-Uploads zu und dieselbe Datei nach einem Fehler nicht erneut wählen; nach
  „Abschnitt entfernen“ geht der Fokus verloren; dazu der Befund oben.

**Wie gebaut: U5d.3 (15.12.2026) — Abweichungen von oben.** BEM-Einwilligung, Kontoeinrichtung und
Vertragsformular. Alle drei standen schon im `FormularRahmen` (U5a); umgebaut ist das Innenleben.

- **`Feld` mit Hilfe:** neue Eigenschaft `hilfe` — ein Satz zwischen Beschriftung und Feld, in
  `aria-describedby` vor dem Fehler (dieselbe Regel wie `Textfeld`). Damit stehen drei Hinweise jetzt
  ÜBER statt unter dem Feld: Ansprechperson (BEM), Passwortregeln (Konto), „Diese Begründung sieht nur
  die Personalabteilung.“ (Vertrag); Wortlaut unverändert. Im BEM stand der Hinweis vorher im Label und
  war damit Teil des Feldnamens.
- **`auswahlZeile` geteilt** (`src/components/oeffentlich/auswahl-zeile.ts`): die Klassen einer
  wählbaren Zeile (Ring, gewählt in `action-soft`, mindestens 44 px) aus dem Exit-Interview; das
  Vertragsformular nutzt sie für die Entscheidung, das Exit-Interview importiert sie von dort.
- **Fehler am Feld** statt im Kasten: fehlender Name (BEM), Länge und Zeichenarten am Feld „Passwort“,
  Abweichung am Feld „Passwort wiederholen“ (Konto), zu lange Stellenbezeichnung (Vertrag). Fehler der
  Schnittstelle und die Pflichtfeld-Prüfung des Vertrags bleiben ein angesagter `Hinweis` `critical`
  („Das hat nicht geklappt“). Wortlaut unverändert; jeder Satz steht wie vorher bis zum nächsten
  Absenden.
- **Pflichtstern** am Namen (BEM) und an der Begründung der Nicht-Weiterbeschäftigung (Vertrag) — beide
  verlangte die Seite schon, sichtbar war es nicht; im Konto an beiden Passwortfeldern.
- **BEM:** Das Feld zum Wunsch nach einer Vertrauensperson hat eine Beschriftung („Wunsch zur
  Vertrauensperson“, vorher nur der Platzhalter); `autoComplete="name"` am Namen; der Hinweis auf die
  weiteren Formulare als `ZeilenHinweis` `info`; der Datenschutzhinweis ist ein Bereich mit `h2`
  (Wortlaut unverändert). Der gewählte Knopf zeigt den Ladezustand, der andere ist so lange gesperrt
  (vorher beide nur gesperrt). Die Knöpfe teilen sich die Breite erst ab 640 px (`sm:flex-1`) —
  mit `flex-1` drückte die Spalte auf dem Handy den `Button` (feste Höhe) flach (Browserprobe).
  Einwilligungstext und Datenschutzhinweis Wort für Wort.
- **Konto:** Die Beschriftungen waren nicht mit den Feldern verknüpft; jetzt `Feld` mit `<label for>`.
  „Passwort einrichten“ `primary` statt Blau der CREDO-Linie, Fehlerkasten statt Rot der Linie ein
  `Hinweis`; Formular mit `noValidate` (die Prüfung macht die Seite, nicht der Browser).
- **Vertrag:** neue `h1` „Weiterbeschäftigung nach dem Vertragsende“ — vorher hatte der Inhalt keine
  Überschrift (der Kopf trägt weiter „Vertragsdaten erfassen“). Die Entscheidung ist eine Gruppe „Ihre
  Entscheidung“ aus zwei Auswahlknöpfen; vorher zwei Knöpfe ohne Zustand, ein Screenreader hörte nicht,
  was gewählt war. „✓“/„✕“ und Grün/Rot entfallen (E1). Die Frage nach der Abstimmung mit
  Vorstand/Geschäftsführung ist eine Gruppe mit `legend` und Auswahlknöpfen Ja/Nein (vorher Knöpfe) in
  neutralem Rahmen statt Gelb der Linie; der Hinweis bei „Nein“ als `ZeilenHinweis` `wait` statt roter
  Schrift, ebenso der Probezeit-Hinweis (vorher `amber-700`). Meldungen stehen über den Knöpfen statt
  über der Entscheidung — dort, wo man klickt: Fehler als `Hinweis` `critical`, „Zwischengespeichert.“
  als Statusmeldung mit Haken (`role="status"`). „Zwischenspeichern“ `secondary`, „Verbindlich
  absenden“ bzw. „Nicht-Übernahme melden“ `primary` statt Grün bzw. Rot; der gedrückte Knopf zeigt den
  Ladezustand. Das Vertragsende über `formatDatumDE` (vorher `toLocaleDateString`). Aufrufe, Body,
  Entprellung, Bestätigungsdialog und Feldkonfiguration je Mandant unverändert.
- **Tests:** `bem-einwilligung-seite.test.tsx` (19), `konto-einrichten-seite.test.tsx` (19) und
  `vertrag-formular-seite.test.tsx` (29) beschreiben die alten Seiten und laufen nach dem Umbau
  unverändert — nur die Prüfung des Pflichtsterns an der Vorstandsfrage ist jetzt unabhängig vom Markup
  (gegen den alten Code nachgeprüft). Dazu je ein Abschnitt „Bausteine und Barrierefreiheit (U5d.3)“
  mit axe über alle Zustände.
- **Testdaten:** `scripts/bem-testdaten.js` (neu) legt zwei BEM-Fälle an (`BEM-<Jahr>-<Kuerzel>-T01`
  Einwilligung zur Durchführung mit zwei Ansprechpersonen, `T02` Datenschutz) und ein Konto einer
  externen BEM-Beauftragten, das jeder Lauf zurücksetzt statt löscht (an ihm hängen nach dem Einlösen
  Protokolleinträge). Das Vertragsformular nutzt Lage `T02` aus `vertragsende-testdaten.js`.
- **Tastaturprobe:** Am Datumsfeld zählt Chrome das Kalendersymbol als eigenen Tab-Halt und zeichnet
  den Ring dort selbst (wie in U5d.2) — die Probe meldet ihn als „ohne Ring“, im Bild ist er da.

**Wie gebaut: U5d.4 (17.12.2026) — Abweichungen von oben.** Verbeamtung: Antrag der Lehrkraft,
Beurteilung der Schulleitung (fünf Schritte) samt Referenz, Kenntnisnahme durch die Lehrkraft und die
öffentliche Prüfseite hinter dem QR-Code. Entschieden vor dem Bau: F10–F13 (Abschnitt 10).

- **Stepper ersetzt (F12):** Der `BeurteilungStatusStepper` (neun Stufen, Palettenfarben) entfällt auf
  den öffentlichen Seiten; im Portal (HR-Reiter) bleibt er unverändert. Den Stand nennt ein Satz aus
  `beurteilungStandText(status)` (`src/lib/beurteilung-status.ts`: „Bekanntgegeben (Schritt 7 von 9)“)
  — auf der Kenntnisnahme „Stand: …“ unter der `h1`, auf der Prüfseite in der Zeile „Workflow-Status“.
  Das Beurteilungsformular zeigt nur „Schritt N von 5 · Titel“ seines eigenen Bogens; ein zweiter Zähler
  „Schritt 2 von 9“ daneben verwirrte mehr, als er half.
- **`Fortschritt` mit freier Wahl:** Die Reiter der Beurteilung ließen jeden Schritt direkt öffnen. Der
  Baustein kennt dafür `freieWahl` (jeder Schritt außer dem aktuellen ist ein Sprungziel, `gesperrt`
  sperrt alle) und je Schritt `erledigt` — sonst hieße jeder Schritt unter `erreicht` „erledigt“, auch
  ein leerer; Fragebogen und Modalitäten nutzen beides nicht. Nach einem Sprung liegt der Fokus auf „Alle
  Schritte“ — in allen Formularen mit `Fortschritt`; vorher fiel er mit der zugeklappten Liste auf
  `body`.
- **Neuer Baustein `Anzahlstand`** (`src/components/oeffentlich/anzahlstand.tsx`): Satz „n von m …“ mit
  Balken und optionaler Unterzeile, Anteil auf 0–100 begrenzt (`anteilBegrenzt`). Zweiter Aufrufer neben
  der Zeugnis-Bewertung (U5d.1, die ihn jetzt auch nutzt): „5 von 12 Voraussetzungen erfüllt / 4 werden
  später geprüft“ im Antrag, „x von n Kriterien bewertet“ in Schritt 2 der Beurteilung (die Prozentzahl
  daneben entfällt; je Kategorie „x von n bewertet“ statt farbigem Zähler).
- **Neuer Baustein `NoteMarke`** (`src/components/oeffentlich/note-marke.tsx`): eine vergebene Note als
  Zahl im neutralen Kästchen mit dem Wort der Skala sichtbar daneben (vorher nur im Tooltip, in
  Ampelfarben, F9); für Screenreader „Note 4: Übertrifft die Anforderungen“, ohne Note der Strich mit
  „nicht bewertet“. Kenntnisnahme und Prüfseite zeigen Noten nur noch so.
- **Antrag:** Der feste Fuß über die ganze Breite ist ein klebender Fuß mit `scroll-padding-bottom`
  (wie U5c); ein eigener Fuß statt `SchrittFuss`, weil dieser als Formular absendet — Enter in einem
  Textfeld hätte den Antrag unwiderruflich eingereicht. Der Fuß misst seine Höhe neu, sobald sich sein
  Inhalt ändert (Fehler, Sperrgrund), und rollt ein Feld, das er dabei verdeckt, wieder ins Bild.
  Datenschutzsatz im Fuß unter dem Knopf, Wortlaut unverändert. Neu: Sperrgrund „Noch offen:
  Voraussetzungen 7, 8, 10“ (Nummern wie auf den Karten, dieselbe Bedingung wie die Sperre) und an jeder
  Voraussetzung, die der Server beim Einreichen ablehnt, der Satz „Beim Einreichen als nicht erfüllt
  gemeldet.“ zusätzlich zum roten Rahmen. Die Nummer im Kreis bleibt immer stehen, den Stand trägt die
  Pille („erfüllt“ `ok`, „wird geprüft“ `wait`, „offen“ `info`); Voraussetzungen als `h2` in einer
  geordneten Liste. Gemeinde und Fächer haben eine Beschriftung, die Platzhalter bleiben (nur Umlaute).
  „Mindestens 75% erforderlich“ steht als Fehler am Feld — erst nach dem Verlassen des Felds bzw. sofort
  bei einem geladenen Wert unter 75, nicht schon beim Tippen der ersten Ziffer — auch nicht beim Überschreiben eines
  geladenen Werts; ein stehender Hinweis bleibt beim Tippen unter 75 stehen und verschwindet ab 75. Die sechs
  Selbsterklärungen bleiben Wort für Wort (F10).
- **Beurteilung:** Die Schrittüberschrift ist die `h1` (vorher `h2`, keine `h1`) und steht auch, wenn
  keine Bewertungsvorlage hinterlegt ist; dann darüber ein `Hinweis` `critical` „Kein
  Beurteilungs-Template hinterlegt — bitte HR kontaktieren.“ (vorher nur in Schritt 2). Die Schrittkarte
  ist ein Formular: Enter in einem einzeiligen Feld führt zum nächsten Schritt (nach dem Speichern).
  Noten über die `Bewertungsskala` (F9), Gesamturteil und Antworten der Referenz als Auswahlgruppen ohne
  Farbknöpfe — ein zweiter Klick auf die gewählte Antwort schickt deshalb keinen PUT mehr. Sperrgrund am
  Einreichen („Noch offen: Befangenheits-Erklärung, Bewertungen …“) und an „Referenz einreichen“ („Noch
  offen: 7 Prüfpunkte, Gemeinde-Referenz.“). In Schritt 3 unter der Begründung „Noch n Zeichen bis zum
  Mindestumfang.“. Zusammenfassung mit Werten in Worten („keine Befangenheit bestätigt“, „nicht
  bewertet“) statt ✓/✗ und Farbe, Kriterien mit vollem Namen, Zeitpunkte wie im
  Feld („TT.MM.JJJJ, HH:MM“, ohne Umrechnung).
  `legal-box.tsx` ist ein `Hinweis` `info` mit Titel „Rechtsgrundlage“ (`h2`), Wortlaut unverändert.
  Fehler bleiben bis zur nächsten Aktion (F8, das Ausblenden nach 5 s ist entfernt).
- **Kenntnisnahme:** im `FormularRahmen`; Eckdaten, Gesamturteil, Gespräch und Referenz als
  `Gruppe`/`Zeile`, Bewertungen je Kategorie mit `h3`. Gesamturteil neutral als Text („Ja, erfüllt“).
  Die Gegenäußerung hat eine verknüpfte Beschriftung, die Belehrung steht als Hilfe am Feld (Wortlaut
  unverändert). Sperrgrund „Noch offen: Bestätigung der Kenntnisnahme“; ein Fehler steht als angesagter
  `Hinweis` über dem Knopf statt über den Eckdaten. Datum in deutscher Zeit (vorher Browserzeit).
- **Prüfseite (F13):** im `FormularRahmen` (Titel „Verifikation“, Einrichtung als Unterzeile); die
  `h1` und der Satz „Read-Only-Audit-Sicht …“ unverändert im Inhalt, der Fußvermerk als `footer` nach
  dem Rahmen. Abschnitte als `Gruppe`, Rechtsgrundlagen mit Kurzform UND voller Bezeichnung (vorher nur
  im Tooltip), nichts mehr abgeschnitten. Neu im Segment: `layout.tsx` (Antwortadresse), `not-found.tsx`
  (Status 404, „Dieser Link ist nicht gültig“ mit eigenem Satz für den QR-Code: „Bitte scannen Sie den
  QR-Code im Beurteilungs-PDF erneut oder öffnen Sie den vollständigen Link. …“), `error.tsx` (`NETZ`
  mit „Erneut versuchen“, `router.refresh()` und `reset()` in einer Transition), `texte.ts`. Die
  Sperrseite der Bremse steht im Rahmen, ihr Satz bleibt wörtlich, Status 200.
- **„Nicht gespeichert“:** Scheiterte ein Speichern, stand im Kopf weiter „Gespeichert HH:MM“ vom
  letzten Erfolg — Antrag, Beurteilung und dieselbe Lücke in Exit-Interview und Zeugnis-Bewertung
  (U5d.1). Jetzt zeigt der Kopf „Nicht gespeichert“, bis das nächste Speichern gelingt.
- **Fehler im Bestand behoben, der nicht zum Umbau gehört:** Die Prüfseite stürzte bei jedem Aufruf mit
  „kopf.get is not a function“ ab. `getClientIp` (`src/lib/rate-limit.ts`) erkannte einen `Request` an
  der Eigenschaft `headers` — die hat aber auch der Header-Adapter, den `await headers()` in einer
  Server-Komponente liefert (ein schlichtes Objekt ohne `get`). Seit `86f632b` (07.09.2026) und damit in
  jedem ausgerollten Stand; die Tests ahmten `headers()` mit einem echten `Headers` nach und sahen es
  nicht. Jetzt: `"get" in quelle`, Test mit dem echten Adapter von Next.js, auch im Test der Seite.
  Eigener Commit `fix(sicherheit)`, derselbe zusätzlich als PR #41 von `main` (Zweig
  `fix/pruefseite-client-ip`), damit er unabhängig vom Umbau ausgerollt werden kann; ein Rückfall auf ein
  älteres Image bringt den Absturz zurück.
- **Bestand, nicht behoben (F11, eigener Fix-PR danach):** Antrag: Der Stellenumfang zählt ab 0 als
  erfüllt (Sperrgrund und Sperre folgen dieser Bedingung); Einreichen trotz gescheitertem Speichern;
  Speichern nach dem Einreichen; rohe Browsermeldungen und 410 als Rohtext während der Arbeit.
  Beurteilung: Das Zwischenspeichern der Referenz schickt den Stand vor der letzten Änderung (veraltete
  Closure, als „(Bestand)“ im Test); der Satz in Schritt 3 „… bevor Sie zum nächsten Schritt
  weitergehen können“ stimmt nicht („Weiter“ ist nie gesperrt); Datumsfelder um die UTC-Verschiebung
  versetzt (`types.ts`: jedes erneute Öffnen und Speichern macht Termin, Nachbesprechung und
  Beurteilungsgespräch um den Abstand zur UTC früher, im Winter eine, im Sommer zwei Stunden — bis in
  Prüfseite und PDF; Code-Review 17.12.2026, zuerst
  beheben); Einreichen trotz gescheitertem Speichern, auch bei der Referenz (die Fehlermeldung
  verschwindet dabei). Kenntnisnahme: 410 beim Quittieren
  und „Failed to fetch“ roh; „noch nicht eingereicht“ erscheint als „Link nicht gültig“; die Grenze von
  10.000 Zeichen prüft erst der Server. Prüfseite: Schnitte mit Punkt statt Komma (wie in der
  Zeugnis-Bewertung). Zur Kenntnis (DSB): Wer den QR-Code hat, sieht Personalnummer, Adresse der
  Schulleitung, Begründung, Gesprächsnotizen und Gegenäußerung im Wortlaut.
- **Tests:** `verbeamtung-antrag-seite.test.tsx`, `verbeamtung-beurteilung-seite.test.tsx`,
  `verbeamtung-kenntnisnahme-seite.test.tsx` und `verbeamtung-pruefseite.test.tsx` (zusammen 313)
  beschreiben die alten Seiten vor dem Umbau (eigener Commit) und laufen danach grün; nachgezogen sind
  nur Strukturprüfungen und die hier genannten Abweichungen (75 %-Hinweis nach dem Verlassen, „Nicht
  gespeichert“, Überschriften). Dazu je ein Abschnitt „Bausteine und Barrierefreiheit (U5d.4)“ mit axe
  über alle Zustände. Die Prüfungen der Kenntnisnahme, dass ein Fehler auch nach Minuten stehen bleibt,
  stellen die falsche Uhr vor dem Zeichnen um (gegengeprüft: mit einem 5-s-Zeitgeber werden sie rot).
- **Nach dem Code-Review (17.12.2026), behoben:** (1) Die Zusammenfassung der Beurteilung rechnete die
  getippten Zeitpunkte über `formatZeitpunktDE` in deutsche Zeit um. Ein `datetime-local`-Wert hat
  aber keine Zone, das Gerät las ihn in seiner eigenen: Außerhalb der deutschen Zeit stand dort eine
  andere Uhrzeit als im Feld, am Abend ein anderer Tag (Test in UTC: aus 23:30 wurde „16.03.2027,
  00:30“). Jetzt wird der Wert nur umgestellt („TT.MM.JJJJ, HH:MM“), wie auf der alten Seite. (2)
  Derselbe Hinweis bei einem zweiten Versuch wird wieder angesagt (Kontoeinrichtung, BEM-Einwilligung,
  Vertragsformular, Stellungnahme der Elternzeit-Leitung): erst leeren UND zeichnen (`flushSync`), dann setzen — wie in den Dialogen des
  Vertragsendes; vorher blieb das Element stehen, und niemand hörte den zweiten Versuch. (3) Der
  Zähler einer zu langen Stellenbezeichnung (Altbestand) wird nicht mehr bei jedem Tastendruck
  angesagt: `Feld` kennt dafür `ansagen={false}`, der Fehler bleibt am Feld (`aria-describedby`,
  `aria-invalid`). (4) Der 75-%-Hinweis meldet sich auch beim Überschreiben eines geladenen Werts erst beim
  Verlassen; ein schon stehender Hinweis bleibt beim Tippen unter 75 stehen (dasselbe Element, keine
  neue Ansage) und verschwindet ab 75 — spät melden, früh zurücknehmen. Je Befund ein Test, der ohne
  die Änderung rot ist (Mutationsprobe, auch für die Grenze 75), danach eine unabhängige Gegenprüfung
  aus drei Blickwinkeln. Fünf Befunde im Bestand gehören zu F11 (Liste oben). Offen, schon auf `main`
  (U5c), eigener kleiner Fix: Die Upload-Seite „Unterlagen nachreichen“ sagt dieselbe abgewiesene
  Datei beim zweiten Versuch nicht an (`upload-seite.tsx`, Vorprüfung setzt dieselbe Liste).
- **Testdaten:** `scripts/verbeamtung-testdaten.js` (neu) legt fünf Vorgänge an (`PSI-<Jahr>-<Kuerzel>-T01`
  Antrag offen, `T02` Beurteilung in Schritt 2, `T03` Referenz offen, `T04` zur Kenntnisnahme
  freigegeben, `T05` quittiert mit Gegenäußerung) samt Links. Weil die Prüfseite zeigt, wer angefordert
  und freigegeben hat, schreibt es diese Protokolleinträge nur mit einem Konto auf `@beispiel.invalid`,
  sonst ohne Konto — nie mit dem ältesten HR-Konto, das in einer Entwicklungsdatenbank meist eine echte
  Person ist.
- **Sperrklinke:** alle Dateien der vier Seiten auf 0 (palette 1049, svg 102). **Tastaturprobe** in 375
  und 1440 px ohne Befund außer den bekannten (Kalendersymbol am Datumsfeld). Bilder `u5d4-…` in 375,
  768 und 1440 px, dazu die Sperrseite und die 404 der Prüfseite.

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

## 10. Fragen vor dem Bau – entschieden am 02.12.2026 (F1–F4), 14.12.2026 (F5–F9) und 17.12.2026 (F10–F13)

| # | Frage | Entscheidung |
|---|---|---|
| F1 | Zuschnitt in vier Stufen, U5a zuerst? | **ja** |
| F2 | Antwortadresse (`replyToEmail`) auf öffentlichen Fehlerseiten zeigen? Sie ist dann für jeden mit irgendeinem Link-Format lesbar (es ist das HR-Postfach, kein persönliches). | **ja** |
| F3 | Statusseite unter dem Fragebogen-Link in U5b, ohne Ablauftext bis das Personalbüro einen liefert? | **ja** |
| F4 | Feldweises Speichern in Fragebogen und Modalitäten (U5b)? | **ja** |
| F5 | U5c: Die Fehlermeldung der Aufgabenseite bleibt stehen bis zur nächsten Aktion, statt nach fünf Sekunden zu verschwinden (WCAG 2.2.1; die Upload-Seite macht es schon so)? | **ja** (14.12.2026) |
| F6 | U5c: Die Unterbausteine der Aufgabenseite (Bemerkung, „Eilt“, „Entfällt“, Angaben, „Übergabe vermerken“, Rücknahme) mit umbauen — „Eilt“ und „Entfällt“ ändern sich dann auch im Reiter Checkliste des Onboardings? | **ja** (14.12.2026) |
| F7 | U5d: Zuschnitt in vier Teilstufen mit eigenem PR (U5d.1 Exit-Interview + Zeugnis, U5d.2 Elternzeit, U5d.3 BEM + Konto + Vertrag, U5d.4 Verbeamtung + Prüfseite)? | **ja**, in dieser Reihenfolge (14.12.2026) |
| F8 | U5d: Fehler in Exit-Interview, Zeugnis und Beurteilung bleiben bis zur nächsten Aktion stehen (wie F5)? | **ja** (14.12.2026) |
| F9 | U5d: Bewertungsskalen als Auswahlgruppe, gewählte Stufe in `action`, Wert in Zahl und Wort, ohne Ampelfarben? | **ja** (14.12.2026) |
| F10 | U5d.4: Die sechs Selbsterklärungen an den Ankreuzfeldern des Antrags („Ich bestaetige …“) — Rechtstext Wort für Wort oder normaler Text mit Umlauten? | **Wort für Wort**, mit Ersatzschreibung (17.12.2026) |
| F11 | U5d.4: Logikfehler im Bestand der Verbeamtungsseiten (Stellenumfang ab 0 erfüllt, Einreichen trotz gescheitertem Speichern, veraltete Closure der Referenz, UTC-Verschiebung, rohe Fehlertexte) im Umbau beheben? | **nein**, eigener Fix-PR danach (17.12.2026; Liste in 4.8, „Wie gebaut: U5d.4“) |
| F12 | U5d.4: `BeurteilungStatusStepper` auf den öffentlichen Seiten ersetzen (im Portal bleibt er)? | **ja**, durch einen Satz bzw. den `Fortschritt` (17.12.2026) |
| F13 | U5d.4: Prüfseite — Sperrseite, unbekannter Code und Ladefehler im Rahmen (`LinkZustand`) mit eigener `not-found.tsx` und `error.tsx`? | **ja** (17.12.2026) |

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
| 14.12.2026 | **U5c gebaut** (Branch `ux-u5c`, Abschnitt 4.7, F5 und F6 entschieden): Aufgabenseite der Abteilungen und Upload-Seite „Unterlagen nachreichen“ im `FormularRahmen` aus den Bausteinen — `Gruppe`/`Zeile`, `Statuspille` (Töne `info`/`wait`/`critical`/`ok`/`neutral` nach Abschnitt 4.7), `Hinweis`, `ZeilenHinweis`, `Button`, `FELD_KLASSE`, `lucide-react`; Unterbausteine (Bemerkung, „Eilt“, „Entfällt“, Angaben, „Übergabe vermerken“, Rücknahme) mit umgebaut, „Eilt“ und „Entfällt“ damit auch im Reiter Checkliste. Fehler der Aufgabenseite bleiben bis zur nächsten Aktion (F5). Balken der Upload-Seite `sticky` statt `fixed`, mit `scroll-padding-bottom`; Kopf des Rahmens am Handy (Abweichungen in 4.7). Tests: axe über beide Arbeitsansichten, Töne je Stand, `HAKEN_FARBEN` im Kontrasttest, F5. Sperrklinke: beide Dateien auf 0 (hexKlasse 125, farbfunktionKlasse 0, palette 1188, svg 111). Testdaten Lage 12 (`onboarding-testdaten.js`), Bilder in 375/768/1440 px unter `screenshots/u5/` (`u5c-…`), Tastaturprobe im Browser. `npm run pruefen` grün (287 Suiten, 9058 Tests). |
| 14.12.2026 | **Feinplan U5d** (Abschnitt 4.8): Inventur der zwölf übrigen Seiten (keine mit Komponententest, acht mit eigenem Kopf, Bewertungsknöpfe ohne Auswahl für Screenreader); F7–F9 entschieden; Zweig `ux-u5d1` auf `ux-u5c`. |
| 14.12.2026 | **U5d.1 gebaut** (Zweig `ux-u5d1`): Exit-Interview und Zeugnis-Bewertung auf den Bausteinen, `Bewertungsskala`, Fehler bleibt stehen (F8), Skalen ohne Ampel (F9); Charakterisierungstests vor dem Umbau; Bilder `u5d1-…`. |
| 15.12.2026 | **U5d.2 gebaut** (Zweig `ux-u5d2` auf `ux-u5d1`): Elternzeit — vorläufiger und endgültiger Antrag, Stellungnahme der Leitung — auf den Bausteinen, neuer Baustein `Feld`, `DATEI_KNOPF` geteilt, Sperrgrund unter „Weiter“, Datum über `formatDatumDE`; Charakterisierungstests vor dem Umbau; Testdaten `scripts/elternzeit-testdaten.js`; Bilder `u5d2-…`. |
| 15.12.2026 | **U5d.2, Befunde aus dem Code-Review:** `DateiAblage` (Ziehen und Ablegen, auch Upload-Seite), `scroll-padding-top` des klebenden Kopfs, hörbare Fragennummer im Exit-Interview, Hochrollen der Elternzeit-Anträge, Sternvorschau, Testdaten-Skript. Offen zur Entscheidung: Enter-Taste in Formularen und sieben Befunde im Bestand (Abschnitt 4.8, „Wie gebaut: U5d.2“). |
| 15.12.2026 | **U5d.3 gebaut** (Zweig `ux-u5d3` auf `ux-u5d2`): BEM-Einwilligung, Kontoeinrichtung und Vertragsformular auf den Bausteinen, `Feld` mit `hilfe`, `auswahlZeile` geteilt, Fehler am Feld, Entscheidung des Vertrags als Auswahlgruppe; Charakterisierungstests vor dem Umbau; Testdaten `scripts/bem-testdaten.js`; Bilder `u5d3-…`. |
| 17.12.2026 | **U5d.4 gebaut** (Zweig `ux-u5d4` auf `ux-u5d3`, F10–F13 entschieden): Antrag, Beurteilung samt Referenz, Kenntnisnahme und Prüfseite auf den Bausteinen; Stepper durch `beurteilungStandText` bzw. `Fortschritt` mit `freieWahl` ersetzt; neue Bausteine `Anzahlstand` und `NoteMarke`; Prüfseite mit `not-found.tsx`/`error.tsx`; „Nicht gespeichert“ auch in den U5d.1-Seiten; Absturz der Prüfseite im Bestand behoben (`getClientIp`, seit `86f632b`); Charakterisierungstests vor dem Umbau; Testdaten `scripts/verbeamtung-testdaten.js`; Bilder `u5d4-…`. Durchsicht mit sechs Blickwinkeln, bestätigte Befunde behoben. `npm run pruefen` grün (301 Suiten, 9620 Tests). Damit ist U5d gebaut. |
| 17.12.2026 | **U5d.4, Befunde aus dem Code-Review:** Zeitpunkte der Zusammenfassung wie im Feld (ohne Umrechnung), derselbe Hinweis bei einem zweiten Versuch wieder angesagt (`flushSync`, auch Elternzeit-Leitung), mitzählender Fehler ohne Ansage (`Feld` mit `ansagen={false}`), 75-%-Hinweis spät melden, früh zurücknehmen. Fünf Befunde im Bestand zu F11 (Abschnitt 4.8); offen die Upload-Seite (U5c, auf `main`). |
