#!/usr/bin/env node
/**
 * Encrypts the hidden layer.
 *
 *   ghost/ghost.source.json   (readable; git-ignored, stays on your machine)
 *        │  PBKDF2-SHA256 (150k) → AES-256-GCM
 *        ▼
 *   lib/shell/ghost-blob.json (ciphertext; safe to commit and publish)
 *
 * The terminal decrypts it in the browser with WebCrypto, using the password typed at
 * `ssh ghost@localhost -p 1337`. The puzzle's ~/.ghost/key file is the base64 of the passphrase.
 *
 * Usage: npm run ghost:encrypt
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pbkdf2Sync, randomBytes, createCipheriv } from 'node:crypto';

const SRC = 'ghost/ghost.source.json';
if (!existsSync(SRC)) {
  console.error(`missing ${SRC}. Copy ghost/ghost.source.example.json to ${SRC} and fill it in.`);
  process.exit(1);
}
const { passphrase, data } = JSON.parse(readFileSync(SRC, 'utf8'));
if (!passphrase || !data) { console.error('source needs "passphrase" and "data"'); process.exit(1); }

const n = 150000;
const salt = randomBytes(16);
const iv = randomBytes(12);
const key = pbkdf2Sync(passphrase.trim(), salt, n, 32, 'sha256');
const cipher = createCipheriv('aes-256-gcm', key, iv);
const ct = Buffer.concat([cipher.update(JSON.stringify(data), 'utf8'), cipher.final(), cipher.getAuthTag()]); // WebCrypto expects ciphertext‖tag

const blob = {
  s: salt.toString('base64'),
  i: iv.toString('base64'),
  c: ct.toString('base64'),
  n,
  key: Buffer.from(passphrase + '\n').toString('base64'),
};
writeFileSync('lib/shell/ghost-blob.json', JSON.stringify(blob) + '\n');
console.log(`encrypted ${Object.values(data).flat().length} entries → lib/shell/ghost-blob.json`);
