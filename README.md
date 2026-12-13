# Fasanerie Schranken Monitor

Mobile Web-App zur Wegeplanung am Bahnübergang in München-Fasanerie. Zeigt geschätzte Schließzeiten und S1-Abfahrten. Keine Messung, keine Freigabe. Unabhängiges, nichtkommerzielles Projekt.

## Docker und Nginx Proxy Manager

Eine Instanz mit Docker Compose v2 starten. Das Image verwendet Node 24, läuft ohne Root und braucht keine Datenbank. Die Anwendung lädt die Fahrplandaten serverseitig über HTTPS.

```sh
git clone https://github.com/watschi/fasanerie-schranken-monitor.git
cd fasanerie-schranken-monitor
cp -n .env.example .env
chmod 600 .env
```

Die private .env vor dem Start ergänzen oder die bereits konfigurierte Datei vom Entwicklungsrechner sicher auf den Host übertragen. CONTACT wird nur im User-Agent an Transitous gesendet. OPERATOR, ADDRESS, PUBLIC_EMAIL, HOSTING_NOTICE und SOURCE_URL erscheinen öffentlich. Angaben mit Leerzeichen in doppelte Anführungszeichen setzen. PUBLIC_SITE=true aktiviert die Vollständigkeitsprüfung. Ohne diese Einstellung ist die Vorschau ebenfalls erreichbar, sobald ein Proxy sie veröffentlicht. Den Proxy erst nach Prüfung freigeben.

```sh
docker compose config --quiet
docker compose up -d --build
docker compose ps
curl -fsS -o /dev/null http://127.0.0.1:3000/healthz
```

**Proxy auf demselben Docker-Host im eigenen Container**
Den Namen des vorhandenen Nginx-Proxy-Manager-Netzes mit `docker network ls` ermitteln. NPM_NETWORK in .env setzen und stattdessen mit den beiden Compose-Dateien starten.

```sh
docker compose -f compose.yaml -f compose.npm.yaml config --quiet
docker compose -f compose.yaml -f compose.npm.yaml up -d --build
```

Im Nginx Proxy Manager einen Proxy Host am Domain-Stamm anlegen. Schema **http**, Forward Hostname **fasanerie-schranken-monitor**, Forward Port **3000**. Der Loopback-Port auf dem Host bleibt für lokale Tests verfügbar. Bei einer Kollision RADAR_PORT anpassen. Im Proxy-Container bezeichnet 127.0.0.1 den Proxy selbst.

**Proxy direkt auf dem Host**
Die Basisdatei reicht aus. Als Ziel 127.0.0.1 und den gewählten RADAR_PORT verwenden. Bei getrennten Hosts ist stattdessen eine eigene private Netzwerkverbindung mit passender Firewall erforderlich.

Für beide Varianten DNS und HTTPS-Zertifikat einrichten, Force SSL einschalten, Caching ausschalten und den Zugriff auf /data am Proxy begrenzen. Keine Managementoberflächen veröffentlichen. Die Anwendung begrenzt /data zusätzlich auf insgesamt 120 Anfragen pro Minute und Prozess. Vor Freigabe /impressum und /datenschutz sowie die tatsächliche Logrotation prüfen. Für IP-Protokolle Zweck und Erforderlichkeit der Frist dokumentieren, möglichst kurz speichern. Der Healthcheck /healthz prüft nur den Webserver. Für Updates git pull --ff-only und den zum Setup passenden Compose-Start erneut ausführen.

## Lokal ohne Container

