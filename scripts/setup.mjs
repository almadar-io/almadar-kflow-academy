#!/usr/bin/env node
/**
 * One-time setup for a KFlow on your own machine: writes .env (the Postgres password, the password
 * pepper and the sign-in signing key) and puts the signing key's public half into kflow-auth.lolo.
 * An existing .env is kept; delete it to start over (every account then has to sign up again).
 *
 * Usage: node scripts/setup.mjs
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const envFile = path.join(root, '.env');
const authFile = path.join(root, 'lolo/kflow/organisms/kflow-auth.lolo');

if (fs.existsSync(envFile)) {
  console.log('.env already exists; keeping it.');
  process.exit(0);
}

const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
const pem = privateKey.export({ type: 'pkcs8', format: 'pem' });
const jwk = publicKey.export({ format: 'jwk' });
const example = fs.readFileSync(path.join(root, '.env.example'), 'utf8');
const env = example
  .replace(/^POSTGRES_PASSWORD=.*$/m, `POSTGRES_PASSWORD=${crypto.randomBytes(24).toString('hex')}`)
  .replace(/^AUTH_PASSWORD_SALT=.*$/m, `AUTH_PASSWORD_SALT=${crypto.randomBytes(32).toString('hex')}`)
  .replace(/^AUTH_ISSUER_SIGNING_KEY=.*$/m, `AUTH_ISSUER_SIGNING_KEY="${pem.trim().split('\n').join('\\n')}"`);
fs.writeFileSync(envFile, env, { mode: 0o600 });

const auth = fs.readFileSync(authFile, 'utf8')
  .replace(/keyX: ".*"/, `keyX: "${jwk.x}"`)
  .replace(/keyY: ".*"/, `keyY: "${jwk.y}"`);
fs.writeFileSync(authFile, auth);
console.log('Wrote .env and the public key in lolo/kflow/organisms/kflow-auth.lolo.');
console.log('Next, with your own model server: set LLM_HOST in .env, then docker compose up --build -d');
console.log('Or with the bundled Ollama: docker compose --profile ollama up --build -d (then pull the models, see the README)');
