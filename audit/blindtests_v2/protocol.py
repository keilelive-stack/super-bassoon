#!/usr/bin/env python3
"""Three-stage synthetic profile challenge; outputs are not empirically measured."""
import argparse
import copy
import hashlib
import json
import math
from pathlib import Path
import random
import secrets
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
CLI = ROOT / 'cli.cjs'
ENGINE = ROOT / 'dist' / 'engine.js'
CONFIG = HERE / 'positions.json'
G = 6.67430e-11
C = 299792458
TOL = 1e-9
INPUTS = ('profile_surface.json', 'profile_only.json')
OUTPUTS = ('profile_surface.stdout', 'profile_surface.stderr',
           'profile_only.stdout', 'profile_only.stderr')


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write(path, obj):
    path.write_text(json.dumps(obj, indent=2, sort_keys=True, allow_nan=False) + '\n')


def read(path):
    return json.loads(path.read_text())


def generate(public, private):
    # Read the fixed coordinate configuration before selecting any target.
    config = read(CONFIG)
    positions = config['positionen_m']
    mass_min, mass_max = config['zulaessige_masse_kg']
    radius_min, radius_max = config['zulaessiger_koerperradius_m']
    if not (len(positions) >= 3 and sorted(set(positions)) == positions
            and 0 < mass_min < mass_max and 0 < radius_min < radius_max < positions[0]
            and 2 * G * mass_max / C**2 < radius_min
            and config['empfangsreferenz'] == 'infinity'):
        raise ValueError('Unzulässiger Bereich oder Messpositionen')
    config_hash = digest(CONFIG)
    public.mkdir(parents=True, exist_ok=False)
    private.mkdir(parents=True, exist_ok=False, mode=0o700)
    seed = secrets.randbits(256)
    rng = random.Random(seed)
    mass = rng.uniform(mass_min, mass_max)
    radius = rng.uniform(radius_min, radius_max)
    rs = 2 * G * mass / C**2

    def z(r):
        return 1 / math.sqrt(1 - rs / r) - 1

    data = {'schema': 'ciq-irp-1.4', 'mode': 'profile', 'synthetic': True,
            'metadata': {'receiver': 'infinity'},
            'settings': {'anchor': 'A', 'g_si': None, 'samples': 0},
            'profile': [], 'surface': []}
    for i, r in enumerate(positions):
        for line in ('A', 'B'):
            data['profile'].append({'profile_id': 'P', 'point_id': str(i),
                                    'r_m': r, 'line_id': line, 'z': z(r), 'sigma_z': 0})
    for line in ('A', 'B'):
        data['surface'].append({'case_id': 'S', 'line_id': line, 'z': z(radius), 'sigma_z': 0})
    profile_only = copy.deepcopy(data)
    profile_only['surface'] = []
    write(public / INPUTS[0], data)
    write(public / INPUTS[1], profile_only)
    write(private / 'control.json', {'seed': seed, 'M_kg': mass, 'R_m': radius,
                                    'GM_m3_s2': G * mass, 'G_si': G})
    write(public / 'input_seal.json', {
        'config_sha256': config_hash, 'protocol_sha256': digest(Path(__file__)),
        'engine_sha256': digest(ENGINE), 'cli_sha256': digest(CLI),
        'control_sha256': digest(private / 'control.json'),
        'inputs_sha256': {name: digest(public / name) for name in INPUTS},
        'relative_tolerance': TOL,
    })


def verify_input(public):
    seal = read(public / 'input_seal.json')
    for key, path in [('config_sha256', CONFIG), ('protocol_sha256', Path(__file__)),
                      ('engine_sha256', ENGINE), ('cli_sha256', CLI)]:
        if digest(path) != seal[key]:
            raise ValueError('Datei nach Eingabesiegel verändert: ' + key)
    if set(seal['inputs_sha256']) != set(INPUTS):
        raise ValueError('Eingabesiegel unvollständig')
    for name in INPUTS:
        if digest(public / name) != seal['inputs_sha256'][name]:
            raise ValueError('Eingabe nach Versiegelung verändert: ' + name)
    return seal


