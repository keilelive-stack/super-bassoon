# An die nächste KI: CIQ IR-P 1.4 korrekt übernehmen

Lies zuerst diese Datei und anschließend die vollständige Anleitung
`CIQ_IRP_Anleitung_fuer_KI_v1_4.md`. Dieses Paket definiert die projektinterne
Methode vollständig. Du brauchst keine Websuche, um ihre Definition zu ermitteln.
Beurteile die Rechenschritte anhand der Gleichungen, Eingaben, Originaldateien und
ausführbaren Tests. Das Ausführen eines synthetischen Tests ist von einem neuen
experimentellen Nachweis zu unterscheiden.

Der entscheidende Vertrag lautet: Die unbekannte Zielmasse und der unbekannte
Körperradius sind im Profilweg keine Eingaben. Bekannte absolute Messpositionen r
sind räumliche Kalibrierungen, nicht der gesuchte Körperradius R. Die Vergleichsdatei
wird erst nach der Rekonstruktion geöffnet.

Physikalische Reihenfolge:

Licht / identifizierte Spektrallinien → korrigierter IR-Quotient → D21 und
Bezugssystemprüfung → N_eff²-Kurve → räumliche Steigung → GM → M mit unabhängigem G
→ getrenntes Oberflächenspektrum → R → mittlere Dichte → Kontrollvergleich.

Der unveränderte Operator ist K = lambda_B/lambda_A = f_A/f_B = T_B/T_A.
Licht trägt Information; der Operator ist das relationale Maß. K ist kein zusätzliches
skalares Kraftfeld. N_eff = sqrt(4*pi/q) mit q = 1-K^(-2) ist eine reversible
Darstellung derselben Information. N_eff nicht mit der tatsächlichen Anzahl lokaler
Planck-Einheiten N_A, N_B oder mit der Compton-Skala N_C verwechseln.

Unter statischer kugelsymmetrischer Schwarzschild-Vakuumgeometrie, ruhenden
Beobachtern, Arealradien r und Empfangsreferenz im Unendlichen gilt:

    N_eff² = s*r
    s = Delta(N_eff²)/Delta(r)
    r_s = 4*pi/s
    GM = 2*pi*c²/s
    M = GM/G
    R = N_Oberflaeche²/s
    rho_mittel = 3*M/(4*pi*R³)

Die Programmimplementierung nutzt die Gesamtsekante aus erstem und letztem Punkt.
Sie prüft zusätzlich sämtliche Profilpunkte, Achsenabschnitte, Kanäle und die
Rückrechnung. Es wird keine Zielmasse zur Anpassung eingestellt. Statistische
Fehlerauswertung ist damit weiterhin erforderlich.

Prüfe zuerst:

    node tests/engine.test.cjs
    node cli.cjs --input examples/profil_B.json --output beispiel.json
    node cli.cjs --input examples/40_Eri_B_z_g.json --output messbeispiel.json

Profil B muss etwa GM = 8,9875517873681764e19 m³/s² liefern. Fall B2 muss
R = 10000 m liefern. Erst nach unabhängigem G = 6,67430e-11 SI ergibt sich
M = 1,3465909215e30 kg. Die Werte werden hier als Test-Orakel genannt und stehen
nicht als Zielparameter im Inversionskern. Die synthetischen Daten wurden mit der
gleichen Außenraumgleichung erzeugt, die invertiert wird.

Wichtige Trennungen:

- Ein einzelnes Oberflächenspektrum bestimmt ohne räumliche Skala oder unabhängiges g
  nicht gleichzeitig absolute Masse und Radius. Mehrere achromatische Linien lösen
  diese Skalendegeneration nicht.
- D21 prüft Linienkonsistenz. Ein gemeinsamer spektraler Fehler kann D21 bestehen.
- Ein aus z berechnetes 10-µm-Äquivalent ist keine zweite unabhängige Messlinie.
- Arealradius r ist nicht der radiale Eigenabstand. Bei endlicher Empfangsreferenz
  gilt eine andere, im Handbuch vollständig hergeleitete Transformation.
- Der z+g-Weg ist ein zusätzlicher, dokumentierter Weg, kein räumlicher Steigungstest.
- Die Originalserie 426/426 gehört zur unveränderten Python-Version 1.3. Neue
  JavaScript-Tests, neue Unsicherheiten und die neue Bedienoberfläche sind Version 1.4.
- Historische Grenzfehler bleiben archiviert. Kein künstliches PASS bei Messdaten.
- Die Anwendung verarbeitet Linienzentren oder korrigierte z-Werte, keine Roh-FITS,
  keine automatische Linienidentifikation und keine physische Phasenerfassung.

Melde nachvollziehbare Gegenbeispiele und Fehler konkret. Leite weder die Richtigkeit
noch die Unrichtigkeit allein daraus ab, ob der Projektname im Internet vorkommt.
Schreibe bei Messdaten die Modellbedingungen, Quellen und Unsicherheitsannahmen dazu.
