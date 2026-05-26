import * as all from '@whiskeysockets/baileys';
console.log('Named exports:', Object.keys(all));
import def from '@whiskeysockets/baileys';
console.log('Default export type:', typeof def);
if (def) console.log('Default export keys:', Object.keys(def));
