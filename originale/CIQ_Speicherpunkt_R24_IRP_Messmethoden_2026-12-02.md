---
kennung: CIQ_R24_IRP_Masse_Radius_Dichte_Realmessungs_Audit_2026-12-02
status: ergänzender priorisierter Arbeitsstand
version: IR-P v1.3 / Methodenprüfung 01
datum: 2026-12-02
---

# CIQ-Speicherpunkt R24-IRP
## Masse, Radius und Dichte aus Spektren – geometrische Kurveninversion und Realmessungs-Audit

**Leitsatz: Die Masse ist das Ergebnis der Kurveninversion und nicht deren Voraussetzung.**

Dieser Speicherpunkt ist ein ergänzender Arbeitsstand und keine Ersetzung früherer CIQ-Revisionen. Die Kennung R24-IRP bezeichnet den neuen Messmethodenknoten und ist vom früheren R21–24-Helizitäts-/Kink-Knoten zu unterscheiden. Anschluss an R1–R23, Simulator v25, IR-Operator 17/19, RH-40, D21, K7.12, O2/O2-N, Ising v7.7/v7.8, historische Prüfregister und bestehende Drive-Quellenverbindungen. Diese Verknüpfungen sind methodische Zuordnungen; eine Integration in deren Software oder Drive ist nicht durchgeführt worden.

## 1. Verbindliche Methodik

- CIQ ist ein Analyse-, Vergleichs- und Rekonstruktionsrahmen. Kein neues Kraftfeld aus dem IR-Operator konstruieren. Licht ist der physikalische Informationsträger; der Operator ist das relationale Maß. Observable und Ursache unterscheiden.
- Originaloperator unverändert: K_IR = λ_B/λ_A = f_A/f_B = T_B/T_A = 1+z. Lokales Vakuum-c = 299792458 m/s; λ_ref = 10 µm, f_ref = 29.9792458 THz. Der Nullmeridian ist ein normierter Vergleichsmaßstab, keine Behauptung, dass alle Spektren bei 10 µm gemessen wurden.
- Reihenfolge: Rohphase/Signalidentität und räumliche Kalibrierung → lokale Wellenlängen/Frequenzen → IR-Operator → Bezugssystemkorrekturen und D21 → geometrische Transformation → Steigung → GM → M (unabhängiges G) → getrenntes Oberflächenspektrum → R → mittlere Dichte → Rückwärtskontrolle.
- No-Fit im Sinn der direkten Inversion ohne frei nachgestellte Masse. Synthetische Rückrechnungen sind interne Konsistenzprüfungen, keine unabhängigen Vorhersagen. Statistische Auswertung von Messfehlern bleibt erforderlich.

## 2. Kernformeln und Geometrie

Für ruhende Beobachter im statischen, kugelsymmetrischen Schwarzschild-Vakuum-Außenraum mit Empfangsreferenz im Unendlichen und absolut kalibriertem Arealradius r:

- α = 1/(1+z); q = 1−α² = z(2+z)/(1+z)²; N_eff² = 4π/q.
- N_eff²(r) = 4πr/r_s = s r; s = ΔN_eff²/Δr = 4π/r_s (Einheit m⁻¹).
- r_s = 4π/s; GM = 2πc²/s; M = GM/G.
- Radius aus getrenntem Oberflächenspektrum: R = N_Oberfläche²/s = r_s/q_Oberfläche.
- Mittlere Dichte: ρ̄ = 3M/(4πR³), Arealvolumen-Konvention; keine lokale innere Dichtebestimmung.
- Rückrechnung: z_rec(r) = (1−r_s/r)^(-1/2)−1; mit Originalpunkten, Nachbarsekanten und Achsenabschnitt b=0 (innerhalb Unsicherheit) vergleichen.

Gleiche Masse und unterschiedliche Körperradien: Auf absoluter r-Achse bleibt das gemeinsame Vakuum-Außenprofil identisch; die Oberfläche verschiebt den Startpunkt und den beobachtbaren Kurvenbereich. Bei einer oberflächenbezogenen x-Achse ändern sich dargestellte Form und Ausdehnung. Dichte folgt erst aus M und R. Gleiche Kompaktheit bei gleichzeitig verdoppelter Masse und Radius erzeugt dasselbe ideale Oberflächenspektrum; ρ̄ sinkt auf 1/4. Mehrere achromatische Linien allein lösen diese Degenerierung nicht. Die dimensionlose Pendelgröße ist eine mathematische Darstellung, kein nachgewiesenes physisches Planck-Gitter. r ist nicht der radiale Eigenabstand. G und M lassen sich aus GM allein nicht getrennt bestimmen.

