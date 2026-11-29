import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

export type GatewaySettings = { merchantUpiId: string; merchantName: string; imapHost: string; imapPort: number; imapSecure: boolean; imapEmail: string; imapPassword: string; pollIntervalSeconds: number };
const file = path.join(process.cwd(), 'data', 'gateway-settings.enc');
function key() {
  const raw = process.env.SETTINGS_ENCRYPTION_KEY || '';
  if (!/^[a-fA-F0-9]{64}$/.test(raw)) throw new Error('SETTINGS_ENCRYPTION_KEY must be 64 hex characters (32 bytes).');
  return Buffer.from(raw, 'hex');
}
function encrypt(value: GatewaySettings) {
  const iv = crypto.randomBytes(12); const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return JSON.stringify({ iv: iv.toString('hex'), tag: cipher.getAuthTag().toString('hex'), data: data.toString('hex') });
}
function decrypt(value: string): GatewaySettings {
  const box = JSON.parse(value); const decipher = crypto.createDecipheriv('aes-256-gcm', key(), Buffer.from(box.iv, 'hex'));
  decipher.setAuthTag(Buffer.from(box.tag, 'hex'));
  return JSON.parse(Buffer.concat([decipher.update(Buffer.from(box.data, 'hex')), decipher.final()]).toString('utf8'));
}
export async function readSettings(): Promise<GatewaySettings> {
  try { return decrypt(await fs.readFile(file, 'utf8')); } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
    return { merchantUpiId: process.env.DEFAULT_UPI_ID || '', merchantName: process.env.DEFAULT_UPI_NAME || 'Xorvila Merchant', imapHost: 'imap.gmail.com', imapPort: 993, imapSecure: true, imapEmail: process.env.GMAIL_ADDRESS || '', imapPassword: process.env.GMAIL_APP_PASSWORD || '', pollIntervalSeconds: 30 };
  }
}
export async function writeSettings(settings: GatewaySettings) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.tmp`; await fs.writeFile(temp, encrypt(settings), { mode: 0o600 }); await fs.rename(temp, file);
}
