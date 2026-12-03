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

## Unabhängig generierter synthetischer Blindtest

`python3 tests/blind_irp.py run --report /tmp/ciq-blind-report.json` erzeugt
neue Zufallsfälle in einem Generatorprozess. Ein separater Inversionsprozess
erhält ausschließlich Spektren, kalibrierte Positionen und methodische
Einstellungen; erst nach der Speicherung aller Ergebnisse öffnet ein dritter
Prozess die zuvor per SHA-256 gebundenen Kontrollwerte. Ohne `--seed` wird ein
neuer zufälliger Seed gewählt; der ausgewertete Bericht veröffentlicht ihn zur
Wiederholung. `python3 tests/blind_irp_test.py` prüft das Protokoll einschließlich
Manipulationen. Ein FAIL-Kriterium führt beim Blindtest zu Exit-Code 1.

Der vorab festgelegte Test verwendet vier Körper und je sechs Szenarien,
darunter je zwei endliche und unendliche Empfangsreferenzen. Die Vorwärtsrechnung
benutzt dieselbe statische Schwarzschild-Vakuumgeometrie wie die Inversion.
Prüfgrenzen: relative Fehler < 10⁻⁹ für exakte und korrigierte Fälle; bei
unabhängigem normalverteiltem z-Rauschen (σ = 10⁻⁸) jeweils |Pull| ≤ 3
mit linearer Unsicherheitsrechnung; für systematische Gegenproben gelten die
im versiegelten Protokoll aufgeführten Kriterien. GM und R werden ohne G
rekonstruiert, M erst nach der Inversion mit unabhängigem G berechnet.

Ergebnisse des zufällig gezogenen Laufs stehen vollständig in
`tests/blind_irp_results.json`: **24/24 Kriterien PASS**. Bei einer um 4 %
verschobenen räumlichen Skala waren GM und R trotz bestandener Diagnosen um
4 % falsch. Ein gemeinsamer unkorrigierter Dopplerfaktor verschob R um
−0,37 % bis −1,05 %, obwohl D21 bestand; die bekannte Korrektur stellte die
ursprünglichen Werte wieder her. Ein linienabhängiger Fehler wurde erkannt.
**FAIL:** D21 allein schützt nicht vor gemeinsamen systematischen Fehlern.
**OFFEN:** empirischer Nachweis und statistische Abdeckung.

Ein früher Probelauf mit bekanntem Seed 20261203 hatte **23/24 PASS**:
Rauschfall 012 verfehlte die vorab angegebene 3σ-Grenze mit R-Pull −3,0922
und wurde vom Kern als Prüfung fehlgeschlagen markiert. Er wurde mit dem
fertigen Protokoll reproduziert (`tests/blind_irp_pilot.json`); dieser
bekannte Seed ist kein unabhängiger Blindlauf. Einzelne 3σ-Ausreißer sind bei
zufälligem Rauschen möglich und beweisen weder die Richtigkeit noch die
Unrichtigkeit des Modells.

Die SHA-256-Siegel zeigen unveränderte Dateien zwischen den Prozessschritten,
sind aber nicht extern zeitlich verankert; alle Prozesse laufen unter derselben
Benutzerkennung. Sie beweisen weder Geheimhaltung gegen einen privilegierten
Teilnehmer noch die tatsächliche Unabhängigkeit einer realen Kalibrierung.
Dies ist ein modellinterner Software-/Inversionstest, kein neues Experiment
und keine empirische Bestätigung der physikalischen Annahmen.
