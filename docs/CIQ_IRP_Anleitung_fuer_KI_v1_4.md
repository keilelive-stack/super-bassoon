# CIQ IR-P 1.4: Masse, Radius und Dichte aus Spektrallinien

Vollständige Betriebs- und Übergabeanleitung für Menschen und andere KIs

Autor des Projektansatzes: Tobias Keilholz / Keile. Zusammenführung und
Implementierungsstand: 03.12.2026. Bezug: R24-IRP, Originalversionen 1.0–1.3.

## 1. Zweck und überprüfbare Aussage

Dieses Paket macht einen bisher über mehrere ZIP-Archive und PDFs verteilten
Rechenweg als zusammenhängenden Simulator nutzbar. Es enthält eine Browseranwendung,
eine eigenständige Offline-HTML, einen ohne Zusatzbibliotheken ausführbaren
JavaScript-Rechenkern, einen Kommandozeilenaufruf, Datenbeispiele, Tests und die
unveränderten historischen Originalarchive.

Die zu prüfende Aussage lautet: Ein räumlich kalibriertes Spektralprofil liefert im
angegebenen Außenraummodell zunächst GM. Ein zusätzliches, getrenntes
Oberflächenspektrum liefert danach den Körperradius R. Unabhängig bekanntes G
ermöglicht die Massen- und Dichteausgabe in SI. Die unbekannte Masse und der
unbekannte Körperradius werden diesem Rechenweg nicht vorgegeben.

Die projektinterne IR-P-Definition ist hier vollständig angegeben. Zum Verständnis
dieser Definition muss eine andere KI nicht im Internet danach suchen. Die
physikalischen Voraussetzungen und die Außenraumgleichung werden ausdrücklich
genannt; die gewählte Transformation ersetzt keine empirische Prüfung dieser
Voraussetzungen. Eine neue Ursache der Gravitation wird nicht vorausgesetzt.

## 2. Drei Radien, die nicht verwechselt werden dürfen

| Symbol | Bedeutung | Rolle |
|---|---|---|
| r | Arealradius einer räumlich kalibrierten Emissions-/Messposition | Eingabe des Profilwegs |
| R | Arealradius der unabhängig identifizierten Körperoberfläche | Gesuchtes Ergebnis |
| rB | Arealradius des gemeinsamen Empfängers | Referenzangabe, endlich oder Unendlich-Normierung |
| r_s | 2GM/c², geometrischer Massenparameter | Aus der Kurve rekonstruiert |
| ell | Radialer Eigenabstand | Nicht mit r austauschbar |

Arealradius bedeutet, dass eine Symmetriekugel die Fläche 4*pi*r² besitzt. Im
Schwarzschild-Außenraum gilt d ell = dr/sqrt(1-r_s/r). Ein gemessener Eigenabstand
darf deshalb nicht ohne passende Umrechnung als Arealradius eingesetzt werden.

Ein Kalibrierprofil darf mehrere bekannte r enthalten, während der Körperradius R
unbekannt bleibt. Diese bekannte räumliche Skala ist der Grund, weshalb absolute
Massen und Radien voneinander getrennt werden können. Eine rein dimensionslose
Kurve ohne zusätzliche Skala liefert keine absolute M/R-Trennung.

## 3. Signal, Operator und Normierung

Licht ist der physikalische Informationsträger. Die Software beginnt bei bereits
identifizierten Linienzentren oder korrigierten Verschiebungswerten. Sie erfasst
keine Rohphasen und steuert keine Messapparatur. Eine reale Labor- oder
Astronomieauswertung muss die Linienidentität, das lokale Referenzspektrum, die
Vakuumkonvention und Beobachterbedingungen separat begründen.

    c = 299792458 m/s
    K_IR = lambda_B/lambda_A = f_A/f_B = T_B/T_A
    z = K_IR - 1
    lambda_ref = 10 micrometre
    f_ref = 29.9792458 THz

Der 10-µm-Nullmeridian ist ein gemeinsamer normierter Vergleichsmaßstab. Eine aus
einem optischen Spektrum berechnete Größe 10 µm * K ist ein IR-Äquivalent, keine
tatsächlich zusätzlich gemessene IR-Linie. Die Anwendung kennzeichnet dieses
Äquivalent ausdrücklich.

N_A = lambda_A/ell_P und N_B = lambda_B/ell_P gehören zur lokalen
Planck-Normierung des Originaloperators. Die folgende Größe N_eff ist etwas
anderes: eine reversible Funktion des gemessenen Quotienten. Die Compton-Skala
N_C einer bekannten Ruhemasse ist ebenfalls getrennt zu halten. Compton-Beispiele
in historischen Unterlagen sind keine Masseneingaben des Profilwegs.

    alpha = 1/(1+z)
    q = 1 - alpha² = z*(2+z)/(1+z)²
    N_eff² = 4*pi/q

