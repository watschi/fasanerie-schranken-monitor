# Prüfung am 13. Dezember 2026

## Live-Befunde

- In der Codex-Sandbox meldete curl Fehler 6 bei der DNS-Auflösung. Außerhalb lieferte die Suche mit Origin http://localhost:3000 HTTP 200, Access-Control-Allow-Origin * und MOTIS v2.11.4. Damit ist die frühere Chat-Vorschau nicht abschließend diagnostiziert. Die Vorschau selbst wurde nicht reproduziert.
- [OpenAPI v2.11.4](https://raw.githubusercontent.com/motis-project/motis/refs/tags/v2.11.4/openapi.yaml) und echte Antworten geprüft. /v1/geocode liefert ein Array mit id. Ortsname allein ist mehrdeutig. Die Auswahl prüft Position und Verkehrsmittel. /v6/stoptimes enthält place.departure, scheduledDeparture, arrival, Echtzeitgründe inklusive PREDICTED und PROPAGATED, realTime, cancelled und tripCancelled. RE22 57915 war tatsächlich als ausgefallen markiert. Am Halt entfallende Zugteile werden ausgeschlossen. Ein entfallener Zwischenhalt allein bedeutet keinen vollständigen Zugausfall.
- Zwei Seiten mit n=2 und nextPageCursor ergaben 08:40 und 08:41 UTC mit jeweils zwei Zugteilen. Im Betrieb deckt window statt einer festen Zeilenzahl das gesamte Zeitintervall ab. Fasanerie von −7 bis +130 Minuten, Freising von −47 bis +175 Minuten einschließlich Ankünften. Puffer für Cache, Schließvorlauf und Fahrzeit. Die Zeitleiste zeigt exakt 120 verstrichene Minuten. Das garantiert keine vollständige Zugerfassung.
- 24 S1-Zeilen im ersten Mitschnitt ergaben 14 Zeitgruppen. Gruppierung nach Richtung und Sollabfahrt, bei abweichenden Zeiten vom frühesten Eintreffen bis zur letzten Abfahrt. Einzelne Meldungen enthielten nur das Ziel Flughafen. Weitere Ziele werden nicht geraten.
- /v6/map/trips lieferte unpassende ICE und Flugzeuge und ließ relevante Züge aus. Daher Prüfung über Freising und /v6/trip mit detaillierter Geometrie. Im abschließenden Lauf um 09:44 MEZ wurden 12 Zugläufe geprüft und neun Durchfahrten im erweiterten Zeitfenster erkannt, darunter RE2, RE3, EC 362 Richtung München und RE25 357 Richtung Prag. Der [alex-Fahrplan](https://www.laenderbahn.com/media/laenderbahn/downloads/reiseinformationen/regelfahrplan/alex/ALX_RE25-RE23_Muenchen-Hof-Praha-Muenchen_web_122026.pdf) führt die Prager Verbindung als RE25.
- Die decodierten Linien beider Prager Fahrten passieren die Referenzpunkte Moosach, Fasanerie und Feldmoching in passender Reihenfolge. Projektion des Stationsumfelds bei 48.1969, 11.5245 auf den Linienzug. Zwischen Abfahrt München Hbf und Ankunft Freising etwa 29,7 Prozent der Strecke, umgekehrt 70,3 Prozent. Haltezeiten an den Enden gehen nicht in die Fahrzeit ein. Konstante Geschwindigkeit ist eine Näherung. Die Geometrie ist kein Nachweis des tatsächlich befahrenen Gleises. Abweichungen durch Beschleunigung, Streckentempo oder Umleitungen sind nicht kalibriert.
- Keine belastbare offene lokale Güterzugquelle gefunden. [TIS-Zugriffsregelung](https://www.bundesnetzagentur.de/DE/Beschlusskammern/1_GZ/BK10-GZ/2026/2026_0001bis0099/BK10-26-0034/Anlagen/BK10-26-0034_Z_Anlage1_DL.pdf?__blob=publicationFile&v=2#page=179) beschreibt beschränkten Zugang. [Lokaler Bericht](https://www.lok-report.de/news/deutschland/mit-der-kamera-notiert/57584-korrektur-zum-bericht-bahnuebergang-muenchen-fasanerie.html) unterscheidet haltende und durchfahrende Züge. Keine verifizierten festen Schaltzeiten gefunden. 180 Sekunden davor und 45 danach bleiben Beobachtungswerte. Angezeigte Endzeiten sind auf volle Minuten aufgerundet.

## Testergebnis

8 von 8 Node-Tests bestanden, einschließlich echter lokaler Mitschnitte, synthetischer Umleitung, Gegenrichtung, Haltezeit, Ausfällen, Datenlücken, HTTP 429, Zeitwechseln und Rand der Zeitleiste. Zwei gleichzeitige lokale Abrufe lieferten identische Cache-Zeitstempel. /.env und /api.mjs ergaben 404.

Chrome im Headless-Modus mit Zeitzone New York zeigte Münchner Zeiten und vier echte Abfahrten. Breiten 320, 375, 390, 430 und 1100 px ohne horizontales Überlaufen. Screenshot bei 375 px geprüft. Demo, Rückkehr zum Live-Betrieb, ungültiger Fußweg, HTTP 503, Ablauf nach 181 Sekunden, manuelle Eingabe und Löschen sowie automatische Aktualisierung mit simulierter Uhr bestanden.

Keine physischen Mobilgeräte, kein Safari, kein mehrtägiger Lasttest, kein Abgleich mit realen Schrankenschaltungen. Bei der Herbstumstellung können gleiche lokale Uhrzeiten zweimal erscheinen. Manuelle Eingaben wählen das nächste Vorkommen. Fahrten ohne Halt in Freising oder Fasanerie, fehlende Geometrien und kurzfristige Änderungen können fehlen. Bei langen Störungen oder großen Verspätungen kann der Abfragepuffer zu kurz sein. Keine Betriebs- oder Sicherheitsgarantie.

## Nachtrag zur grünen Prognose

10 von 10 Node-Tests bestanden. Chrome zeigte bei Testdaten eine grüne Karte, bei geringem Abstand eine gelbe Karte und bei einer simulierten Umleitung einen unbekannten Status. Die Live-Abfrage prüfte zwölf Zugläufe. Eine aktuelle echte Störungsmeldung wurde dabei nicht verifiziert.

Grün setzt aktuelle Abfragen ohne Warnungen, mindestens einen geprüften Zuglauf und je Richtung eine S1 innerhalb von 35 Minuten nach der gewählten Ankunft voraus. Das ist eine Plausibilitätsprüfung und schließt Fahrplandaten ohne Echtzeit ein. Ohne Abgleich vor Ort ist keine Trefferquote bekannt. Eine Minute Abstand zu geschätzten Schließfenstern bei Halten und zwei Minuten bei interpolierten Durchfahrten sind bewusst gewählte Unsicherheitsbereiche, keine gemessenen Grenzwerte. Rot hat bei überlappenden Schätzungen Vorrang. Die Zeitachse markiert nur geschätzte Schließfenster.

- Die [MOTIS-Spezifikation](https://raw.githubusercontent.com/motis-project/motis/refs/tags/v2.11.4/openapi.yaml) beschreibt Meldungen an Halten und Zugläufen. Relevante Meldungen für Fasanerie und durchfahrende Fahrten unterdrücken Grün im angegebenen Wirkzeitraum. Die Verfügbarkeit hängt vom jeweiligen Feed ab. Zusätzlich ist die [offizielle Störungskarte](https://verkehrslage.db.info/de/region/DB_SBahn_Muenchen) verlinkt.
- Die Abfrage der Nachbarbahnhöfe über 160 Minuten ergab für die ausgewählten Regional- und Fernverkehrsmodi keine Halte. Daher keine zusätzlichen regelmäßigen Abfragen. [MVV-Downloads](https://www.mvv-muenchen.de/service-hilfe/mvv-content-fuer-entwickler) liefern Sollfahrpläne. Daraus lässt sich keine unabhängige Bestätigung der Schrankenstellung gewinnen.
- [Schrankenprognose](https://www.schrankenprognose.de/) beschreibt freiwillige Beobachtungen als Ergänzung. Eine eigene Messreihe mit Zeitstempeln für tatsächliche Schließungen und Öffnungen könnte die Vor- und Nachlaufzeiten je Zugart kalibrieren. Fremde Meldungen werden nicht übernommen. Ein öffentlicher Sensorfeed für Fasanerie wurde nicht gefunden.

## Interaktive Zeitachse

12 von 12 Node-Tests bestanden. Die Achse beginnt jetzt und markiert feste Fünf-Minuten-Zeitpunkte mit Viertelstundenbeschriftung. Die Browserprüfung erfasst Maus, Touch, Tastatur, fortbestehende Auswahl nach Aktualisierung und überlappungsfreie Beschriftungen. Zeitfenster zeigen die modellierte Dauer, bei grauen Abschnitten innerhalb des sichtbaren Ausschnitts.

## Docker und Betrieb

Lokal 15 Node-Tests bestanden, davon zwei mit unveröffentlichten API-Mitschnitten. Bei einem frischen Checkout werden diese beiden Tests übersprungen. Chrome prüfte die Pause nach Inaktivität, Wiederaufnahme und beide Informationsseiten. Der lokale HTTP-Test prüfte auch den Gesundheitscheck und die Navigation von fremden Websites. Ein gesonderter GitHub-Workflow testet den Container mit einer Testadresse ohne externe Fahrplanabfragen. Der konkrete Proxy, seine Logrotation und die Domain des Betreibers werden dabei nicht geprüft.

## Manuelles Aktualisieren

16 lokale Node-Tests bestanden. 50 simulierte gleichzeitige Klicks lösten einen gemeinsamen Abruf aus. Chrome prüfte die Unterscheidung zwischen Button und Automatik. Im Live-Test nach rund 30 Sekunden blieb der normale Abruf im Cache. Zwei parallele manuelle Anfragen erhielten denselben neuen Stand mit zwölf geprüften Zugläufen ohne Warnung.

## Konfigurierbare Schrankenzeiten, Kiosk und Softwarelizenzen

21 lokale Tests bestanden. Bei einem frischen Checkout ohne private Mitschnitte werden zwei davon übersprungen. Zusätzliche Chrome-Prüfungen decken geänderte Zeitfenster aus der Serverkonfiguration, ignorierte URL-Parameter, die Kiosk-Ansicht mit Touch-Abruf und beide Einstiege in die Lizenzseite ab. Der Rückblick von sieben Minuten am Halt berücksichtigt fünf Minuten Nachlauf plus zwei Minuten Unsicherheit. Die Standardwerte bleiben unverändert. Die Zeitwerte sind Schätzparameter ohne Validierung am realen Bahnübergang.
