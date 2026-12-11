// npm run link                             → link per provare sul computer
// npm run link -- https://xxx.vercel.app   → link veri
import { segreti } from './segreti.js';
const base = (process.argv[2] || 'http://localhost:4321').replace(/\/+$/, '');
for (const [k, nome] of [['giulia', 'Giulia'], ['leo', 'Leo']]) {
  console.log(`\n${nome}\n  per entrare nell'app:    ${base}/entra/${segreti[k].invito}\n  da scrivere nel suo NFC: ${base}/t/${segreti[k].portachiavi}`);
}