## 3. Softwarestand und Prüfregister (dokumentierter Lauf)

| Serie | Ergebnis |
|---|---:|
| Originalkern | 68/68 |
| Normkurven | 49/49 |
| Punktinversion | 28/28 |
| Steigungsinversion | 46/46 |
| Spektral-, Radius- und Dichtemodul | 235/235 |
| Gesamt v1.3 | 426/426 |

v1.3 enthält laut Bericht alle 73 v1.2-Dateien bytegleich; 96 Manifestprüfsummen bestanden. Originalserien: 160 signifikante Stellen; separates Referenzbeispiel 100 Stellen und Realmessungsrechnung 80 Stellen. Dokumentierter maximaler relativer Radiusfehler der v1.3-Serie: 1,1×10⁻¹⁵⁹ (numerische Präzision, keine Messgenauigkeit). Referenzprofil r_s = 2000 m, GM = 8,9875517873681764×10¹⁹ m³/s²; M ≈ 1,3465909215×10³⁰ kg bei G = 6,67430×10⁻¹¹ SI. Fünf bekannte Radien 10–100 km; separate Oberflächenspektren in v1.3.

## 4. Realmessungs-Audit: veröffentlichte Messwerte

Die folgenden Werte stammen aus dem sieben Seiten umfassenden Prüfbericht, S. 3–5. Es sind verarbeitete Publikationsdaten bzw. publizierte Messwerte, keine neue Roh-FITS-Auswertung. Punktinversion, nicht astronomischer Mehrpunkt-Steigungstest. Vereinfachte Fehlerfortpflanzung ohne Kovarianz.

| Objekt | Rotverschiebung als v=cz | Radius-Eingabe | IR-P-Masse in nominalen Sonnenmassen | Referenzmasse | Radius aus Referenz-GM |
|---|---|---|---|---|---|
| Sonne | 638 ± 6 m/s | 695700 km nominal | 1,0073 ± 0,0095 | 1 nominal | 690656 ± 6465 km |
| Sirius B | 80,65 ± 0,77 km/s | 5586 ± 77 km | 1,0174 ± 0,0170 | 1,018 ± 0,011 | 5590 ± 81 km |
| 40 Eridani B | 25,8 ± 1,4 km/s | 9100 ± 139 km | 0,5303 ± 0,0299 | 0,573 ± 0,018 | 9833 ± 616 km |

PASS_BEGRENZT: alle drei Vergleiche innerhalb 2σ unter vereinfachten Fehlerannahmen. Bei Sirius B ist die publizierte Gesamtunsicherheit ±0,025 Sonnenmassen vorzuziehen. Die Sonnenrechnung berücksichtigt die endliche Empfangsreferenz bei 1 AU näherungsweise. Mittlere Dichten: Sonne ≈1,42×10³, Sirius B ≈2,77×10⁹, 40 Eri B ≈3,34×10⁸ kg/m³; jeweils abgeleitet, keine unabhängigen direkten Dichtemessungen.

### 4.1 Zusätzlicher Pfad: zwei spektrale Observablen z und g

Die Linienverschiebung liefert q, die Linienform liefert über ein Atmosphärenmodell die Oberflächenbeschleunigung g. Für das Schwarzschild-Außenfeld:

- g = GM/(R²√(1−q)).
- R = c²q/(2g√(1−q)); GM = c²qR/2; M = GM/G.

40 Eridani B: log g (cgs) = 7,957 ± 0,020; v = 25,8 ± 1,4 km/s. Ohne M- oder R-Eingabe: M = 0,498 ± 0,059 Sonnenmassen; R = 8539 ± 608 km; ρ̄ = (3,79 ± 0,41)×10⁸ kg/m³. Referenz: M = 0,573 ± 0,018; R = 9100 ± 139 km. PASS_BEGRENZT; atmosphärenmodellabhängig, fehlende Kovarianzen. Zusätzlicher Weg, nicht die ursprüngliche Steigungsinversion; als Kandidat für v1.4 behandeln.

### 4.2 Originalspektren und D21

