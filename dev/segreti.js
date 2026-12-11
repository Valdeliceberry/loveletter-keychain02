// Link personali e chiavi delle notifiche: creati una volta sola, in data/segreti.json.
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import { generateVAPIDKeys } from 'web-push';

const FILE = new URL('../data/segreti.json', import.meta.url);
if (!fs.existsSync(FILE)) {
  const token = () => randomBytes(18).toString('base64url');
  const persona = () => ({ invito: token(), portachiavi: token() });
  fs.mkdirSync(new URL('.', FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify({ giulia: persona(), leo: persona(), vapid: generateVAPIDKeys() }));
}
export const segreti = JSON.parse(fs.readFileSync(FILE, 'utf8'));
