# CIQ Spektrallabor · IR-P 1.4.1

Öffne **CIQ_IRP_Offline.html** in einem Browser oder lade die bereitgestellte Online-Anwendung.
Das vollständige Archiv im Repository heißt **CIQ_IRP_Simulator_v1_4_1.zip**;
nach dem Entpacken liegt dessen Inhalt bereits lokal vor.

Die vollständige Erklärung steht in docs/CIQ_IRP_Anleitung_fuer_KI_v1_4.pdf und .md.
Für eine andere KI zuerst docs/AN_ANDERE_KI.md verwenden.

Automatische Dateiauswertung ohne Zusatzbibliotheken:

    node cli.cjs --input examples/profil_B.json --output ergebnis.json
    node tests/engine.test.cjs

Kein Ziel-M und kein Ziel-R im Profilweg. Kalibrierte Messpositionen r und getrenntes Oberflächenspektrum sind Eingaben.
Masse mit unabhängigem G; Radius aus Steigung und Oberflächenlage. Vergleichswerte erst danach.

Roh-FITS und automatische Linienidentifikation sind nicht Bestandteil: identifizierte Linienzentren oder korrigierte z-Werte eingeben.
Reale Daten und historische synthetische Tests bleiben getrennt. Quelle, Einheiten, Modell und Unsicherheiten gehören zum Messprotokoll.

originale/ enthält unveränderte Ausgangsdateien; audit_2026-12-03/ enthält den vorherigen Reproduktionsbefund.
Die Software benötigt keine externen Spektraldatenbanken.

Ohne G bleiben GM und R verfügbar; M und mittlere Dichte sind **NICHT BESTIMMBAR**.
JSON exportiert fehlende Größen als `null`, CSV als leere Zahlenfelder mit
`M_status` und `rho_status`. Ein Vergleich fehlender Größen liefert keine
Abweichung oder Pull. Vergleichsdateien unterstützen `M_kg`, `R_m` und
`rho_kg_m3` sowie die zugehörigen `sigma_`-Felder; Unsicherheiten sind
nichtnegative endliche Standardunsicherheiten. Ohne Vergleichsunsicherheit bleibt
der Pull offen, statt eine Unsicherheit von null anzunehmen. Fehlende Vergleichswerte werden
übersprungen, ungültige oder nicht endliche Werte zurückgewiesen.

Das Änderungsprotokoll und die ausgeführten Regressionen stehen in CHANGELOG.md.
Für die Oberflächen- und Exporttests zuerst im Paketverzeichnis
`python3 -m http.server 8000 --bind 127.0.0.1` ausführen und dann im Desktop-Browser
`http://127.0.0.1:8000/tests/browser_regression.html` öffnen. Das vollständige
Paket kann mit `python3 build_delivery.py` erstellt werden.
