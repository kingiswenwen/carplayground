"""Choose an idle host and a compatible runtime before creating a test device."""
import json
import platform
import sys


def choose(inventory, kind, arch):
    devices = inventory['devices']
    if any(d.get('state') in ('Booting', 'Booted', 'Shutting Down')
           for group in devices.values() for d in group):
        raise SystemExit('已有模拟器正在运行或切换状态，本次不启动新设备。')
    runtimes = sorted(inventory['runtimes'],
                      key=lambda r: tuple(map(int, r['version'].split('.'))), reverse=True)
    for runtime in runtimes:
        key = runtime['identifier']
        if '.iOS-' not in key or not runtime.get('isAvailable'):
            continue
        # All 26 WebContent crashes on the affected Mac used this arm64 build.
        if arch == 'arm64' and runtime.get('buildversion') == '23D8133':
            continue
        for device in devices.get(key, []):
            if (device.get('isAvailable') and device['name'].startswith(kind)
                    and device.get('deviceTypeIdentifier')):
                return device['deviceTypeIdentifier'], key
    raise SystemExit(f'没有适用的 {kind} 模拟器。请安装其他可用的 iOS 运行时，避开 23D8133。')


if __name__ == '__main__':
    print(*choose(json.load(sys.stdin), sys.argv[1], platform.machine()))
