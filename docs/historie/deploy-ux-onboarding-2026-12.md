# Server-Update 12/2026 (2) — UX-Umbau: Onboarding neu (Ablaufplan)

> **Stand:** **ausgeführt am 08.12.2026, erfolgreich** (Protokoll direkt unter diesem Kopf). Plan vom
> selben Tag.
> **Server:** `fes-vm-ubuntudocker`, `/vol/container/HR_Portal_CREDO`, `https://hr.fes-credo.de`
> **Ausgangsstand (nach dem Deploy vom 04.12.2026, `deploy-ux-u5-2026-12.md`):**
> - Repo `main` `a625732` mit Code-Stand `3742dca`.
> - Image `hr_portal_credo-app:latest` = `sha256:5650fab6544a27d1db6e7116cfdfd10fee4eed1e34b06ba1c736aa980775d7e9`, gebaut 2026-12-04T11:13:05Z.
> - Container angelegt am 04.12.2026 (genaue Zeit in 1.2 notieren).
> - Lauf „Wartung“ ist seit 03.12.2026 scharf (03:30).
> - Rückfall-Etiketten: `hr-portal-app:7d595e5`, `hr-portal-app:0e1d8de`, `hr-portal-app:0974b7f`.
>
> **Ziel:** `main` `33c26df` (Merge von PR #31), Code-Stand **`254ab22`**
> (`254ab22b76d121e5b2c27a55ea5093faa0a1f96a`, „feat(onboarding): Durchsicht, Handbuch und Abschluss des
> Umbaus (Tag 10)“).
> **Inhalt** (Feinplan `docs/module/ux-ui/onboarding-feinplan.md`, Tage 0–10, PRs #20–#31):
> - **Onboarding-Detailseite neu:** Seitenkopf mit Status, Prozessleiste mit „Jetzt dran“ und paralleler
>   Klammer für Fragebogen und Modalitäten, klebende Kompaktzeile, Reiter, Hinweise über allen Reitern,
>   Menü „…“. Es gibt keine alte Ansicht und keinen Schalter mehr (F1).
> - **Neu in der Oberfläche:** „Neuen Fragebogen-Link senden …“ (F11, neue Route
>   `POST /api/onboarding/[id]/fragebogen-link`) und „Vorgang als abgesagt markieren …“ (F3).
> - **Geteilte Karten neu gezeichnet**, auch im Offboarding: „Aufgaben für Abteilungen“ und „Ausstattung
>   & Zugänge“ samt Ausgaben, „Rückgaben“ (F10).
> - **Rechte festgezogen:** „Als geprüft markieren“ und „Abschließen“ bot die Oberfläche schon bisher nur
>   Leitung und Admin an; jetzt lehnt auch die Route die übrigen Rollen ab (F2). Die Notizen-Route prüft jetzt Rolle und Mandant (F9, PR #21).
>
> **Ohne Änderung an Schema, Paketen, Dockerfile, Entrypoint, Middleware, `public/` und Umgebung** (aus
> dem Repo gerechnet: `git diff --numstat 3742dca 254ab22` über die Betriebsdateien = 0; 3.2 prüft es auf
> dem Server). Der Entrypoint meldet „bereits deckungsgleich“ und legt keine eigene Sicherung an — wie am
> 04.12. ist das **das Erwartete**.
> **Eine Mailvorlage** ist zurückzusetzen: `onboarding-created` (5.5).
> **Geprüft auf dem Entwicklerrechner:** `npm run pruefen` grün (284 Suiten, 8970 Tests), `npm run build`
> grün. Durchsicht des ganzen Pakets (9 Befunde), Gegenprüfung der Korrekturen und `/code-review`, alle
> Befunde behoben (Logbuch `projekt-ux-umbau.md`, 08.12.2026). Probe durch den Auftraggeber am Dev-Server
> (F1), freigegeben am 08.12.2026.
> **Muster:** [`deploy-ux-u5-2026-12.md`](deploy-ux-u5-2026-12.md). Die dort am 04.12. ausgeführten Befehle
> stehen hier wortgleich, nur Namen und Erwartungen sind angepasst. Neu sind nur 1.7 (zwei Lesebefehle)
> und 5.5 (Vorlage zurücksetzen).

## Protokoll

**Ausgeführt am 08.12.2026** (Nachmittag), **erfolgreich.** Ausgeführt vom Projektverantwortlichen, Schritt
für Schritt im Chat begleitet von Claude. Uhrzeiten in UTC (deutsche Zeit − 1 h).

| Schritt | Ergebnis | Abweichung |
|---|---|---|
| 0.3 | Build und Probe am Dev-Server am 08.12. ohne Befund; Deploy am selben Tag beschlossen | Plan, Ankündigung und Deploy am selben Tag; 6.1 des Deploys vom 04.12. nicht gesondert gemeldet |
| 1.1 | `a625732`; `3742dca` enthalten; Code-Stand `3742dca`; `status` nur `?? backups/…`, `?? temp/`, `?? vorlagen-update.sql`; kein Override | — |
| 1.2 | drei Container `Up`, app und db `(healthy)`; Container `2026-12-04T11:17:22.467423303Z`, Image `sha256:5650fab6544a…`; `laufend` = `latest` | — |
| 1.3 | Drift `0` | — |
| 1.4 | `775 1001 n8n backups`; Schreibtest `OK` | — |
| 1.5 | Docker 49 GB frei, Projektordner 358 GB; Images wie erwartet (dazu ältere Etiketten `6124936`, `ae490ba`, `b6e1c8a`) | — |
| 1.6 | `personen` 0, `onboarding` 27, `vertragsende` 101, `frageboegen` 27, `merker` 13; Läufe: fünf um 07:00 und `wartung` (03:30) an, alle `tagErledigt` 2026-12-08; Konten: 2 `SUPER_ADMIN`, 3 `HR_LEITUNG`, 1 `HR_SACHBEARBEITER`, 1 `BEM_BEAUFTRAGTER` | — |
| 1.7 | kein aktiver Webhook auf `onboarding-created`; Vorlage gespeichert (`isActive` t, `updatedAt` 2026-09-24 11:23:03, `hat_block` f) → 5.5 nötig | — |
| 2.1 | Etikett `hr-portal-app:3742dca` = `sha256:5650fab6544a27d1db6e7116cfdfd10fee4eed1e34b06ba1c736aa980775d7e9`; `7d595e5` = `sha256:ab4327b364fe…`; `laufend` = `3742dca` | — |
| 3.1 | `Updating a625732..33c26df`, Fast-forward, 151 Dateien; keine Betriebsdatei | — |
| 3.2 | oben `33c26df` (Merge PR #31); fünf Anker enthalten; nach `254ab22` nur Doku; `30` / `14`; Betriebsdateien `0`; `status` wie 1.1 | — |
| 3.3 | neues Image `sha256:3ca2a72459405a8286aff805fe81446065ca32326cdc7f304147ac932fa87d9f`, erstellt `2026-12-08T13:28:31Z`, `Image hr_portal_credo-app Built` | Beim ersten Durchgang war der Build nicht gelaufen (Image noch `5650fab6…`, 3.4 prüfte das alte Image) → STOPP, Build nachgeholt, 3.4 wiederholt. Die `grep`-Prüfung des Build-Logs auf `ERROR` wurde nicht gemeldet |
| 3.4 | Vorschau `0` (kein Schema-Delta) | — |
| 4.1 | angehalten; `vor-deploy-ux-onboarding-manuell.sql` 2.849.052 Bytes, `dump complete` 1 | Danach ohne STOPP Befehl B (`start app`) ausgeführt und gleich wieder angehalten — das alte Image lief kurz, unschädlich (gleiches Schema) |
| 4.2/4.3 | gestartet; Log: „bereits deckungsgleich“, dreimal System-Vorlage „ist aktuell“, „bereits geseeded (7 User …)“, `[Zeitplaner] Uhr gestartet`, `✓ Ready in 157ms`; keine Entrypoint-Sicherung (wie erwartet) | `up -d` meldete `Started` statt `Recreated`; 5.1 belegt das neue Image |
| 5.1 | Container `2026-12-08T13:45:28.191763302Z`, Image `sha256:3ca2a7245940…`, `(healthy)`; Health intern und extern `ok`, `uhrAktiv` true | — |
| 5.2 | Drift `0`; `0 / 27 / 101 / 27 / 13` | — |
| 5.3 | `200`; `308` → `/vorgaenge/onboarding/0000…`; zweimal `307` → `/login` | — |
| 5.4 | vom Projektverantwortlichen ohne Befund gemeldet („geht alles“) | Einzelpunkte nicht übermittelt |
| 5.5 | Vorlage `onboarding-created` mit „Text auf Standard zurücksetzen“ zurückgesetzt, vor der Information an HR | Kontrollabfrage nicht übermittelt, Zurücksetzen vom Projektverantwortlichen bestätigt |
| 5.6 | HR informiert | — |

**Danach:** Ab jetzt läuft Code-Stand `254ab22` (Repo `33c26df`). Rückfall nur auf `hr-portal-app:3742dca`
(Abschnitt 7.3, ohne Datenverlust); die Sicherung `vor-deploy-ux-onboarding-manuell.sql` bleibt im Ordner
`backups/`.

---

## 0 · Worum es geht

### 0.1 Was ausgerollt wird

| Teil | Wer merkt es |
|---|---|
| **Onboarding-Vorgang:** neue Seite. Oben Status und „Jetzt dran“ mit dem nächsten Schritt, darunter die Reiter. Was wo zu finden ist, steht im Handbuch `docs/handbuch/onboarding-neu.html`. | Personalbüro, Einrichtungsleitungen, Führungskräfte mit Portal-Zugang |
| **Neuer Fragebogen-Link:** Ist der Link der Person abgelaufen oder verloren, sendet HR einen neuen („Jetzt dran“ bzw. Menü „…“). Der alte Link gilt dann nicht mehr; Eingaben bleiben. Bisher blieb nur „absagen und neu anlegen“. | Personalbüro; neue Mitarbeitende bekommen eine zweite Einladung |
| **Absagen:** „Vorgang als abgesagt markieren …“ im Menü „…“, mit Rückfrage. | Personalbüro |
| **Prüfen und Abschließen** bleiben wie bisher bei Leitung und Admin (F2). Neu: Die Sachbearbeitung sieht an dieser Stelle den Satz „Prüfen und Abschließen: Personalleitung“ statt gar nichts, und die Route lehnt einen Aufruf an der Oberfläche vorbei mit 403 ab. | HR-Sachbearbeitung (nur der Satz) |
| **Karten „Aufgaben für Abteilungen“, „Ausstattung & Zugänge“, „Rückgaben“** neu gezeichnet — im Onboarding und im Offboarding. Gleiche Aktionen, gleiche Mails. | Personalbüro |

### 0.2 Was sich an Datenbank und Betrieb ändert

**Am Schema nichts:** kein Schema-Delta, keine einmalige Datenmigration (Merker bleibt `13`), keine neue
Umgebungsvariable, kein neuer Lauf.

**Eine Mailvorlage:** `onboarding-created` hat einen neuen Block `{{#neuer_link}}` („Ihr bisheriger Link
… gilt nicht mehr“). Gibt es eine gespeicherte Fassung in der Datenbank (1.7), überschreibt sie den
Standard vollständig; ohne „Text auf Standard zurücksetzen“ fehlt der Satz in der Mail zum neuen Link.
Die Einladung beim Anlegen ändert sich dadurch nicht (der Block ist dort leer). Das Zurücksetzen ersetzt
nur Betreff und Text; An/CC/BCC, Antwortadresse und „aktiv“ bleiben, der alte Text steht im
Änderungsprotokoll (`EMAIL_TEMPLATE_RESET`).

**Webhooks:** Jeder neue Fragebogen-Link löst `onboarding-created` ein zweites Mal aus — ein Webhook
darauf hielte ihn für einen neu angelegten Vorgang. 1.7 prüft das nur lesend; ein Treffer ist ein
**STOPP** zur Klärung mit dem Auftraggeber (Feinplan Abschnitt 8).

**Zwei Rechte-Änderungen:**
- `PATCH /api/onboarding/[id]` mit `REVIEWED` oder `COMPLETED` nur noch `SUPER_ADMIN`/`HR_LEITUNG`
  (F2). Die Oberfläche zeigte beide Knöpfe schon im laufenden Stand nur diesen Rollen
  (`detail-content.tsx`, `isAdmin`); F2 schließt nur den Weg an ihr vorbei. Für HR ändert sich dadurch
  nichts.
- `GET|POST /api/onboarding/[id]/notes` nur noch mit Portal-Rolle und Mandantenzugriff. Der n8n-Schlüssel
  (SERVICE) bekommt dort 403. Im Repo ruft sie kein Ablauf mit dem Schlüssel auf; ob ein n8n-Ablauf
  Notizen liest, ist von hier nicht prüfbar — er bekäme ab dem Deploy 403 (dann an Claude).

**Rückfall:** Die Datenbank bleibt gleich, deshalb gibt es einen einfachen Rückweg auf das laufende
Image (Abschnitt 7). Er verliert nichts: Ein neuer Fragebogen-Link bleibt gültig, eine Absage bleibt
`EXPIRED`, der zurückgesetzte Vorlagentext stört das alte Image nicht (der Block bleibt dort leer).

### 0.3 Vor dem Termin (Claude bzw. Projektverantwortlicher)

1. **6.1 vom letzten Deploy** (erste echte Abgabe nach U5b beobachtet) ist ohne Befund. Steht es noch
   aus, zuerst das.
2. **Claude:** `npm run build` und Probe am Dev-Server — **erledigt am 08.12.2026** (Kopf).
3. **HR am Vortag informieren** (Textvorschlag unten), mit dem Handbuch `onboarding-neu.html` als PDF.
4. **Zeitfenster:** 10–12 Uhr an einem Werktag, kein Lauf in dieser Zeit (07:00 bzw. 03:30). Nicht am
   selben Tag wie Etappe 2 von S0.

**Textvorschlag für den Vortag:**

„Morgen zwischen 10 und 12 Uhr ist das HR-Portal für etwa fünf Minuten nicht erreichbar. Danach sieht die
Seite eines Onboarding-Vorgangs neu aus: Oben steht, was als Nächstes zu tun ist und bei wem, darunter
die Reiter wie gewohnt. Was wo zu finden ist, steht im angehängten Handbuch. Neu ist, dass Sie einen
abgelaufenen Fragebogen-Link selbst neu senden und einen Vorgang als abgesagt markieren können. Bitte
speichern Sie kurz vor 10 Uhr, was Sie gerade bearbeiten.“

### 0.4 Was NICHT dabei ist

- Etappe 2 von S0 (eigener Tag, nach den Freigaben F1–F11).
- U5c, U5d und die übrigen Module (U4).
- Ein Löschweg für hochgeladene Dokumente im Offboarding (offen, eigener Fix).
- ~~`POST /api/offboarding/[id]/department-links` liest einen leeren Body als „informieren“~~ — behoben
  im Zweig `fix/kleinigkeiten-nach-onboarding` (leerer Body = 400, in beiden Abteilungsrouten).

### 0.5 Dauer

Vorher prüfen etwa 10 Minuten, Build 3–7 Minuten (das Portal läuft dabei), Stillstand etwa 2 Minuten
(Sicherung und Start), Nachher etwa 20 Minuten samt Vorlage und Browserprobe.

### Grundregel

Bei jedem **STOPP** die Ausgabe an Claude, nichts reparieren. Kein `docker compose up` außer in 4.2
bzw. 7.3. Nie `git add -A`, `git stash -u`, `git clean`, `docker image prune -a`, `docker system
prune -a`, `docker compose down -v`, `node prisma/seed.js`. Kein `PERSONALSTAMM_SECRET` setzen.

---

## 1 · Vorher (nur lesen)

### 1.0 Projektordner und Arbeitsordner

```bash
cd /vol/container/HR_Portal_CREDO
```

```bash
mkdir -p ~/deploy-ux-onboarding
```

**Erwartet:** keine Ausgabe.

### 1.1 Stand des Repos

```bash
sudo git log -1 --oneline
```

**Erwartet:** `a625732 Merge pull request #18 …`. Ein späterer Commit ist nur dann in Ordnung, wenn die
nächste Zeile `Code-Stand 3742dca` meldet.

```bash
sudo git merge-base --is-ancestor 3742dcacd082c042eb8a2a2c592ef09ebe95b89b HEAD && echo "3742dca enthalten"
```

**Erwartet:** `3742dca enthalten`. Fehlt → **STOPP.**

```bash
sudo git diff --quiet 3742dca HEAD -- . ':!docs' ':!CLAUDE.md' ':!README.md' && echo "Code-Stand 3742dca"
```

**Erwartet:** `Code-Stand 3742dca`. Fehlt → **STOPP.**

```bash
sudo git status --short
```

**Erwartet:** nur Zeilen `?? backups/<datei>`, dazu genau `?? temp/` und `?? vorlagen-update.sql`
(bekannt seit 24.09.2026). Andere Zeilen → **STOPP.**

```bash
ls docker-compose.override.yml 2>/dev/null || echo "kein Override"
```

**Erwartet:** `kein Override`. Sonst → **STOPP.**

### 1.2 Laufende Container

```bash
sudo docker compose ps
```

**Erwartet:** `hr-portal-app`, `hr-portal-db`, `hr-portal-gotenberg` mit `Up`, app und db mit
`(healthy)`. Sonst → **STOPP.**

```bash
sudo docker inspect --format '{{.Created}} {{.Image}}' hr-portal-app
```

**Erwartet:** Erstelldatum `2026-12-04T…` und `sha256:5650fab6544a27d1db6e7116cfdfd10fee4eed1e34b06ba1c736aa980775d7e9`.
**Erstelldatum notieren.** Andere ID → **STOPP.** Ein späteres Erstelldatum bei derselben ID → notieren,
kein STOPP.

```bash
printf 'laufend %s\nlatest  %s\n' "$(sudo docker inspect --format '{{.Image}}' hr-portal-app)" "$(sudo docker image inspect --format '{{.Id}}' hr_portal_credo-app:latest)"
```

**Erwartet:** zweimal dieselbe ID. Sonst → **STOPP.**

### 1.3 Datenbank entspricht dem Schema

```bash
sudo docker exec hr-portal-app sh -c 'npx prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel ./prisma/schema.prisma --exit-code >/dev/null 2>&1; echo $?'
```

**Erwartet:** `0`. Sonst → **STOPP.**

### 1.4 Sicherungsverzeichnis

```bash
stat -c '%a %u %U %n' backups
```

**Erwartet:** Eigentümer `1001` (04.12.2026: `775 1001 n8n backups`). Andere Zahl → **STOPP**. Nicht
selbst `chown`, erst mit Claude.

```bash
sudo docker exec hr-portal-db sh -c 'touch /backups/.schreibtest-db && rm /backups/.schreibtest-db && echo OK'
```

**Erwartet:** `OK`. Sonst → **STOPP.**

### 1.5 Platz und Images

```bash
df -h . "$(sudo docker info --format '{{.DockerRootDir}}')"
```

**Erwartet:** auf dem Docker-Laufwerk mindestens 3 GB frei (04.12.2026: 53 GB), im Projektordner
mindestens 1 GB. Weniger → **STOPP**, nicht selbst aufräumen.

```bash
sudo docker image ls
```

**Erwartet:** darin `hr_portal_credo-app latest 5650fab6544a`, `hr-portal-app 7d595e5 ab4327b364fe`,
`hr-portal-app 0e1d8de 7eb037c5658b`, `hr-portal-app 0974b7f 64e1319792ff`. Ein Etikett
`hr-portal-app 3742dca` gibt es noch nicht. Nur notieren.

### 1.6 Bestand, Läufe und Rollen

```bash
sudo docker exec -e PGOPTIONS='-c default_transaction_read_only=on' hr-portal-db psql -U hrportal -d hr_portal -c 'SELECT (SELECT COUNT(1) FROM employees) AS personen, (SELECT COUNT(1) FROM onboarding_processes) AS onboarding, (SELECT COUNT(1) FROM contract_end_processes) AS vertragsende, (SELECT COUNT(1) FROM personal_data) AS frageboegen, (SELECT COUNT(1) FROM system_migrations) AS merker;'
```

**Erwartet:** fünf Zahlen, `merker` = `13`. **Notieren.** Für die anderen vier gibt es keine Erwartung.
Eine Fehlermeldung → **STOPP.**

```bash
sudo docker exec -e PGOPTIONS='-c default_transaction_read_only=on' hr-portal-db psql -U hrportal -d hr_portal -c 'SELECT schluessel, aktiv, probelauf, uhrzeit, "tagErledigt" FROM automatische_laeufe ORDER BY uhrzeit, schluessel;'
```

**Erwartet:** 11 Zeilen. Eingeschaltet sind die fünf Läufe um 07:00 und `wartung` um 03:30, ohne
Probelauf. Abweichung → notieren, kein STOPP.

```bash
sudo docker exec -e PGOPTIONS='-c default_transaction_read_only=on' hr-portal-db psql -U hrportal -d hr_portal -c 'SELECT role, COUNT(1) AS konten FROM users WHERE "isActive" GROUP BY role ORDER BY role;'
```

**Erwartet:** je Rolle eine Zahl. **Nur notieren** (Information für 6.1: wer die Prüfung übernimmt),
kein STOPP.

### 1.7 Mailvorlage und Webhook `onboarding-created` (neu, nur lesen)

```bash
sudo docker exec -e PGOPTIONS='-c default_transaction_read_only=on' hr-portal-db psql -U hrportal -d hr_portal -c "SELECT event, url, \"isActive\" FROM webhook_configs WHERE \"isActive\" AND event = 'onboarding-created';"
```

**Erwartet:** `(0 rows)`. Eine Zeile → **STOPP, nicht deployen:** an Claude und mit dem Auftraggeber
klären, was der Webhook tut (er feuerte bei jedem neuen Fragebogen-Link ein zweites Mal). Die URL nicht
weitergeben, nur „1 Treffer“.

```bash
sudo docker exec -e PGOPTIONS='-c default_transaction_read_only=on' hr-portal-db psql -U hrportal -d hr_portal -c "SELECT event, \"isActive\", \"updatedAt\", (\"bodyHtml\" LIKE '%neuer_link%') AS hat_block FROM email_templates WHERE event = 'onboarding-created';"
```

**Erwartet:** entweder `(0 rows)` — dann gilt schon der Standard, 5.5 entfällt — oder eine Zeile mit
`hat_block` = `f`. **Notieren** (`isActive`, `updatedAt`). `isActive` = `f` → notieren und an Claude:
Dann gehen weder Einladungen noch neue Links hinaus (war schon vorher so). Kein STOPP.

> **Die Ausgaben von 1.1 bis 1.7 an Claude schicken.**

---

## 2 · Sichern, Teil 1 (Portal läuft)

### 2.1 Das laufende Image etikettieren (für den Rückfall)

```bash
sudo docker tag 5650fab6544a hr-portal-app:3742dca
```

**Erwartet:** keine Ausgabe. Bei `No such image` → **STOPP.**

```bash
for t in 3742dca 7d595e5; do printf '%-9s %s\n' "$t" "$(sudo docker image inspect --format '{{.Id}}' hr-portal-app:$t 2>/dev/null | grep . || echo fehlt)"; done; printf '%-9s %s\n' laufend "$(sudo docker inspect --format '{{.Image}}' hr-portal-app)"
```

**Erwartet:**
- `3742dca` = `sha256:5650fab6544a…`
- `7d595e5` = `sha256:ab4327b364fe…`
- `laufend` gleich der Zeile `3742dca`

Sonst → **STOPP.**

**Uploads werden nicht gesichert:** Dieser Deploy fasst sie nicht an, der Rückweg auch nicht.

---

## 3 · Holen, bauen und prüfen (Portal läuft)

### 3.1 Code holen

```bash
sudo git fetch origin && sudo git checkout main && sudo git pull
```

**Erwartet:** `Already on 'main'`, `Updating a625732..<Stand von main>`, `Fast-forward`. Ein späterer
Stand als `33c26df` ist in Ordnung, wenn 3.2 `nach 254ab22 nur Doku` meldet. Konflikt, `error`, `fatal`
oder eine Frage nach Zugangsdaten → **STOPP.**

### 3.2 Was angekommen ist

```bash
sudo git --no-pager log --oneline -3
```

**Erwartet:** oben `33c26df (HEAD -> main, origin/main, origin/HEAD) Merge pull request #31 from
Penknife5550/ux-onboarding-abschluss`. Ein späterer Doku-Commit darüber (etwa dieser Plan mit
Protokoll) ist in Ordnung.

```bash
for h in a43aa25cdb6bae53f5ddda3c9a8b303ac422d13c 0e1d8de8cf0d5b714c059140b9f2f09552eb00d1 7d595e551b1edb6acbe5509165ce43ebcd4a15ae 3742dcacd082c042eb8a2a2c592ef09ebe95b89b 254ab22b76d121e5b2c27a55ea5093faa0a1f96a; do sudo git merge-base --is-ancestor $h HEAD && echo "${h:0:7} enthalten"; done
```

**Erwartet:** fünf Zeilen `a43aa25 enthalten`, `0e1d8de enthalten`, `7d595e5 enthalten`,
`3742dca enthalten`, `254ab22 enthalten`. Fehlt eine → **STOPP.** Fehlt `254ab22`, wurde nicht mit
„Create a merge commit“ gemergt.

```bash
sudo git diff --quiet 254ab22 HEAD -- . ':!docs' ':!CLAUDE.md' ':!README.md' && echo "nach 254ab22 nur Doku"
```

**Erwartet:** `nach 254ab22 nur Doku`. Fehlt → **STOPP.**

```bash
sudo git rev-list --count a625732..33c26df; sudo git rev-list --count --merges a625732..33c26df
```

**Erwartet:** `30` und `14`. Sonst → **STOPP.**

```bash
sudo git diff --numstat 3742dca 254ab22 -- docker-compose.yml Dockerfile entrypoint.sh package.json package-lock.json .env.production.example .dockerignore next.config.ts prisma public src/middleware.ts src/instrumentation.ts | wc -l
```

**Erwartet:** `0`, also keine Betriebsdatei geändert. Eine andere Zahl → **STOPP.**

```bash
sudo git status --short
```

**Erwartet:** wie in 1.1. Sonst → **STOPP.**

> **Die Ausgaben von 3.2 an Claude schicken.**

### 3.3 Image bauen (das Portal läuft weiter)

```bash
sudo docker compose build app 2>&1 | tee ~/deploy-ux-onboarding/build-log.txt | tail -n 15
```

**Erwartet:**
- kein `ERROR`;
- `RUN npm ci …` als `CACHED`, weil die Pakete unverändert sind;
- `⚠ Compiled with warnings` (`jose`, Edge Runtime), dann `✓ Compiled successfully`;
- ESLint-Warnungen (`react-hooks/exhaustive-deps`) sind bekannt.

Bei einer Netzwerkmeldung oder `ERROR` → **STOPP.** Zeigt sich „An error occurred in `next/font`“,
einmal wiederholen.

```bash
sudo docker image inspect --format '{{.Id}} {{.Created}}' hr_portal_credo-app:latest
```

**Erwartet:** eine **neue** ID (nicht `5650fab6544a…`), Erstellzeit heute. **Volle ID notieren.** Noch
`5650fab6544a…` → **STOPP.**

**Abbruch nach dem Build:** Geht es heute nicht weiter, Befehl F, danach den `printf`-Befehl aus 1.2:
zweimal `5650fab6544a…`.

Befehl F (nur zwischen 3.3 und 4.2):

```bash
sudo docker tag hr-portal-app:3742dca hr_portal_credo-app:latest
```

### 3.4 Vorschau: Das neue Image sieht kein Schema-Delta (nur lesend)

```bash
sudo docker compose run --rm -T --no-deps --entrypoint sh app -c 'npx prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel ./prisma/schema.prisma --exit-code >/dev/null 2>&1; echo $?'
```

**Erwartet:** `0`. `2` hieße, das neue Image wollte das Schema ändern → **STOPP, nicht starten**,
dann Befehl F.

---

## 4 · Anhalten, sichern, starten

### 4.1 Anhalten und sichern

```bash
sudo docker compose stop app
```

**Erwartet:** `Container hr-portal-app  Stopped`. **Ab hier ist das Portal nicht erreichbar.**

```bash
sudo docker exec hr-portal-db sh -c 'pg_dump -U hrportal --schema=public hr_portal > /backups/vor-deploy-ux-onboarding-manuell.sql'
```

**Erwartet:** keine Ausgabe.

```bash
sudo ls -l backups/vor-deploy-ux-onboarding-manuell.sql; sudo tail -n 20 backups/vor-deploy-ux-onboarding-manuell.sql | grep -c 'dump complete'
```

**Erwartet:**
- Größe ähnlich `vor-deploy-ux-u5-manuell.sql` (2.477.874 Bytes am 04.12.), eher etwas größer (neue
  Vorgänge, Protokolle). Deutlich unter 2 MB ist es nicht normal.
- In der zweiten Zeile `1`.

Weicht etwas ab → **STOPP:** Befehl B, dann an Claude.

Befehl B (nur bei STOPP zwischen Anhalten und 4.2):

```bash
sudo docker compose start app
```

### 4.2 Starten

```bash
sudo docker compose up -d
```

**Erwartet:** `hr-portal-app` mit `Recreate`/`Recreated`/`Started`, db und gotenberg laufen weiter.

```bash
sudo docker compose logs -f app
```

Warten bis `✓ Ready in …` und `[Zeitplaner] Uhr gestartet (jede Minute).`, dann `Strg+C`. Kommt nach
3 Minuten kein `Ready`: `Strg+C`, Ausgabe an Claude.

### 4.3 Was im Log stehen muss

```bash
sudo docker compose logs --no-log-prefix app > ~/deploy-ux-onboarding/start-log.txt; sudo docker compose logs --no-log-prefix app | grep -E 'Schema|Sicherung|synchron|in sync|Seed|System-Vorlage|Zeitplaner|Ready|FATAL|Fehler|fehlgeschlagen|data loss|Migration|_V1'
```

**Erwartet** genau diese Zeilen (`…` für Zahlen):

```
Datenbank-Schema ist bereits deckungsgleich — kein Abgleich noetig.
Pruefe ob Seed notwendig...
System-Vorlage (Aufforderung erweitertes Führungszeugnis) ist aktuell.
System-Vorlage (Übergabeprotokoll Ausstattung) ist aktuell.
System-Vorlage (Rückgabeprotokoll Ausstattung) ist aktuell.
Datenbank bereits geseeded (… User vorhanden). Seed uebersprungen.
[Zeitplaner] Uhr gestartet (jede Minute).
 ✓ Ready in …
```

Wichtig sind diese Abweichungen:
- **`Schema-Unterschied erkannt` statt „deckungsgleich“:** Das neue Image ändert das Schema, obwohl 3.4
  das Gegenteil sagte. Container **nicht** anhalten, sofort an Claude.
- **`Keine User gefunden — Seed wird ausgefuehrt...`:** sofort an Claude. `start-log.txt` dann weder
  schicken noch ins Protokoll übernehmen, weil darin ein Passwort steht.
- **Eine Zeile mit `FATAL`, `Fehler`, `fehlgeschlagen`, `Migration` oder `_V1`:** an Claude.
- **Startet der Container in Schleife neu** (`CREDO HR-Portal startet...` mehrfach): `sudo docker
  compose stop app`, dann an Claude.

Die Entrypoint-Sicherung entfällt, weil kein Abgleich nötig ist. Die eigene Sicherung aus 4.1 ist
die einzige dieses Deploys.

---

## 5 · Nachher prüfen

### 5.1 Health und Image

```bash
sudo docker compose ps; sudo docker exec hr-portal-app curl -s http://localhost:3000/api/health; echo; curl -s https://hr.fes-credo.de/api/health; echo
```

**Erwartet:**
- `hr-portal-app (healthy)`; das kann gut eine Minute dauern.
- Zweimal `{"status":"ok",…,"zeitplaner":{"uhrAktiv":true,…}}`.

Sonst → **STOPP.**

```bash
sudo docker inspect --format '{{.Created}} {{.Image}}' hr-portal-app
```

**Erwartet:** Erstelldatum heute und genau die neue ID aus 3.3. Noch `5650fab6544a…` → **STOPP.**

### 5.2 Datenbank

```bash
sudo docker exec hr-portal-app sh -c 'npx prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel ./prisma/schema.prisma --exit-code >/dev/null 2>&1; echo $?'
```

**Erwartet:** `0`.

Danach den ersten Zählbefehl aus 1.6 wiederholen. **Erwartet:** dieselben oder höhere Zahlen wie in 1.6,
`merker` genau `13`. Höher ist normal, weil HR während des Builds Vorgänge anlegen kann. Weniger →
sofort an Claude.

### 5.3 Adressen ohne Anmeldung (schreibt nichts)

```bash
for p in /fragebogen/00000000-0000-0000-0000-000000000000 /dashboard/00000000-0000-0000-0000-000000000000 /vorgaenge/onboarding/00000000-0000-0000-0000-000000000000 /vorgaenge; do printf '%-70s %s\n' "$p" "$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "https://hr.fes-credo.de$p")"; done
```

**Erwartet:**
- `/fragebogen/…`: `200`. Dass der Link ungültig ist, zeigt erst der Browser.
- `/dashboard/0000…` (alte Onboarding-Adresse): `308` nach `…/vorgaenge/onboarding/0000…`.
- `/vorgaenge/onboarding/0000…` und `/vorgaenge`: `307` nach `…/login`.

Sonst → an Claude, das Portal läuft weiter.

### 5.4 Probe im Browser

Mit dem eigenen Konto. **Keine Testdaten anlegen.** Vorher alle offenen Portal-Tabs neu laden.

1. **Laufender Onboarding-Vorgang** (nur ansehen), am besten einer mit offenem Fragebogen.
   **Erwartet:**
   - Pfad, Titel mit Name, Statusmarke, Menü „…“;
   - die Prozessleiste mit „Jetzt dran“ (Satz, bei wem, ggf. Frist);
   - bei offenem Fragebogen UND offenen Modalitäten die Klammer „… laufen parallel …“;
   - beim Herunterrollen erscheint oben die schmale Zeile;
   - die Reiter laden ohne Fehlermeldung.

   Das Menü „…“ öffnen und mit Escape schließen. **Nichts daraus wählen** außer „… kopieren“ — kein
   „Neuen Fragebogen-Link senden …“ (der alte Link der Person wäre sofort tot), kein „Exportieren“ (Datei
   mit IBAN, SV-Nummer, Steuer-ID).
2. **Reiter Checkliste** desselben Vorgangs: Karte „Aufgaben für Abteilungen“, bei eingereichten
   Modalitäten „Ausstattung & Zugänge“. Nur ansehen.
3. **Ein Offboarding-Vorgang**, Reiter Checkliste und „Rückgaben“: die Karten in der neuen Zeichnung.
   Nur ansehen.
4. **Alte Adresse:** in der Adresse eines Onboarding-Vorgangs `/vorgaenge/onboarding/` durch
   `/dashboard/` ersetzen. **Erwartet:** derselbe Vorgang.
5. **Ungültiger Fragebogen-Link** `https://hr.fes-credo.de/fragebogen/00000000-0000-0000-0000-000000000000`.
   **Erwartet:** „Dieser Link ist nicht gültig“ samt Antwortadresse (unverändert seit U5a).

**Nicht klicken:** alles, was sendet, erinnert, anlegt, vermerkt, prüft, abschließt oder absagt. Dialoge
nur mit „Abbrechen“ schließen.

### 5.5 Vorlage `onboarding-created` zurücksetzen (schreibt, nur wenn 1.7 eine Zeile zeigte)

Unmittelbar nach 5.4 und **vor 5.6** — HR erfährt erst dort, dass das Portal wieder läuft, und nutzt
„Neuen Fragebogen-Link senden …“ erst danach. Ohne Zurücksetzen fehlte in dieser Mail nur der Satz
„Ihr bisheriger Link … gilt nicht mehr“; die Einladung beim Anlegen bleibt ohnehin unverändert.

Mit einem Konto `SUPER_ADMIN` oder `HR_LEITUNG`: Einstellungen › E-Mail-Vorlagen › „Einladung Mitarbeiter
(Personalfragebogen)“ (`onboarding-created`) › **„Text auf Standard zurücksetzen“**.

Danach nur lesend:

```bash
sudo docker exec -e PGOPTIONS='-c default_transaction_read_only=on' hr-portal-db psql -U hrportal -d hr_portal -c "SELECT event, \"isActive\", (\"bodyHtml\" LIKE '%neuer_link%') AS hat_block FROM email_templates WHERE event = 'onboarding-created';"
```

**Erwartet:** `hat_block` = `t`, `isActive` wie in 1.7. Sonst → an Claude.

Hatte HR den Text bewusst angepasst (Betreff, Wortlaut), steht der alte Text im Änderungsprotokoll
(Aktion `EMAIL_TEMPLATE_RESET`, `processType` SYSTEM) und kann von Hand wieder eingetragen werden — dann den Block
`{{#neuer_link}}…{{/neuer_link}}` stehen lassen.

### 5.6 HR Bescheid geben

„Das Portal läuft wieder. Bitte laden Sie offene Portal-Seiten einmal neu (F5). Die Onboarding-Seite sieht
jetzt neu aus — was wo zu finden ist, steht im Handbuch von gestern. Einen abgelaufenen Fragebogen-Link
können Sie jetzt selbst neu senden (‚Jetzt dran‘ bzw. Menü ‚…‘); der bisherige Link gilt danach nicht
mehr. Fällt Ihnen etwas auf, melden Sie sich bitte.“

---

## 6 · Nach dem Deploy

### 6.1 Erste echte Handgriffe beobachten

- **Der erste neue Fragebogen-Link:** HR schaut im Reiter „E-Mails“ des Vorgangs nach, ob die Mail
  „gesendet“ ist, und fragt die Person, ob der neue Link geht.
- **Die erste Prüfung und der erste Abschluss** durch die Leitung: Status „Geprüft“ bzw.
  „Abgeschlossen“ wie bisher.
- **Die erste Absage**, falls eine anfällt: Die Abteilungskarte bietet die Benachrichtigung der schon
  informierten Stellen an.

Rückfragen („Knopf fehlt“, „Fehlermeldung beim …“) bitte an Claude.

### 6.2 Nicht tun

- Kein Rückfall wegen eines Darstellungsfehlers: vorwärts reparieren (neuer Commit, neuer Deploy).
- Das Etikett `hr-portal-app:3742dca` nicht löschen, solange der Rückweg offen sein soll.

---

## 7 · Rückfall

### 7.1 Was man NICHT tun darf

- **Nur auf `hr-portal-app:3742dca` zurück** (2.1). Erst von dort gelten die Stufen der älteren Pläne
  (`7d595e5` nach Plan U5 7.3, dann `0e1d8de` nach UX-Plan 7.3, danach S0-Plan). Nie direkt auf
  `0e1d8de` oder `0974b7f`: deren Entrypoint verwürfe `email_log_texte` bzw. S0-Spalten.
- `docker compose down -v`, `docker image prune -a`, `docker system prune -a`, `node prisma/seed.js`,
  `git clean`/`git add -A`/`git stash -u`.

### 7.2 Vorwärts oder zurück

Fast immer vorwärts: Ein Fehler in einer Seite wird mit einem neuen Commit behoben. Zurück nur nach
Rücksprache mit Claude, etwa wenn sich ein Onboarding-Vorgang gar nicht mehr öffnen lässt.

**Was ein Rückfall kostet:** nichts an Daten. Die Onboarding-Seite und die Karten sehen wieder aus wie
vor dem Deploy. „Neuen Fragebogen-Link senden“ und „Absagen“ fehlen wieder in der Oberfläche; schon
gesendete Links bleiben gültig, abgesagte Vorgänge bleiben abgesagt. Die Route ließe Prüfen und
Abschließen wieder für alle Bearbeitungsrollen zu (die Oberfläche bietet es auch dort nur Leitung und
Admin an). Die zurückgesetzte Vorlage stört nicht.

### 7.3 Weg A: Image `3742dca`

**Schritt 1:**

```bash
cd /vol/container/HR_Portal_CREDO; sudo docker image inspect --format '{{.Id}}' hr-portal-app:3742dca
```

**Erwartet:** `sha256:5650fab6544a27d1db6e7116cfdfd10fee4eed1e34b06ba1c736aa980775d7e9`. Sonst
→ **STOPP, kein Rückfall.**

**Schritt 2 — Override-Datei** (schreibt):

```bash
printf 'services:\n  app:\n    image: hr-portal-app:3742dca\n' | sudo tee docker-compose.override.yml
```

**Erwartet:** genau die drei Zeilen.

**Schritt 3 — Vorschau:** Das alte Image sieht kein Delta (nur lesend):

```bash
sudo docker compose run --rm -T --no-deps --entrypoint sh app -c 'npx prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel ./prisma/schema.prisma --exit-code >/dev/null 2>&1; echo $?'
```

**Erwartet:** `0`. Sonst → **STOPP:** `sudo rm docker-compose.override.yml`, an Claude.

**Schritt 4 — Starten:**

```bash
sudo docker compose up -d
```

Log wie in 4.2. **Erwartet:** wieder `… bereits deckungsgleich …` und `✓ Ready`. Steht dort
`Schema-Unterschied erkannt` → an Claude, den Container nicht anhalten.

**Schritt 5 — Prüfen:** 5.1 mit der Erwartung `sha256:5650fab6544a…`, dann 5.2.

Die Override-Datei bleibt liegen, bis Claude den nächsten Stand freigibt. Ohne sie legte ein späteres
`up -d` wieder das neue Image an.

---

## 8 · Zusammenspiel mit Etappe 2 von S0

Etappe 2 kommt an einem eigenen Tag, nicht am selben wie dieser Deploy. Ihr Ablaufplan nennt dann als
Ausgangsstand den Code-Stand `254ab22` mit dem Image aus 3.3 und als ersten Rückfall-Anker
`hr-portal-app:254ab22` (vor Etappe 2 etikettieren).

---

## 9 · Protokoll

### Vorlage

| Schritt | Uhrzeit | Ergebnis / Ausgabe | Abweichung |
|---|---|---|---|
| 0.3 Vorbereitung, HR informiert | | | |
| 1.1 Stand, Code-Stand, `status`, Override | | | |
| 1.2 Container, Image | | | |
| 1.3 Drift | | | |
| 1.4 Sicherungsverzeichnis | | | |
| 1.5 Platz, Images | | | |
| 1.6 Bestand, Läufe, Rollen | | | |
| 1.7 Webhook, Vorlage `onboarding-created` | | | |
| 2.1 Etikett `hr-portal-app:3742dca` | | | |
| 3.1 `git pull` | | | |
| 3.2 Stand, Anker, Betriebsdateien | | | |
| 3.3 Build, neues Image | | | |
| 3.4 Vorschau | | | |
| 4.1 Anhalten, Sicherung | | | |
| 4.2 Start | | | |
| 4.3 Log | | | |
| 5.1 Health, Image | | | |
| 5.2 Datenbank | | | |
| 5.3 Adressen | | | |
| 5.4 Browser | | | |
| 5.5 Vorlage zurückgesetzt | | | |
| 5.6 HR Bescheid | | | |

### Was an Claude geht

Die Ausgaben von 1.1 bis 1.7 (vom Webhook nur, ob es einen Treffer gab, nie die URL), 2.1, 3.2, das Ende
des Build-Logs, 3.4, 4.1, das Ergebnis von 4.3, 5.1 bis 5.3, die Rückmeldung aus 5.4 und das Ergebnis
aus 5.5. `start-log.txt` nur, wenn die Seed-Zeile aus 4.3 nicht darin steht.

### Nach dem Update (Claude)

1. Protokoll unter den Kopf dieses Plans, Stand im Kopf auf „ausgeführt“.
2. CLAUDE.md, „Feste Anker für Deploy und Rückfall“:
   - **Code-Stand `254ab22`** als fünfter Anker. Ein Stand ohne ihn brächte die alte Onboarding-Seite
     zurück, nähme „Neuen Fragebogen-Link senden“ und „Absagen“ aus der Oberfläche und öffnete die Route für
     Prüfen und Abschließen wieder allen Bearbeitungsrollen; Daten gingen dabei nicht verloren.
   - **Rückfall** vom neuen Stand nur auf `hr-portal-app:3742dca`.
3. CLAUDE.md, „Laufende Arbeit“, die Übergabe UX-Umbau und das Logbuch nachführen. Danach geht es weiter
   mit U5c, U5d, U4 (übrige Module) und Etappe 2 von S0.
