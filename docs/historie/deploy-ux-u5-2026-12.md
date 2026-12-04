# Server-Update 12/2026 (1) — UX-Umbau: U5a, U5b, Vertragsende nur noch neu (Ablaufplan)

> **Stand:** **ausgeführt am 04.12.2026, erfolgreich** (Protokoll direkt unter diesem Kopf). Plan vom
> 03.12.2026, ursprünglich für den 07./08.12.2026 vorgesehen.
> **Server:** `fes-vm-ubuntudocker`, `/vol/container/HR_Portal_CREDO`, `https://hr.fes-credo.de`
> **Ausgangsstand (nach dem UX-Deploy vom 02.12.2026):**
> - Repo `main` `94aef59` mit Code-Stand `7d595e5`.
> - Image `hr_portal_credo-app:latest` = `sha256:ab4327b364fe4944b15501ebc109f9abee3ee1a269cf9ef3c11b5bd6f57e0a62`, gebaut 2026-12-02T11:12:00Z.
> - Container angelegt am `2026-12-02T11:22:53.754003659Z`.
> - Lauf „Wartung“ ist seit 02.12.2026 scharf.
> - Rückfall-Etiketten: `hr-portal-app:0e1d8de`, `hr-portal-app:0974b7f`.
>
> **Ziel:** `main` `2c40fed` (Merge von PR #15), Code-Stand **`3742dca`**
> (`3742dcacd082c042eb8a2a2c592ef09ebe95b89b`, „feat(vertragsende): neue Ansicht ist die einzige …“).
> **Inhalt:**
> - **U5a (PR #13):** einheitliche Lade-, Fehler- und Fertigseiten aller öffentlichen Link-Seiten.
> - **U5b (PR #14):** Fragebogen und Modalitäten im neuen Rahmen, feldweises Speichern, Statusseite nach der Abgabe.
> - **PR #15:** Vertragsende zeigt nur noch die neue Ansicht. Alte Ansicht, Schalter und Cookie sind weg (Entscheidung 03.12.2026).
> - **PR #12:** Altlasten raus (n8n-Exporte, alte Testskripte). Sie stecken nicht im Image.
>
> **Ohne Änderung an Schema, Paketen, Dockerfile, Entrypoint, Middleware, `public/`, Vorlagen und
> Umgebung** (aus dem Repo gerechnet, 3.2 prüft es auf dem Server). Der Entrypoint meldet deshalb
> „bereits deckungsgleich“ und legt keine eigene Sicherung an. Das ist hier **das Erwartete**, anders
> als beim letzten Deploy.
> **Geprüft auf dem Entwicklerrechner:** `npm run pruefen` grün (276 Suiten, 8697 Tests). Code-Review
> über U5b mit sieben Befunden, alle behoben.
> **Probe vor dem Termin (0.3 Punkt 2, 03.12.2026):** `npm run build` grün, Browserprobe am Dev-Server ohne Befund
> (Logbuch `projekt-ux-umbau.md`, 03.12.2026). Die Rückfrage beim Springen mit ungespeicherten Eingaben ist nur
> durch die Tests belegt, nicht im Browser. 0.3 Punkt 1 (6.1 vom letzten Deploy) am 04.12.2026 ohne Befund.
> **Noch offen:** am Vortag Punkt 3 (HR mit Handbuch informieren) und Punkt 4 (Zeitfenster).
> **Muster:** [`deploy-ux-umbau-2026-10.md`](deploy-ux-umbau-2026-10.md). Die dort geprüften Befehle
> stehen hier wortgleich, nur Namen und Erwartungen sind angepasst.

## Protokoll

**Ausgeführt am 04.12.2026** (vorgezogen vom 07./08.12.; Freitag, mit Rücksprache), **erfolgreich.**
Ausgeführt vom Projektverantwortlichen, begleitet von Claude. Uhrzeiten in UTC (deutsche Zeit + 1 h).

| Schritt | Ergebnis | Abweichung |
|---|---|---|
| 0.3 | 6.1 des letzten Deploys am 04.12. ohne Befund; Build und Browserprobe am Dev-Server am 03.12. ohne Befund; HR per Mail informiert (Du-Form, Handbuch als PDF) | Ankündigung am selben Tag statt am Vortag |
| 1.1 | `94aef59`; `7d595e5` enthalten; Code-Stand `7d595e5`; `status` nur `?? backups/…`, `?? temp/`, `?? vorlagen-update.sql`; kein Override | — |
| 1.2 | drei Container `Up`, app und db `(healthy)`; Container `2026-12-02T11:22:53.754003659Z`, Image `sha256:ab4327b364fe…`; `laufend` = `latest` | — |
| 1.3 | Drift `0` | — |
| 1.4 | `775 1001 n8n backups`; Schreibtest `OK` | — |
| 1.5 | Docker 53 GB frei, Projektordner 359 GB; Images wie erwartet, dazu ältere Etiketten `6124936`, `ae490ba`, `b6e1c8a` | — |
| 1.6 | `personen` 0, `onboarding` 26, `vertragsende` 99, `frageboegen` 26, `merker` 13; Läufe: fünf um 07:00 und `wartung` (03:30) an, alle `tagErledigt` 2026-12-04 | — |
| 2.1 | Etikett `hr-portal-app:7d595e5` = `sha256:ab4327b364fe4944b15501ebc109f9abee3ee1a269cf9ef3c11b5bd6f57e0a62`; `0e1d8de` = `sha256:7eb037c5658b…` | Beim ersten Versuch nicht ausgeführt, vor 3.1 nachgeholt und geprüft |
| 3.1 | `Updating 94aef59..a625732`, Fast-forward, 137 Dateien; keine Betriebsdatei in der Liste | Erster Aufruf nicht ausgeführt; die Prüfungen 3.2 scheiterten lesend (`bad revision`), dann wiederholt |
| 3.2 | oben `a625732` (Merge PR #18); `a43aa25`, `0e1d8de`, `7d595e5`, `3742dca` enthalten; nach `3742dca` nur Doku; `26` / `8`; Betriebsdateien `0`; `status` wie 1.1 | — |
| 3.3 | Build ohne `ERROR` (`grep` 0), `✓ Compiled successfully in 48s`; neues Image `sha256:5650fab6544a27d1db6e7116cfdfd10fee4eed1e34b06ba1c736aa980775d7e9`, erstellt `2026-12-04T11:13:05Z` | — |
| 3.4 | Vorschau `0` (kein Schema-Delta) | — |
| 4.1 | angehalten; `vor-deploy-ux-u5-manuell.sql` 2.477.874 Bytes, `dump complete` 1 | Kleiner als am 02.12. (2,89 MB): 56 Testfälle gelöscht, Wartung räumte 24 Protokollzeilen ab |
| 4.2/4.3 | gestartet; Log: „bereits deckungsgleich“, dreimal System-Vorlage „ist aktuell“, „bereits geseeded (7 User …)“, `[Zeitplaner] Uhr gestartet`, `✓ Ready in 178ms`; keine Entrypoint-Sicherung (wie erwartet) | — |
| 5.1–5.3 | vom Projektverantwortlichen als wie erwartet gemeldet („läuft alles und passt“): Health, Image `5650fab6544a…`, Drift, Bestand, Adressen | Einzelwerte nicht übermittelt |
| 5.4/5.5 | — | nicht gesondert gemeldet |

**Danach:** Ab jetzt läuft Code-Stand `3742dca` (Repo `a625732`). Rückfall nur auf
`hr-portal-app:7d595e5` (Abschnitt 7.3, ohne Datenverlust); die Sicherung `vor-deploy-ux-u5-manuell.sql`
bleibt im Ordner `backups/`.

---

## 0 · Worum es geht

### 0.1 Was ausgerollt wird

| Teil | Wer merkt es |
|---|---|
| **U5a:** Lade-, Fehler- und Fertigseiten aller Link-Seiten aus Mails (Fragebogen, Modalitäten, Abteilungslinks, Unterlagen, Exit-Interview, Zeugnis, Verbeamtung, Elternzeit, BEM-Einwilligung, Vertragsformular, Konto einrichten). Unter jedem Fehler steht die Antwortadresse des Portals. | Neue Mitarbeitende, Führungskräfte, Abteilungen: nur bei ungültigem, abgelaufenem oder schon benutztem Link |
| **U5b, Fragebogen:** neuer Rahmen mit „Schritt x von y“ und Fußleiste. Speichert feldweise beim Tippen (nur gültige Eingaben). Zusammenfassung mit „Ändern“. Nach der Abgabe zeigt der Link eine Statusseite statt der Angaben. | Neue Mitarbeitende |
| **U5b, Modalitäten:** derselbe Rahmen, feldweises Speichern in Stelle, Arbeitszeit, Vergütung, „Zusätzliche Angaben“ neu gegliedert. | Führungskräfte |
| **Vertragsende:** nur noch die neue Ansicht, ohne Schalter. | Personalbüro (Handbuch `docs/handbuch/vertragsende-neu.html`) |

### 0.2 Was sich an Datenbank und Betrieb ändert

**Nichts.** Kein Schema-Delta, keine einmalige Datenmigration, keine neue Umgebungsvariable, keine
Mailvorlage zurückzusetzen, kein neuer Lauf.

Neu im Code sind nur zwei prozesslokale Bremsen für das feldweise Speichern: 120 je Minute und IP,
30 je Minute und Vorgang. Fragebogen und Modalitäten desselben Vorgangs teilen sich diese 30. Sie liegen wie die übrigen im Speicher des Containers. Der Cookie
`ansicht-vertragsende` in den Browsern des Personalbüros wird einfach nicht mehr gelesen.

**Rückfall:** Die Datenbank bleibt gleich, deshalb gibt es einen einfachen Rückweg auf das laufende
Image (Abschnitt 7). Er verliert nichts: Das feldweise Speichern schreibt dieselben Felder wie
„Weiter“.

### 0.3 Vor dem Termin (Claude bzw. Projektverantwortlicher)

1. **6.1 vom letzten Deploy** ist erledigt und ohne Befund: Mailtexte, `darf_nicht` 0,
   `kennung_offen` 0, „Text ansehen“, erster scharfer Lauf der Wartung. Steht es noch aus, zuerst das.
2. **Claude:** `npm run build` auf dem Entwicklerrechner grün, Browserprobe am Dev-Server:
   - Vertragsende ohne Schalter, T01–T10;
   - ein Fragebogen-Link mit feldweisem Speichern samt Rückfrage beim Springen;
   - ein Modalitäten-Link;
   - ein ungültiger Link.

   Ergebnis ins Logbuch, sonst kein Termin.
3. **HR am Vortag informieren** (Textvorschlag unten), mit dem Handbuch als Anhang.
4. **Zeitfenster:** 10–12 Uhr an einem Werktag, kein Lauf in dieser Zeit (die Läufe stehen auf 07:00
   bzw. 03:30).

**Textvorschlag für den Vortag:**

„Morgen zwischen 10 und 12 Uhr ist das HR-Portal für etwa fünf Minuten nicht erreichbar. Danach ist
die Seite eines Vertragsende-Vorgangs nur noch in der neuen Ansicht zu sehen, die Sie aus der Vorschau
kennen; was wo zu finden ist, steht im angehängten Handbuch. Außerdem sehen der Personalfragebogen und
die Einstellungsmodalitäten für neue Mitarbeitende und Führungskräfte neu aus und speichern Eingaben
schon beim Ausfüllen. Bitte speichern Sie kurz vor 10 Uhr, was Sie gerade bearbeiten.“

### 0.4 Was NICHT dabei ist

- Etappe 2 von S0 (eigener Tag, nach den Freigaben F1–F11).
- Die drei Mailvorlagen mit festem `/dashboard`-Link (UX-Plan 10, Punkt 10). Sie gehen weiter über die
  Weiterleitung.
- Sicherheitsköpfe an der 308-Weiterleitung (UX-Plan 10, Punkt 3).

### 0.5 Dauer

Vorher prüfen etwa 10 Minuten, Build 3–7 Minuten (das Portal läuft dabei), Stillstand etwa 2 Minuten
(Sicherung und Start), Nachher etwa 15 Minuten samt Browserprobe.

### Grundregel

Bei jedem **STOPP** die Ausgabe an Claude, nichts reparieren. Kein `docker compose up` außer in 4.2
bzw. 7.3. Nie `git add -A`, `git stash -u`, `git clean`, `docker image prune -a`, `docker system
prune -a`, `docker compose down -v`, `node prisma/seed.js`.

---

## 1 · Vorher (nur lesen)

### 1.0 Projektordner und Arbeitsordner

```bash
cd /vol/container/HR_Portal_CREDO
```

```bash
mkdir -p ~/deploy-ux-u5
```

**Erwartet:** keine Ausgabe.

### 1.1 Stand des Repos

```bash
sudo git log -1 --oneline
```

**Erwartet:** `94aef59 Merge pull request #8 from Penknife5550/ux-umbau`. Ein späterer Commit ist nur
dann in Ordnung, wenn die nächste Zeile `Code-Stand 7d595e5` meldet.

```bash
sudo git merge-base --is-ancestor 7d595e551b1edb6acbe5509165ce43ebcd4a15ae HEAD && echo "7d595e5 enthalten"
```

**Erwartet:** `7d595e5 enthalten`. Fehlt → **STOPP.**

```bash
sudo git diff --quiet 7d595e5 HEAD -- . ':!docs' ':!CLAUDE.md' ':!README.md' && echo "Code-Stand 7d595e5"
```

**Erwartet:** `Code-Stand 7d595e5`. Fehlt → **STOPP.**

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

**Erwartet:** `2026-12-02T11:22:53.754003659Z sha256:ab4327b364fe4944b15501ebc109f9abee3ee1a269cf9ef3c11b5bd6f57e0a62`.
Andere ID → **STOPP.** Ein späteres Erstelldatum bei derselben ID → notieren, kein STOPP.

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

**Erwartet:** Eigentümer `1001` (02.12.2026: `775 1001 n8n backups`). Andere Zahl → **STOPP**. Nicht
selbst `chown`, erst mit Claude.

```bash
sudo docker exec hr-portal-db sh -c 'touch /backups/.schreibtest-db && rm /backups/.schreibtest-db && echo OK'
```

**Erwartet:** `OK`. Sonst → **STOPP.**

### 1.5 Platz und Images

```bash
df -h . "$(sudo docker info --format '{{.DockerRootDir}}')"
```

**Erwartet:** auf dem Docker-Laufwerk mindestens 3 GB frei (02.12.2026: 57 GB), im Projektordner
mindestens 1 GB. Weniger → **STOPP**, nicht selbst aufräumen.

```bash
sudo docker image ls
```

**Erwartet:** darin `hr_portal_credo-app latest ab4327b364fe`, `hr-portal-app 0e1d8de 7eb037c5658b`,
`hr-portal-app 0974b7f 64e1319792ff`. Ein Etikett `hr-portal-app 7d595e5` gibt es noch nicht. Nur
notieren.

### 1.6 Bestand und Läufe

```bash
sudo docker exec -e PGOPTIONS='-c default_transaction_read_only=on' hr-portal-db psql -U hrportal -d hr_portal -c 'SELECT (SELECT COUNT(1) FROM employees) AS personen, (SELECT COUNT(1) FROM onboarding_processes) AS onboarding, (SELECT COUNT(1) FROM contract_end_processes) AS vertragsende, (SELECT COUNT(1) FROM personal_data) AS frageboegen, (SELECT COUNT(1) FROM system_migrations) AS merker;'
```

**Erwartet:** fünf Zahlen, `merker` = `13`. **Notieren.** Für die anderen vier Zahlen gibt es keine
Erwartung (seit dem 02.12. wurden Testfälle gelöscht und neue Vorgänge angelegt). Eine Fehlermeldung →
**STOPP.**

```bash
sudo docker exec -e PGOPTIONS='-c default_transaction_read_only=on' hr-portal-db psql -U hrportal -d hr_portal -c 'SELECT schluessel, aktiv, probelauf, uhrzeit, "tagErledigt" FROM automatische_laeufe ORDER BY uhrzeit, schluessel;'
```

**Erwartet:** 11 Zeilen. Eingeschaltet sind die fünf Läufe um 07:00 und `wartung` um 03:30, ohne
Probelauf. Abweichung → notieren, kein STOPP.

---

## 2 · Sichern, Teil 1 (Portal läuft)

### 2.1 Das laufende Image etikettieren (für den Rückfall)

```bash
sudo docker tag ab4327b364fe hr-portal-app:7d595e5
```

**Erwartet:** keine Ausgabe. Bei `No such image` → **STOPP.**

```bash
for t in 7d595e5 0e1d8de; do printf '%-9s %s\n' "$t" "$(sudo docker image inspect --format '{{.Id}}' hr-portal-app:$t 2>/dev/null | grep . || echo fehlt)"; done; printf '%-9s %s\n' laufend "$(sudo docker inspect --format '{{.Image}}' hr-portal-app)"
```

**Erwartet:**
- `7d595e5` = `sha256:ab4327b364fe…`
- `0e1d8de` = `sha256:7eb037c5658b…`
- `laufend` gleich der Zeile `7d595e5`

Sonst → **STOPP.**

**Uploads werden nicht gesichert:** Dieser Deploy fasst sie nicht an, der Rückweg auch nicht. Die
Sicherung vom 02.12.2026 bleibt liegen.

---

## 3 · Holen, bauen und prüfen (Portal läuft)

### 3.1 Code holen

```bash
sudo git fetch origin && sudo git checkout main && sudo git pull
```

**Erwartet:** `Already on 'main'`, `Updating 94aef59..<Stand von main>`, `Fast-forward`. Ein späterer Stand als `2c40fed` ist in
Ordnung, wenn 3.2 `nach 3742dca nur Doku` meldet. Konflikt, `error`,
`fatal` oder eine Frage nach Zugangsdaten → **STOPP.**

### 3.2 Was angekommen ist

```bash
sudo git --no-pager log --oneline -3
```

**Erwartet:** oben `2c40fed (HEAD -> main, origin/main, origin/HEAD) Merge pull request #15 from
Penknife5550/ux-vertragsende-vorgabe`. Ein späterer Doku-Commit darüber ist in Ordnung.

```bash
for h in a43aa25cdb6bae53f5ddda3c9a8b303ac422d13c 0e1d8de8cf0d5b714c059140b9f2f09552eb00d1 7d595e551b1edb6acbe5509165ce43ebcd4a15ae 3742dcacd082c042eb8a2a2c592ef09ebe95b89b; do sudo git merge-base --is-ancestor $h HEAD && echo "${h:0:7} enthalten"; done
```

**Erwartet:** vier Zeilen `a43aa25 enthalten`, `0e1d8de enthalten`, `7d595e5 enthalten`,
`3742dca enthalten`. Fehlt eine → **STOPP.** Fehlt `3742dca`, wurde nicht mit „Create a merge
commit“ gemergt.

```bash
sudo git diff --quiet 3742dca HEAD -- . ':!docs' ':!CLAUDE.md' ':!README.md' && echo "nach 3742dca nur Doku"
```

**Erwartet:** `nach 3742dca nur Doku`. Fehlt → **STOPP.**

```bash
sudo git rev-list --count 94aef59..2c40fed; sudo git rev-list --count --merges 94aef59..2c40fed
```

**Erwartet:** `26` und `8`. Sonst → **STOPP.**

```bash
sudo git diff --numstat 7d595e5 3742dca -- docker-compose.yml Dockerfile entrypoint.sh package.json package-lock.json .env.production.example .dockerignore next.config.ts prisma public src/middleware.ts src/instrumentation.ts | wc -l
```

**Erwartet:** `0`, also keine Betriebsdatei geändert. Eine andere Zahl → **STOPP.**

```bash
sudo git status --short
```

**Erwartet:** wie in 1.1. Sonst → **STOPP.**

> **Die Ausgaben von 3.2 an Claude schicken.**

### 3.3 Image bauen (das Portal läuft weiter)

```bash
sudo docker compose build app 2>&1 | tee ~/deploy-ux-u5/build-log.txt | tail -n 15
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

**Erwartet:** eine **neue** ID (nicht `ab4327…`), Erstellzeit heute. **Volle ID notieren.** Noch
`ab4327…` → **STOPP.**

**Abbruch nach dem Build:** Geht es heute nicht weiter, Befehl F, danach den `printf`-Befehl aus 1.2:
zweimal `ab4327…`.

Befehl F (nur zwischen 3.3 und 4.2):

```bash
sudo docker tag hr-portal-app:7d595e5 hr_portal_credo-app:latest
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
sudo docker exec hr-portal-db sh -c 'pg_dump -U hrportal --schema=public hr_portal > /backups/vor-deploy-ux-u5-manuell.sql'
```

**Erwartet:** keine Ausgabe.

```bash
sudo ls -l backups/vor-deploy-ux-u5-manuell.sql; sudo tail -n 20 backups/vor-deploy-ux-u5-manuell.sql | grep -c 'dump complete'
```

**Erwartet:**
- Größe ähnlich `vor-deploy-ux-umbau-manuell.sql` (2.886.806 Bytes am 02.12.). Etwas kleiner ist
  normal, weil am 02.12. Testfälle gelöscht wurden. Deutlich unter 2 MB ist es nicht normal.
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
sudo docker compose logs --no-log-prefix app > ~/deploy-ux-u5/start-log.txt; sudo docker compose logs --no-log-prefix app | grep -E 'Schema|Sicherung|synchron|in sync|Seed|System-Vorlage|Zeitplaner|Ready|FATAL|Fehler|fehlgeschlagen|data loss|Migration|_V1'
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

**Erwartet:** Erstelldatum heute und genau die neue ID aus 3.3. Noch `ab4327…` → **STOPP.**

### 5.2 Datenbank

```bash
sudo docker exec hr-portal-app sh -c 'npx prisma migrate diff --from-url "$DATABASE_URL" --to-schema-datamodel ./prisma/schema.prisma --exit-code >/dev/null 2>&1; echo $?'
```

**Erwartet:** `0`.

Danach den Zählbefehl aus 1.6 wiederholen. **Erwartet:** dieselben oder höhere Zahlen wie in 1.6, `merker` genau
`13`. Höher ist normal, weil HR während des Builds Vorgänge anlegen kann. Weniger → sofort an Claude.

### 5.3 Link-Seiten ohne Anmeldung (schreibt nichts)

```bash
for p in /fragebogen/00000000-0000-0000-0000-000000000000 /modalitaeten/00000000-0000-0000-0000-000000000000 /dashboard/contract-end/00000000-0000-0000-0000-000000000000 /vorgaenge; do printf '%-70s %s\n' "$p" "$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "https://hr.fes-credo.de$p")"; done
```

**Erwartet:**
- `/fragebogen/…` und `/modalitaeten/…`: `200`. Die Seite selbst lädt; dass der Link ungültig ist,
  zeigt erst der Browser.
- `/dashboard/contract-end/…`: `308` nach `…/vorgaenge/vertragsende/0000…`.
- `/vorgaenge`: `307` nach `…/login`.

Sonst → an Claude, das Portal läuft weiter.

### 5.4 Probe im Browser

Mit dem eigenen Konto. **Keine Testdaten anlegen.** Vorher alle offenen Portal-Tabs neu laden.

1. **Ungültiger Fragebogen-Link** `https://hr.fes-credo.de/fragebogen/00000000-0000-0000-0000-000000000000`
   (gern am Handy).
   **Erwartet:** Logo, CREDO-Linie, „Dieser Link ist nicht gültig“ mit einem Satz, darunter die
   Antwortadresse des Personalbüros. Keine leere Seite.
2. **Fragebogen-Vorschau:** Vorlagen › Fragebögen, eine Vorlage, „Vorschau“.
   **Erwartet:** die Schritte mit den neuen Feldern (Erklärung und Datenschutz als Gruppen, Ort als
   Textfeld). In der Vorschau wird nichts gespeichert.
3. **Vertragsende:** einen laufenden Vorgang öffnen.
   **Erwartet:**
   - **keine** Zeile „Neue Ansicht (Vorschau)“ und kein „Zur bisherigen Ansicht“;
   - Pfad, Statusmarke, Schrittleiste, „Jetzt dran“, Reiter, Menü „…“.

   Einen Punkt mit „…“ wählen und nur mit „Abbrechen“ schließen.
4. **Alter Link auf einen Vertragsende-Vorgang:** in der Adresse `/vorgaenge/vertragsende/` durch
   `/dashboard/contract-end/` ersetzen.
   **Erwartet:** derselbe Vorgang in der neuen Ansicht.
5. **Laufender Onboarding-Vorgang** (nur ansehen): Übersicht und Reiter laden ohne Fehlermeldung.
   **Nicht** den Fragebogen- oder Vorgesetzten-Link des Vorgangs öffnen und darin tippen: Das
   feldweise Speichern schriebe in die Angaben der Person.

**Nicht klicken:** alles, was sendet, erinnert, anlegt, erfasst, abschließt oder storniert. Dialoge
nur mit „Abbrechen“ schließen. Es gilt die Liste aus dem UX-Plan 5.4.

### 5.5 HR Bescheid geben

„Das Portal läuft wieder. Bitte laden Sie offene Portal-Seiten einmal neu (F5). Die Vertragsende-Seite
zeigt jetzt nur noch die neue Ansicht. Was wo zu finden ist, steht im Handbuch von gestern.
Fragebogen und Einstellungsmodalitäten sehen für neue Mitarbeitende und Führungskräfte neu aus und
speichern Eingaben schon beim Ausfüllen. Fällt Ihnen oder den Neuen etwas auf, melden Sie sich bitte.“

---

## 6 · Nach dem Deploy

### 6.1 Erste echte Abgabe beobachten

Sobald nach dem Deploy ein Fragebogen oder Modalitäten abgegeben wurde, schaut HR den Vorgang an:
Angaben vollständig, Status „Bereit zur Prüfung“ wie bisher.

Rückfragen der Personen zum Speichern („Nicht alles gespeichert“, „Eingaben gehen verloren“) bitte an
Claude.

### 6.2 Nicht tun

- Kein Rückfall wegen eines Darstellungsfehlers: vorwärts reparieren (neuer Commit, neuer Deploy).
- Das Etikett `hr-portal-app:7d595e5` nicht löschen, solange der Rückweg offen sein soll.

---

## 7 · Rückfall

### 7.1 Was man NICHT tun darf

- **Nur auf `hr-portal-app:7d595e5` zurück** (2.1). Erst von dort gelten die Stufen der älteren Pläne
  (`0e1d8de` nach UX-Plan 7.3, danach S0-Plan). Nie direkt auf `0e1d8de` oder `0974b7f`: deren
  Entrypoint verwürfe `email_log_texte` bzw. S0-Spalten.
- `docker compose down -v`, `docker image prune -a`, `docker system prune -a`, `node prisma/seed.js`,
  `git clean`/`git add -A`/`git stash -u`.

### 7.2 Vorwärts oder zurück

Fast immer vorwärts: Ein Fehler in einer Seite wird mit einem neuen Commit behoben. Zurück nur nach
Rücksprache mit Claude, etwa wenn neue Personen den Fragebogen gar nicht mehr absenden können.

**Was ein Rückfall kostet:** nichts an Daten. Die Seiten sehen wieder aus wie vor dem Deploy. Beim
Vertragsende ist wieder die alte Ansicht Vorgabe, der Schalter ist zurück. Im Fragebogen
wird nur noch mit „Weiter“ gespeichert. Was die Personen feldweise gespeichert hatten, bleibt.

### 7.3 Weg A: Image `7d595e5`

**Schritt 1:**

```bash
cd /vol/container/HR_Portal_CREDO; sudo docker image inspect --format '{{.Id}}' hr-portal-app:7d595e5
```

**Erwartet:** `sha256:ab4327b364fe4944b15501ebc109f9abee3ee1a269cf9ef3c11b5bd6f57e0a62`. Sonst
→ **STOPP, kein Rückfall.**

**Schritt 2 — Override-Datei** (schreibt):

```bash
printf 'services:\n  app:\n    image: hr-portal-app:7d595e5\n' | sudo tee docker-compose.override.yml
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

**Schritt 5 — Prüfen:** 5.1 mit der Erwartung `sha256:ab4327…`, dann 5.2.

Die Override-Datei bleibt liegen, bis Claude den nächsten Stand freigibt. Ohne sie legte ein späteres
`up -d` wieder das neue Image an.

---

## 8 · Zusammenspiel mit Etappe 2 von S0

Etappe 2 kommt an einem eigenen Tag. Ihr Ablaufplan nennt dann als Ausgangsstand den Code-Stand
`3742dca` mit dem Image aus 3.3 und als ersten Rückfall-Anker `hr-portal-app:3742dca` (vor Etappe 2
etikettieren).

---

## 9 · Protokoll

### Vorlage

| Schritt | Uhrzeit | Ergebnis / Ausgabe | Abweichung |
|---|---|---|---|
| 1.1 Stand, Code-Stand, `status`, Override | | | |
| 1.2 Container, Image | | | |
| 1.3 Drift | | | |
| 1.4 Sicherungsverzeichnis | | | |
| 1.5 Platz, Images | | | |
| 1.6 Bestand, Läufe | | | |
| 2.1 Etikett `hr-portal-app:7d595e5` | | | |
| 3.1 `git pull` | | | |
| 3.2 Stand, Anker, Betriebsdateien | | | |
| 3.3 Build, neues Image | | | |
| 3.4 Vorschau | | | |
| 4.1 Anhalten, Sicherung | | | |
| 4.2 Start | | | |
| 4.3 Log | | | |
| 5.1 Health, Image | | | |
| 5.2 Datenbank | | | |
| 5.3 Link-Seiten | | | |
| 5.4 Browser | | | |
| 5.5 HR Bescheid | | | |

### Was an Claude geht

Die Ausgaben von 1.1 bis 1.6, 2.1, 3.2, das Ende des Build-Logs, 3.4, 4.1, das Ergebnis von 4.3,
5.1 bis 5.3 und die Rückmeldung aus 5.4. `start-log.txt` nur, wenn die Seed-Zeile aus 4.3 nicht darin
steht.

### Nach dem Update (Claude)

1. Protokoll unter den Kopf dieses Plans, Stand im Kopf auf „ausgeführt“.
2. CLAUDE.md, „Feste Anker für Deploy und Rückfall“:
   - **Code-Stand `3742dca`** als vierter Anker. Ein Stand ohne ihn brächte die alte
     Vertragsende-Ansicht und das Speichern nur mit „Weiter“ zurück; Daten gingen dabei nicht
     verloren.
   - **Rückfall** vom neuen Stand nur auf `hr-portal-app:7d595e5`.
3. CLAUDE.md, „Laufende Arbeit“, und die Übergabe UX-Umbau nachführen. Danach geht es weiter mit
   Onboarding (Feinplan), U5c, U5d und Etappe 2 von S0.
