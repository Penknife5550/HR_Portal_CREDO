# Server-Update 12/2026 (4) — Filter der Vorgangslisten (Ablaufplan)

> **Stand:** Plan vom 10.12.2026, **noch nicht ausgeführt.**
> **Server:** `fes-vm-ubuntudocker`, `/vol/container/HR_Portal_CREDO`, `https://hr.fes-credo.de`
> **Ausgangsstand (nach dem Deploy vom 10.12.2026, `deploy-listen-kacheln-2026-12.md`):**
> - Repo `main` `2811073` mit Code-Stand `034dcc2`.
> - Image `hr_portal_credo-app:latest` = `sha256:0c4f2c9a866e77f7b6108f5586a738c55337226e08e01f6d3276ed81d963c4fe`, gebaut 2026-12-10T14:30:15Z.
> - Container angelegt am `2026-12-10T14:35:55.39718957Z`.
> - Lauf „Wartung“ ist seit 03.12.2026 scharf (03:30).
> - Rückfall-Etiketten: `hr-portal-app:254ab22`, `hr-portal-app:3742dca`, `hr-portal-app:7d595e5`,
>   `hr-portal-app:0e1d8de`, `hr-portal-app:0974b7f`.
>
> **Ziel:** `main` mit PR #36, Code-Stand **`4dbdf00`** (`4dbdf00be96fb131fb489b6cf9265160868ecaa9`,
> einziger Commit von `fix/listen-filter`; Merge `498e036`, danach nur Doku).
> **Inhalt (PR #36, Übergabe UX-Umbau Punkt 6):**
> - Einrichtungsfilter (`?organizationId=`) nur noch innerhalb des Mandantenfilters, in den fünf Listen und
>   beiden CSV-Exporten.
> - Zeitraum „von/bis“ in deutschen Kalendertagen statt UTC, unlesbares Datum = 400 statt 500;
>   Mutterschutz und Elternzeit filtern erstmals nach dem Zeitraum (Anlage); die Offboarding-Statistik
>   rechnet wie die Liste.
> - Neue Route `GET /api/civil-service/export` — der Knopf „CSV“ der Verbeamtung führte bisher auf 404.
> - Verbeamtung ohne Knopf „Analytics anzeigen“ (die Route gab es nie, er zeigte nur einen Fehler).
> - Abteilungsrouten: nur ein ganz leerer Body `{}` heißt „informieren“.
> - Liste: späte Antworten älterer Abfragen werden verworfen; „Archiv anzeigen“ bei gewählter Kachel gesperrt.
>
> **Ohne Änderung an Schema, Paketen, Dockerfile, Entrypoint, `public/`, Middleware und Umgebung** — keine
> einzige Betriebsdatei (3.2 prüft das). Der Entrypoint meldet „bereits deckungsgleich“ und legt keine
> eigene Sicherung an; das ist **das Erwartete**. **Keine Mailvorlage** ist zurückzusetzen.
> **Geprüft auf dem Entwicklerrechner:** `npm run pruefen` grün (287 Suiten, 9037 Tests); Durchsicht mit
> Gegenprüfung, beide bestätigten Befunde im PR behoben (Logbuch `projekt-ux-umbau.md`, 10.12.2026).
> **Muster:** [`deploy-listen-kacheln-2026-12.md`](deploy-listen-kacheln-2026-12.md). Die Befehle stehen dort
> wortgleich, nur Namen und Erwartungen sind angepasst. Die Kopfzeilen der Weiterleitung (dort 1.7 und 5.3)
> entfallen, die Middleware ist unverändert; 5.3 prüft nur, dass die Weiterleitung selbst noch geht.

## Protokoll

*Noch nicht ausgeführt.*

---

## 0 · Worum es geht

### 0.1 Was ausgerollt wird

| Teil | Wer merkt es |
|---|---|
| **CSV der Verbeamtung:** Der Knopf „CSV“ lädt jetzt eine Datei mit den Filtern der Liste (Kachel, Einrichtung, Suche, Zeitraum). Ohne gewählte Kachel stehen darin auch abgeschlossene, abgelehnte und abgebrochene Vorgänge, die die Liste ohne „Archiv anzeigen“ ausblendet — wie beim CSV des Offboardings. Bisher passierte nichts bzw. ein Fehler. | Personalbüro |
| **Zeitraum in Mutterschutz und Elternzeit:** Die Felder „von/bis“ wirkten dort bisher nicht. Jetzt filtern sie nach dem Tag der Anlage. Wer dort ein Datum eingetragen hat, sieht weniger Vorgänge. | Personalbüro |
| **Zeitraum überall genau nach deutschem Kalendertag:** „bis 10.12.“ endete bisher um 1 bzw. 2 Uhr am Folgetag; ein Vorgang aus dieser Stunde zählte mit. Kaum sichtbar. | kaum jemand |
| **Verbeamtung ohne „Analytics anzeigen“:** Der Knopf zeigte nur eine Fehlermeldung. | Personalbüro |
| **„Archiv anzeigen“** ist gesperrt, solange eine Kachel gewählt ist (die Kachel zeigt ohnehin alle ihre Vorgänge); der Tooltip sagt das. | Personalbüro |
| **Einrichtungsfilter** nur innerhalb der erlaubten Einrichtungen, **leerer Body** an den Abteilungsrouten nur noch als `{}`, **späte Antworten** werden verworfen. Für HR-Rollen (sehen alle Einrichtungen) ändert sich nichts Sichtbares. | niemand |

### 0.2 Was sich an Datenbank und Betrieb ändert

**Am Schema nichts:** kein Schema-Delta, keine einmalige Datenmigration (Merker bleibt `13`), keine neue
Umgebungsvariable, kein neuer Lauf, keine Mailvorlage.

**Schnittstellen:** Die Listenrouten, beide Exporte und `GET /api/offboarding/analytics` antworten auf ein
Datum, das nicht `JJJJ-MM-TT` ist, mit 400 statt 500. Die Oberfläche schickt immer `JJJJ-MM-TT`. Der
n8n-Schlüssel erreicht nur die Statistik-Route; ein Ablauf, der dort `from`/`to` mit Uhrzeit schickt, bekäme
jetzt 400 — im Repo gibt es keinen solchen Aufrufer (Durchsicht vom 10.12.).

**Rückfall:** Die Datenbank bleibt gleich, deshalb gibt es einen einfachen Rückweg auf das laufende
Image (Abschnitt 7). Er verliert nichts.

### 0.3 Vor dem Termin (Claude bzw. Projektverantwortlicher)

1. **6.1 vom letzten Deploy** (Rückmeldung des Personalbüros zu den Kacheln) abwarten: Meldet es etwas,
   gehört der Fix mit in diesen Deploy.
2. **PR #36 in `main`** mit „Create a merge commit“ (erledigt, `498e036`).
3. **HR am Vortag oder am Morgen informieren** (Textvorschlag unten). Kein Handbuch nötig.
4. **Zeitfenster:** 10–12 Uhr an einem Werktag, kein Lauf in dieser Zeit (07:00 bzw. 03:30). Nicht am
   selben Tag wie Etappe 2 von S0; nach Möglichkeit nicht am selben Tag wie der Deploy vom 10.12.

**Textvorschlag:**

„Heute zwischen 10 und 12 Uhr ist das HR-Portal für etwa zwei Minuten nicht erreichbar. Danach funktioniert
der CSV-Export in der Verbeamtung, und in Mutterschutz und Elternzeit wirkt der Zeitraumfilter. Bitte
speichern Sie kurz vor 10 Uhr, was Sie gerade bearbeiten.“

### 0.4 Was NICHT dabei ist

- Etappe 2 von S0 (eigener Tag, nach den Freigaben F1–F11).
- U5c, U5d und die übrigen Module (U4), darin auch: Archiv serverseitig filtern, die tote Datei
  `offboarding-dashboard-content.tsx`.
- Ein Mandantenfilter an `GET /api/offboarding/analytics` (lässt den n8n-Schlüssel zu; mandantenbeschränkte
  Rollen sperrt die Middleware).
- UX-Plan 10, Punkt 10 (drei gespeicherte Mailvorlagen mit `/dashboard`-Link): Handgriff in der
  Vorlagenverwaltung, unabhängig von diesem Deploy.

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
mkdir -p ~/deploy-listen-filter
```

**Erwartet:** keine Ausgabe.

### 1.1 Stand des Repos

```bash
sudo git log -1 --oneline
```

**Erwartet:** `2811073 Merge pull request #33 …`. Ein späterer Commit ist nur dann in Ordnung, wenn die
nächste Zeile `Code-Stand 034dcc2` meldet.

```bash
sudo git merge-base --is-ancestor 034dcc282cd2e3a05eca04232bc5845c23b012a5 HEAD && echo "034dcc2 enthalten"
```

**Erwartet:** `034dcc2 enthalten`. Fehlt → **STOPP.**

```bash
sudo git diff --quiet 034dcc2 HEAD -- . ':!docs' ':!CLAUDE.md' ':!README.md' && echo "Code-Stand 034dcc2"
```

**Erwartet:** `Code-Stand 034dcc2`. Fehlt → **STOPP.**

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

**Erwartet:** `2026-12-10T14:35:55.39718957Z` und `sha256:0c4f2c9a866e77f7b6108f5586a738c55337226e08e01f6d3276ed81d963c4fe`.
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

**Erwartet:** Eigentümer `1001` (10.12.2026: `775 1001 n8n backups`). Andere Zahl → **STOPP**. Nicht
selbst `chown`, erst mit Claude.

```bash
sudo docker exec hr-portal-db sh -c 'touch /backups/.schreibtest-db && rm /backups/.schreibtest-db && echo OK'
```

**Erwartet:** `OK`. Sonst → **STOPP.**

### 1.5 Platz und Images

```bash
df -h . "$(sudo docker info --format '{{.DockerRootDir}}')"
```

**Erwartet:** auf dem Docker-Laufwerk mindestens 3 GB frei (10.12.2026: 46 GB), im Projektordner
mindestens 1 GB. Weniger → **STOPP**, nicht selbst aufräumen.

```bash
sudo docker image ls
```

**Erwartet:** darin `hr_portal_credo-app latest 0c4f2c9a866e`, `hr-portal-app 254ab22 3ca2a7245940`,
`hr-portal-app 3742dca 5650fab6544a`, `hr-portal-app 7d595e5 ab4327b364fe`,
`hr-portal-app 0e1d8de 7eb037c5658b`, `hr-portal-app 0974b7f 64e1319792ff`. Ein Etikett
`hr-portal-app 034dcc2` gibt es noch nicht. Nur notieren.

### 1.6 Bestand, Läufe und Rollen

```bash
sudo docker exec -e PGOPTIONS='-c default_transaction_read_only=on' hr-portal-db psql -U hrportal -d hr_portal -c 'SELECT (SELECT COUNT(1) FROM employees) AS personen, (SELECT COUNT(1) FROM onboarding_processes) AS onboarding, (SELECT COUNT(1) FROM contract_end_processes) AS vertragsende, (SELECT COUNT(1) FROM personal_data) AS frageboegen, (SELECT COUNT(1) FROM system_migrations) AS merker;'
```

**Erwartet:** fünf Zahlen, `merker` = `13`. **Notieren** (10.12.2026: `0 / 28 / 101 / 28 / 13`). Für die
anderen vier gibt es keine Erwartung. Eine Fehlermeldung → **STOPP.**

```bash
sudo docker exec -e PGOPTIONS='-c default_transaction_read_only=on' hr-portal-db psql -U hrportal -d hr_portal -c 'SELECT schluessel, aktiv, probelauf, uhrzeit, "tagErledigt" FROM automatische_laeufe ORDER BY uhrzeit, schluessel;'
```

**Erwartet:** 11 Zeilen. Eingeschaltet sind die fünf Läufe um 07:00 und `wartung` um 03:30, ohne
Probelauf. Abweichung → notieren, kein STOPP.

> **Die Ausgaben von 1.1 bis 1.6 an Claude schicken.**

---

## 2 · Sichern, Teil 1 (Portal läuft)

### 2.1 Das laufende Image etikettieren (für den Rückfall)

```bash
sudo docker tag 0c4f2c9a866e hr-portal-app:034dcc2
```

**Erwartet:** keine Ausgabe. Bei `No such image` → **STOPP.**

```bash
for t in 034dcc2 254ab22; do printf '%-9s %s\n' "$t" "$(sudo docker image inspect --format '{{.Id}}' hr-portal-app:$t 2>/dev/null | grep . || echo fehlt)"; done; printf '%-9s %s\n' laufend "$(sudo docker inspect --format '{{.Image}}' hr-portal-app)"
```

**Erwartet:**
- `034dcc2` = `sha256:0c4f2c9a866e…`
- `254ab22` = `sha256:3ca2a7245940…`
- `laufend` gleich der Zeile `034dcc2`

Sonst → **STOPP.**

**Uploads werden nicht gesichert:** Dieser Deploy fasst sie nicht an, der Rückweg auch nicht.

---

## 3 · Holen, bauen und prüfen (Portal läuft)

### 3.1 Code holen

```bash
sudo git fetch origin && sudo git checkout main && sudo git pull
```

**Erwartet:** `Already on 'main'`, `Updating 2811073..<Stand von main>`, `Fast-forward`. Konflikt,
`error`, `fatal` oder eine Frage nach Zugangsdaten → **STOPP.**

### 3.2 Was angekommen ist

```bash
sudo git --no-pager log --oneline -3
```

**Erwartet:** oben `Merge pull request #36 from Penknife5550/fix/listen-filter` (`498e036`) oder ein
späterer Doku-Commit darüber (etwa dieser Plan).

```bash
for h in a43aa25cdb6bae53f5ddda3c9a8b303ac422d13c 0e1d8de8cf0d5b714c059140b9f2f09552eb00d1 7d595e551b1edb6acbe5509165ce43ebcd4a15ae 3742dcacd082c042eb8a2a2c592ef09ebe95b89b 254ab22b76d121e5b2c27a55ea5093faa0a1f96a 034dcc282cd2e3a05eca04232bc5845c23b012a5 4dbdf00be96fb131fb489b6cf9265160868ecaa9; do sudo git merge-base --is-ancestor $h HEAD && echo "${h:0:7} enthalten"; done
```

**Erwartet:** sieben Zeilen `a43aa25 enthalten`, `0e1d8de enthalten`, `7d595e5 enthalten`,
`3742dca enthalten`, `254ab22 enthalten`, `034dcc2 enthalten`, `4dbdf00 enthalten`. Fehlt eine → **STOPP.**
Fehlt `4dbdf00`, wurde nicht mit „Create a merge commit“ gemergt.

```bash
sudo git diff --quiet 4dbdf00 HEAD -- . ':!docs' ':!CLAUDE.md' ':!README.md' && echo "nach 4dbdf00 nur Doku"
```

**Erwartet:** `nach 4dbdf00 nur Doku`. Fehlt → **STOPP.**

```bash
sudo git diff --numstat 034dcc2 4dbdf00 -- docker-compose.yml Dockerfile entrypoint.sh package.json package-lock.json .env.production.example .dockerignore next.config.ts prisma public src/middleware.ts src/instrumentation.ts | wc -l
```

**Erwartet:** `0` (keine Betriebsdatei geändert). Eine andere Zahl → **STOPP.**

```bash
sudo git status --short
```

**Erwartet:** wie in 1.1. Sonst → **STOPP.**

> **Die Ausgaben von 3.2 an Claude schicken.**

### 3.3 Image bauen (das Portal läuft weiter)

```bash
sudo docker compose build app 2>&1 | tee ~/deploy-listen-filter/build-log.txt | tail -n 15
```

**Erwartet:**
- kein `ERROR`;
- `RUN npm ci …` als `CACHED`, weil die Pakete unverändert sind;
- `⚠ Compiled with warnings` (`jose`, Edge Runtime), dann `✓ Compiled successfully`;
- ESLint-Warnungen (`react-hooks/exhaustive-deps`) sind bekannt.

Bei einer Netzwerkmeldung oder `ERROR` → **STOPP.** Zeigt sich „An error occurred in `next/font`“,
einmal wiederholen.

```bash
grep -c ERROR ~/deploy-listen-filter/build-log.txt
```

**Erwartet:** `0`. Sonst → **STOPP.**

```bash
sudo docker image inspect --format '{{.Id}} {{.Created}}' hr_portal_credo-app:latest
```

**Erwartet:** eine **neue** ID (nicht `0c4f2c9a866e…`), Erstellzeit heute. **Volle ID notieren.** Noch
`0c4f2c9a866e…` → **STOPP** (erst bauen, dann 3.4).

**Abbruch nach dem Build:** Geht es heute nicht weiter, Befehl F, danach den `printf`-Befehl aus 1.2:
zweimal `0c4f2c9a866e…`.

Befehl F (nur zwischen 3.3 und 4.2):

```bash
sudo docker tag hr-portal-app:034dcc2 hr_portal_credo-app:latest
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
sudo docker exec hr-portal-db sh -c 'pg_dump -U hrportal --schema=public hr_portal > /backups/vor-deploy-listen-filter-manuell.sql'
```

**Erwartet:** keine Ausgabe.

```bash
sudo ls -l backups/vor-deploy-listen-filter-manuell.sql; sudo tail -n 20 backups/vor-deploy-listen-filter-manuell.sql | grep -c 'dump complete'
```

**Erwartet:**
- Größe ähnlich `vor-deploy-listen-kacheln-manuell.sql` (2.919.262 Bytes am 10.12.), eher etwas größer.
  Deutlich unter 2 MB ist es nicht normal.
- In der zweiten Zeile `1`.

Weicht etwas ab → **STOPP:** Befehl B, dann an Claude.

Befehl B (nur bei STOPP zwischen Anhalten und 4.2):

```bash
sudo docker compose start app
```

**Nach einer erfolgreichen Sicherung NICHT Befehl B, sondern weiter mit 4.2.**

### 4.2 Starten

```bash
sudo docker compose up -d
```

**Erwartet:** `hr-portal-app` mit `Recreate`/`Recreated`/`Started`, db und gotenberg laufen weiter
(am 10.12. stand dort `Started`; 5.1 belegt das neue Image).

```bash
sudo docker compose logs -f app
```

Warten bis `✓ Ready in …` und `[Zeitplaner] Uhr gestartet (jede Minute).`, dann `Strg+C`. Kommt nach
3 Minuten kein `Ready`: `Strg+C`, Ausgabe an Claude.

### 4.3 Was im Log stehen muss

```bash
sudo docker compose logs --no-log-prefix app > ~/deploy-listen-filter/start-log.txt; sudo docker compose logs --no-log-prefix app | grep -E 'Schema|Sicherung|synchron|in sync|Seed|System-Vorlage|Zeitplaner|Ready|FATAL|Fehler|fehlgeschlagen|data loss|Migration|_V1'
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

**Erwartet:** Erstelldatum heute und genau die neue ID aus 3.3. Noch `0c4f2c9a866e…` → **STOPP.**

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

Dann die neue Export-Route ohne Anmeldung (gibt nichts heraus):

```bash
curl -s https://hr.fes-credo.de/api/civil-service/export; echo " $(curl -s -o /dev/null -w '%{http_code}' https://hr.fes-credo.de/api/civil-service/export)"
```

**Erwartet:** `Nicht authentifiziert 401` — Klartext, **ohne** geschweifte Klammern. Das alte Image
antwortet hier ebenfalls mit 401, aber als JSON (`{"error":"Nicht authentifiziert"} 401`, die Detailroute
`/api/civil-service/[id]` nimmt „export“ als ID). Steht dort die JSON-Form → an Claude, dann läuft nicht
die neue Route.

### 5.4 Probe im Browser

Mit dem eigenen Konto. **Keine Testdaten anlegen.** Vorher alle offenen Portal-Tabs neu laden (F5).

1. **Verbeamtung, CSV ohne Personendaten:** Im Zeitraum „von“ ein Datum in der Zukunft eintragen (etwa
   01.01.2030) — die Liste ist leer. Dann „CSV“. **Erwartet:** Es lädt eine Datei
   `verbeamtung-export-<heute>.csv`, die nur die Kopfzeile enthält (`Vorgangs-ID;Vorname;…`). Datei danach
   löschen, Filter zurücksetzen. Einen Export mit echten Vorgängen nur, wenn das Personalbüro ihn braucht.
2. **Verbeamtung:** Ein Knopf „Analytics anzeigen“ ist nicht mehr da.
3. **Mutterschutz und Elternzeit:** Zeitraum „von“ in der Zukunft → Liste leer, Kacheln 0; „Filter
   zurücksetzen“ → alles wieder da. (Bisher änderte der Zeitraum dort nichts.)
4. **Offboarding:** Eine Kachel anklicken → „Archiv anzeigen“ sieht aus wie vorher, reagiert aber nicht auf
   einen Klick; der Mauszeiger zeigt das Sperrzeichen, der Tooltip sagt „Eine gewählte Kachel zeigt immer
   alle ihre Vorgänge.“ Kachel erneut anklicken → der Knopf geht wieder. „Analytics anzeigen“ öffnet die Statistik ohne Fehler.
5. **Vertragsende:** Zeitraum mit „bis“ = heute → die Liste lädt ohne Fehlermeldung.
6. **Ein Onboarding-Vorgang** öffnen (nur ansehen): Seite wie bisher, keine Fehlermeldung.

**Nicht klicken:** alles, was sendet, erinnert, anlegt, vermerkt, prüft, abschließt oder absagt. Dialoge
nur mit „Abbrechen“ schließen.

### 5.5 HR Bescheid geben

„Das Portal läuft wieder. Bitte laden Sie offene Portal-Seiten einmal neu (F5). Der CSV-Export in der
Verbeamtung funktioniert jetzt, und in Mutterschutz und Elternzeit filtert der Zeitraum nach dem Tag der
Anlage. Fällt Ihnen etwas auf, melden Sie sich bitte.“

---

## 6 · Nach dem Deploy

### 6.1 Rückmeldung des Personalbüros

Beim ersten echten CSV-Export der Verbeamtung kurz rückmelden lassen, ob die Spalten passen (Art, Status,
Schritt, Probezeit). Wünsche zu weiteren Spalten sind ein eigener kleiner Auftrag. Rückfragen bitte an
Claude — mit Modul und Spalte, ohne Namen.

### 6.2 Nicht tun

- Kein Rückfall wegen eines Darstellungsfehlers: vorwärts reparieren (neuer Commit, neuer Deploy).
- Das Etikett `hr-portal-app:034dcc2` nicht löschen, solange der Rückweg offen sein soll.

---

## 7 · Rückfall

### 7.1 Was man NICHT tun darf

- **Nur auf `hr-portal-app:034dcc2` zurück** (2.1). Erst von dort gelten die Stufen der älteren Pläne
  (`254ab22` nach Plan Listen-Kacheln 7.3, dann `3742dca` nach Plan Onboarding 7.3, dann `7d595e5` nach
  Plan U5 7.3, dann `0e1d8de` nach UX-Plan 7.3, danach S0-Plan). Nie direkt auf `0e1d8de` oder `0974b7f`:
  deren Entrypoint verwürfe `email_log_texte` bzw. S0-Spalten.
- `docker compose down -v`, `docker image prune -a`, `docker system prune -a`, `node prisma/seed.js`,
  `git clean`/`git add -A`/`git stash -u`.

### 7.2 Vorwärts oder zurück

Fast immer vorwärts. Zurück nur nach Rücksprache mit Claude, etwa wenn sich eine Liste gar nicht mehr
öffnen lässt.

**Was ein Rückfall kostet:** nichts an Daten. Der CSV-Knopf der Verbeamtung führt wieder auf 404, der
Zeitraum wirkt in Mutterschutz und Elternzeit nicht mehr, „bis“ rechnet wieder in UTC, ein unlesbares
Datum gibt wieder 500, und `{ departmentKey }` ohne Aktion hieße wieder „informieren“. Offene Portal-Tabs
nach dem Rückfall neu laden (F5) — nötig ist es nicht (die neue Liste schickt nichts, was das alte Image
ablehnt), aber nur so zeigt die Verbeamtung wieder genau den Stand des Images.

### 7.3 Weg A: Image `034dcc2`

**Schritt 1:**

```bash
cd /vol/container/HR_Portal_CREDO; sudo docker image inspect --format '{{.Id}}' hr-portal-app:034dcc2
```

**Erwartet:** `sha256:0c4f2c9a866e77f7b6108f5586a738c55337226e08e01f6d3276ed81d963c4fe`. Sonst
→ **STOPP, kein Rückfall.**

**Schritt 2 — Override-Datei** (schreibt):

```bash
printf 'services:\n  app:\n    image: hr-portal-app:034dcc2\n' | sudo tee docker-compose.override.yml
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

**Schritt 5 — Prüfen:** 5.1 mit der Erwartung `sha256:0c4f2c9a866e…`, dann 5.2.

**Schritt 6 — HR bitten, offene Portal-Seiten neu zu laden (F5)** (7.2).

Die Override-Datei bleibt liegen, bis Claude den nächsten Stand freigibt. Ohne sie legte ein späteres
`up -d` wieder das neue Image an.

---

## 8 · Zusammenspiel mit Etappe 2 von S0

Etappe 2 kommt an einem eigenen Tag, nicht am selben wie dieser Deploy. Ihr Ablaufplan nennt dann als
Ausgangsstand den Code-Stand `4dbdf00` mit dem Image aus 3.3 und als ersten Rückfall-Anker
`hr-portal-app:4dbdf00` (vor Etappe 2 etikettieren).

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
| 2.1 Etikett `hr-portal-app:034dcc2` | | | |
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
| 5.5 HR Bescheid | | | |

### Was an Claude geht

Die Ausgaben von 1.1 bis 1.6, 2.1, 3.2, das Ende des Build-Logs samt `grep -c ERROR`, 3.4, 4.1, das
Ergebnis von 4.3, 5.1 bis 5.3 und die Rückmeldung aus 5.4. `start-log.txt` nur, wenn die Seed-Zeile aus
4.3 nicht darin steht.

### Nach dem Update (Claude)

1. Protokoll unter den Kopf dieses Plans, Stand im Kopf auf „ausgeführt“.
2. CLAUDE.md, „Feste Anker für Deploy und Rückfall“:
   - **Code-Stand `4dbdf00`** als siebter Anker (`4dbdf00be96fb131fb489b6cf9265160868ecaa9`). Ein Stand
     ohne ihn ließe `?organizationId=` den Mandantenfilter wieder überschreiben, rechnete „bis“ wieder in
     UTC (unlesbar = 500), nähme der Verbeamtung den CSV-Export und Mutterschutz und Elternzeit den
     Zeitraum und ließe `{ departmentKey }` ohne Aktion wieder „informieren“; Daten gingen nicht verloren.
   - **Rückfall** vom neuen Stand nur auf `hr-portal-app:034dcc2`.
3. CLAUDE.md, „Laufende Arbeit“, die Übergabe UX-Umbau (Punkt 6), `docs/README.md` und das Logbuch
   nachführen. Danach: U5c, U5d, U4 und Etappe 2 von S0.
