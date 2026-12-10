# Server-Update 12/2026 (3) — Kacheln der Vorgangslisten und Kleinigkeiten (Ablaufplan)

> **Stand:** **ausgeführt am 10.12.2026, erfolgreich** (Protokoll direkt unter diesem Kopf). Plan vom
> selben Tag.
> **Server:** `fes-vm-ubuntudocker`, `/vol/container/HR_Portal_CREDO`, `https://hr.fes-credo.de`
> **Ausgangsstand (nach dem Deploy vom 08.12.2026, `deploy-ux-onboarding-2026-12.md`):**
> - Repo `main` `33c26df` mit Code-Stand `254ab22`.
> - Image `hr_portal_credo-app:latest` = `sha256:3ca2a72459405a8286aff805fe81446065ca32326cdc7f304147ac932fa87d9f`, gebaut 2026-12-08T13:28:31Z.
> - Container angelegt am `2026-12-08T13:45:28.191763302Z`.
> - Lauf „Wartung“ ist seit 03.12.2026 scharf (03:30).
> - Rückfall-Etiketten: `hr-portal-app:3742dca`, `hr-portal-app:7d595e5`, `hr-portal-app:0e1d8de`,
>   `hr-portal-app:0974b7f`.
>
> **Ziel:** `main` mit den PRs #33 und #34, Code-Stand **`034dcc2`**
> (`034dcc282cd2e3a05eca04232bc5845c23b012a5`, Merge von `main` in `fix/kleinigkeiten-nach-onboarding`; danach nur Doku).
> **Inhalt:**
> - **PR #34 — Kacheln der Vorgangslisten** (Rückmeldung des Personalbüros vom 10.12.2026): Offboarding
>   „Abgebrochen“ und Verbeamtung „Abgeschlossen“ zeigen nach dem Klick ihre Vorgänge (bisher leer); jede
>   Kachel zählt alle ihre Status (Elternzeit zeigte überall 0); Offboarding und Vertragsende zählen mit
>   den Filtern der Liste; Verbeamtung „Frist!“ → „Abgelehnt oder abgebrochen“; Onboarding-Handbuch.
> - **PR #33 — Kleinigkeiten nach dem Onboarding-Deploy:** leerer Body an den beiden Abteilungsrouten = 400
>   statt „informieren“; Sicherheitsköpfe auch an der 308-Weiterleitung alter Adressen; n8n-Generatoren
>   im Repo mit neuen Adressen.
>
> **Ohne Änderung an Schema, Paketen, Dockerfile, Entrypoint, `public/` und Umgebung.** Geändert ist genau
> EINE Betriebsdatei: `src/middleware.ts` (Sicherheitsköpfe an der Weiterleitung, 3.2 prüft das). Der
> Entrypoint meldet „bereits deckungsgleich“ und legt keine eigene Sicherung an — wie am 08.12. ist das
> **das Erwartete**. **Keine Mailvorlage** ist zurückzusetzen.
> **Geprüft auf dem Entwicklerrechner:** `npm run pruefen` grün auf dem zusammengeführten Stand
> (285 Suiten, 8990 Tests). Beide PRs mit Durchsicht und Gegenprüfung, PR #34 zusätzlich mit
> `/code-review` (Logbuch `projekt-ux-umbau.md`, 08.12. und 10.12.2026).
> **Muster:** [`deploy-ux-onboarding-2026-12.md`](deploy-ux-onboarding-2026-12.md). Die dort am 08.12.
> ausgeführten Befehle stehen hier wortgleich, nur Namen und Erwartungen sind angepasst. Neu sind nur die
> Kopfzeilen der Weiterleitung (1.7 und 5.3); 1.7 und 5.5 des Musters (Vorlage `onboarding-created`)
> entfallen.

## Protokoll

**Ausgeführt am 10.12.2026** (Nachmittag, etwa 15:30 deutscher Zeit), **erfolgreich.** Ausgeführt vom
Projektverantwortlichen, Schritt für Schritt im Chat begleitet von Claude. Uhrzeiten in UTC (deutsche
Zeit − 1 h).

