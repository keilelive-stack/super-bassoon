#!/usr/bin/env python3
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).with_name('blind_irp.py')


class BlindProtocolTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        root = Path(self.tmp.name)
        self.public, self.private, self.output = (root / x for x in ('public', 'private', 'output'))
        self.report = root / 'report.json'
        self.call('generate', '--public', self.public, '--private', self.private, '--seed', 7654)

    def call(self, *args, ok=True):
        result = subprocess.run([sys.executable, str(SCRIPT), *map(str, args)],
                                capture_output=True, text=True)
        if ok:
            self.assertEqual(result.returncode, 0, result.stderr)
        else:
            self.assertNotEqual(result.returncode, 0)
        return result

    def test_inputs_do_not_include_truth_and_inverter_never_receives_private_path(self):
        data = json.loads((self.public / '001.json').read_text())
        self.assertEqual(set(data), {'schema', 'mode', 'synthetic', 'metadata',
                                    'settings', 'profile', 'surface'})
        self.assertIsNone(data['settings']['g_si'])
        self.assertFalse(any(k in data for k in ('M_kg', 'R_m', 'mass_kg', 'body_radius_m', 'comparisons')))
        self.call('invert', '--public', self.public, '--output', self.output)
        self.assertEqual(len(json.loads((self.output / 'receipt.json').read_text())['results']), 24)
        result = subprocess.run([sys.executable, str(SCRIPT), 'evaluate', '--public', str(self.public),
                                 '--private', str(self.private), '--output', str(self.output),
                                 '--report', str(self.report)], capture_output=True, text=True)
        # A nonzero result may mean a genuine predeclared statistical failure.
        self.assertIn(result.returncode, (0, 1))
        self.assertTrue(self.report.exists(), result.stderr)
        self.assertEqual(json.loads(self.report.read_text())['summary']['cases'], 24)

    def test_input_tampering_is_rejected_before_inversion(self):
        with (self.public / '001.json').open('a') as f:
            f.write(' ')
        result = self.call('invert', '--public', self.public, '--output', self.output, ok=False)
        self.assertIn('Eingabe nach Versiegelung verändert', result.stderr)

    def test_truth_and_result_tampering_are_rejected(self):
        self.call('invert', '--public', self.public, '--output', self.output)
        truth = self.private / 'truth.json'
        with truth.open('a') as f:
            f.write(' ')
        result = self.call('evaluate', '--public', self.public, '--private', self.private,
                           '--output', self.output, '--report', self.report, ok=False)
        self.assertIn('Kontrollwerte nach Versiegelung verändert', result.stderr)
        truth.write_bytes(truth.read_bytes()[:-1])
        with (self.output / '001.json').open('a') as f:
            f.write(' ')
        result = self.call('evaluate', '--public', self.public, '--private', self.private,
                           '--output', self.output, '--report', self.report, ok=False)
        self.assertIn('Ergebnis nach Inversion verändert', result.stderr)


if __name__ == '__main__':
    unittest.main()