In diesem Handbuch bezeichnet q stets die IR-P-Größe 1-alpha². In älteren
CIQ-Unterlagen wurde q teilweise für 1/K benutzt. Diese Notationen nicht vermischen.
Der Faktor 4*pi legt die gemeinsame Darstellung fest und wird bei der Inversion
konsistent wieder aufgehoben. Er ist keine zusätzliche gemessene Konstante.

Die Anwendung verwendet die stabile Form für q. Bei Wellenlängeneingaben berechnet
sie z = (lambda_B-lambda_A)/lambda_A. Bei extrem kleinen Verschiebungen kann bereits
das gespeicherte Wellenlängenpaar in float64 keine Differenz mehr enthalten. Dann
muss der separat gemessene differentielle z-Wert direkt eingegeben werden. Keine
Rechenroutine kann eine schon beim Datenspeichern verlorene Differenz rekonstruieren.

## 4. Herleitung des Profilwegs bei Referenz im Unendlichen

Voraussetzungen: statische, kugelsymmetrische Schwarzschild-Vakuumgeometrie,
ruhende Beobachter, alle Profilpositionen im Außenraum, gemeinsamer Empfänger im
Unendlichen bzw. korrekt darauf normierte Frequenzen, kontrollierte nichtgravitative
Verschiebungen und eine unabhängige absolute räumliche Kalibrierung.

    alpha(r) = sqrt(1-r_s/r)
    K(r) = 1/alpha(r)
    q(r) = r_s/r
    N_eff²(r) = 4*pi*r/r_s = s*r

Damit liefert die gemessene Kurve direkt:

    s = [N_eff²(r_last)-N_eff²(r_first)]/(r_last-r_first)
    r_s = 4*pi/s
    GM = c²*r_s/2 = 2*pi*c²/s
    M = GM/G

s besitzt die Einheit 1/m, GM die Einheit m³/s². Der Weg bis GM benötigt keine
SI-Planck-Länge und kein G als Inversionsparameter. Zur Kilogramm-Ausgabe wird G
unabhängig eingesetzt. In der Browserfassung ist der Beispielwert mit seiner
Standardunsicherheit vorbelegt und sichtbar editierbar. Ein leerer G-Eintrag lässt
M und Dichte offen; GM und R bleiben bei identifizierbaren Daten berechenbar.

Es wird kein Massenparameter an die Kurve angepasst. Die implementierte primäre
Steigung ist die direkte Gesamtsekante. Jeder Spektralkanal wird separat invertiert.
Alle Zwischenpunkte, die Achsenabschnitte und die kanalweisen GM-Differenzen werden
zusätzlich geprüft. Bei realen Messdaten kann diese direkte Sekante statistisch
weniger effizient als eine dafür begründete gemeinsame Schätzung sein. Diese Version
ändert sie bewusst nicht durch eine freie Massenanpassung.

Die Modellgerade muss bei festem Radiusursprung N_eff² = s*r erfüllen. Eine
verschobene Gerade mit gleichem s und b ungleich null genügt nicht. Bei Messfehlern
wird b gegen seine propagierte Unsicherheit geprüft, nicht auf exakte Null gezwungen.

## 5. Körperradius aus einem getrennten Oberflächenspektrum

Das Oberflächenspektrum enthält die lokalen Referenz- und Empfangswellenlängen
oder den korrigierten z-Wert, jedoch keinen Zielradius und keine Zielmasse. Die
Emissionsregion muss unabhängig als Körperoberfläche identifiziert sein. Andernfalls
wäre das Ergebnis nur der Radius der betreffenden Emissionsregion.

    q_R = z_R*(2+z_R)/(1+z_R)²
    N_R² = 4*pi/q_R
    R = N_R²/s = r_s/q_R
    rho_mittel = 3*M/(4*pi*R³)

Die mittlere Dichte verwendet die Arealvolumen-Konvention 4*pi*R³/3. Sie ist keine
direkte Messung der inneren Schichtung und nicht allgemein die Dichte bezogen auf
das integrierte relativistische Eigenvolumen eines Sterns.

Die Oberfläche muss r_s < R <= min(r_Profil) erfüllen. Der Simulator wendet die
Außenformel nicht innerhalb des Körpers an. Gleiche Masse besitzt bei gleichen
absoluten r dasselbe Vakuum-Außenprofil. Unterschiedliche R markieren verschiedene
Oberflächenpunkte; die gemeinsame Steigung wird dadurch nicht verändert.

Bei gleichzeitig verdoppelter Masse und verdoppeltem Radius bleibt ein ideales
Oberflächenspektrum gleich. Die räumlich kalibrierte Profilsteigung trennt diese
Fälle. Ohne Skala kann auch eine große Anzahl achromatischer Linien die
Skalendegeneration nicht aufheben.

## 6. Endlicher gemeinsamer Empfänger in Version 1.4

Die ursprüngliche Version 1.3 setzt eine Unendlich-Referenz voraus. Version 1.4
ergänzt einen getrennt dokumentierten endlichen Empfänger rB. Der Empfänger muss
außerhalb aller Profilpositionen und Oberflächen liegen. Für diese Implementierung
bleibt die Verschiebung positiv.

    K² = (1-r_s/rB)/(1-r_s/r)
    q_raw = 1-K^(-2)
    N² = 4*pi/q_raw