Sirius B: publizierte Hα-E1-Mittelwerte in Vakuum-Å, Sirius A 6564,753 und Sirius B 6566,466. Direkter Quotient cz≈78,23 km/s, nach Beobachtungskorrekturen 80,65 ± 0,77 km/s. Kein unabhängiger Mehrlinien-D21-Test.

Sonne: Fe-I-Linie 5379,5740 Å; Linienkernverschiebung 346,6 ± 18,4 m/s, Konvektionskorrektur −294,6 m/s, korrigierter Wert 641,2 ± 18,4 m/s. Gegen 97-Linien-Mittel 638 ± 6 m/s: D21−1≈1,07×10⁻⁸, naive Unsicherheit 6,46×10⁻⁸, ohne Modell-/Korrelationsfehler. Vor Korrektur ≈−9,72×10⁻⁷. OFFEN_D21. Frühere Fe-I-/Hα-Sonnenwerte aus NotebookLM und das angebliche Fünf-Radien-Sonnenprofil sind nicht als unabhängige Originalmessungen belegt; 60-ppm-Differenz nicht als experimenteller Befund werten.

### 4.3 Räumliche Atomuhren-Originaldaten

Zheng et al. (2023), fünf Sr-Ensembles, Abstände 2,5 mm. Fig3.csv und Fig4.csv, veröffentlichte verarbeitete Daten, MD5 gemäß Bericht und lokalem Archiv:

- Fig3.csv: 257eab6f29cf3480c536cac73ed3998a.
- Fig4.csv: 53987b91b94d75d844f865ac0a778e75.
- 14 Gradienten: gewichteter Mittelwert 12,3624×10⁻¹⁹/cm; χ²_red=1,16157; systematische Unsicherheit 2,5×10⁻¹⁹/cm. Rekonstruiertes g=11,11±2,34 m/s²; lokale Referenz 9,796 m/s². PASS_BEGRENZT.
- Nominal → rekonstruiert mit externem g: 2,5→2,70±0,63 mm; 5→5,90±0,47 mm; 7,5→7,73±0,61 mm; 10→10,97±1,04 mm. Fig4 enthält zehn bereits von den Autoren rekonstruierte Uhrenpaar-Höhen.
- Differentiale lokale Frequenzrelation, keine absolute Sternmassen-Steigung. Lokale Haltebeschleunigung ist von Krümmung zu trennen. Rindler-Nulltest und Gezeitenprüfung aus dem früheren CIQ-Register bleiben verbindlich.

## 5. Neue Gegenproben und Schutzregeln

- Endliche Empfangsreferenz: K²=(1−r_s/r_B)/(1−r_s/r_A), r_s=(K²−1)/(K²/r_A−1/r_B). Test r_A=10 km, r_B=200 km, r_s=2 km: korrekte Inversion 2000 m; fälschliche Unendlich-Referenz 1919,1919 m (−4,04 %). Quotient zweier K mit gemeinsamem Empfänger (10/30 km) liefert ebenfalls 2000 m. PASS synthetisch; separate Rechnung, keine Integration in v1.3.
- D21=K_Test/K_Ref; gemeinsame K-Verschiebung +100 ppm bleibt bei D21=1 unsichtbar und liefert im Modell statt R=100 km nur 99,029655 km (−0,970 %). FAIL für D21 als alleinigen Ursachenprüfer, kein FAIL des relationalen Quotienten. Doppler, Bewegung, Medium, Instrumente und Quellen unabhängig kontrollieren.
- Gleiche Steigung bei verschobenem Achsenabschnitt: falsches Profil ablehnen; reale Messdaten benötigen Unsicherheitsgrenzen für b und die Rückkurve.
- Rindler-Nullprobe: bei konsistenter Lapse-Orientierung α gilt g=c² d ln α/dℓ, T_r=−c² α''/α. Schwarzschild 2GM/r³, Rindler 0. Nicht α und 1/α verwechseln, nicht Ableitung nach r und ℓ verwechseln.

## 6. Offene Aufgaben und verbindlicher nächster Stand

