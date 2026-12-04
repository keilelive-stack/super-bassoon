# CIQ IR-P 1.4.1

- Fehlende Masse und Dichte werden als NICHT BESTIMMBAR ausgewiesen und nicht
  mehr in Vergleichsrechnungen als Null interpretiert. Unabhängige
  Radiusvergleiche bleiben möglich.
- Vergleichsgrößen und ihre Standardunsicherheiten werden auf endliche,
  zulässige Werte geprüft. JSON und CSV kennzeichnen fehlende Ergebnisgrößen.
- Der Rechenkern, der IR-Operator, die D21-Prüfgrenze und die physikalischen
  Inversionsgleichungen sind unverändert. Historische Originale, Berichte und
  das ursprüngliche Upload-Paket bleiben erhalten.

## Regression vom 03.12.2026

- Vor der Korrektur reproduziert: Profil B2 ohne G lieferte beim
  Massenvergleich fälschlich −100 % und einen Pull von etwa −135.
- `node tests/engine.test.cjs` mit Node.js 22: **88/88 bestanden**.
- `tests/browser_regression.html` über einen lokalen HTTP-Server mit
  Headless Chromium 158: **32/32 bestanden**, je 16 für die Anwendung in
  `dist/` und die eigenständige Offline-HTML. Geprüft wurden fehlendes und
  vorhandenes G, Massen-, Dichte- und Radiusvergleiche, fehlende, ungültige,
  negative und nicht endliche Werte und Unsicherheiten sowie JSON-/CSV-Export.
- CLI Profil B: GM = 8,987551787367688 · 10¹⁹ m³/s² und
  B2-Radius = 9999,999999999462 m. Die Kontrollrechnung ist synthetisch und
  kein experimenteller Nachweis.
- CLI 40 Eridani B: Status VORLAEUFIG, Radius ≈ 8539 km. Der Zusatzweg
  setzt das dokumentierte Außenraummodell und unabhängiges g voraus; D21
  bleibt mangels zweiter unabhängiger Linie offen. Die Eingaben sind archivierte
  Publikationswerte, keine neue Rohspektrumauswertung.