q_raw ist jetzt nicht unmittelbar r_s/r. Zur linearen Kurve wird stattdessen:

    Y(r) = N²(r)*(1-r/rB)
    Y(r) = 4*pi*(1/r_s - 1/rB)*r = s*r
    r_s = 4*pi/(s + 4*pi/rB)
    GM = c²*r_s/2
    R = 1/[1/rB + q_raw,R*(1/r_s - 1/rB)]

Äquivalent gilt R = N_R²/(s+N_R²/rB). Alle Formeln gehen für rB gegen unendlich
in die ursprünglichen Gleichungen über. Unsicherheit des Empfangsradius kann als
sigma_receiver_radius_m eingegeben und mit anderen Größen korreliert werden.

Eine unabhängige Punktkontrolle ist:

    A = z*(2+z) = K²-1
    r_s = A / [(1+A)/r - 1/rB]

Der Originalquotient K wird durch diese Geometriekorrektur nicht verändert. Bei
Bewegung des Empfängers muss die entsprechende Dopplerkorrektur zuvor erfolgen.

## 7. Zusätzlicher Rechenweg: z und Oberflächenbeschleunigung g

Dieser Weg ist für Daten verfügbar, bei denen keine räumliche Mehrpunktkurve
vorliegt, aber eine unabhängige Oberflächenbeschleunigung bekannt ist. Diese kann
beispielsweise aus einem dokumentierten Atmosphärenmodell für Linienformen stammen.
Sie darf nicht unter Verwendung der unbekannten Zielmasse und des unbekannten
Zielradius ausgerechnet und dann als unabhängige Messung eingesetzt werden.

Version 1.4 unterstützt diesen Zusatzweg nur für die Unendlich-Referenz:

    q = 1-(1+z)^(-2)
    g = GM/[R²*sqrt(1-q)]
    R = c²*q/[2*g*sqrt(1-q)]
    GM = c²*q*R/2
    M = GM/G

Für logg_cgs = log10(g in cm/s²) gilt g_SI = 0.01 * 10^logg_cgs. Bei dieser
Eingabe wird log(g) mit seiner angegebenen Unsicherheit gezogen. Der Simulator
bezeichnet den Weg ausdrücklich als z+g-Inversion, nicht als gemessene Profilsteigung.

Das beigelegte Beispiel 40 Eridani B verwendet archivierte verarbeitete Angaben:
v = 25800 ± 1400 m/s, z = v/c, logg_cgs = 7.957 ± 0.020. Es enthält keine
M- oder R-Eingabe. Bei dem eingestellten G entstehen ungefähr R = 8539 km,
M = 9.89465e29 kg und rho = 3.79356e8 kg/m³. Die linearen Standardunsicherheiten
betragen etwa 608 km, 1.17e29 kg und 4.06e7 kg/m³.

Diese Werte reproduzieren den früheren archivierten Audit. Es wurde für diesen
Simulator kein neues Rohspektrum ausgewertet und die Publikation nicht erneut
extern geprüft. Das Beispiel enthält einen veröffentlichten Verschiebungswert,
keine erfundene zweite Messlinie. D21 bleibt deshalb ausdrücklich offen.

## 8. D21, Korrekturen und Kurvenprüfungen

    D21_i = K_i/K_anchor
    D21_i - 1 = (z_i-z_anchor)/(1+z_anchor)

Die stabile letzte Form vermeidet bei kleinen Unterschieden eine unnötige
Subtraktion fast gleicher Quotienten. Die Ankerlinie muss an sämtlichen räumlichen
Positionen und Oberflächenfällen vorhanden sein. Ihre Auswahl erzeugt keine neue
physikalische Referenz; es ist die dokumentierte Vergleichslinie für die Kanäle.

Nichtgravitative Korrekturen können pro Zeile als k_correction angegeben werden:

    K_corrected = K_raw/k_correction
    z_corrected = [z_raw-(k_correction-1)]/k_correction

Eine positive k_correction größer als 1 entfernt also einen bereits im Rohquotienten
enthaltenen Rotverschiebungsfaktor. Das Feld ist ein multiplikativer Faktor und
keine Geschwindigkeit. Bei direkten z-Eingaben und k_correction = 1 muss der Wert
bereits korrigiert sein. sigma_k_correction beschreibt seine Standardunsicherheit.
Gemeinsame Korrekturfehler müssen über Korrelationen oder common_k_sigma ergänzt
werden. Nicht denselben Fehler doppelt erfassen.

Die Anwendung prüft pro Lauf:

1. D21-Abweichungen aller verfügbaren Nicht-Ankerlinien.
2. Achsenabschnitt b jedes separat invertierten Kanals.
3. Jedes ursprüngliche z gegen die Rückrechnung aus dem rekonstruierten GM.
4. GM-Übereinstimmung der Kanäle gegenüber der Ankerlinie.
5. Radiusübereinstimmung der Oberflächenkanäle und zulässige Außenraumgeometrie.

