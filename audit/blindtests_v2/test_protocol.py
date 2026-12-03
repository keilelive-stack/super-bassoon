#!/usr/bin/env python3
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HERE = Path(__file__).resolve().parent
SCRIPT = HERE / 'protocol.py'


class ProtocolTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        self.public, self.private, self.output = (root / n for n in ('public', 'private', 'output'))
        self.report = root / 'report.json'
        self.call('generate', '--public', self.public, '--private', self.private)

    def call(self, *args, success=True):
        run = subprocess.run([sys.executable, str(SCRIPT), *map(str, args)],
                             text=True, capture_output=True)
        self.assertEqual(run.returncode == 0, success, run.stderr)
        return run

    def invert(self):
        self.call('invert', '--public', self.public, '--output', self.output)

    def compare(self, success=True):
        return self.call('compare', '--public', self.public, '--private', self.private,
                         '--output', self.output, '--report', self.report, success=success)

    def test_isolation_and_results(self):
        config = json.loads((HERE / 'positions.json').read_text())
        data = json.loads((self.public / 'profile_surface.json').read_text())
        self.assertEqual(sorted({x['r_m'] for x in data['profile']}), config['positionen_m'])
        self.assertFalse(any(key in data for key in ('seed', 'M_kg', 'R_m', 'mass_kg', 'body_radius_m')))
        self.assertEqual(json.loads((self.public / 'profile_only.json').read_text())['surface'], [])
        self.call('invert', '--public', self.public, '--private', self.private,
                  '--output', self.output, success=False)
        self.invert()
        self.compare()
        report = json.loads(self.report.read_text())
        self.assertEqual(report['surface_case']['verdict'], 'PASS')
        self.assertEqual(report['no_surface_case']['verdict'], 'PASS')
        self.assertEqual(report['no_surface_case']['R_status'], 'NICHT BESTIMMBAR')
        self.assertIsNone(report['no_surface_case']['R_m'])
        self.assertFalse(report['no_surface_case']['core_produced_GM'])

    def test_input_tampering_is_rejected(self):
        with (self.public / 'profile_surface.json').open('a') as f:
            f.write(' ')
        result = self.call('invert', '--public', self.public, '--output', self.output, success=False)
        self.assertIn('Eingabe nach Versiegelung verändert', result.stderr)

    def test_output_and_control_tampering_are_rejected(self):
        self.invert()
        truth = self.private / 'control.json'
        with truth.open('a') as f:
            f.write(' ')
        self.assertIn('Kontrollwerte nach Versiegelung verändert', self.compare(False).stderr)
        truth.write_bytes(truth.read_bytes()[:-1])
        with (self.output / 'profile_only.stderr').open('a') as f:
            f.write(' ')
        self.assertIn('Ergebnis nach Inversion verändert', self.compare(False).stderr)


if __name__ == '__main__':
    unittest.main()
