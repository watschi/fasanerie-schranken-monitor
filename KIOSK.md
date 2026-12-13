# Fasanerie Schranken Monitor an der Haustür

Für Raspberry Pi 3 Model B oder B+ mit WLAN und einem kleinen Display im Querformat. Der Docker-Host berechnet die Prognose. Der Pi braucht nur einen Browser. Die normale App unter / bleibt bedienbar, /kiosk ist die Ansicht für den Dauerbetrieb ohne Scrollen. Eine Beispielansicht liegt als kiosk-beispiel.png bei.

## Einkauf in Deutschland

Preise bei BerryBase am 13. Dezember 2026 inkl. MwSt., zuzüglich Versand. Preise und Verfügbarkeit können sich ändern.

| Teil | Preis | Wann nötig |
|---|---:|---|
| [Raspberry Pi Touch Display 2, 5 Zoll, SC1975](https://www.berrybase.de/raspberry-pi-touch-display-2-5-portrait) | 43,50 € | Empfehlung. 1280 × 720 im Querformat, Pi an der Rückseite, kein HDMI-Kabel. Touch ist für die Anzeige entbehrlich. |
| [Offizielles Micro-USB-Netzteil 5,1 V / 2,5 A](https://www.berrybase.de/offizielles-raspberry-pi-micro-usb-netzteil-5-1v-2-5a-eu-weiss) | 7,90 € | Nur falls kein geeignetes Netzteil für den Pi 3 vorhanden ist. Kein USB-C. |
| [32 GB microSD, Verbatim](https://www.berrybase.de/verbatim-microsdhc-class-10-speicherkarte-32gb) | 9,90 € | Nur wenn keine geeignete Karte vorhanden ist. Eine vorhandene funktionierende Installation kann bleiben. |
| Offener, belüfteter Rahmen und Befestigung | ca. 5–15 € als Eigenbau-Budget | Erst nach dem Probelauf ausmessen. Gegebenenfalls zusätzlich ein schmaler Kabelkanal. |

**Gesamt** mit vorhandenem Netzteil und Karte ca. 48,50–58,50 €, sonst 66,30–76,30 € einschließlich geschätztem Eigenbau-Rahmen. Für die Einrichtung ggf. Kartenleser sowie geliehene USB-Tastatur und Maus einplanen.

## 1. Platz und Einbau prüfen

1. Ein Stück Papier auf 143,4 × 91,46 mm zuschneiden. Das entspricht der Außenfläche des [offiziellen 5-Zoll-Moduls](https://pip-assets.raspberrypi.com/categories/1083-raspberry-pi-touch-display-2/documents/RP-009106-MM-8-touch-display-2-product-brief.pdf). Neben die Tür halten und aus typischem Abstand prüfen. Die aktive Bildfläche ist kleiner. Für Ablesen im Vorbeigehen aus mehr als einem Meter würde ich vor dem Kauf auch 7 Zoll erwägen.
2. **Schlanke Variante** – Display quer an der festen Wand neben der Tür, Pi direkt dahinter, Netzteil an einer vorhandenen Steckdose. Das einzige externe Kabel läuft nach unten in einem aufgeklebten Kabelkanal. Weder Türblatt noch Falz als Montageort nutzen.
3. Display und Pi zunächst auf dem Tisch montieren. Anschließend die tatsächliche Tiefe inklusive Stecker, Kabelbogen und Abstand zur Wand messen. Die USB- und Netzwerkbuchsen des Pi bestimmen die Bautiefe mit. Bei einem Rahmen für den 3D-Druck ausdrücklich **SC1975, 5 Zoll, Touch Display 2 und Pi 3 B/B+** angeben. Ein Gehäuse für den Pi 5 oder das alte 7-Zoll-Display kann abweichende Ausschnitte haben.
4. Eine abnehmbare, belüftete Rückwand oder Halterung mit passenden Abstandshaltern verwenden. Platinen nicht an Metall oder Holz pressen, nichts auf die Platine kleben. Kabel vom Anschluss entlasten, die SD-Karte erreichbar lassen. Den Rahmen für die Wand und das Gewicht geeignet befestigen. Bei unklarer Leitungsführung nicht bohren. Keine Arbeiten an Netzspannung erforderlich.

## 2. Anzeige auf den vorhandenen Docker-Host bringen

Bei einem vorhandenen Checkout im bisherigen Verzeichnis mit `git pull --ff-only` aktualisieren und die Compose-Befehle unten ausführen. Für eine Neuinstallation das Repository klonen und die private .env mit den Betreiberangaben sicher übernehmen. Keine zweite öffentliche Instanz starten.

```sh
git clone https://github.com/watschi/fasanerie-schranken-monitor.git fasanerie-kiosk
cd fasanerie-kiosk
# Hier die eigene .env einfügen, inklusive NPM_NETWORK
chmod 600 .env
docker compose -f compose.yaml -f compose.npm.yaml config --quiet
docker compose -f compose.yaml -f compose.npm.yaml up -d --build
docker compose -f compose.yaml -f compose.npm.yaml ps
curl -fsSI http://127.0.0.1:3000/kiosk
```

Der Befehl geht von Nginx Proxy Manager im gemeinsamen Docker-Netz aus. Details in README.md. Vorherigen Compose-Projektnamen beibehalten, wenn der Dienst bereits läuft. Im Proxy bleiben Hostname und Port gleich. Den Pfad /kiosk samt /kiosk.css, /kiosk.mjs, /model.mjs und /data über denselben Ursprung bereitstellen. Auf dem Pi die vom Pi erreichbare Domain verwenden. 127.0.0.1 dort wäre der Pi selbst.

## 3. Display mit dem Pi verbinden

Die [bebilderte Herstelleranleitung](https://www.raspberrypi.com/documentation/accessories/touch-display-2.html) zeigt Kabelorientierung, Stromanschluss und Montage. Vor dem Anstecken den Pi herunterfahren und Netzteil abziehen.

1. Beim Pi 3 das beiliegende **15-auf-15-polige** Flachbandkabel am DISPLAY/DSI-Anschluss und Display anschließen. Auf Kontaktseite und Verriegelung achten. Der ähnlich aussehende Kameraanschluss ist falsch.
2. Das beiliegende Stromkabel nach der Herstellerabbildung zwischen J1 am Display und GPIO am Pi anschließen. Ausrichtung vor dem Einschalten überprüfen. Der Bildschirm wird vom Pi versorgt.
3. Den Pi mit den beiliegenden M2,5-Schrauben an den vorgesehenen Abstandshaltern befestigen. Nichts unter Spannung biegen oder einklemmen.
4. Falls nötig mit [Raspberry Pi Imager](https://www.raspberrypi.com/software/) eine aktuelle Version von Raspberry Pi OS **mit Desktop** einrichten. Vor dem Schreiben die Karte sichern, der Vorgang löscht sie. Modell Pi 3 wählen, WLAN, eigenen Benutzer und Zeitzone Europe/Berlin konfigurieren. Pi 3 B bei Bedarf mit 2,4-GHz-WLAN verbinden. Karte einlegen, dann Netzteil anschließen.
5. Am Desktop unter Einstellungen → Control Centre → Screens das DSI-Display rechts anklicken. Orientation auf Left oder Right setzen, sodass 1280 × 720 im Querformat zu sehen sind. Bildschirm-Skalierung und Browser-Zoom zunächst auf 100 % lassen. Desktop-Autologin für einen eigenen Kiosk-Benutzer aktivieren. Keine privaten Browserkonten anmelden.
6. In der [Bildschirmkonfiguration](https://www.raspberrypi.com/documentation/computers/configuration.html) Screen Blanking deaktivieren, falls das Display nach Inaktivität schwarz wird. Die Ruheansicht dunkelt den Inhalt ab. Die Hintergrundbeleuchtung bleibt dabei an. Für ein physisch abgeschaltetes Display ist eine separate Zeitsteuerung nötig.

## 4. Uhrzeiten und Fußweg

Die folgenden Beispieladressen durch die eigene Domain ersetzen. Zeiten gelten täglich in München einschließlich Sommerzeit. Der Beginn ist eingeschlossen, das Ende ausgeschlossen.

- Standard mit 5 Minuten Fußweg und Abrufen täglich 06:30–09:00 und 16:30–19:00 Uhr
  `https://monitor.example.org/kiosk?weg=5`
- Beispiel mit 7 Minuten Fußweg und kürzeren Zeitfenstern
  `https://monitor.example.org/kiosk?weg=7&zeiten=07:00-08:15,17:00-18:00`

Gültig sind 0 bis 60 ganze Minuten und Zeitfenster im Format HH:MM-HH:MM, auch über Mitternacht. Bei ungültigen Zeiten bleibt die Anzeige pausiert. Je kürzer die Fenster, desto weniger Abrufe. Innerhalb der Fenster wird der gemeinsame Serverstand alle zwei Minuten geprüft. Bei fünf Stunden sind das ungefähr 150 Aktualisierungszyklen pro Tag, jeder kann mehrere Transitous-Anfragen verursachen. Vor automatisiertem Regelbetrieb die [Nutzungsbedingungen](https://transitous.org/api/) berücksichtigen und mit Transitous abstimmen. Außerhalb der Fenster erfolgen keine automatischen Fahrplanabrufe. Andere Besucher können weiterhin den Server verwenden.

### Schrankenzeiten anpassen

`https://monitor.example.org/kiosk?weg=5&vor=150&nach=60&zeiten=06:30-09:00,16:30-19:00`

Damit beginnt das geschätzte Zeitfenster 150 Sekunden vor der Ankunft und endet 60 Sekunden nach der Abfahrt. Für den dauerhaften Betrieb diese Adresse in der Autostart-Zeile verwenden. Ohne Angaben gelten 180 und 45 Sekunden. Beide Werte sind unabhängig in ganzen Sekunden von 0 bis 300 einstellbar. Sind beide null, gelten die Standardwerte.

### Auf Wunsch sofort nachsehen

Während der Ruhezeit zeigt **Jetzt Daten abrufen** die Prognose und Abfahrten für zwei Minuten an. Danach kehrt der Monitor ohne weiteren Abruf zur Ruheansicht zurück, sofern inzwischen kein reguläres Zeitfenster begonnen hat. **Aktualisieren** funktioniert während der Anzeige jederzeit. Alle Nutzer teilen den Bahnhofsdaten-Cache von 30 Sekunden. Der Datenstand oben zeigt deshalb auch Sekunden an. Bei einem Fehler in der Ruhezeit erneut tippen. Prüfe nach dem Drehen des Displays, ob die Berührung am Knopf ankommt.

## 5. Vollbild und Autostart

Am Pi zuerst die eigene Kiosk-URL in Chromium aufrufen. Netz, Zertifikat, Uhrzeit und Lesbarkeit prüfen. Die mitgelieferte Datei kiosk-start.sh vom Rechner auf den Pi ins Home-Verzeichnis kopieren, etwa über einen USB-Stick oder per scp. Danach als angemeldeter Desktop-Benutzer auf dem Pi ausführen.

```sh
chmod 700 "$HOME/kiosk-start.sh"
mkdir -p "$HOME/.config/labwc"
nano "$HOME/.config/labwc/autostart"
```

Am Ende der Datei genau einmal folgende Zeile ergänzen. Die Adresse anpassen, Anführungszeichen und das letzte & stehen lassen. Vorhandene Zeilen behalten.

```sh
"$HOME/kiosk-start.sh" 'https://monitor.example.org/kiosk?weg=5&zeiten=06:30-09:00,16:30-19:00' &
```

Speichern und neu starten. Dies gilt für den aktuellen labwc-Desktop wie in der [offiziellen Kiosk-Anleitung](https://www.raspberrypi.com/tutorials/how-to-use-a-raspberry-pi-in-kiosk-mode/). Bei älteren Installationen zuerst den verwendeten Desktop prüfen. Das Skript wartet auf die statische Kiosk-Seite und startet Chromium nach Beendigung erneut. Zur Wartung den Autostart-Eintrag auskommentieren und neu starten. Die Seite läuft im eigenen Browserprofil.

## 6. Vor der Wandmontage testen

- Start ohne Tastatur und ohne Maus. Bei einem Test außerhalb der Betriebszeit vorübergehend ein aktuelles Zeitfenster wählen. Die Uhr oben rechts muss stimmen.
- WLAN kurz trennen. Bei abgelaufenen Daten muss die Prognose auf unbekannt wechseln. Nach Wiederverbindung warten, bei Fehlern wird nach einer Minute erneut versucht.
- Prüfen, ob die rechte Seite den zur Ankunft passenden Schließzeitraum oder die nächste geschätzte Schließung zeigt. „Plan“ bezeichnet reine Fahrplanwerte, +2′ zwei Minuten Verspätung.
- Die Anzeige ist eine Wegeprognose. Güterzüge können fehlen. Niemals als Freigabe zum Überqueren verwenden.

Getestet in Desktop-Chrome mit fünf Querformat-Auflösungen, simulierten Zeiten und Netzfehlern sowie echten Fahrplandaten. Physischer Pi, Montage, Autostart auf Raspberry Pi OS und Docker-Betrieb wurden nicht am Zielgerät geprüft.