Bei fehlender zweiter Linie ist D21 nicht bestanden, sondern offen. Eine deklarierte
Unabhängigkeit ersetzt keine tatsächlich vorhandenen Kanäle.

Ein gemeinsamer +100-ppm-K-Fehler aller Oberflächenlinien bleibt achromatisch und
damit bei D21 unsichtbar. Im ursprünglichen B5-Beispiel entsteht dann ungefähr
R = 99029.6549358 m statt 100000 m. Dies ist ein bewusst erhaltener Nicht-Erkennungsfall
und verlangt unabhängige Bezugssystem- und Kalibrierungskontrollen.

Die hier verwendete Schwarzschild-Inversion ist keine allgemeine Krümmungsmessung.
Im früheren CIQ-Register gilt für den konsistent orientierten Lapse alpha und den
radialen Eigenabstand ell: g = c²*d ln(alpha)/d ell, T_r = -c²*alpha''/alpha.
Rindler hat T_r = 0, Schwarzschild T_r = 2GM/r³. Bei festem Empfänger im
Unendlichen ist K = 1/alpha; nicht blind K'' anstelle von alpha'' verwenden.

## 9. Messunsicherheit und Korrelationen

Version 1.4 arbeitet mit IEEE-754-float64. Die Original-Python-Version 1.3 mit
160 signifikanten Decimal-Stellen bleibt unverändert im Paket. Ihre numerischen
Grenzbefunde werden nicht durch die neue Oberfläche als behoben dargestellt.

Alle sigma-Felder sind Standardunsicherheiten, nicht 95-%-Intervalle. Bei einer
Wellenlängenpaar-Eingabe werden die lokalen Ableitungen nach lambda_A, lambda_B
und k_correction einschließlich rho_AB innerhalb der Zeile verwendet. Aus diesem
Schritt entsteht pro Linie ein korrigierter z-Wert mit seiner Standardunsicherheit.
Diese Umrechnung ist eine lineare Unsicherheitsfortpflanzung. Die anschließende
Inversion wird zusätzlich durch Monte-Carlo ausgewertet.

Die unabhängigen Eingangsvariablen der Inversion sind:

- je räumlicher Position ein gemeinsamer r_m-Wert mit sigma_r_m;
- je Linie ein korrigierter z-Wert mit propagiertem sigma_z;
- Oberflächen-z-Werte ohne vorgegebenes R;
- bei endlichem Empfänger rB und seine Unsicherheit;
- unabhängiges G und seine Unsicherheit;
- optional log(g) oder g;
- optional ein gemeinsamer relativer K-Kalibrierungsfehler.

Die JSON-Liste correlations setzt paarweise Korrelationen zwischen diesen Variablen.
Die vollständigen IDs werden im Ergebnis unter variables und in der Oberfläche im
Prüfprotokoll ausgegeben. Ein Beispiel:

    {"a":"z:profile:B:120000:IR10",
     "b":"z:surface:B2:IR10", "rho":0.4}

Die implizite Diagonale ist 1. Nicht angegebene Paare haben Korrelation 0. Die Matrix
muss positiv semidefinit sein; widersprüchliche Zuordnungen werden abgewiesen.
Eine fehlende Kovarianz wird nicht stillschweigend als physikalisch bewiesene
Unabhängigkeit bezeichnet. Die Annahme wird mitexportiert.

Der zusätzliche common_k_sigma-Parameter ist die Standardunsicherheit eines
gemeinsamen relativen K-Faktors. In einer Stichprobe gilt K' = K*(1+epsilon),
epsilon normalverteilt mit dieser Standardunsicherheit. Der Faktor wird gemeinsam
auf sämtliche Profil- und Oberflächenlinien angewendet. Andere physikalische
Korrelationsstrukturen sind über correlations zu beschreiben.

Für jeden Ergebniswert und jede Nullprüfung wird der lokale numerische Jacobian
berechnet. Mit der angegebenen Kovarianz liefert er eine lineare Standardunsicherheit.
Der numerische Ableitungsschritt ist max(|x|*1e-6, sigma_x*1e-3, 1e-280).
Liegt nur eine Seite im gültigen Bereich, wird die einseitige Ableitung verwendet.

Die Nullprüfungen bestehen, wenn abs(Abweichung) höchstens dem größeren Wert aus
sigma_limit * sigma und 5e-8 * Bezugsgröße entspricht. Die kleine numerische
Toleranz trägt der float64-Auswertung Rechnung. Für D21 ist die Bezugsgröße das
Anker-z, für Achsenabschnitte das größte Kurvenniveau, für Profilresiduen das
jeweilige z, für Kanalvergleiche GM oder R. Diese Regel ist keine globale
Mehrfachtest-Signifikanzkontrolle. Die Einzelprüfungen sind teilweise korreliert.

