#!/usr/bin/env python3
"""Reproducible, three-process synthetic blind challenge of the profile inversion."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import random
import secrets
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent.parent
C = 299792458
G = 6.67430e-11
SIGMA_Z = 1e-8
REL_TOL = 1e-9
CASE_COUNT = 4
SCENARIOS = ('exact', 'scale', 'doppler', 'corrected', 'chromatic', 'noise')


def encode(value):
    return (json.dumps(value, sort_keys=True, indent=2, allow_nan=False) + '\n').encode()


def write(path, value):
    path.write_bytes(encode(value))


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load(path):
    return json.loads(path.read_text())


def generate(public, private, seed):
    rng = random.Random(seed)
    public.mkdir(parents=True)
    private.mkdir(parents=True, mode=0o700)
    truth = {}
    number = 0
    for body in range(CASE_COUNT):
        mass = 10 ** rng.uniform(27.5, 30.0)
        rs = 2 * G * mass / C**2
        radius = rs / rng.uniform(0.03, 0.15)
        positions = [radius * x for x in (2.1, 3.2, 5.3, 8.7)]
        rb = radius * 30 if body % 2 else math.inf
        beta = 0.0003
        doppler = math.sqrt((1 + beta) / (1 - beta))

        def redshift(r):
            return math.sqrt((1 - rs / rb) / (1 - rs / r)) - 1

        for scenario in SCENARIOS:
            number += 1
            case = f'{number:03d}'
            scale = 1.04 if scenario == 'scale' else 1.0
            metadata = {'receiver': 'finite' if math.isfinite(rb) else 'infinity'}
            if math.isfinite(rb):
                metadata['receiver_radius_m'] = rb * scale
            data = {
                'schema': 'ciq-irp-1.4', 'mode': 'profile', 'synthetic': True,
                'metadata': metadata,
                'settings': {'anchor': 'line_A', 'g_si': None, 'samples': 0},
                'profile': [], 'surface': []
            }
            for i, r in enumerate(positions):
                for line in ('line_A', 'line_B'):
                    z = redshift(r)
                    if scenario == 'noise':
                        z += rng.gauss(0, SIGMA_Z)
                    data['profile'].append({
                        'profile_id': 'P', 'point_id': str(i), 'r_m': r * scale,
                        'line_id': line, 'z': z,
                        'sigma_z': SIGMA_Z if scenario == 'noise' else 0
                    })
            for line in ('line_A', 'line_B'):
                k = 1 + redshift(radius)
                if scenario in ('doppler', 'corrected') or (scenario == 'chromatic' and line == 'line_B'):
                    k *= doppler
                z = k - 1
                if scenario == 'noise':
                    z += rng.gauss(0, SIGMA_Z)
                row = {'case_id': 'surface', 'line_id': line, 'z': z,
                       'sigma_z': SIGMA_Z if scenario == 'noise' else 0}
                if scenario == 'corrected':
                    row['k_correction'] = doppler
                data['surface'].append(row)
            write(public / f'{case}.json', data)
            truth[case] = {'scenario': scenario, 'body': body, 'M_kg': mass,
                           'GM_m3_s2': G * mass, 'R_m': radius,
                           'receiver': metadata['receiver'],
                           'scale_factor': scale, 'doppler_factor': doppler}
    write(private / 'truth.json', {'seed': seed, 'G': G, 'cases': truth})
    write(public / 'seal.json', {
        'truth_sha256': digest(private / 'truth.json'),
        'input_sha256': {p.name: digest(p) for p in sorted(public.glob('[0-9]*.json'))},
        'engine_sha256': digest(ROOT / 'dist/engine.js'),
        'cli_sha256': digest(ROOT / 'cli.cjs'),
        'protocol_sha256': digest(Path(__file__)),
        'tolerances': {'exact_relative': REL_TOL, 'noise_pull_limit': 3,
                       'scale_relative': 1e-9, 'doppler_minimum_bias': 1e-4},
    })


def invert(public, output):
    seal = load(public / 'seal.json')
    if digest(ROOT / 'dist/engine.js') != seal['engine_sha256'] or digest(ROOT / 'cli.cjs') != seal['cli_sha256']:
        raise ValueError('Rechenkern oder CLI nach Versiegelung verändert')
    if digest(Path(__file__)) != seal['protocol_sha256']:
        raise ValueError('Protokoll nach Versiegelung verändert')
    output.mkdir(parents=True)
    records = {}
    if len(seal['input_sha256']) != CASE_COUNT * len(SCENARIOS):
        raise ValueError('Unerwartete Anzahl versiegelter Eingaben')
    for name, expected in seal['input_sha256'].items():
        path = public / name
        if digest(path) != expected:
            raise ValueError('Eingabe nach Versiegelung verändert: ' + name)
        result = output / name
        proc = subprocess.run(['node', str(ROOT / 'cli.cjs'), '--input', str(path),
                               '--output', str(result)], capture_output=True, text=True)
        if proc.returncode not in (0, 2) or not result.exists():
            raise RuntimeError(f'Inversion {name}: exit {proc.returncode}: {proc.stderr}')
        records[name] = {'sha256': digest(result), 'exit_code': proc.returncode}
    write(output / 'receipt.json', {
        'input_seal_sha256': digest(public / 'seal.json'),
        'results': records,
        'node_version': subprocess.check_output(['node', '--version'], text=True).strip(),
    })


def evaluate(public, private, output, report):
    seal_path = public / 'seal.json'
    receipt = load(output / 'receipt.json')
    seal = load(seal_path)
    if receipt['input_seal_sha256'] != digest(seal_path):
        raise ValueError('Eingabesiegel verändert')
    if digest(ROOT / 'dist/engine.js') != seal['engine_sha256'] or digest(Path(__file__)) != seal['protocol_sha256']:
        raise ValueError('Protokoll oder Rechenkern nach Inversion verändert')
    if digest(ROOT / 'cli.cjs') != seal['cli_sha256']:
        raise ValueError('CLI nach Inversion verändert')
    if set(receipt['results']) != set(seal['input_sha256']):
        raise ValueError('Ergebnisse unvollständig')
    for name, record in receipt['results'].items():
        if digest(public / name) != seal['input_sha256'][name] or digest(output / name) != record['sha256']:
            raise ValueError('Eingabe oder Ergebnis nach Inversion verändert: ' + name)
    if digest(private / 'truth.json') != seal['truth_sha256']:
        raise ValueError('Kontrollwerte nach Versiegelung verändert')
    # Truth is read only after every input and result has been frozen and verified.
    truth = load(private / 'truth.json')
    if {key + '.json' for key in truth['cases']} != set(receipt['results']):
        raise ValueError('Kontrollwerte und Ergebnisse unvollständig')
    rows = []
    for case, expected in sorted(truth['cases'].items()):
        filename = case + '.json'
        result = load(output / filename)
        estimate, surface = result['estimate'], result['surfaces'][0]
        gm = estimate['GM_m3_s2']
        radius = surface['R_m']
        mass = gm / truth['G']
        rel_gm = gm / expected['GM_m3_s2'] - 1
        rel_mass = mass / expected['M_kg'] - 1
        rel_radius = radius / expected['R_m'] - 1
        d21 = [x for x in result['diagnostics'] if x['id'].startswith('D21:')]
        scenario = expected['scenario']
        d21_pass = bool(d21) and all(x['passed'] for x in d21)
        passed_checks = all(x['passed'] for x in result['diagnostics'])
        no_g = estimate['M_kg'] is None and surface['M_kg'] is None and surface['rho_kg_m3'] is None
        pulls = None
        if scenario in ('exact', 'corrected'):
            passed = max(abs(rel_gm), abs(rel_mass), abs(rel_radius)) < REL_TOL and passed_checks
        elif scenario == 'scale':
            passed = abs(rel_gm - .04) < REL_TOL and abs(rel_radius - .04) < REL_TOL and d21_pass
        elif scenario == 'doppler':
            passed = abs(rel_gm) < REL_TOL and abs(rel_radius) > 1e-4 and d21_pass
        elif scenario == 'chromatic':
            passed = not d21_pass and result['status'] == 'PRUEFUNG_FEHLGESCHLAGEN'
        else:
            pulls = {
                'GM': (gm - expected['GM_m3_s2']) / result['uncertainty']['GM']['sigma'],
                'R': (radius - expected['R_m']) / result['uncertainty']['R:surface']['sigma'],
            }
            passed = all(abs(p) <= 3 for p in pulls.values())
        rows.append({
            'case': case, 'scenario': scenario, 'receiver': expected['receiver'],
            'verdict': 'PASS' if passed and no_g else 'FAIL',
            'engine_status': result['status'], 'all_diagnostics_pass': passed_checks,
            'd21_pass': d21_pass, 'no_G_outputs_null': no_g,
            'truth': {k: expected[k] for k in ('M_kg', 'GM_m3_s2', 'R_m')},
            'reconstructed': {'M_kg_from_external_G': mass, 'GM_m3_s2': gm, 'R_m': radius},
            'relative_errors': {'M': rel_mass, 'GM': rel_gm, 'R': rel_radius},
            'noise_pulls': pulls, 'input_sha256': seal['input_sha256'][filename],
            'result_sha256': receipt['results'][filename]['sha256'],
        })
    verdicts = [
        {'status': 'PASS' if all(x['verdict'] == 'PASS' for x in rows) else 'FAIL',
         'finding': 'Vordefinierte Inversions- und Gegenprobenkriterien'},
        {'status': 'FAIL',
         'finding': 'D21 als alleiniger Schutz gegen gemeinsame Doppler- oder räumliche Skalenfehler'},
        {'status': 'OFFEN',
         'finding': 'Empirische Bestätigung an unabhängigen realen Mehrpunkt-Spektraldaten'},
        {'status': 'OFFEN',
         'finding': 'Statistische Abdeckung und Robustheit bei unbekannten systematischen Fehlern'},
    ]
    write(report, {
        'description': 'Synthetischer modellinterner Blindtest; kein experimenteller Nachweis.',
        'protocol': {'separate_processes': True, 'os_isolation': False,
                     'limitation': 'SHA-256 ohne extern verankertes Siegel belegt weder Zeitpunkt noch Autorenschaft oder unbeobachtete Geheimhaltung; Prozesse laufen unter derselben Benutzerkennung.',
                     'generator': 'Python random.Random; vorwärts Schwarzschild-Rotverschiebung; seed nach Inversion veröffentlicht',
                     'noise': 'unabhängig normalverteilt in z, sigma=1e-8, lineare Unsicherheiten, keine Monte-Carlo-Ziehungen',
                     'no_G_in_engine': True, 'G_after_inversion': truth['G'], 'seed': truth['seed'],
                     'precommitted_seal': seal, 'inversion_receipt': receipt},
        'summary': {'cases': len(rows), 'passed': sum(r['verdict'] == 'PASS' for r in rows),
                    'failed': sum(r['verdict'] == 'FAIL' for r in rows)},
        'findings': verdicts, 'cases': rows,
    })
    return 0 if all(row['verdict'] == 'PASS' for row in rows) else 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stage', choices=['generate', 'invert', 'evaluate', 'run'])
    parser.add_argument('--public', type=Path)
    parser.add_argument('--private', type=Path)
    parser.add_argument('--output', type=Path)
    parser.add_argument('--report', type=Path)
    parser.add_argument('--seed', type=int)
    args = parser.parse_args()
    if args.stage == 'run':
        if any((args.public, args.private, args.output)) or args.report is None:
            parser.error('run benötigt --report und verwendet ein privates temporäres Arbeitsverzeichnis')
        with tempfile.TemporaryDirectory(prefix='ciq-blind-') as tmp:
            public, private, output = (str(Path(tmp) / n) for n in ('public', 'private', 'output'))
            commands = [
                ['generate', '--public', public, '--private', private],
                ['invert', '--public', public, '--output', output],
                ['evaluate', '--public', public, '--private', private, '--output', output,
                 '--report', str(args.report.resolve())],
            ]
            if args.seed is not None:
                commands[0] += ['--seed', str(args.seed)]
            for command in commands:
                command = [sys.executable, __file__] + command
                proc = subprocess.run(command)
                if proc.returncode:
                    return proc.returncode
        return 0
    if args.public is None:
        parser.error('--public benötigt')
    if args.stage == 'generate':
        if args.private is None or args.output is not None:
            parser.error('generate benötigt --private, aber kein --output')
        generate(args.public, args.private, args.seed if args.seed is not None else secrets.randbits(128))
    elif args.stage == 'invert':
        if args.output is None or args.private is not None or args.seed is not None:
            parser.error('invert benötigt --output, aber kein --private und keinen Seed')
        invert(args.public, args.output)
    else:
        if args.report is None or args.private is None or args.output is None or args.seed is not None:
            parser.error('evaluate benötigt --report, --private und --output')
        return evaluate(args.public, args.private, args.output, args.report)
    return 0


if __name__ == '__main__':
    sys.exit(main())