| Schritt | Ergebnis | Abweichung |
|---|---|---|
| 0.3 | PR #33 und #34 in `main` (`2811073`, „Create a merge commit“); `/code-review` über `254ab22..2811073` ohne neuen Befund (fünf ältere Punkte, Logbuch) | Deploy außerhalb des Fensters 10–12 Uhr (kein Lauf betroffen); Ankündigung an HR nicht gemeldet |
| 1.1 | `33c26df`; `254ab22` enthalten; Code-Stand `254ab22`; `status` nur `?? backups/…`, `?? temp/`, `?? vorlagen-update.sql`; kein Override | — |
| 1.2 | drei Container `Up`, app und db `(healthy)`; Container `2026-12-08T13:45:28.191763302Z`, Image `sha256:3ca2a7245940…`; `laufend` = `latest` | — |
| 1.3 | Drift `0` | — |
| 1.4 | `775 1001 n8n backups`; Schreibtest `OK` | — |
| 1.5 | Docker 46 GB frei, Projektordner 359 GB; Images wie erwartet (dazu ältere Etiketten `6124936`, `ae490ba`, `b6e1c8a`) | — |
| 1.6 | `0 / 28 / 101 / 28 / 13`; Läufe: fünf um 07:00 und `wartung` (03:30) an, alle `tagErledigt` 2026-12-10 | — |
| 1.7 | `HTTP/2 308`, `location` relativ; `referrer-policy`, `x-content-type-options`, `x-frame-options` schon da (vom Reverse Proxy), `strict-transport-security` fehlt | Erwartung „fehlen vermutlich“ traf nur für HSTS zu |
| 2.1 | Etikett `hr-portal-app:254ab22` = `sha256:3ca2a72459405a8286aff805fe81446065ca32326cdc7f304147ac932fa87d9f`; `3742dca` = `sha256:5650fab6544a…`; `laufend` = `254ab22` | — |
| 3.1 | `Updating 33c26df..2811073`, Fast-forward, 44 Dateien | — |
| 3.2 | oben `2811073` (Merge PR #33); sechs Anker enthalten; nach `034dcc2` nur Doku; Betriebsdateien genau `37 28 src/middleware.ts`; `status` wie 1.1 | — |
| 3.3 | `grep -c ERROR` = `0`, `Image hr_portal_credo-app Built`; neues Image `sha256:0c4f2c9a866e77f7b6108f5586a738c55337226e08e01f6d3276ed81d963c4fe`, erstellt `2026-12-10T14:30:15Z` | — |
| 3.4 | Vorschau `0` | — |
| 4.1 | angehalten; `vor-deploy-listen-kacheln-manuell.sql` 2.919.262 Bytes, `dump complete` 1 | — |
| 4.2/4.3 | gestartet; Log: „bereits deckungsgleich“, dreimal System-Vorlage „ist aktuell“, „bereits geseeded (7 User …)“, `[Zeitplaner] Uhr gestartet`, `✓ Ready in 179ms`; keine Entrypoint-Sicherung (wie erwartet) | `up -d` meldete `Started` statt `Recreated`; 5.1 belegt das neue Image |
| 5.1 | Container `2026-12-10T14:35:55.39718957Z`, Image `sha256:0c4f2c9a866e…`, `(healthy)`; Health intern und extern `ok`, `uhrAktiv` true | — |
| 5.2 | Drift `0`; `0 / 28 / 101 / 28 / 13` | — |
| 5.3 | `200`; `308` → `/vorgaenge/onboarding/0000…`; zweimal `307` → `/login`; an der Weiterleitung jetzt zusätzlich `strict-transport-security: max-age=31536000; includeSubDomains` | — |
| 5.4 | vom Projektverantwortlichen nicht einzeln gemeldet, danach „weiter im Plan“ | Einzelpunkte nicht übermittelt |
| 5.5 | Mail an das Personalbüro (Du-Form) von Claude entworfen: Änderungen, „Jetzt dran“ ohne Knopf, CSV der Verbeamtung offen | Versand durch den Projektverantwortlichen, nicht gemeldet |

**Danach:** Ab jetzt läuft Code-Stand `034dcc2` (Repo `2811073`). Rückfall nur auf `hr-portal-app:254ab22`
(Abschnitt 7.3, ohne Datenverlust; danach offene Tabs neu laden); die Sicherung
`vor-deploy-listen-kacheln-manuell.sql` bleibt im Ordner `backups/`.

---

## 0 · Worum es geht

### 0.1 Was ausgerollt wird

| Teil | Wer merkt es |
|---|---|
| **Kachel anklicken zeigt die Vorgänge:** Offboarding „Abgebrochen“/„Abgeschlossen“, Verbeamtung „Abgeschlossen“ u. a. zeigten nach dem Klick eine leere Liste. Jetzt erscheinen genau die Vorgänge der Kachel, auch abgeschlossene und abgebrochene. Ohne gewählte Kachel bleiben diese wie bisher ausgeblendet („Archiv anzeigen“). | Personalbüro |
| **Jeder Vorgang steht in einer Kachel:** Bisher fehlten Vorgänge in Status ohne eigene Kachel (Elternzeit „Antrag versandt“, Vertragsende „Anfrage beim Vorgesetzten“, Mutterschutz „BAD abgeschlossen“, Verbeamtung Phase I). Einige Kacheln fassen jetzt mehrere Status zusammen und heißen anders: Elternzeit „Antrag läuft“, „Genehmigt“, „Abgelehnt“; Vertragsende „Anfrage läuft“, „Übernahme“, „Keine Übernahme“; Mutterschutz „BAD“; Verbeamtung „Antrag“, „Abgelehnt oder abgebrochen“ (statt „Frist!“). | Personalbüro |
| **Zahlen auf den Kacheln** im Offboarding und Vertragsende folgen jetzt den Filtern der Liste (Einrichtung, Suche, Datum). Mit Filter sinken sie gegenüber bisher. | Personalbüro |
| **Abteilungsrouten:** Ein Aufruf mit leerem Body informiert nicht mehr, sondern bekommt 400. Die Oberfläche schickte immer `{}`; der n8n-Schlüssel darf diese Routen ohnehin nicht (`HR_EDIT_ROLES`). | niemand |
| **Weiterleitung alter Adressen** (`/dashboard/…` → `/vorgaenge/…`) trägt jetzt dieselben Sicherheitsköpfe wie jede andere Antwort. | niemand |

### 0.2 Was sich an Datenbank und Betrieb ändert

**Am Schema nichts:** kein Schema-Delta, keine einmalige Datenmigration (Merker bleibt `13`), keine neue
Umgebungsvariable, kein neuer Lauf, keine Mailvorlage.

**Schnittstellen:** Die Listenrouten (`GET /api/offboarding`, `/api/civil-service`, `/api/contract-end`,
`/api/mutterschutz`, `/api/elternzeit`, `/api/offboarding/export`) nehmen bei `status` jetzt auch eine
Liste (`A,B`). Ein einzelner Wert wirkt wie bisher; ein unbekannter Wert ergibt eine leere Liste statt
500. Der n8n-Schlüssel erreicht keine dieser Routen (Rollenlisten ohne SERVICE), ein Ablauf ist also
nicht betroffen.

**Rückfall:** Die Datenbank bleibt gleich, deshalb gibt es einen einfachen Rückweg auf das laufende
Image (Abschnitt 7). Er verliert nichts.

### 0.3 Vor dem Termin (Claude bzw. Projektverantwortlicher)

1. **6.1 vom letzten Deploy** (erste echte Handgriffe im neuen Onboarding) ist ohne Befund — die
   Rückmeldung des Personalbüros vom 10.12. betraf die Listen, nicht die Onboarding-Seite.
2. **PR #33 und #34 in `main`**, beide mit „Create a merge commit“.
3. **HR am Vortag oder am Morgen informieren** (Textvorschlag unten). Kein Handbuch nötig.
4. **Zeitfenster:** 10–12 Uhr an einem Werktag, kein Lauf in dieser Zeit (07:00 bzw. 03:30). Nicht am
   selben Tag wie Etappe 2 von S0.

**Textvorschlag:**

„Heute zwischen 10 und 12 Uhr ist das HR-Portal für etwa zwei Minuten nicht erreichbar. Danach zeigen die
Kacheln in Offboarding, Verbeamtung, Vertragsende, Mutterschutz und Elternzeit nach dem Anklicken die
passenden Vorgänge — auch abgeschlossene und abgebrochene. Einige Kacheln fassen jetzt mehrere Schritte
zusammen und haben neue Namen (etwa ‚Antrag läuft‘ in der Elternzeit). Bitte speichern Sie kurz vor 10 Uhr,
was Sie gerade bearbeiten.“

### 0.4 Was NICHT dabei ist

- Etappe 2 von S0 (eigener Tag, nach den Freigaben F1–F11).
- U5c, U5d und die übrigen Module (U4).
- Die drei gespeicherten Mailvorlagen mit einem Link auf `/dashboard` (UX-Plan 10, Punkt 10): Handgriff
  in der Vorlagenverwaltung, unabhängig von diesem Deploy; die Links leitet die Middleware weiter.
- Bekannte Punkte aus dem Review von PR #34, eigener Fix: `?organizationId=` überschreibt in den
  Listenrouten den Mandantenfilter (heute nicht ausnutzbar, die Middleware sperrt mandantenbeschränkte
  Rollen dort), Datumsfilter „bis“ in UTC, ungültiges Datum = 500, CSV-Knopf der Verbeamtung ohne Route
  (404).

### 0.5 Dauer

Vorher prüfen etwa 10 Minuten, Build 3–7 Minuten (das Portal läuft dabei), Stillstand etwa 2 Minuten
(Sicherung und Start), Nachher etwa 15 Minuten samt Browserprobe.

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
mkdir -p ~/deploy-listen-kacheln
```

**Erwartet:** keine Ausgabe.

### 1.1 Stand des Repos

```bash
sudo git log -1 --oneline
```

**Erwartet:** `33c26df Merge pull request #31 …`. Ein späterer Commit ist nur dann in Ordnung, wenn die
nächste Zeile `Code-Stand 254ab22` meldet.

```bash
sudo git merge-base --is-ancestor 254ab22b76d121e5b2c27a55ea5093faa0a1f96a HEAD && echo "254ab22 enthalten"
```

**Erwartet:** `254ab22 enthalten`. Fehlt → **STOPP.**

```bash
sudo git diff --quiet 254ab22 HEAD -- . ':!docs' ':!CLAUDE.md' ':!README.md' && echo "Code-Stand 254ab22"
```

**Erwartet:** `Code-Stand 254ab22`. Fehlt → **STOPP.**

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

**Erwartet:** `2026-12-08T13:45:28.191763302Z` und `sha256:3ca2a72459405a8286aff805fe81446065ca32326cdc7f304147ac932fa87d9f`.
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

**Erwartet:** Eigentümer `1001` (08.12.2026: `775 1001 n8n backups`). Andere Zahl → **STOPP**. Nicht
selbst `chown`, erst mit Claude.

```bash
sudo docker exec hr-portal-db sh -c 'touch /backups/.schreibtest-db && rm /backups/.schreibtest-db && echo OK'
```

**Erwartet:** `OK`. Sonst → **STOPP.**

### 1.5 Platz und Images

```bash
df -h . "$(sudo docker info --format '{{.DockerRootDir}}')"
```

**Erwartet:** auf dem Docker-Laufwerk mindestens 3 GB frei (08.12.2026: 49 GB), im Projektordner
mindestens 1 GB. Weniger → **STOPP**, nicht selbst aufräumen.

```bash
sudo docker image ls
```

**Erwartet:** darin `hr_portal_credo-app latest 3ca2a7245940`, `hr-portal-app 3742dca 5650fab6544a`,
`hr-portal-app 7d595e5 ab4327b364fe`, `hr-portal-app 0e1d8de 7eb037c5658b`,
`hr-portal-app 0974b7f 64e1319792ff`. Ein Etikett `hr-portal-app 254ab22` gibt es noch nicht. Nur
notieren.

### 1.6 Bestand, Läufe und Rollen

```bash
sudo docker exec -e PGOPTIONS='-c default_transaction_read_only=on' hr-portal-db psql -U hrportal -d hr_portal -c 'SELECT (SELECT COUNT(1) FROM employees) AS personen, (SELECT COUNT(1) FROM onboarding_processes) AS onboarding, (SELECT COUNT(1) FROM contract_end_processes) AS vertragsende, (SELECT COUNT(1) FROM personal_data) AS frageboegen, (SELECT COUNT(1) FROM system_migrations) AS merker;'
```

**Erwartet:** fünf Zahlen, `merker` = `13`. **Notieren** (08.12.2026: `0 / 27 / 101 / 27 / 13`). Für die
anderen vier gibt es keine Erwartung. Eine Fehlermeldung → **STOPP.**

```bash
sudo docker exec -e PGOPTIONS='-c default_transaction_read_only=on' hr-portal-db psql -U hrportal -d hr_portal -c 'SELECT schluessel, aktiv, probelauf, uhrzeit, "tagErledigt" FROM automatische_laeufe ORDER BY uhrzeit, schluessel;'
```

**Erwartet:** 11 Zeilen. Eingeschaltet sind die fünf Läufe um 07:00 und `wartung` um 03:30, ohne
Probelauf. Abweichung → notieren, kein STOPP.

### 1.7 Kopfzeilen der Weiterleitung vorher (neu, nur lesen)

```bash
curl -sI https://hr.fes-credo.de/dashboard/00000000-0000-0000-0000-000000000000 | grep -iE '^(HTTP|location|x-frame-options|x-content-type-options|referrer-policy|strict-transport-security)'
```

**Erwartet:** `HTTP/… 308` und `location: …/vorgaenge/onboarding/0000…`. Die übrigen Zeilen fehlen
vermutlich — oder sind schon da, wenn Caddy sie selbst setzt. **Nur notieren** (Vergleich für 5.3), kein
STOPP.

> **Die Ausgaben von 1.1 bis 1.7 an Claude schicken.**

---

## 2 · Sichern, Teil 1 (Portal läuft)

### 2.1 Das laufende Image etikettieren (für den Rückfall)

```bash
sudo docker tag 3ca2a7245940 hr-portal-app:254ab22
```

**Erwartet:** keine Ausgabe. Bei `No such image` → **STOPP.**

```bash
for t in 254ab22 3742dca; do printf '%-9s %s\n' "$t" "$(sudo docker image inspect --format '{{.Id}}' hr-portal-app:$t 2>/dev/null | grep . || echo fehlt)"; done; printf '%-9s %s\n' laufend "$(sudo docker inspect --format '{{.Image}}' hr-portal-app)"
```

**Erwartet:**
- `254ab22` = `sha256:3ca2a7245940…`
- `3742dca` = `sha256:5650fab6544a…`
- `laufend` gleich der Zeile `254ab22`

Sonst → **STOPP.**

**Uploads werden nicht gesichert:** Dieser Deploy fasst sie nicht an, der Rückweg auch nicht.

---

## 3 · Holen, bauen und prüfen (Portal läuft)

### 3.1 Code holen

```bash
sudo git fetch origin && sudo git checkout main && sudo git pull
```

**Erwartet:** `Already on 'main'`, `Updating 33c26df..<Stand von main>`, `Fast-forward`. Konflikt,
`error`, `fatal` oder eine Frage nach Zugangsdaten → **STOPP.**

### 3.2 Was angekommen ist

```bash
sudo git --no-pager log --oneline -3
```

**Erwartet:** oben `Merge pull request #33 from Penknife5550/fix/kleinigkeiten-nach-onboarding` (oder ein
späterer Doku-Commit darüber, etwa dieser Plan mit Protokoll).

```bash
for h in a43aa25cdb6bae53f5ddda3c9a8b303ac422d13c 0e1d8de8cf0d5b714c059140b9f2f09552eb00d1 7d595e551b1edb6acbe5509165ce43ebcd4a15ae 3742dcacd082c042eb8a2a2c592ef09ebe95b89b 254ab22b76d121e5b2c27a55ea5093faa0a1f96a 034dcc282cd2e3a05eca04232bc5845c23b012a5; do sudo git merge-base --is-ancestor $h HEAD && echo "${h:0:7} enthalten"; done
```

**Erwartet:** sechs Zeilen `a43aa25 enthalten`, `0e1d8de enthalten`, `7d595e5 enthalten`,
`3742dca enthalten`, `254ab22 enthalten`, `034dcc2 enthalten`. Fehlt eine → **STOPP.** Fehlt
`034dcc2`, wurde nicht mit „Create a merge commit“ gemergt.

```bash
sudo git diff --quiet 034dcc2 HEAD -- . ':!docs' ':!CLAUDE.md' ':!README.md' && echo "nach 034dcc2 nur Doku"
```

**Erwartet:** `nach 034dcc2 nur Doku`. Fehlt → **STOPP.**

```bash
sudo git diff --numstat 254ab22 034dcc2 -- docker-compose.yml Dockerfile entrypoint.sh package.json package-lock.json .env.production.example .dockerignore next.config.ts prisma public src/middleware.ts src/instrumentation.ts
```

**Erwartet:** genau eine Zeile `37 28 src/middleware.ts`. Eine weitere Datei oder andere Zahlen →
**STOPP.**

```bash
sudo git status --short
```

**Erwartet:** wie in 1.1. Sonst → **STOPP.**

> **Die Ausgaben von 3.2 an Claude schicken.**

### 3.3 Image bauen (das Portal läuft weiter)

```bash
sudo docker compose build app 2>&1 | tee ~/deploy-listen-kacheln/build-log.txt | tail -n 15
```

**Erwartet:**
- kein `ERROR`;
- `RUN npm ci …` als `CACHED`, weil die Pakete unverändert sind;
- `⚠ Compiled with warnings` (`jose`, Edge Runtime), dann `✓ Compiled successfully`;
- ESLint-Warnungen (`react-hooks/exhaustive-deps`) sind bekannt.

Bei einer Netzwerkmeldung oder `ERROR` → **STOPP.** Zeigt sich „An error occurred in `next/font`“,
einmal wiederholen.

```bash
grep -c ERROR ~/deploy-listen-kacheln/build-log.txt
```

**Erwartet:** `0`. Sonst → **STOPP.**

```bash
sudo docker image inspect --format '{{.Id}} {{.Created}}' hr_portal_credo-app:latest
```

**Erwartet:** eine **neue** ID (nicht `3ca2a7245940…`), Erstellzeit heute. **Volle ID notieren.** Noch
`3ca2a7245940…` → **STOPP** (am 08.12. war der Build beim ersten Durchgang nicht gelaufen — erst bauen,
dann 3.4).

**Abbruch nach dem Build:** Geht es heute nicht weiter, Befehl F, danach den `printf`-Befehl aus 1.2:
zweimal `3ca2a7245940…`.

Befehl F (nur zwischen 3.3 und 4.2):

```bash
sudo docker tag hr-portal-app:254ab22 hr_portal_credo-app:latest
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
sudo docker exec hr-portal-db sh -c 'pg_dump -U hrportal --schema=public hr_portal > /backups/vor-deploy-listen-kacheln-manuell.sql'
```

**Erwartet:** keine Ausgabe.

```bash
sudo ls -l backups/vor-deploy-listen-kacheln-manuell.sql; sudo tail -n 20 backups/vor-deploy-listen-kacheln-manuell.sql | grep -c 'dump complete'
```

**Erwartet:**
- Größe ähnlich `vor-deploy-ux-onboarding-manuell.sql` (2.849.052 Bytes am 08.12.), eher etwas größer.
  Deutlich unter 2 MB ist es nicht normal.
- In der zweiten Zeile `1`.

Weicht etwas ab → **STOPP:** Befehl B, dann an Claude.

Befehl B (nur bei STOPP zwischen Anhalten und 4.2):

```bash
sudo docker compose start app
```

**Nach einer erfolgreichen Sicherung NICHT Befehl B, sondern weiter mit 4.2** (am 08.12. lief Befehl B
versehentlich dazwischen; unschädlich, aber unnötig).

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
sudo docker compose logs --no-log-prefix app > ~/deploy-listen-kacheln/start-log.txt; sudo docker compose logs --no-log-prefix app | grep -E 'Schema|Sicherung|synchron|in sync|Seed|System-Vorlage|Zeitplaner|Ready|FATAL|Fehler|fehlgeschlagen|data loss|Migration|_V1'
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

**Erwartet:** Erstelldatum heute und genau die neue ID aus 3.3. Noch `3ca2a7245940…` → **STOPP.**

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
- `/fragebogen/…`: `200`.
- `/dashboard/0000…` (alte Onboarding-Adresse): `308` nach `…/vorgaenge/onboarding/0000…`.
- `/vorgaenge/onboarding/0000…` und `/vorgaenge`: `307` nach `…/login`.

Sonst → an Claude, das Portal läuft weiter.

Dann die Kopfzeilen der Weiterleitung (neu, Vergleich mit 1.7):

```bash
curl -sI https://hr.fes-credo.de/dashboard/00000000-0000-0000-0000-000000000000 | grep -iE '^(HTTP|location|x-frame-options|x-content-type-options|referrer-policy|strict-transport-security)'
```

**Erwartet:** `HTTP/… 308`, `location: …/vorgaenge/onboarding/0000…`, dazu `x-frame-options: DENY`,
`x-content-type-options: nosniff`, `referrer-policy: strict-origin-when-cross-origin` und
`strict-transport-security: max-age=31536000; includeSubDomains`. Eine Zeile doppelt (Caddy setzt sie
auch) ist in Ordnung. Fehlt eine der vier → an Claude, kein Rückfall (die Weiterleitung selbst geht).

### 5.4 Probe im Browser

Mit dem eigenen Konto. **Keine Testdaten anlegen, nichts exportieren.** Vorher alle offenen Portal-Tabs
neu laden (F5), sonst läuft noch die alte Liste im Browser.

1. **Offboarding-Liste:** Die Kachel „Abgebrochen“ zeigt eine Zahl (am 10.12.: 3). Anklicken.
   **Erwartet:** die Liste zeigt genau so viele Vorgänge, jeder mit Status „Abgebrochen“. Noch einmal
   anklicken: die Auswahl ist aufgehoben, die Liste zeigt wieder die laufenden Vorgänge. Dasselbe mit
   „Abgeschlossen“.
2. **Verbeamtung:** „Abgeschlossen“ (am 10.12.: 1) anklicken → der Vorgang erscheint. Die Kachel „Frist!“
   gibt es nicht mehr, dafür „Abgelehnt oder abgebrochen“. **Den Knopf „CSV“ nicht drücken** (führt
   noch ins Leere, bekannt).
3. **Elternzeit:** Die Kacheln zeigen zusammen so viele Vorgänge, wie es gibt (am 10.12.: mindestens der
   eine, über den das Personalbüro berichtet hat — vermutlich unter „Antrag läuft“). Die Kachel mit der
   Zahl anklicken → der Vorgang erscheint, und er verschwindet nicht mehr.
4. **Vertragsende:** Kacheln „Angelegt“, „Anfrage läuft“, „Übernahme“, „Keine Übernahme“,
   „Abgeschlossen“, „Storniert“. Eine Kachel mit Zahl anklicken → passende Vorgänge. Dann eine
   Einrichtung im Filter wählen: Die Zahlen auf den Kacheln ändern sich mit. „Filter zurücksetzen“.
5. **Mutterschutz:** Kacheln „Gemeldet“, „BAD“, „Aktiv“, „Beendet“; eine anklicken.
6. **Ein Onboarding-Vorgang** öffnen (nur ansehen): Seite wie seit 08.12., keine Fehlermeldung.

**Nicht klicken:** alles, was sendet, erinnert, anlegt, vermerkt, prüft, abschließt, absagt oder
exportiert. Dialoge nur mit „Abbrechen“ schließen.

### 5.5 HR Bescheid geben

„Das Portal läuft wieder. Bitte laden Sie offene Portal-Seiten einmal neu (F5). Die Kacheln in Offboarding,
Verbeamtung, Vertragsende, Mutterschutz und Elternzeit zeigen nach dem Anklicken jetzt die passenden
Vorgänge, auch abgeschlossene und abgebrochene; ein zweiter Klick hebt die Auswahl auf. Einige Kacheln
fassen mehrere Schritte zusammen und heißen anders. Fällt Ihnen etwas auf, melden Sie sich bitte.“

---

## 6 · Nach dem Deploy

### 6.1 Rückmeldung des Personalbüros

Die Kollegin, die die drei Punkte gemeldet hat, schaut sich Offboarding „Abgebrochen“, Verbeamtung
„Abgeschlossen“ und die Elternzeit noch einmal an. Rückfragen („Vorgang fehlt“, „Zahl stimmt nicht“)
bitte an Claude — mit Modul, Kachel und Zahl, ohne Namen.

### 6.2 Nicht tun

- Kein Rückfall wegen eines Darstellungsfehlers: vorwärts reparieren (neuer Commit, neuer Deploy).
- Das Etikett `hr-portal-app:254ab22` nicht löschen, solange der Rückweg offen sein soll.

---

## 7 · Rückfall

### 7.1 Was man NICHT tun darf

- **Nur auf `hr-portal-app:254ab22` zurück** (2.1). Erst von dort gelten die Stufen der älteren Pläne
  (`3742dca` nach Plan Onboarding 7.3, dann `7d595e5` nach Plan U5 7.3, dann `0e1d8de` nach UX-Plan 7.3,
  danach S0-Plan). Nie direkt auf `0e1d8de` oder `0974b7f`: deren Entrypoint verwürfe `email_log_texte`
  bzw. S0-Spalten.
- `docker compose down -v`, `docker image prune -a`, `docker system prune -a`, `node prisma/seed.js`,
  `git clean`/`git add -A`/`git stash -u`.

### 7.2 Vorwärts oder zurück

Fast immer vorwärts. Zurück nur nach Rücksprache mit Claude, etwa wenn sich eine Liste gar nicht mehr
öffnen lässt.

**Was ein Rückfall kostet:** nichts an Daten. Die Kacheln verhalten sich wieder wie vor dem Deploy (leere
Liste nach dem Klick auf „Abgebrochen“, Elternzeit-Kacheln 0), die Weiterleitung alter Adressen verliert
die Sicherheitsköpfe, ein leerer Body an den Abteilungsrouten hieße wieder „informieren“. **Offene
Portal-Tabs müssen danach neu geladen werden (F5):** Sie haben die neue Liste noch im Browser und schicken
bei Kacheln mit mehreren Status (`status=A,B`) eine Anfrage, die das alte Image mit einem Fehler (500)
beantwortet — die Liste lädt dann nicht. Daten gehen dabei nicht verloren.

### 7.3 Weg A: Image `254ab22`

**Schritt 1:**

```bash
cd /vol/container/HR_Portal_CREDO; sudo docker image inspect --format '{{.Id}}' hr-portal-app:254ab22
```

**Erwartet:** `sha256:3ca2a72459405a8286aff805fe81446065ca32326cdc7f304147ac932fa87d9f`. Sonst
→ **STOPP, kein Rückfall.**

**Schritt 2 — Override-Datei** (schreibt):

```bash
printf 'services:\n  app:\n    image: hr-portal-app:254ab22\n' | sudo tee docker-compose.override.yml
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

**Schritt 5 — Prüfen:** 5.1 mit der Erwartung `sha256:3ca2a7245940…`, dann 5.2.

**Schritt 6 — HR bitten, offene Portal-Seiten neu zu laden (F5)** (Grund in 7.2).

Die Override-Datei bleibt liegen, bis Claude den nächsten Stand freigibt. Ohne sie legte ein späteres
`up -d` wieder das neue Image an.

---

## 8 · Zusammenspiel mit Etappe 2 von S0

Etappe 2 kommt an einem eigenen Tag, nicht am selben wie dieser Deploy. Ihr Ablaufplan nennt dann als
Ausgangsstand den Code-Stand `034dcc2` mit dem Image aus 3.3 und als ersten Rückfall-Anker
`hr-portal-app:034dcc2` (vor Etappe 2 etikettieren).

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
| 1.6 Bestand, Läufe | | | |
| 1.7 Kopfzeilen der Weiterleitung vorher | | | |
| 2.1 Etikett `hr-portal-app:254ab22` | | | |
| 3.1 `git pull` | | | |
| 3.2 Stand, Anker, Betriebsdateien | | | |
| 3.3 Build, neues Image | | | |
| 3.4 Vorschau | | | |
| 4.1 Anhalten, Sicherung | | | |
| 4.2 Start | | | |
| 4.3 Log | | | |
| 5.1 Health, Image | | | |
| 5.2 Datenbank | | | |
| 5.3 Adressen, Kopfzeilen | | | |
| 5.4 Browser | | | |
| 5.5 HR Bescheid | | | |

### Was an Claude geht

Die Ausgaben von 1.1 bis 1.7, 2.1, 3.2, das Ende des Build-Logs samt `grep -c ERROR`, 3.4, 4.1, das
Ergebnis von 4.3, 5.1 bis 5.3 und die Rückmeldung aus 5.4. `start-log.txt` nur, wenn die Seed-Zeile aus
4.3 nicht darin steht.

### Nach dem Update (Claude)

1. Protokoll unter den Kopf dieses Plans, Stand im Kopf auf „ausgeführt“.
2. CLAUDE.md, „Feste Anker für Deploy und Rückfall“:
   - **Code-Stand `034dcc2`** als sechster Anker. Ein Stand ohne ihn nähme den Fix der Kacheln still
     zurück (leere Liste nach dem Klick, fehlende Vorgänge in den Kacheln), ließe einen leeren Body an den
     Abteilungsrouten wieder „informieren“ und nähme der Weiterleitung die Sicherheitsköpfe; Daten gingen
     dabei nicht verloren.
   - **Rückfall** vom neuen Stand nur auf `hr-portal-app:254ab22`.
3. CLAUDE.md, „Laufende Arbeit“, die Übergabe UX-Umbau und das Logbuch nachführen. Danach: der kleine Fix
   aus 0.4 (Mandantenfilter, Datumsfilter, CSV der Verbeamtung), U5c, U5d, U4 und Etappe 2 von S0.