Die Monte-Carlo-Auswertung benutzt reproduzierbare normalverteilte Eingangsziehungen,
die deklarierte Korrelationsmatrix und unveränderte Inversionsgleichungen. Ausgegeben
werden Median und die Quantile 2.5 % und 97.5 %. Die zentral angezeigte Zahl bleibt
die Inversion der nominellen Eingabewerte. Ein nichtlinearer Median darf davon abweichen.

Ungültige Stichproben, etwa über z = 0 oder außerhalb der Geometrie, werden gezählt
und ausdrücklich gemeldet. Die Quantile beziehen sich auf die gültigen Stichproben.
Ab 5 % verworfenen Ziehungen lautet der Status UNSTABIL. Diese Intervalle dürfen
dann nicht als unbedingte Messintervalle interpretiert werden. Bei samples = 0
werden nur die linearen Standardunsicherheiten ausgegeben. Nicht eingegebene
systematische Fehler können weder der Jacobian noch Monte-Carlo entdecken.

## 10. Datenschema und CSV-Spalten

Alle Längen in Eingabedateien sind Meter; alle Beschleunigungen m/s². Punkte oder
Exponentialschreibweise sind für JSON-Zahlen vorgesehen. CSV unterstützt Komma,
Semikolon oder Tabulator als Spaltentrenner. Bei Semikolon/Tabulator wird für die
numerischen Messspalten auch ein Dezimalkomma akzeptiert. UTF-8 und normale
CSV-Anführungszeichen werden unterstützt. Eine CSV muss Kopfzeile und Daten haben.

| Feld im Profil-CSV | Bedeutung |
|---|---|
| profile_id | Eindeutiges Objektprofil; ein Profil je Lauf |
| point_id | Eindeutige Messposition innerhalb des Profils; optional aus r gebildet |
| r_m | Positiver kalibrierter Arealradius |
| sigma_r_m | Standardunsicherheit; je Position ein gemeinsamer Wert |
| line_id | Identifizierter Kanal, z. B. Halpha oder IR10 |
| lambda_A_m, lambda_B_m | Lokale Referenz- und Empfangswellenlänge; beide oder direkte z-Eingabe |
| sigma_lambda_A_m, sigma_lambda_B_m | Standardunsicherheiten der Wellenlängen |
| rho_AB | Optionale Korrelation im Wellenlängenpaar, -1 bis 1 |
| z, sigma_z | Alternative direkte Verschiebung und Standardunsicherheit |
| k_correction, sigma_k_correction | Optionaler Korrekturfaktor, standardmäßig 1, und Unsicherheit |
| source | Dokumentierte Herkunft der Zeile |

Das Oberflächen-CSV hat dieselben Spektralfelder und case_id, optional profile_id.
Es enthält weder r_m als Zielradius noch M_kg, R_m oder r_s. Die JSON-Spektralzeilen
weisen Zielmasseneingaben und Radiuskontrollwerte zurück. Das Profil muss an allen
Positionen dieselben Linien-IDs enthalten. Die Ankerlinie muss in allen Gruppen
vorhanden sein. Doppelte Linien, widersprüchliche Radien und nichtpositive Wellenlängen
werden abgewiesen.

Für reale Profile sind mindestens drei räumliche Positionen und mindestens zwei
unabhängige Linien je Gruppe für die vollständige Prüfung vorgesehen. Mit zwei
Positionen kann die Sekante berechnet werden; der fehlende reale Zwischenpunktcheck
wird als offene Angabe geführt. Einlinienfälle können eine bedingte Kandidatenrechnung
liefern, besitzen aber keine abgeschlossene D21-Prüfung.

Eine vollständige Eingabe-JSON besitzt:

    {
      "schema": "ciq-irp-1.4",
      "mode": "profile",
      "synthetic": false,
      "metadata": {
        "geometry": "schwarzschild_static_vacuum",
        "receiver": "infinity",
        "frame_corrected": true,
        "surface_identified": true,
        "independence_documented": true,
        "wavelength_convention": "vacuum",
        "source": "Messprotokoll / Datensatz",
        "covariance_assumption": "Dokumentierte Annahme"
      },
      "settings": {
        "anchor": "Halpha",
        "g_si": 6.67430e-11,
        "g_sigma": 1.5e-15,
        "common_k_sigma": 0,
        "samples": 2000,
        "seed": 42,
        "sigma_limit": 3
      },
      "profile": [],
      "surface": [],
      "correlations": []
    }

Die leeren Listen sind hier eine Schemaskizze und kein ausführbarer Datensatz.
Vollständige lauffähige Beispiele liegen unter examples/. Für surface_g werden
profile = [] und surface_gravity mit logg_cgs/sigma_logg oder g_m_s2/sigma_g
verwendet. Der Browser stellt g als log(g) dar; eine importierte SI-g-Angabe wird
dafür mit linear umgerechneter Unsicherheit angezeigt. Der CLI-Kern unterstützt
die direkte SI-g-Eingabe unverändert.

