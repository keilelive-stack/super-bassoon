# CIQ Spektrallabor · IR-P 1.4

Öffne **CIQ_IRP_Offline.html** in einem Browser oder lade die bereitgestellte Online-Anwendung.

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