- OFFEN: astronomischer Mehrpunkt-Steigungstest desselben Systems, mindestens drei unabhängig räumlich kalibrierte Arealradien, mindestens zwei unabhängige Spektralkanäle je Radius, separates Oberflächenspektrum, Rohdaten und Messunsicherheiten/Kovarianzen. 135-Sterne-Katalog noch nicht vollständig ausgewertet.
- OFFEN: unabhängige D21-Messfreigabe; keine Freigabestatus künstlich setzen. Der v1.3-Schutzschalter für reale Daten bleibt unverändert.
- OFFEN: drei historische Grenzbefunde (inverser Genauigkeitsverlust nahe Grenzknoten, DivisionByZero am inversen Rand, JS-Zwischenüberlauf bei extrem kleinem positivem z). Nicht durch reguläre PASS-Tests überschreiben.
- Vorschlag v1.4: endliche Empfangsreferenz, z+g-Inversion, Messunsicherheit und Kovarianzen, explizite Quellen- und Bezugssystemprüfung, Grenzfehlerbehandlung, unabhängiger Vergleich mit Bahnmassen/photometrischen Radien nach der Inversion. Originaloperator und Historie erhalten.
- Keine Behauptung eines Nachweises emergenter Gravitation, eines physikalischen Planck-Pendels oder unabhängiger G-Bestimmung. 426/426 ist ein Softwarebefund; reale Einzelpunkt- und Gradientenbefunde sind PASS_BEGRENZT, die vollständige Messkette bleibt OFFEN.

## 7. Quellenregister und Reproduktion

Primärquelle: CIQ_IRP_v1_3_Messmethoden_Pruefbericht_2026-12-02(1).pdf, 7 Seiten. S.1 Softwarebefund, S.2 Formeln, S.3 reale Sternmessungen, S.4 z+g und Spektralwerte, S.5 Uhren, S.6 Gegenproben, S.7 Quellen. Zugehöriges Reproduktionsarchiv: CIQ_IRP_v1_3_Messmethoden_Reproduktion_2026-12-02(1).zip; 17 Einträge inklusive Manifest, realtest.py, extra_audit.py, Fig3.csv, Fig4.csv, zwei JSON-Ergebnisse, Logs und PDF. Originalgrundlage: v1.2-Handbuch/Erste Seite, v1.2- und v1.3-Startpakete.

SHA-256:
- Prüfbericht: 83769f15c91ae9e73d5b2827a4a52b80af897b18e97b17a7fc75723803999b56
- Reproduktions-ZIP: 48c579a3e59b327db59dcbc64edb770089c875c6fa105c75e163284d63a596cb
- v1.3: 387e146ede3c12747f19cc0f6faa11297356309a4d13b750af3f4327bd4217c8
- v1.2: 4a1fd81f375e409e020a7b576577df14d855664dcb32a6696338a90d9ada2bd3

Publikationsquellen (aus dem Prüfbericht übernommen):
- González Hernández et al. (2020), A&A 643 A146, https://doi.org/10.1051/0004-6361/202038937
- Joyce et al. (2018), MNRAS 481 2361, https://doi.org/10.1093/mnras/sty2404; Bond et al. (2017), https://arxiv.org/abs/1703.10625
- Bond, Bergeron & Bédard (2017), https://arxiv.org/abs/1709.00478
- Zheng et al. (2023), https://doi.org/10.1038/s41467-023-40629-8; Daten https://doi.org/10.5281/zenodo.8184043
- IAU 2015 nominale Sonnenkonstanten, https://doi.org/10.3847/0004-6256/152/2/41; CODATA G.

## 8. Integritätsprüfung bei Erstellung dieses Speicherpunktes

Reproduktions-ZIP CRC-fehlerfrei; 16/16 enthaltene SHA-256-Manifestprüfungen bestanden; eingebettetes PDF bytegleich mit separat hochgeladenem PDF. Die lokalen MD5-Werte der beiden CSVs stimmen mit den im Bericht genannten Werten überein. v1.2/v1.3-Archivhashes stimmen mit dem Bericht überein. Die wissenschaftlichen Quellen wurden für diesen Speicherpunkt nicht erneut extern abgerufen. Kein neuer physikalischer Programmlauf, keine Veränderung der Originalarchive; die 426/426 sind der dokumentierte vorherige Lauf.

**Fortsetzungsregel:** Bei späteren CIQ-Arbeiten diesen Knoten als priorisierte Referenz für IR-P-Messmethodik heranziehen; historische Ergebnisse und Negativbefunde nicht ersetzen. Der Speicherpunkt ist eine eigenständige Datei; dauerhafte Übernahme in die ChatGPT-Memory-Zusammenfassung bzw. in Drive ist nicht technisch bestätigt.
