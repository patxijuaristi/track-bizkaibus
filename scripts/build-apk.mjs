// Builds the signed app on this computer.
//   npm run build-apk    an APK, to install directly
//   npm run build-play   the same APK and the bundle (AAB) for Google Play
//
// The signing certificate and the Google Maps key are kept outside the repo, in
// ~/.config/track-bizkaibus (create the certificate with `npm run create-keystore`):
//   release.keystore   signing certificate
//   secrets.env        KEYSTORE_PASSWORD=... and GOOGLE_MAPS_API_KEY=...
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseEnv } from 'node:util';

export const SECRETS_DIR = path.join(homedir(), '.config', 'track-bizkaibus');
export const KEYSTORE = path.join(SECRETS_DIR, 'release.keystore');
export const SECRETS_FILE = path.join(SECRETS_DIR, 'secrets.env');
export const KEY_ALIAS = 'release';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

function run(command, args, { cwd = ROOT, env = {} } = {}) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed (exit code ${result.status})`);
}

function findApksigner() {
  const sdk = process.env.ANDROID_HOME;
  if (!sdk) throw new Error('ANDROID_HOME is not set');
  const tools = path.join(sdk, 'build-tools');
  const [latest] = readdirSync(tools)
    .filter((version) => existsSync(path.join(tools, version, 'apksigner')))
    .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  if (!latest) throw new Error(`There is no apksigner in ${tools}`);
  return path.join(tools, latest, 'apksigner');
}

/**
 * The generated Android project signs with the public debug certificate, so this
 * replaces that signature with ours and checks the result.
 */
function sign(input, output, password) {
  const apksigner = findApksigner();
  // In the environment, so the password does not show in the process list.
  const env = { KEYSTORE_PASSWORD: password };
  const keystore = ['--ks', KEYSTORE, '--ks-key-alias', KEY_ALIAS];
  run(apksigner, ['sign', ...keystore, '--ks-pass', 'env:KEYSTORE_PASSWORD', '--out', output, input], { env });

  const read = (command, args) =>
    execFileSync(command, args, { encoding: 'utf8', env: { ...process.env, ...env } });
  const actual = /certificate SHA-1 digest: ([0-9a-f]+)/.exec(
    read(apksigner, ['verify', '--print-certs', output]),
  )?.[1];
  if (!actual || actual !== ourFingerprint(password)) throw new Error('The APK is not signed with our certificate');
}

/** SHA-1 of our certificate, as lowercase hexadecimal. */
function ourFingerprint(password) {
  const text = execFileSync(
    'keytool',
    ['-list', '-v', '-keystore', KEYSTORE, '-alias', KEY_ALIAS, '-storepass:env', 'KEYSTORE_PASSWORD'],
    { encoding: 'utf8', env: { ...process.env, KEYSTORE_PASSWORD: password } },
  );
  return readSha1(text);
}

const readSha1 = (text) =>
  /SHA1: ([0-9A-F:]+)/.exec(text)?.[1].replaceAll(':', '').toLowerCase();

/** Same as `sign`, for a bundle. Google Play only accepts bundles with our signature. */
function signBundle(input, output, password) {
  copyFileSync(input, output);
  // Without the debug signature, or the bundle would have two.
  run('zip', ['-q', '-d', output, 'META-INF/MANIFEST.MF', 'META-INF/*.SF', 'META-INF/*.RSA']);
  run(
    'jarsigner',
    ['-keystore', KEYSTORE, '-storepass:env', 'KEYSTORE_PASSWORD', '-digestalg', 'SHA-256', output, KEY_ALIAS],
    { env: { KEYSTORE_PASSWORD: password } },
  );
  run('jarsigner', ['-verify', output]);
  const certificates = execFileSync('keytool', ['-printcert', '-jarfile', output], { encoding: 'utf8' });
  if (certificates.match(/SHA1: /g)?.length !== 1 || readSha1(certificates) !== ourFingerprint(password)) {
    throw new Error('The bundle is not signed only with our certificate');
  }
}

function build({ forPlay }) {
  if (!existsSync(KEYSTORE) || !existsSync(SECRETS_FILE)) {
    throw new Error('There is no signing certificate. Run: npm run create-keystore');
  }
  const secrets = parseEnv(readFileSync(SECRETS_FILE, 'utf8'));
  const mapsKey = process.env.GOOGLE_MAPS_API_KEY || secrets.GOOGLE_MAPS_API_KEY;
  if (!secrets.KEYSTORE_PASSWORD) throw new Error(`KEYSTORE_PASSWORD is missing in ${SECRETS_FILE}`);
  if (!mapsKey) {
    throw new Error(`GOOGLE_MAPS_API_KEY is missing in ${SECRETS_FILE}: the map would be blank`);
  }

  // Prebuild also rewrites the scripts in package.json, which this project does not want.
  const packageFile = path.join(ROOT, 'package.json');
  const packageJson = readFileSync(packageFile);
  try {
    run('npx', ['expo', 'prebuild', '--platform', 'android', '--clean', '--no-install'], {
      env: { GOOGLE_MAPS_API_KEY: mapsKey, CI: '1' },
    });
  } finally {
    writeFileSync(packageFile, packageJson);
  }

  const android = path.join(ROOT, 'android');
  run(
    'sh',
    [
      'gradlew',
      'assembleRelease',
      ...(forPlay ? ['bundleRelease'] : []),
      '--no-daemon',
      '--max-workers=3',
      // Most phones are 64-bit, but many older Samsung tablets run 32-bit Android.
      `-PreactNativeArchitectures=${process.env.APK_ARCHITECTURES || 'arm64-v8a,armeabi-v7a'}`,
    ],
    {
      cwd: android,
      env: {
        NODE_ENV: 'production',
        GOOGLE_MAPS_API_KEY: mapsKey,
      },
    },
  );

  const { version } = JSON.parse(readFileSync(path.join(ROOT, 'app.json'), 'utf8')).expo;
  const outputs = path.join(android, 'app/build/outputs');
  const name = path.join(ROOT, 'dist', `buses-bizkaia-${version}`);
  mkdirSync(path.dirname(name), { recursive: true });
  sign(path.join(outputs, 'apk/release/app-release.apk'), `${name}.apk`, secrets.KEYSTORE_PASSWORD);
  console.log(`\nAPK ready: ${name}.apk`);
  if (forPlay) {
    signBundle(path.join(outputs, 'bundle/release/app-release.aab'), `${name}.aab`, secrets.KEYSTORE_PASSWORD);
    console.log(`Bundle for Google Play ready: ${name}.aab`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    build({ forPlay: process.argv.includes('--play') });
  } catch (error) {
    console.error(`\n${error.message}`);
    process.exit(1);
  }
}