Node.js ab 22 und eine konfigurierte .env genügen. `node --env-file=.env server.mjs` startet die [lokale App](http://127.0.0.1:3000). Ohne HOST bindet sie ausschließlich an Loopback.

## Schrankenzeiten in der .env

Die Schätzung für alle Besucher und Kioske wird zentral auf dem Server konfiguriert. Ohne Angaben gelten diese Werte in Sekunden.

```dotenv
CLOSURE_LEAD_SECONDS=180
OPENING_DELAY_SECONDS=45
```

Der Vorlauf beginnt vor der Ankunft, der Nachlauf endet nach der Abfahrt. Bei Durchfahrten gelten beide Abstände zur geschätzten Durchfahrtszeit. Jeweils 0 bis 300 ganze Sekunden sind zulässig, mindestens ein Wert muss positiv sein. Fehlerhafte Werte verhindern den Serverstart. Nach Änderung im Projektordner **docker compose up -d --force-recreate --wait** ausführen, bei zusätzlichen Compose-Dateien die bisherigen -f Optionen beibehalten. Ein bloßer Container-Neustart liest die Datei nicht neu ein. Bereits geladene Ansichten übernehmen die Werte beim nächsten Datenabruf. Alte URL-Parameter für Vor- und Nachlauf werden ignoriert.

## Datenabrufe

Eine sichtbare Seite aktualisiert nach zwei Minuten. Nach drei Minuten ohne Interaktion pausiert die Automatik. Veraltete Fahrplandaten verschwinden nach drei Minuten ab Abruf. Bei Rückkehr oder Eingabe wird bei Bedarf aktualisiert. Der Prozess bündelt parallele Anfragen. „Aktualisieren“ fragt die Bahnhofsdaten in Fasanerie und Freising frühestens 30 Sekunden nach dem letzten gemeinsamen Abruf neu ab. Die Automatik verwendet weiterhin zwei Minuten. Alle Besucher teilen sich den jeweils neuesten Stand. Ein Healthcheck löst keine externen Abrufe aus.

Der Server speichert die berechneten Durchfahrten statt kompletter Zuggeometrien. Bei unveränderten Freising-Daten werden Ergebnisse für weiter als 15 Minuten entfernte Züge bis zu zehn Minuten wiederverwendet. Im Nahbereich werden unveränderte Zugläufe nach zwei Minuten erneut geprüft. Bei geänderten Zeiten in Freising, Ausfallhinweisen oder verändertem Ziel erfolgt die Prüfung schon beim nächsten Bahnhofsdatenabruf. Bis zum nächsten Abgleich können Umleitungen unbemerkt bleiben. Der Server zählt API-Aufrufe ohne Besucherkennungen und respektiert HTTP 429 mit mindestens fünf Minuten Pause und Retry-After.

## Autor und Lizenzen

Die Website bietet unter /lizenzen eine Übersicht der Softwarekomponenten mit versionsbezogenem Node.js-Lizenzlink, der MIT-Lizenz und lokalen Kopien von LICENSE, NOTICE und ThirdPartyNotices.txt aus playwright-core 1.58.2. Bei einem Wechsel des Testpakets alle drei Dokumente und die Versionsangabe aktualisieren. Die Lizenzseite enthält außerdem die Datenquellen einschließlich der [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.de) für entsprechende DELFI-Echtzeitfeeds.

Autor der Umsetzung: Codex. Projekt und Rechte am Ausgangsprototyp: Fabian Wendlandt. Der Quellcode steht unter der [MIT-Lizenz](LICENSE). Externe Daten und Dienste unterliegen ihren eigenen Bedingungen.

- [Transitous-Nutzungsbedingungen](https://transitous.org/api/) und [Quellenverzeichnis](https://transitous.org/sources/). Nur nichtkommerziell, ressourcenschonend und mit offenem Code verwenden. Automatisierte Abfragen mit Transitous abstimmen. Die Schwelle von 720 Anfragen einzelner Routing-Endpunkte ist kein allgemeines Kontingent.
- [DELFI-Fahrplandaten](https://www.opendata-oepnv.de/) unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de). Gefiltert und zusammengeführt. Für die eigenen Schätzungen werden Zugwege und Zeiten interpoliert.
- [© OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Die [DB-Verkehrslage](https://verkehrslage.db.info/de/region/DB_SBahn_Muenchen) ist ein externer Link.
- Laufzeit [Node.js](https://github.com/nodejs/node/blob/main/LICENSE) im [offiziellen Docker-Image](https://github.com/nodejs/docker-node/blob/main/LICENSE). Das Image enthält weitere Pakete mit eigenen Lizenzen. Für optionale Browsertests [Playwright](https://github.com/microsoft/playwright/blob/main/LICENSE) und lokal installiertes Chrome. Keine npm-Produktionsabhängigkeiten.

## Tests

```sh
node --test *.test.mjs
node --env-file=.env live.mjs
```

Der zweite Befehl erzeugt einen separaten Live-Abruf. Der Mitschnitttest wird ohne lokale validation-Dateien übersprungen. Für den optionalen Browsertest Chrome und playwright-core bereitstellen (z. B. npm install --no-save playwright-core@1.58.2), bei laufendem Server auf Port 3000 tagsüber node browser.cjs ausführen. Er erwartet zwei tatsächliche S1-Abfahrten je Richtung. Siehe [Testbericht](TESTBERICHT.md).

## Prognosefarben

Grün bedeutet „Vermutlich offen“ anhand der erfassten Züge. Gelb markiert die zeitliche Unsicherheit an den Rändern, Rot eine geschätzte Schließung und Dunkelblau eine fehlende Prognose. Auch Grün ist keine Freigabe. Die Schranke wird nicht gemessen.

## Haustürmonitor

Die zusätzliche Ansicht unter /kiosk ist für den Betrieb ohne Bedienelemente vorgesehen. [Einkauf, Montage, Zeitfenster und Autostart](KIOSK.md).