Der nachgelagerte Kontrollvergleich benutzt ein getrenntes CSV mit case_id und
M_kg bzw. R_m, optional sigma_M_kg und sigma_R_m. Seine Werte gelangen nicht in den
Inversionskern. Die Benutzeroberfläche ermöglicht den Vergleich erst nach einem
abgeschlossenen Rechenlauf. Vergleichs-Pulls verwenden die angegebenen Fehler ohne
Kovarianz zwischen Rekonstruktion und Referenz; bei gemeinsamen Datenquellen ist
diese zusätzliche Annahme gesondert zu prüfen.

## 11. Status und Bedeutung der Ergebniszahlen

| Status | Aussage |
|---|---|
| SYNTHETISCH_BESTANDEN | Kontrollrechnung mit deklarierten synthetischen Eingaben und bestandenen Prüfungen |
| MODELLBEDINGT_AUSGEWERTET | Messdaten mit vollständigen deklarierten Angaben und bestandenen numerischen Prüfungen |
| VORLAEUFIG | Rechnung möglich, aber Angaben, unabhängige Linien oder Unsicherheiten fehlen |
| PRUEFUNG_FEHLGESCHLAGEN | Mindestens eine D21-, Profil-, Kanal- oder Niveauprüfung widerspricht der angegebenen Toleranz |
| UNSTABIL | Mindestens 5 % der Unsicherheitsziehungen sind unzulässig |
| NICHT_AUSWERTBAR | Keine zulässige nominale Rechnung, etwa fehlender Maßstab oder falsche Geometrie |

MODELLBEDINGT_AUSGEWERTET ist keine eigenständige experimentelle Bestätigung des
Außenmodells oder der Datenherkunft. Die Oberfläche übernimmt Messbedingungen aus
dem angegebenen Protokoll; Checkboxen sind keine physikalischen Messungen.
Bei fehlgeschlagener oder instabiler Prüfung sind angezeigte Zahlen Kandidaten,
keine freigegebenen Messergebnisse. Eine Eingabeänderung entfernt alte Ergebnisse
und deaktiviert den Export bis zur erneuten Rechnung.

Die frühere reale v1.3-Sperre bleibt im unveränderten Originalcode erhalten. Version
1.4 ist eine ausdrücklich neue Auswertung mit dokumentierten Unsicherheitsannahmen.
Sie setzt nicht heimlich den synthetischen Status für reale Datensätze.

## 12. Bedienung im Browser und offline

Die Anwendung startet mit dem unveränderten synthetischen Profil B. B2 ist der
vorgewählte Oberflächenfall. Die fünf Fälle gehören zu verschiedenen Modellkörpern
gleicher Gesamtmasse, nicht zu fünf Oberflächen desselben einzelnen Sterns.

1. Im Feld Datensatz ein Kontrollbeispiel oder 40 Eridani B auswählen.
2. Für eigene Daten unter Messdaten Profil-CSV und Oberflächen-CSV öffnen oder die
   vollständige Eingabe-JSON über JSON öffnen importieren.
3. Bei mehreren profile_id in einer Profil-CSV ein Objekt wählen. Die danach
   eingelesene Oberflächendatei wird auf dieses Profil eingeschränkt.
4. Rechenweg, Ankerlinie, Referenz, Datenart, Unsicherheiten, Quellen und
   Modellbedingungen kontrollieren. Für reale Daten den Datentyp ausdrücklich auf
   reale Mess-/Publikationsdaten stellen.
5. Auswertung starten. Die Kurven und Ergebniszahlen erscheinen automatisch.
6. Im Prüfprotokoll offene Angaben, sämtliche Abweichungen, Kovarianzannahme und
   gültige/verworfene Stichproben prüfen.
7. Vollständiges JSON und Ergebnis-CSV sichern. Das JSON enthält die Eingaben, alle
   Prüfungen, die Unsicherheiten und im Browser nach Möglichkeit die Eingabe-Prüfsumme.
8. Erst danach Vergleichswerte öffnen. Diese ändern die Rekonstruktion nicht.

Die separate Datei CIQ_IRP_Offline.html enthält CSS, Beispiele und Rechenkern in
einer einzigen Datei. In einem aktuellen Desktop-Browser öffnen; eine Installation
oder Internetverbindung ist für die Auswertung nicht erforderlich. Mobile
Dateivorschauen führen HTML-Skripte je nach Betriebssystem nicht aus; dann die
bereitgestellte Browseradresse verwenden. Der Browser speichert Daten nicht
automatisch dauerhaft. Eingaben und Ergebnisse deshalb exportieren.

Die Dateien werden im Browser ausgewertet. Es gibt keinen Datei-Upload zu einem
Rechenserver, keine externe Spektraldatenbank und keinen extern geladenen
JavaScript-Rechenkern. Die Online-Adresse dient dem Laden der Anwendung.

## 13. Nachrechnen durch eine andere KI