def invert(public, output):
    verify_input(public)
    output.mkdir(parents=True, exist_ok=False)
    exit_codes = {}
    for name in INPUTS:
        stem = Path(name).stem
        proc = subprocess.run(['node', str(CLI), '--input', str(public / name)],
                              capture_output=True)
        (output / (stem + '.stdout')).write_bytes(proc.stdout)
        (output / (stem + '.stderr')).write_bytes(proc.stderr)
        exit_codes[stem] = proc.returncode
    write(output / 'result_seal.json', {
        'input_seal_sha256': digest(public / 'input_seal.json'),
        'outputs_sha256': {name: digest(output / name) for name in OUTPUTS},
        'exit_codes': exit_codes,
        'node_version': subprocess.check_output(['node', '--version'], text=True).strip(),
    })


def compare(public, private, output, report):
    seal = verify_input(public)
    receipt = read(output / 'result_seal.json')
    if receipt['input_seal_sha256'] != digest(public / 'input_seal.json'):
        raise ValueError('Eingabesiegel nach Inversion verändert')
    if set(receipt['outputs_sha256']) != set(OUTPUTS):
        raise ValueError('Ergebnissiegel unvollständig')
    for name in OUTPUTS:
        if digest(output / name) != receipt['outputs_sha256'][name]:
            raise ValueError('Ergebnis nach Inversion verändert: ' + name)
    if digest(private / 'control.json') != seal['control_sha256']:
        raise ValueError('Kontrollwerte nach Versiegelung verändert')
    # No control or seed is read by this stage until both inputs and outputs verify.
    control = read(private / 'control.json')
    result = read(output / 'profile_surface.stdout')
    error = read(output / 'profile_only.stderr')
    gm = result['estimate']['GM_m3_s2']
    radius = result['surfaces'][0]['R_m']
    mass = gm / control['G_si']
    relative = {'GM': gm / control['GM_m3_s2'] - 1,
                'R': radius / control['R_m'] - 1,
                'M': mass / control['M_kg'] - 1}
    exact = (receipt['exit_codes']['profile_surface'] == 0
             and result['status'] == 'SYNTHETISCH_BESTANDEN'
             and all(d['passed'] for d in result['diagnostics'])
             and result['estimate']['M_kg'] is None
             and result['surfaces'][0]['rho_kg_m3'] is None
             and all(abs(v) < seal['relative_tolerance'] for v in relative.values()))
    no_surface = (receipt['exit_codes']['profile_only'] == 1
                  and error.get('status') == 'NICHT_AUSWERTBAR'
                  and error.get('message') == 'Getrenntes Oberflächenspektrum fehlt.'
                  and not (output / 'profile_only.stdout').read_bytes())
    write(report, {
        'control': control,
        'reconstruction': {'GM_m3_s2': gm, 'R_m': radius, 'M_kg_from_external_G': mass},
        'relative_errors': relative,
        'surface_case': {'verdict': 'PASS' if exact else 'FAIL',
                         'diagnostics_passed': sum(d['passed'] for d in result['diagnostics']),
                         'diagnostics_total': len(result['diagnostics'])},
        'no_surface_case': {'verdict': 'PASS' if no_surface else 'FAIL',
                            'R_status': 'NICHT BESTIMMBAR' if no_surface else 'OFFEN', 'R_m': None,
                            'core_error': error, 'core_produced_GM': False},
        'findings': [
            {'status': 'PASS' if exact else 'FAIL', 'finding': 'Modellinterne Rekonstruktion'},
            {'status': 'PASS' if no_surface else 'FAIL', 'finding': 'Fehlende Oberfläche wird zurückgewiesen; R nicht bestimmbar'},
            {'status': 'OFFEN', 'finding': 'Empirische Bestätigung, Rauschen und systematische Fehler'},
        ],
        'input_seal_sha256': digest(public / 'input_seal.json'),
        'result_seal_sha256': digest(output / 'result_seal.json'),
    })
    return 0 if exact and no_surface else 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stage', choices=('generate', 'invert', 'compare'))
    parser.add_argument('--public', type=Path, required=True)
    parser.add_argument('--private', type=Path)
    parser.add_argument('--output', type=Path)
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()
    if args.stage == 'generate':
        if args.private is None or args.output is not None or args.report is not None:
            parser.error('generate benötigt nur --public und --private')
        generate(args.public, args.private)
    elif args.stage == 'invert':
        if args.output is None or args.private is not None or args.report is not None:
            parser.error('invert benötigt nur --public und --output')
        invert(args.public, args.output)
    else:
        if args.private is None or args.output is None or args.report is None:
            parser.error('compare benötigt --public, --private, --output und --report')
        return compare(args.public, args.private, args.output, args.report)
    return 0


if __name__ == '__main__':
    sys.exit(main())
