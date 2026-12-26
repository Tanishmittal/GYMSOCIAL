// Start Metro for the two local Android emulators without exposing it on the LAN.
const { execFileSync, spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');

const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT ||
  path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk');
const binary = path.join(sdk, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
const adb = (...args) => execFileSync(existsSync(binary) ? binary : 'adb', args, { encoding: 'utf8' });
const app = 'com.gymsocial.app.dev';
const url = 'http://127.0.0.1:8081';

async function main() {
  const devices = [...adb('devices').matchAll(/^(emulator-\d+)\s+device\b/gm)].map(m => m[1]);
  if (devices.length !== 2) throw new Error('Start exactly two Android emulators first.');
  for (const serial of devices) {
    if (!adb('-s', serial, 'shell', 'pm', 'list', 'packages', app).split(/\s+/).includes('package:' + app)) {
      throw new Error('Install the GymSocial Dev APK on ' + serial + ' first.');
    }
  }
  const running = await fetch(url + '/status').catch(() => null);
  if (running) throw new Error('Port 8081 is already in use. Stop the existing server first.');
  const metro = spawn(process.execPath, [
    require.resolve('expo/bin/cli'), 'start', '--dev-client', '--localhost',
    '--port', '8081', '--scheme', 'gymsocial-dev', '--max-workers', '2',
  ], { stdio: 'inherit', env: { ...process.env, APP_VARIANT: 'development' } });
  metro.on('exit', code => { process.exitCode = code ?? 1; });
  try {
    for (let i = 0; i < 120; i++) {
      await delay(1000);
      if (metro.exitCode !== null || metro.signalCode) return;
      const status = await fetch(url + '/status').then(r => r.text()).catch(() => '');
      if (!status.includes('packager-status:running')) continue;
      for (const serial of devices) {
        adb('-s', serial, 'reverse', 'tcp:8081', 'tcp:8081');
        const link = 'gymsocial-dev://expo-development-client/?url=' + encodeURIComponent(url);
        console.log(serial, adb('-s', serial, 'shell', 'am', 'start', '-a',
          'android.intent.action.VIEW', '-d', link, '-p', app));
      }
      return;
    }
    throw new Error('Metro did not become ready within two minutes.');
  } catch (error) {
    metro.kill();
    throw error;
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