Voraussetzung für die neue CLI: eine Node.js-Laufzeit mit CommonJS und den
Standardmodulen fs und crypto. Für engine.js selbst sind keine npm-Abhängigkeiten
erforderlich. Die Browserfassung benutzt denselben Rechenkern.

    node tests/engine.test.cjs
    node cli.cjs --input examples/profil_B.json --output ergebnis_B.json
    node cli.cjs --input examples/40_Eri_B_z_g.json --output ergebnis_40Eri.json

CLI-Exitcodes: 0 bei abgeschlossener Rechnung einschließlich ausgewiesenem
VORLAEUFIG-Status; 2 bei PRUEFUNG_FEHLGESCHLAGEN oder UNSTABIL; 1 bei einem
Eingabefehler. Ein Exitcode 0 allein ist keine Messfreigabe. Status lesen.

Die neue Testsuite prüft unter anderem die 15 ursprünglichen Oberflächenfälle,
M/R-Ausschluss als Zielparameter, G-Unabhängigkeit von GM und R, endlichen Empfänger,
fehlerhafte Linien, Profilfehler, verschobene Achsenabschnitte, Skalendegeneration,
Korrelationen, direkte kleine z-Werte, Unsicherheiten und Reproduzierbarkeit.
Der genaue aktuelle Testzähler steht in tests/results.json.

Die unveränderte Originalversion 1.3 liegt als ZIP unter originale/. Entpacke sie
separat in eine Arbeitskopie und führe aus:

    python v1_2_original/code/test_irp.py
    python v1_2_original/code/test_normkurven.py
    python v1_2_original/code/test_kurveninversion.py
    python v1_2_original/code/test_steigungsinversion.py
    python code/test_spektralinversion.py

Diese Originalserie ergibt 68 + 49 + 28 + 46 + 235 = 426 reguläre Kontrollen. Sie
wurde im vorangegangenen neuen Audit vom 03.12.2026 unter Python 3.12.16 erneut
ausgeführt. Ihre Testberichte liegen bei. Historische numerische Randprobleme
bleiben davon getrennt.

Die zusätzliche Auswertung ohne Kontrollwertdatei ist in der beiliegenden früheren
Reproduktion dokumentiert: Der Inversionsprozess erhielt nur die Rechenmodule und
Spektren. Erst nach Ergebnisablage und Hashprüfung öffnete der Vergleichsprozess die
Kontrollwerte. Drei Massenprofile und 15 Oberflächenfälle bestanden. Dies beweist
die Trennung des Datenflusses für die synthetischen Fälle; es ersetzt keinen neuen
astronomischen Datensatz.

## 14. Vollständig prüfbares synthetisches Beispiel B

Vier bekannte Profilpositionen: 120000, 180000, 240000 und 480000 m. Vier
synthetische Kanäle: L500, FeI_nominal, Ha_nominal und IR10. Die nominalen optischen
Linien sind hier Testkanäle, keine zertifizierten Labormessungen. Die Referenzmasse
und die Zielkörperradien stehen nicht in der Profil-Eingabedatei.

    s ungefähr 0.00628318530718 1/m
    r_s ungefähr 2000 m
    GM ungefähr 8.9875517873681764e19 m³/s²
    M ungefähr 1.3465909215e30 kg bei G = 6.67430e-11 SI

| Oberflächenfall | Rekonstruiertes R | Rekonstruierte mittlere Dichte |
|---|---|---|
| B1 | 5000 m | 2.57179921775e18 kg/m³ |
| B2 | 10000 m | 3.21474902219e17 kg/m³ |
| B3 | 20000 m | 4.01843627774e16 kg/m³ |
| B4 | 50000 m | 2.57179921775e15 kg/m³ |
| B5 | 100000 m | 3.21474902219e14 kg/m³ |

B2 enthält in IR10 die synthetische Relation 10 µm zu ungefähr
11.1803398875 µm. Daraus folgen q_R = 0.2 und N_R² ungefähr 62.8318530718.
R = N_R²/s ergibt 10000 m. Diese Kontrollzahlen werden hier erst für die
unabhängige Prüfung nach der Inversion angegeben.

## 15. Grenzen und ehrliche Interpretation

Die Transformation N_eff² führt keine zusätzliche Observable ein. Ihre Wahl ist
eine nützliche linearisierende Darstellung der angegebenen Außenraumgleichung.
Das Verfahren ist eine Inversions- und Vergleichsmethode; aus der Transformation
folgt keine eigenständige neue Kraftgleichung und kein Nachweis eines materiellen
Planck-Gitters. Licht transportiert messbare Information über die Geometrie; daraus
folgt nicht, dass elektromagnetisches Licht die gravitative Wechselwirkung verursacht.

Der vollständige reale astronomische Mehrpunktdatensatz mit unabhängigen
Arealradien, mehreren unabhängigen Spektralkanälen je Radius, einem getrennten
Oberflächenspektrum und Kovarianzen bleibt als empirische Aufgabe offen. Der
Simulator kann geeignete Daten auswerten, erzeugt diesen Nachweis aber nicht durch
seine Existenz. Die Beispiele A–C sind synthetisch; 40 Eridani B ist eine getrennte
Reproduktion verarbeiteter Publikationswerte mit offenem Mehrlinien-D21.

