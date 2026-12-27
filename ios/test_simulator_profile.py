"""Regression checks for runtime selection. No boot or app launch is required."""
import unittest

from simulator_profile import choose


class SimulatorProfileTests(unittest.TestCase):
    def setUp(self):
        self.inventory = {'runtimes': [], 'devices': {}}
        for version, build in [('18.6', '22G86'), ('26.3.1', '23D8133'), ('27.3', '24C64')]:
            key = 'com.apple.CoreSimulator.SimRuntime.iOS-' + version.replace('.', '-')
            self.inventory['runtimes'].append(dict(identifier=key, version=version,
                                                   buildversion=build, isAvailable=True))
            self.inventory['devices'][key] = [
                dict(name='iPhone', deviceTypeIdentifier=build, isAvailable=True, state='Shutdown')
            ]

    def test_latest(self):
        self.assertEqual(choose(self.inventory, 'iPhone', 'arm64')[0], '24C64')

    def test_skip_affected_runtime(self):
        self.inventory['runtimes'].pop()
        self.assertEqual(choose(self.inventory, 'iPhone', 'arm64')[0], '22G86')

    def test_no_safe_runtime(self):
        self.inventory['runtimes'] = self.inventory['runtimes'][1:2]
        with self.assertRaisesRegex(SystemExit, '23D8133'):
            choose(self.inventory, 'iPhone', 'arm64')

    def test_existing_device(self):
        for state in ['Booting', 'Booted', 'Shutting Down']:
            next(iter(self.inventory['devices'].values()))[0]['state'] = state
            with self.assertRaisesRegex(SystemExit, '已有模拟器'):
                choose(self.inventory, 'iPhone', 'arm64')


if __name__ == '__main__':
    unittest.main()
