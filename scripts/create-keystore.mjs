// Creates the signing certificate once and prints its SHA-1 fingerprint, which is
// public and is needed to restrict the Google Maps key. It never replaces a
// certificate: without the original one, installed apps cannot be updated.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

import { KEY_ALIAS, KEYSTORE, SECRETS_DIR, SECRETS_FILE } from './build-apk.mjs';

const keytool = (args, password) =>
  execFileSync('keytool', args, {
    env: { ...process.env, KEYSTORE_PASSWORD: password },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });

if (!existsSync(KEYSTORE)) {
  if (existsSync(SECRETS_FILE)) {
    throw new Error(`${SECRETS_FILE} exists but the certificate does not. Restore it from a backup.`);
  }
  mkdirSync(SECRETS_DIR, { recursive: true, mode: 0o700 });
  const password = randomBytes(24).toString('hex');
  writeFileSync(SECRETS_FILE, `KEYSTORE_PASSWORD=${password}\nGOOGLE_MAPS_API_KEY=\n`, {
    mode: 0o600,
    flag: 'wx',
  });
  keytool(
    [
      ...['-genkeypair', '-keystore', KEYSTORE, '-storetype', 'PKCS12', '-alias', KEY_ALIAS],
      ...['-keyalg', 'RSA', '-keysize', '4096', '-validity', '10000'],
      ...['-dname', 'CN=Bizkaibus Mapa', '-storepass:env', 'KEYSTORE_PASSWORD'],
    ],
    password,
  );
  chmodSync(KEYSTORE, 0o600);
  console.log(`Certificate created. Back up this folder: ${SECRETS_DIR}`);
}

const { KEYSTORE_PASSWORD } = parseEnv(readFileSync(SECRETS_FILE, 'utf8'));
const details = keytool(
  ['-list', '-v', '-keystore', KEYSTORE, '-alias', KEY_ALIAS, '-storepass:env', 'KEYSTORE_PASSWORD'],
  KEYSTORE_PASSWORD,
);
console.log(`SHA-1: ${/SHA1: ([0-9A-F:]+)/.exec(details)[1]}`);