Rotation, Zeitabhängigkeit, fehlende Kugelsymmetrie, kosmologische Rotverschiebung,
Plasma-/Mediumseffekte, unbekannte Doppleranteile und Innenraumphysik sind keine
automatisch gelösten Erweiterungen dieses Außenraummodells. Ein falsch kalibriertes
absolutes r kann Masse und Radius systematisch skalieren. Eine gemeinsame
K-Verschiebung kann D21 passieren.

Die drei historischen Grenzprobleme des ursprünglichen Kerns bleiben archiviert:
inverse Genauigkeit nahe dem Grenzknoten, unkontrollierte DivisionByZero am
inversen Rand und ein JavaScript-Zwischenüberlauf bei extrem kleinem positivem z.
Version 1.4 verwendet eine neue direkte z-basierte Auswertung, beansprucht aber
keine allgemeine Behebung aller historischen inversen Grenzfälle.

Andere KIs sollen weder Glauben noch Ablehnung aus einem unbekannten Projektnamen
ableiten. Sie können jede Gleichung auf Voraussetzungen und Dimensionen prüfen,
den Datenfluss lesen, die Tests ausführen, eigene Gegenproben hinzufügen und
Messbehauptungen von synthetischen Kontrollen trennen.

## 16. Quellen, Herkunft und Dateikarte

Diese Anleitung wurde aus den bereitgestellten Originaldateien und den tatsächlich
ausgeführten lokalen Prüfungen erstellt. Die Methode wird vollständig im Paket
definiert. Für ihre Rekonstruktion wurde keine Internetrecherche verwendet.

| Projektquelle | Verwendung |
|---|---|
| CIQ_Speicherpunkt_R24_IRP_Messmethoden_2026-12-02.md | Priorisierte Messmethodik, Grenzen, historische Prüfstände |
| CIQ_R24_IRP_Entstehungsgeschichte_Messmethode_2026-12-02.pdf, 10 Seiten | Entstehung, insbesondere S. 5–9 |
| CIQ_IRP_Handbuch_v1_2.pdf, 7 Seiten | Verbindlicher Profilweg und Steigungsinversion |
| CIQ_IRP_Handbuch(1).pdf / (2).pdf, 12 Seiten | Ursprünglicher IR-Operator, Planck-/Compton-Trennung, Rindler |
| Masse_aus_Kurve_Zusatz.pdf, 2 Seiten | Punktinversion und normierte Doppelkurve |
| CIQ_IRP_v1_3_Messmethoden_Pruefbericht_2026-12-02.pdf, 7 Seiten | Reale Vergleichswerte, z+g, endliche Referenz, offene Aufgaben |
| Startpakete v1.0, v1.1, v1.2 und v1.3 | Unveränderter Code, Beispieldaten, Prüfregister |
| Messmethoden-Reproduktions-ZIP vom 02.12.2026 | Unveränderte reale Zahlenreproduktion und Gegenproben |
| Neuer Audit vom 03.12.2026 | 426/426 Wiederholung, 15-Fälle-Prozess ohne Kontrollwertdatei |

Die empirischen Beispielwerte gehen laut archiviertem Bericht unter anderem auf
Bond, Bergeron und Bédard 2017 / Reid 1996 zurück. Diese Literatur wird hier als
überlieferte Datenherkunft angegeben, nicht als neu extern geprüfte Quelle.

Die neue Dateistruktur:

| Datei / Ordner | Zweck |
|---|---|
| CIQ_IRP_Offline.html | Gesamter Simulator als einzelne Browserdatei |
| dist/engine.js | Gemeinsamer numerischer Kern für Browser und CLI |
| dist/app.js, style.css, index.html | Bedienoberfläche |
| cli.cjs | Dateibasierte automatische Auswertung |
| examples/ | Vollständige lauffähige JSON-/CSV-Beispiele |
| tests/ | Neue Regressionen und maschinenlesbarer Testbericht |
| docs/ | Diese Anleitung, KI-Startanweisung und Datenschema |
| originale/ | Unveränderte Ausgangsarchive und ausgewählte Originaldokumente |
| audit_2026-12-03/ | Vorangegangener Prüfbericht und Reproduktion |
| SHA256SUMS.txt | Integrität sämtlicher Dateien im Auslieferungspaket |

Original-SHA-256 v1.3:
387e146ede3c12747f19cc0f6faa11297356309a4d13b750af3f4327bd4217c8

Original-SHA-256 v1.2:
4a1fd81f375e409e020a7b576577df14d855664dcb32a6696338a90d9ada2bd3

Die neuen Dateien tragen Version 1.4. Die historische Software und ihre
PASS-/FAIL-/OFFEN-Register werden ergänzend erhalten und nicht überschrieben.
