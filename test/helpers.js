import fs from 'node:fs'; import path from 'node:path';
export const root = path.resolve(import.meta.dirname, '..');
export const io = (assets = {}) => ({ asset: async (r) => assets[r] || null, own: async (p) => new Uint8Array(fs.readFileSync(path.join(root, p))) });
export const text = (b) => new TextDecoder().decode(b);
