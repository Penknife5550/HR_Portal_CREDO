# CREDO HR-Portal

Digitales Einstellungsmanagement-Portal fuer die CREDO Schultraegergruppe. Das System bildet den gesamten Onboarding-Prozess neuer Mitarbeiter ab -- vom Personalfragebogen ueber die Einstellungsmodalitaeten durch den Vorgesetzten bis zur finalen Pruefung durch die HR-Abteilung.

Weitere Dokumentation: Uebersicht aller Plaene, Anleitungen und Protokolle in [`docs/README.md`](docs/README.md); lokale Entwicklungsumgebung auf einem neuen Rechner (ohne Werte) in [`docs/entwicklung/lokale-umgebung.md`](docs/entwicklung/lokale-umgebung.md).

---

## Inhaltsverzeichnis

1. [Projektuebersicht](#projektuebersicht)
2. [Technologie-Stack](#technologie-stack)
3. [Architektur](#architektur)
4. [Schnellstart (Entwicklung)](#schnellstart-entwicklung)
5. [Deployment (Produktion)](#deployment-produktion)
6. [Admin-Login](#admin-login)
7. [Features](#features)
8. [Webhook-Integration (n8n)](#webhook-integration-n8n)
9. [E-Mail-System](#e-mail-system)
10. [Sicherheit](#sicherheit)
11. [Datenbank](#datenbank)
12. [Rollen und Berechtigungen](#rollen-und-berechtigungen)
13. [Troubleshooting](#troubleshooting)

---

## Projektuebersicht

Das CREDO HR-Portal digitalisiert den Einstellungsprozess fuer alle 16 Mandanten der CREDO-Gruppe (Gymnasien, Gesamtschulen, Grundschulen, Berufskollegs, Kitas, Verwaltung). Es ersetzt papierbasierte Personalbogen und manuelle Abstimmungsprozesse durch einen strukturierten, webbasierten Workflow.

**Kernfunktionen:**

- HR erstellt einen Onboarding-Vorgang und laedt den neuen Mitarbeiter per Magic Link ein.
- Der Mitarbeiter fuellt den Personalfragebogen online aus (persoenliche Daten, Bankverbindung, Sozialversicherung, Steuer).
- Der Vorgesetzte ergaenzt die Einstellungsmodalitaeten (Vertragsdaten, Verguetung, Arbeitszeiten).
- HR prueft, exportiert und schliesst den Vorgang ab.
- Alle sensiblen Daten (IBAN, SV-Nummer, Steuer-ID) werden AES-256-GCM-verschluesselt gespeichert.

---

## Technologie-Stack

| Komponente       | Technologie                          |
|------------------|--------------------------------------|
| Framework        | Next.js 15 (App Router)              |
| Frontend         | React 19, TailwindCSS 4              |
| UI-Komponenten   | Radix UI, Lucide Icons               |
| Formulare        | React Hook Form + Zod-Validierung    |
| Backend/API      | Next.js API Routes (Route Handlers)  |
| Datenbank        | PostgreSQL 16                        |
| ORM              | Prisma 6                             |
| Authentifizierung| JWT (jose + jsonwebtoken), bcryptjs  |
| E-Mail           | Nodemailer (SMTP, primaer)           |
| Containerisierung| Docker, Docker Compose               |
| Reverse Proxy    | Caddy (extern)                       |
| Sprache          | TypeScript 5                         |

---

## Architektur

```
credo-hr-portal/
├── prisma/
│   ├── schema.prisma          # Datenmodell (16 Models)
│   ├── seed.ts                # Initial-Seed (Admin-User, Mandanten)
│   └── seed-check.js          # Pruefen ob Seed noetig ist
├── src/
│   ├── app/
│   │   ├── (portal)/          # Geschuetzte Portal-Routen (JWT-Auth)
│   │   │   ├── dashboard/     # Uebersicht aller Onboarding-Vorgaenge
│   │   │   ├── benutzerverwaltung/  # User-Management
│   │   │   ├── vorlagen/      # Formular-Templates konfigurieren
│   │   │   ├── checklisten/   # Checklisten-Vorlagen
│   │   │   ├── mandanten/     # Einrichtungen/Mandanten verwalten
│   │   │   └── einstellungen/ # Webhooks, SMTP, E-Mail-Vorlagen
│   │   ├── api/               # REST API (Route Handlers)
│   │   │   ├── auth/          # Login/Logout/Session
│   │   │   ├── onboarding/    # Onboarding-CRUD
│   │   │   ├── fragebogen/    # Personalfragebogen-API
│   │   │   ├── modalitaeten/  # Vorgesetzten-Eingaben
│   │   │   ├── settings/      # Webhooks, SMTP, Templates
│   │   │   └── ...
│   │   ├── fragebogen/        # Oeffentliche Seite: Personalfragebogen (Magic Link)
│   │   └── modalitaeten/      # Oeffentliche Seite: Vorgesetzten-Formular
│   ├── components/            # Wiederverwendbare UI-Komponenten
│   ├── lib/                   # Utilities (DB, Encryption, Mailer, Webhooks)
│   └── middleware.ts          # Security Headers + JWT-Validierung
├── docker-compose.yml         # Produktions-Setup (PostgreSQL + App + Gotenberg)
├── Dockerfile                 # Multi-Stage Build
├── entrypoint.sh              # DB-Migration + Seed + Start
└── .env.example               # Vorlage fuer Umgebungsvariablen
```

---

## Schnellstart (Entwicklung)

### Voraussetzungen

- Node.js 22 (wie im Image, `node:22-alpine` im `Dockerfile`)
- PostgreSQL 16 (lokal oder Docker)
- npm

### Installation

Massgeblich und ausfuehrlich (Datenbank-Container auf Port 5433, Werte der `.env`, Anmelden, Stolpersteine): [`docs/entwicklung/lokale-umgebung.md`](docs/entwicklung/lokale-umgebung.md). Kurzfassung:

```bash
# Repository klonen
git clone https://github.com/Penknife5550/HR_Portal_CREDO.git
cd HR_Portal_CREDO

# Abhaengigkeiten genau nach package-lock.json installieren
npm ci

# .env im Repo-Ordner anlegen, alle Werte selbst erzeugen (lokale-umgebung.md, Abschnitt 5).
# .env.example taugt nur als Muster: Port 5432 statt 5433, und N8N_API_KEY nicht uebernehmen
# (der Platzhalter schaltete den n8n-Schluessel frei).

# Prisma Client generieren und Datenbank-Schema anlegen (nie prisma migrate dev)
npx prisma generate
npx prisma db push

# Seed (Admin-User und Mandanten), danach System-Vorlagen und einmalige Datenmigrationen
npm run db:seed
node prisma/seed-check.js

# Entwicklungsserver starten
npm run dev
```

Das Portal ist dann unter `http://localhost:3000` erreichbar.

### Hilfreiche Befehle

| Befehl              | Beschreibung                                |
|---------------------|---------------------------------------------|
| `npm run dev`       | Entwicklungsserver starten                  |
| `npm run build`     | Produktions-Build erstellen                 |
| `npm run db:push`   | Datenbank-Schema synchronisieren            |
| `npm run db:seed`   | Seed ausfuehren (Admin + Mandanten)         |
| `npm run db:studio` | Prisma Studio oeffnen (Datenbank-Browser)   |
| `npm run lint`      | ESLint ausfuehren                           |
| `npm run pruefen`   | Typen, Lint und Tests — vor jedem Push      |

`npm run db:migrate` nicht verwenden: Das Schema wird ohne Migrationen per `db push` abgeglichen, und `prisma migrate dev` boete an, eine so gepflegte Datenbank zurueckzusetzen (`prisma/migrations/` ist ein ungenutzter Rest).

---

## Deployment (Produktion)

> **Massgeblich fuer Betrieb und Deploy ist [`CLAUDE.md`](CLAUDE.md), Abschnitt „Docker / Deployment“** (Pflichtvariablen, Sicherung vor dem Schema-Abgleich, feste Anker fuer Deploy und Rueckfall), dazu der Ablaufplan des jeweiligen Server-Updates unter [`docs/historie/`](docs/README.md). Dieser Abschnitt ist eine Kurzfassung; am 18.10.2026 an Datei- und Containernamen angeglichen.

### 1. Umgebungsvariablen erstellen

Erstelle eine Datei `.env` im Projektverzeichnis (Muster: `.env.production.example`):

```bash
# Datenbank
DB_PASSWORD=ein_sicheres_db_passwort

# Auth – Mindestens 32 Zeichen, zufaellig generiert
JWT_SECRET=ein_langes_zufaelliges_geheimnis_min_32_zeichen

# Verschluesselung – Generieren mit: openssl rand -hex 32
ENCRYPTION_KEY=64_zeichen_hex_string

# Eigener Schluessel fuer BEM-Gesundheitsdaten – openssl rand -hex 32, NICHT derselbe Wert
BEM_ENCRYPTION_KEY=64_zeichen_hex_string

# Absicherung der Cron-Routen fuer den Handaufruf – openssl rand -base64 24 (mindestens 24 Zeichen)
CRON_SECRET=mindestens_24_zeichen

# Admin-Passwort beim ersten Start (optional; ohne Wert erzeugt der Seed ein Zufallspasswort)
ADMIN_INITIAL_PASSWORD=

# App-URL (Domain mit HTTPS)
APP_URL=https://hr.fes-credo.de

# Magic Link Gueltigkeit in Stunden (Standard: 720 = 30 Tage)
MAGIC_LINK_EXPIRY_HOURS=720

# Optional: n8n API-Key fuer Service-Aufrufe
N8N_API_KEY=
```

### 2. Wichtige Umgebungsvariablen erklaert

| Variable                  | Pflicht | Beschreibung                                                                 |
|---------------------------|---------|------------------------------------------------------------------------------|
| `DATABASE_URL`            | Ja      | PostgreSQL-Verbindungsstring. Wird in Docker automatisch zusammengesetzt.    |
| `DB_PASSWORD`             | Ja      | Passwort fuer den PostgreSQL-Benutzer `hrportal` (`docker-compose.yml`).     |
| `JWT_SECRET`              | Ja      | Geheimnis fuer JWT-Token-Signierung. Mindestens 32 Zeichen. Darf nicht `dev_secret` enthalten. |
| `ENCRYPTION_KEY`          | Ja      | 64 Hex-Zeichen fuer AES-256-GCM-Verschluesselung sensibler Felder. Generieren: `openssl rand -hex 32` |
| `BEM_ENCRYPTION_KEY`      | Ja      | 64 Hex-Zeichen, eigener Schluessel fuer BEM-Gesundheitsdaten (nicht derselbe Wert wie `ENCRYPTION_KEY`). Ohne ihn bricht der Entrypoint ab. |
| `CRON_SECRET`             | Ja      | Absicherung der Cron-Routen fuer den Handaufruf; die taeglichen Laeufe startet der Zeitplaner des Portals. Mindestens 24 Zeichen, sonst antworten mehrere Routen mit 500. |
| `ADMIN_INITIAL_PASSWORD`  | Nein    | Passwort des initialen Admin-Accounts. Ohne Wert erzeugt der Seed ein Zufallspasswort und gibt es einmal aus. |
| `APP_URL`                 | Ja      | Oeffentliche URL des Portals. Wird fuer Magic Links in E-Mails verwendet.   |
| `MAGIC_LINK_EXPIRY_HOURS` | Nein   | Gueltigkeit der Magic Links in Stunden (Standard: 720 = 30 Tage).           |
| `N8N_API_KEY`             | Nein    | Optionaler API-Key fuer n8n-Service-Aufrufe.                                 |
| `PERSONALSTAMM_SECRET`    | Nein    | Geheimnis des Webhooks `POST /api/webhooks/personalstamm` (Personalstamm aus DokuBit, n8n-Stammablauf). Eigenes Geheimnis, nicht `CRON_SECRET`; mindestens 24 Zeichen und verschieden von `CRON_SECRET`, sonst antwortet der Webhook mit 500. Generieren: `openssl rand -base64 24`. Nur fuer den Stammabgleich noetig; der Entrypoint prueft es nicht. |

### 3. Docker Compose starten

```bash
sudo docker compose up -d --build
```

Das Entrypoint-Skript fuehrt automatisch aus (Einzelheiten: `CLAUDE.md`, „Entrypoint“):
1. Pflicht-Umgebungsvariablen pruefen (JWT_SECRET, ENCRYPTION_KEY, BEM_ENCRYPTION_KEY, DATABASE_URL)
2. Schema vergleichen; nur bei einem Unterschied: Sicherung per `pg_dump` nach `/backups` (schlaegt sie fehl, bricht der Start ab), dann `prisma db push --accept-data-loss`
3. Seed-Check: System-Vorlagen, einmalige Datenmigrationen, Seed nur, solange noch kein Benutzer existiert
4. Next.js-Server starten

### 4. Netzwerk-Voraussetzungen

Das Produktions-Setup erwartet ein externes Docker-Netzwerk `reverse_proxy`, ueber das Caddy als Reverse Proxy die Anfragen an den Container weiterleitet. Die Domain `hr.fes-credo.de` muss auf den Server zeigen.

```bash
# Falls das Netzwerk noch nicht existiert:
docker network create reverse_proxy
```

---

## Admin-Login

Nach dem ersten Start wird automatisch ein Admin-Account angelegt:

| Feld      | Wert                                                       |
|-----------|------------------------------------------------------------|
| E-Mail    | `dimitri@credo-gruppe.de`                                  |
| Passwort  | Wert von `ADMIN_INITIAL_PASSWORD`; ohne Wert ein Zufallspasswort, das der Seed einmal ausgibt |
| Rolle     | `SUPER_ADMIN`                                              |

Login-URL: `https://<APP_URL>/login`

Es wird dringend empfohlen, das Passwort nach dem ersten Login zu aendern. Lokal hilft, wenn das ausgegebene Passwort verloren ist, `node scripts/dev-passwort-neu.js <e-mail>` (nur gegen eine lokale Datenbank; Einzelheiten in [`docs/entwicklung/lokale-umgebung.md`](docs/entwicklung/lokale-umgebung.md), Abschnitt 7).

---

## Features

### Dashboard

- Uebersicht aller Onboarding-Vorgaenge mit Status-Filtern
- Neuen Onboarding-Vorgang erstellen (Mandant waehlen, E-Mail eingeben)
- Detail-Ansicht pro Vorgang mit Fortschrittsanzeige
- Anzeige-IDs im Format `2026-GYM-001`

### Onboarding-Prozess (4 Schritte)

| Schritt | Beschreibung                                | Akteur         |
|---------|---------------------------------------------|----------------|
| 1       | HR erstellt Vorgang und versendet Magic Link | HR-Mitarbeiter |
| 2       | Mitarbeiter fuellt Personalfragebogen aus    | Neuer MA       |
| 3       | Vorgesetzter ergaenzt Einstellungsmodalitaeten | Vorgesetzter |
| 4       | HR prueft und schliesst Vorgang ab           | HR-Mitarbeiter |

Schritt 2 und 3 laufen seit 09/2026 **parallel, in beliebiger Reihenfolge**:
Den Vorgesetzten-Link kann HR jederzeit erzeugen, auch bevor der Fragebogen
da ist. Geprueft wird, sobald der Fragebogen eingereicht ist und — falls ein
Vorgesetzten-Link besteht — auch die Modalitaeten (siehe
[Onboarding-Status](#onboarding-status-zwei-spuren)).

HR sieht beide Spuren nebeneinander: Die Uebersicht des Vorgangs zeigt die
Schritte „Personalfragebogen" und „Einstellungsmodalitaeten" als zwei
gleichzeitig aktive Karten, im Kopf der Detailseite steht je Spur ein
Status-Chip.

### Personalfragebogen

Mehrstufiges Formular mit folgenden Bereichen:
- Persoenliche Angaben (Name, Geburtsdaten, Familienstand)
- Adresse und Kontaktdaten
- Bankverbindung (verschluesselt gespeichert)
- Sozialversicherung (verschluesselt gespeichert)
- Steuerdaten (verschluesselt gespeichert)
- Bildung und Beruf
- DSGVO-Einwilligung

Fragebogentypen: Standard (TV-L), Beamte, Erzieher (TV-L S), Minijob, Ehrenamt

### Vorgesetzten-Modalitaeten

Der Vorgesetzte erhaelt einen separaten Magic Link und ergaenzt:
- Betriebsstaette und Stellenbezeichnung (einzeilig, max. 200 Zeichen, wird in den Arbeitsvertrag uebernommen; technischer Feldname bleibt `stellenbeschreibung`)
- Vertragsdaten (Beginn, Befristung, Umfang)
- Haupt-/Nebenarbeitgeber-Zuordnung
- Verguetungsmodell (TV-L, TV-L S, Haustarif)
- Probezeit, Urlaub, Zulagen
- Zeiterfassung und Zusatzvereinbarungen

### Weitere Features

- **Export**: Daten fuer die Weiterverarbeitung exportieren
- **Checklisten**: Konfigurierbare Checklisten-Vorlagen pro Fragebogentyp — je Punkt mit Zustaendigkeit (Auswahl), Faelligkeit in Tagen und einem Hinweis fuer die zustaendige Stelle; Aufgaben mit zustaendiger Abteilung verschickt HR im Vorgang per Link (Onboarding und Offboarding)
- **Mandantenverwaltung**: 16 Einrichtungen (Schulen, Kitas, Verwaltung) verwalten
- **Vorlagen-Konfiguration**: Formularfelder und -schritte pro Fragebogentyp anpassen (versioniert)
- **Einstellungen**: Webhooks, SMTP, E-Mail-Vorlagen ueber das Admin-Portal konfigurieren
- **Benutzerverwaltung**: Portal-Benutzer anlegen und Rollen zuweisen
- **Notizen**: Freie Notizen pro Onboarding-Vorgang
- **Audit-Log**: Alle Aktionen werden protokolliert (wer, wann, was)

---

## Webhook-Integration (n8n)

### Funktionsweise

Das Portal versendet bei bestimmten Ereignissen HTTP-POST-Requests an konfigurierte Webhook-URLs. Der primaere Anwendungsfall ist die Integration mit n8n-Workflows, z.B. zum E-Mail-Versand oder zur Synchronisation mit Drittsystemen.

Der Dispatcher (`triggerWebhooks` in `src/lib/webhooks.ts`) arbeitet wie folgt:
1. Die E-Mail IMMER zuerst selbst per SMTP senden (`sendEventEmail`, Vorlage aus Einstellungen > E-Mail-Vorlagen; Ergebnis im Versandprotokoll)
2. Zusaetzlich aktive Webhooks fuer das Event aus der Datenbank laden
3. Jeden Webhook mit Retry-Logik ausfuehren (max. 3 Versuche, 10s Timeout) — unabhaengig vom Mailergebnis

### Events

| Event                      | Beschreibung                                           | Payload (Auswahl)                      |
|----------------------------|--------------------------------------------------------|----------------------------------------|
| `onboarding-created`       | Neuer Onboarding-Vorgang erstellt                      | email, vorname, nachname, firstName, lastName, displayId, fragebogenLink, organization, tokenExpiresAt |
| `questionnaire-confirmation-employee` | Eingangsbestaetigung an die neue Person, direkt nach dem Absenden des Fragebogens. Laeuft seit 09/2026 ueber den Dispatcher (vorher versendete die Route selbst per `sendEmail`) — damit wirken Versandprotokoll, Aktiv-Schalter, Empfaenger- und Antwortfelder der Vorlage, und ein Webhook auf dieses Ereignis feuert tatsaechlich | onboardingId, displayId, email, vorname, nachname, organization. Empfaenger ohne gespeicherte Vorlage: Katalog-Default `{{email}}` |
| `questionnaire-completed`  | Mitarbeiter hat Personalfragebogen abgeschickt (HR-Benachrichtigung) | onboardingId, displayId, email, mitarbeiter_name (Name oder neutrale Bezeichnung, nie die Adresse der Person), organization sowie genau EIN Merker zur Gegenspur: modalitaeten_eingereicht, modalitaeten_offen oder ohne_vorgesetzten_link |
| `supervisor-link-created`  | Magic Link fuer Vorgesetzten generiert (auch direkt beim Anlegen) | supervisorEmail, modalitaetenLink, employeeName / mitarbeiter_name (Name oder neutrale Bezeichnung, nie die Adresse der Person), displayId, supervisorTokenExpiresAt |
| `supervisor-completed`     | Vorgesetzter hat Modalitaeten ausgefuellt (HR-Benachrichtigung) | onboardingId, displayId, email, supervisorEmail, mitarbeiter_name (Name oder neutrale Bezeichnung), organization sowie genau EIN Merker zur Gegenspur: fragebogen_eingereicht oder fragebogen_offen |
| `offboarding-department-assigned` | Abteilung bzw. Fuehrungskraft bekommt ihre Offboarding-Aufgaben per Link („Abteilungen informieren", „Erneut senden", „Link erneuern", „Erinnern" nach Adressaenderung) | email, departmentKey, departmentName / abteilung, link / magicLink, token, expiresAt, taskCount (gelistete Aufgaben), aufgabenliste, aufgabenliste_html, anzahl_aufgaben, naechste_faelligkeit, erneut_gesendet, neuer_link, ist_fuehrungskraft |
| `offboarding-reminder`     | Erinnerung an eine informierte Abteilung — Knopf „Erinnern" und taeglicher Lauf mit gleichem Aufbau | email, departmentName / abteilung, link, expiresAt, reminderCount, level (INFO/WARNING/ESCALATION), overdueItems, upcomingItems, totalOpenItems, maxOverdueDays, ist_info, ist_warnung, ist_eskalation, ist_ueberfaellig, ueberfaellige_aufgaben, tage_ueberfaellig, aufgabenliste, aufgabenliste_html |
| `offboarding-task-completed` | Aufgabe offen → erledigt, genau einmal: ueber den Link oder im Portal (dort nur Aufgaben einer Link-Abteilung). Geht nur hinaus, wenn in der Vorlage ein An-Feld steht | itemId, aufgabe, departmentKey, departmentName / abteilung, erledigt_ueber („Link der Abteilung", „Link der Führungskraft", „Portal"), offene_aufgaben, offene_aufgaben_abteilung, kommentar (schon maskiert), kommentar_text (roh); Portal zusaetzlich taskId, taskTitle, taskCategory, completedById — kein `email` |
| `offboarding-department-completed` | Abteilung hat ueber ihren Link alles erledigt, genau einmal | email, departmentKey, departmentName / abteilung, completedAt, anzahl_aufgaben, ist_fuehrungskraft |
| `onboarding-department-assigned` | Abteilung bzw. Fuehrungskraft bekommt ihre Onboarding-Aufgaben per Link („Abteilungen informieren", „Erneut senden", „Link erneuern", „Erinnern" nach Adressaenderung) | email, departmentKey, departmentName / abteilung, link / magicLink, expiresAt, taskCount, aufgabenliste, aufgabenliste_html, anzahl_aufgaben, naechste_faelligkeit, erneut_gesendet, neuer_link, ist_fuehrungskraft; je nach Schluessel stellenbezeichnung, betriebsstaette, ansprechpartner_email — **kein `token`** |
| `onboarding-department-reminder` | Erinnerung an eine informierte Abteilung — Knopf „Erinnern" und Abschnitt 3 des taeglichen Laufs `/api/cron/reminders` mit gleichem Aufbau | email, departmentName / abteilung, link, expiresAt, reminderCount, level (INFO/WARNING/ESCALATION), overdueItems, upcomingItems, totalOpenItems, offene_aufgaben, maxOverdueDays, ist_info, ist_warnung, ist_eskalation, ist_ueberfaellig, ueberfaellige_aufgaben, tage_ueberfaellig, aufgabenliste, aufgabenliste_html, ist_fuehrungskraft |
| `onboarding-task-completed` | Aufgabe offen → erledigt, genau einmal und **nur ueber den Link** der Abteilung (das HR-Haekchen im Portal loest hier nichts aus). Geht nur hinaus, wenn in der Vorlage ein An-Feld steht | itemId, itemTitle, aufgabe, departmentKey, departmentName / abteilung, erledigt_ueber („Link der Abteilung" / „Link der Führungskraft"), offene_aufgaben, offene_aufgaben_abteilung, kommentar (schon maskiert), kommentar_text (roh) — kein `email` |
| `onboarding-department-completed` | Abteilung hat ueber ihren Link alle Onboarding-Aufgaben erledigt, genau einmal | email, departmentKey, departmentName / abteilung, completedAt, anzahl_aufgaben, ist_fuehrungskraft |

Die vier Offboarding-Events tragen zusaetzlich die Vorgangsfelder (offboardingId, displayId, employeeName, vorname, nachname, einrichtung, lastWorkingDay, austrittsdatum), die vier Onboarding-Events entsprechend onboardingId, displayId, employeeName / mitarbeiter_name (Name oder neutrale Bezeichnung, nie die private Adresse der Person), vorname, nachname, organization / einrichtung, contractStartDate und vertragsbeginn. Merker wie `neuer_link` oder `ist_warnung` sind `"ja"` oder leer. Alle aelteren Felder bleiben fuer bestehende Webhook-Abnehmer erhalten. Ist die Portal-Vorlage deaktiviert und fuer das Event ein Webhook aktiv, gilt der Link als zugestellt (Status `WEBHOOK`); sonst verschickt das Portal die Mail selbst, und ein zusaetzlicher n8n-Workflow mit eigener Mail fuehrt zu Doppelversand. Regeln: CLAUDE.md, Abschnitt „Abteilungsaufgaben".

Die beiden HR-Benachrichtigungen `questionnaire-completed` und
`supervisor-completed` sagen „bereit zur Pruefung" nur, wenn beide Spuren
vorliegen. Welcher Satz erscheint, steuert genau ein Merker im Payload
(`"ja"` oder leer, nie `true`/`false` — die Vorlagen kennen nur „nicht leer"):
`modalitaeten_eingereicht` bzw. `fragebogen_eingereicht` = bereit,
`ohne_vorgesetzten_link` = kein Vorgesetzten-Link vergeben (z. B. Ehrenamt,
ebenfalls bereit), `modalitaeten_offen` bzw. `fragebogen_offen` = die
Gegenspur fehlt noch. Die Merker kommen aus dem Status, den dieselbe
Transaktion aus beiden Spuren berechnet hat, nicht aus dem Lesestand davor.
Nach einem Deploy zeigen bereits gespeicherte Vorlagen den neuen Text erst
nach „Text auf Standard zuruecksetzen".

### Abteilungsaufgaben: Routen (Offboarding und Onboarding)

**Offboarding**

| Route | Wer | Zweck |
|-------|-----|-------|
| `POST /api/offboarding/[id]/department-links` | HR (Admin, HR-Leitung, Sachbearbeitung) | Body `{}` = Abteilungen informieren (leerer Body oder `null` = 400 „Ungültige Eingabe“); `{ "aktion": "erneut-senden" \| "erinnern" \| "link-erneuern", "departmentKey": "IT" }`. Antwort 201 (mindestens eine Mail versendet), 409 (nichts zu versenden, Grund je Abteilung), 502 (alle Versuche am Mailserver gescheitert); Body `{ data: { aktion, versendet[], uebersprungen[] }, meldung, hinweis }` |
| `GET /api/offboarding-tasks/[token]` | Abteilung, ohne Anmeldung | Nur die eigenen Aufgaben (ohne interne Notiz, ohne Fortschritt anderer Abteilungen); 404 ungueltig, 410 abgelaufen oder Vorgang abgebrochen |
| `PATCH /api/offboarding-tasks/[token]/[itemId]` | Abteilung, ohne Anmeldung | `{ "isCompleted": true, "comment": "…" }` (Kommentar max. 1000 Zeichen, `""` loescht); 409 bei abgeschlossenem Vorgang, 429 je IP bzw. je Link |
| `POST /api/cron/offboarding-reminders` | Zeitplaner des Portals; Handaufruf mit `Authorization: Bearer <CRON_SECRET>` | Taegliche Erinnerungen. Antwort `{ success, timestamp, remindersProcessed, errors, details[], uebersprungen[] }`; `details` fuehrt jeden Versuch mit `status` (SENT/WEBHOOK/SKIPPED/FAILED), `uebersprungen` die Links mit geaenderter oder fehlender Adresse |

**Onboarding**

| Route | Wer | Zweck |
|-------|-----|-------|
| `POST /api/onboarding/[id]/abteilungen` | HR (Admin, HR-Leitung, Sachbearbeitung) | Gleiche Body-Form wie im Offboarding (`{}` = informieren, leerer Body = 400, sonst `{ "aktion": …, "departmentKey": … }`). Antwort 201 / 409 / 502 mit demselben Bericht. Zusaetzlich 409 mit `grund: "MODALITAETEN_FEHLEN"` bzw. `"VERTRAGSBEGINN_FEHLT"`, solange die Einstellungsmodalitaeten nicht eingereicht sind — vorher steht der Vertragsbeginn nicht fest, nach dem sich die Faelligkeiten richten |
| `GET /api/onboarding/[id]/abteilungen` | Portal-Rollen | Uebersicht fuer Karte, Stepper und Dialog (`{ abteilungen, fuehrungskraft }`). Schreibt nichts und entschluesselt nichts |
| `GET /api/onboarding-tasks/[token]` | Abteilung, ohne Anmeldung | Nur die eigenen Aufgaben mit dem Hinweis aus der Vorlage, dazu Name, Vorgangsnummer, Einrichtung, Vertragsbeginn und die Zusatzangaben, die dieser Schluessel sehen darf (`zusatz`); 404 ungueltig (auch bei einem Offboarding-Token), 410 abgelaufen oder Vorgang nicht mehr aktiv |
| `PATCH /api/onboarding-tasks/[token]/[itemId]` | Abteilung, ohne Anmeldung | `{ "isCompleted": true, "comment": "…" }` (Kommentar max. 1000 Zeichen, `""` loescht); 409 bei abgeschlossenem Vorgang, 429 je IP bzw. je Link |
| `POST /api/cron/reminders` | Zeitplaner des Portals; Handaufruf mit `Authorization: Bearer <CRON_SECRET>` | Der **bestehende** taegliche Lauf; Abschnitt 3 erinnert die informierten Abteilungen. Die Antwort traegt zusaetzlich `departmentReminders` (`{ remindersProcessed, errors, details[], uebersprungen[] }`), `total` bleibt Mitarbeiter + Vorgesetzte. Ein eigener Cron ist nicht noetig |

Die Adressen der Abteilungen stehen unter **Einstellungen** > **Abteilungen** (`/api/settings/departments`), die Adresse der Fuehrungskraft am Vorgang (`supervisorEmail`, `supervisorName`) — im Onboarding immer die Adresse, die auch den Modalitaeten-Link bekommen hat.

### Personalstamm aus DokuBit: eingehender Webhook (Self-Service S0)

Anders als bei den Events oben ruft hier n8n das Portal auf: Der Stammablauf liest die Vertraege aus DokuBit und schickt sie in Stapeln, einen nach dem anderen (Schleife „Loop Over Items“; die Option „Batching“ wartet nicht auf die Antwort). Einrichtung, SQL-Abfrage und Checkliste vor dem ersten Produktivlauf: [`docs/module/selfservice/s0-personalstamm-n8n.md`](docs/module/selfservice/s0-personalstamm-n8n.md).

| Route | Wer | Zweck |
|-------|-----|-------|
| `POST /api/webhooks/personalstamm` | n8n, `Authorization: Bearer <PERSONALSTAMM_SECRET>` (nicht `CRON_SECRET`) | Body: ein Eintrag oder ein Array mit hoechstens 200 Eintraegen; eine Zeile ist ein Vertrag (Schluessel Mandant + Abrechnungskreis + MANR), die Person wird ueber die dienstliche Adresse erkannt. 400 bei unlesbarem Body, leerem Stapel oder mehr als 200 Eintraegen; 413 bei einem Body ueber 1 MiB; 401 ohne oder mit falschem Geheimnis; 500 `Konfigurationsfehler`, wenn `PERSONALSTAMM_SECRET` fehlt, kuerzer als 24 Zeichen oder gleich `CRON_SECRET` ist. Sonst immer 200 mit `{ success, summary, results[] }`: `summary` zaehlt angelegt, aktualisiert, unveraendert, uebersprungen, stillgelegt, reaktiviert, zweifelsfall, fehler und zeilen; `results` je Zeile `{ index, status, schluessel?, code?, feld? }` (`feld` nur bei `FORMATFEHLER`: Pfad des Feldes, ohne Wert), ohne Namen und Adressen. Jeder Aufruf schreibt einen AuditLog-Eintrag `PERSONALSTAMM_LAUF`; der Lauf „Wartung" loescht diese Eintraege nach 365 Tagen |

### Konfiguration

Webhooks werden ausschliesslich ueber das Admin-Portal konfiguriert:

**Einstellungen** > **Webhooks** > **Neuen Webhook hinzufuegen**

Pro Webhook wird konfiguriert:
- **Event**: Welches Ereignis den Webhook ausloest
- **Name**: Anzeigename (z.B. "n8n Onboarding Workflow")
- **URL**: Ziel-URL (z.B. `https://n8n.example.com/webhook/abc123`)
- **Authentifizierung**: Optionale Absicherung des Webhooks

### Authentifizierungsoptionen

| Typ       | Beschreibung                                                   |
|-----------|----------------------------------------------------------------|
| `none`    | Kein Auth-Header (Webhook-URL ist das einzige Geheimnis)       |
| `api_key` | Benutzerdefinierter Header + Wert (z.B. `X-API-Key: geheim`)  |
| `bearer`  | Authorization-Header mit Bearer-Token                          |
| `basic`   | HTTP Basic Auth (Benutzername + Passwort)                      |

Auth-Werte werden AES-256-GCM-verschluesselt in der Datenbank gespeichert.

Ein **Test-Button** im Admin-Portal ermoeglicht das Versenden eines Test-Payloads an den konfigurierten Webhook.

---

## E-Mail-System

### Zweistufiges System

| Prioritaet | Kanal              | Beschreibung                                              |
|------------|--------------------|-----------------------------------------------------------|
| 1 (primaer)| SMTP direkt        | Das Portal versendet jede E-Mail selbst (Versandprotokoll) |
| 2 (Zusatz) | n8n via Webhooks   | Optional, feuert zusaetzlich — nicht als Ersatz fuer SMTP |

### SMTP-Konfiguration

Unter **Einstellungen** > **SMTP** konfigurierbar:
- Host, Port, Verschluesselung (SSL/STARTTLS)
- Benutzername und Passwort (verschluesselt gespeichert)
- Absender-Name und E-Mail-Adresse
- Verbindungstest mit Test-E-Mail

### E-Mail-Vorlagen

Unter **Einstellungen** > **E-Mail-Vorlagen** editierbar. Jedes Webhook-Event hat eine korrespondierende E-Mail-Vorlage mit:
- Betreff (mit Variablen)
- HTML-Body (mit Variablen)
- Plaintext-Fallback

Verfuegbare Variablen (Auswahl): `{{vorname}}`, `{{nachname}}`, `{{email}}`, `{{einrichtung}}`, `{{vorgangsnummer}}`, `{{link}}`, `{{ablaufdatum}}`, `{{supervisor_email}}`

---

## Sicherheit

### Verschluesselung

- Sensible Personaldaten (IBAN, Sozialversicherungsnummer, Steuer-ID) werden mit **AES-256-GCM** verschluesselt in der Datenbank gespeichert.
- Der Verschluesselungsschluessel wird ueber `ENCRYPTION_KEY` konfiguriert (64 Hex-Zeichen = 256 Bit).
- Webhook-Auth-Werte und SMTP-Passwoerter werden ebenfalls verschluesselt gespeichert.

### Authentifizierung

- Portal-Benutzer melden sich mit E-Mail und Passwort an.
- Passwoerter werden mit **bcrypt** gehasht.
- Sessions basieren auf **JWT-Token** (HS256, signiert mit `JWT_SECRET`).
- Die Middleware validiert JWT-Token kryptographisch bei jedem Request auf geschuetzte Routen.
- Neue Mitarbeiter und Vorgesetzte erhalten zeitlich begrenzte **Magic Links** (Standard: 30 Tage).

### Security Headers

Die Middleware setzt automatisch:
- `Content-Security-Policy` (restriktiv, frame-ancestors: none)
- `Strict-Transport-Security` (HSTS, 1 Jahr)
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` (Kamera, Mikrofon, Geolocation deaktiviert)

### DSGVO-Konformitaet

- Einwilligung zur Datenverarbeitung wird im Fragebogen abgefragt und mit Zeitstempel protokolliert.
- Alle Aenderungen werden im Audit-Log festgehalten.
- Sensible Daten werden verschluesselt gespeichert.

---

## Datenbank

### Prisma Schema

Das Datenmodell umfasst 16 Models. Die wichtigsten:

| Model                | Beschreibung                                                      |
|----------------------|-------------------------------------------------------------------|
| `Organization`       | Mandant/Einrichtung (z.B. Gymnasium, Kita). 16 Mandanten bei CREDO. |
| `OnboardingProcess`  | Zentraler Vorgang pro Einstellung. Enthaelt Status, Magic Links, Referenzen. |
| `PersonalData`       | Personalfragebogen-Daten (vom Mitarbeiter ausgefuellt). Sensible Felder verschluesselt. |
| `SupervisorData`     | Einstellungsmodalitaeten (vom Vorgesetzten ausgefuellt).          |
| `Child`              | Kinder des Mitarbeiters (fuer Kinderfreibetrag).                  |
| `Document`           | Hochgeladene Dokumente (Arbeitsvertrag, Fuehrungszeugnis etc.).   |
| `User`               | Portal-Benutzer (HR-Team) mit Rolle und Passwort-Hash.           |
| `AuditLog`           | Protokoll aller Aktionen mit User-Referenz und Zeitstempel.      |
| `OnboardingNote`     | Freie Notizen pro Onboarding-Vorgang.                            |
| `ChecklistTemplate`  | Checklisten-Vorlagen mit Items und Kategorien.                   |
| `ChecklistItem`      | Checklisten-Eintraege (Instanzen pro Onboarding).                |
| `WebhookConfig`      | Webhook-Konfigurationen (URL, Auth, Event).                      |
| `SmtpConfig`         | SMTP-Einstellungen (Singleton, ID = "default").                  |
| `EmailTemplate`      | E-Mail-Vorlagen pro Event mit Variablen.                         |
| `FormTemplate`       | Konfigurierbare Fragebogen-Templates pro Typ (versioniert).      |

### Onboarding-Status (zwei Spuren)

Fragebogen und Einstellungsmodalitaeten sind zwei unabhaengige Spuren mit je
eigenem Zeitstempel. Der Status ist keine Abfolge mehr, sondern eine
**Zusammenfassung**, die `gesamtStatus` in `src/lib/onboarding-spuren.ts` aus
den beiden Zeitstempeln ableitet (Regeln und Begruendung: CLAUDE.md, Abschnitt
„Onboarding: zwei Spuren").

| Spur                     | Wer            | Zeitstempel             | Altfall-Merker           |
|--------------------------|----------------|-------------------------|--------------------------|
| Personalfragebogen       | Mitarbeiter/in | `submittedAt`           | `personalData.isComplete`   |
| Einstellungsmodalitaeten | Fuehrungskraft | `supervisorSubmittedAt` | `supervisorData.isComplete` |

| Fragebogen          | Modalitaeten                 | Status                                        |
|---------------------|------------------------------|-----------------------------------------------|
| noch nicht begonnen | egal                         | `INVITED`                                     |
| begonnen            | egal                         | `IN_PROGRESS`                                 |
| eingereicht         | kein Vorgesetzten-Link       | `SUBMITTED` (pruefbar, z. B. Ehrenamt)        |
| eingereicht         | Link offen                   | `SUPERVISOR_PENDING` („Vorgesetzter offen")   |
| eingereicht         | eingereicht                  | `SUPERVISOR_SUBMITTED` („Bereit zur Pruefung") |

HR setzt danach `REVIEWED` (nur wenn bereit zur Pruefung), `COMPLETED` (nur aus
`REVIEWED`) oder jederzeit `EXPIRED`. Diese drei sperren beide Links.

**Achtung bei Auswertungen (Reporting-API, n8n, Power BI):** Solange der
Fragebogen offen ist, bleibt der Status `INVITED`/`IN_PROGRESS` — auch wenn die
Fuehrungskraft die Modalitaeten schon eingereicht hat. `SUPERVISOR_SUBMITTED`
heisst „beides eingereicht", nicht „Vorgesetzter fertig". Den Stand der
Modalitaeten zeigt allein `supervisorSubmittedAt`; die Reporting-API
(`/api/reports/onboardings`) liefert dieses Feld bisher nicht, nur den Status.

### Fragebogentypen

| Typ          | Beschreibung                  |
|--------------|-------------------------------|
| `STANDARD`   | Angestellte (TV-L)            |
| `BEAMTE`     | Planstelleninhaber            |
| `ERZIEHER`   | Kita-Personal (TV-L S)        |
| `MINIJOB`    | Geringfuegig Beschaeftigte   |
| `EHRENAMT`   | Ehrenamtliche                 |

---

## Rollen und Berechtigungen

### Rollenmodell

| Rolle              | Beschreibung                                  |
|--------------------|-----------------------------------------------|
| `SUPER_ADMIN`      | Vollzugriff auf alle Funktionen               |
| `HR_LEITUNG`       | Wie SUPER_ADMIN, aber ohne Mandantenverwaltung|
| `HR_SACHBEARBEITER`| Operativer Zugriff auf Dashboard und Vorlagen |

### Berechtigungsmatrix

| Funktion                | SUPER_ADMIN | HR_LEITUNG | HR_SACHBEARBEITER |
|-------------------------|:-----------:|:----------:|:-----------------:|
| Dashboard               | Ja          | Ja         | Ja                |
| Onboarding erstellen    | Ja          | Ja         | Ja                |
| Onboarding pruefen      | Ja          | Ja         | Ja                |
| Vorlagen bearbeiten     | Ja          | Ja         | Ja                |
| Benutzerverwaltung      | Ja          | Ja         | Nein              |
| Checklisten verwalten   | Ja          | Ja         | Nein              |
| Einstellungen (Webhooks, SMTP) | Ja   | Ja         | Nein              |
| Mandanten verwalten     | Ja          | Nein       | Nein              |

---

## Troubleshooting

### 502 Bad Gateway nach Deployment

**Ursache:** Der Next.js-Server ist noch nicht bereit oder der Healthcheck schlaegt fehl.

**Loesung:**
```bash
# Container-Logs pruefen
sudo docker logs hr-portal-app

# Healthcheck-Status pruefen
sudo docker inspect --format='{{.State.Health.Status}}' hr-portal-app

# Container neustarten
sudo docker compose restart app
```

Der Container hat eine `start_period` von 30 Sekunden. Warten Sie nach dem Start mindestens 30-60 Sekunden.

### Tabellen fehlen / Datenbank leer

**Ursache:** `prisma db push` im Entrypoint konnte die Tabellen nicht anlegen.

**Loesung** (auf dem Server nur nach Ruecksprache und mit eigener Sicherung vorher; der Seed selbst nie von Hand, `CLAUDE.md`, „Docker / Deployment“):
```bash
# In den Container einsteigen
sudo docker exec -it hr-portal-app sh

# Schema manuell synchronisieren
npx prisma db push --skip-generate

# Seed-Check wie im Entrypoint (System-Vorlagen, Datenmigrationen; Seed nur ohne Benutzer)
node prisma/seed-check.js
```

### Migration-Fehler / Schema-Aenderungen

**Ursache:** Das Prisma-Schema wurde geaendert, aber die Datenbank ist nicht aktualisiert.

**Loesung:**
```bash
# Entwicklung: Schema direkt pushen (ohne Migration; nie prisma migrate dev oder npm run db:migrate)
npx prisma db push
```

In Produktion wird `prisma db push` beim Container-Start automatisch ausgefuehrt.

### FATAL: JWT_SECRET fehlt oder enthaelt 'dev_secret'

**Ursache:** Der Entrypoint prueft, dass `JWT_SECRET` gesetzt ist und nicht den Wert `dev_secret` enthaelt.

**Loesung:** In `.env` ein sicheres, zufaelliges Secret setzen (mindestens 32 Zeichen).

### FATAL: ENCRYPTION_KEY fehlt oder ist zu kurz

**Ursache:** `ENCRYPTION_KEY` muss genau 64 Hex-Zeichen lang sein (256 Bit).

**Loesung:**
```bash
# Schluessel generieren
openssl rand -hex 32
# Ergebnis in .env als ENCRYPTION_KEY eintragen
```

### Webhooks werden nicht ausgeloest

**Ursache:** Keine aktiven Webhooks fuer das Event konfiguriert.

**Loesung:**
1. Im Admin-Portal unter **Einstellungen** > **Webhooks** pruefen
2. Sicherstellen, dass der Webhook aktiv ist und die URL erreichbar
3. Test-Button nutzen, um die Verbindung zu pruefen
4. Container-Logs auf Fehlermeldungen pruefen: `sudo docker logs hr-portal-app | grep Webhooks`

### E-Mails kommen nicht an

**Loesung:**
1. Pruefen, ob mindestens ein Webhook oder SMTP konfiguriert und aktiv ist
2. SMTP-Verbindungstest unter **Einstellungen** > **SMTP** ausfuehren
3. Container-Logs pruefen: `sudo docker logs hr-portal-app | grep Mailer`

---

## Lizenz

Internes Projekt der CREDO Schultraegergruppe. Nicht fuer den oeffentlichen Gebrauch bestimmt.
