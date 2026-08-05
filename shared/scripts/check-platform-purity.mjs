// Verifica que shared/src no use APIs exclusivas de una plataforma.
// El tsconfig incluye la lib "DOM" solo para fetch/FormData (que existen tambien
// en React Native), asi que TypeScript por si solo no atajaria un localStorage.
// Este script cubre ese hueco.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const srcDir = join(root, 'src');

const BANNED = [
  { pattern: /\blocalStorage\b/, hint: 'usa el puerto KeyValueStorage' },
  { pattern: /\bsessionStorage\b/, hint: 'usa el puerto KeyValueStorage' },
  { pattern: /\bdocument\./, hint: 'no hay DOM en React Native' },
  { pattern: /\bwindow\./, hint: 'no hay window en React Native' },
  { pattern: /\bimport\.meta\.env\b/, hint: 'usa ClientConfig inyectada' },
  { pattern: /\bHTML[A-Za-z]*Element\b/, hint: 'tipo del DOM; que lo maneje cada app' },
  { pattern: /\bnew Audio\b/, hint: 'usa el puerto SoundPlayer' },
  { pattern: /from 'react-dom'/, hint: 'react-dom no existe en mobile' },
  { pattern: /\.css'/, hint: 'shared/ no lleva estilos' },
  { pattern: /\bclassName\b/, hint: 'shared/ no lleva estilos' }
];

function walk(dir) {
  return readdirSync(dir).flatMap(entry => {
    const full = join(dir, entry);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const violations = [];
for (const file of walk(srcDir).filter(f => f.endsWith('.ts') || f.endsWith('.tsx'))) {
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    // Los comentarios pueden mencionar estas APIs al explicar la migracion.
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return;

    for (const { pattern, hint } of BANNED) {
      if (pattern.test(line)) {
        violations.push(`  ${relative(root, file)}:${i + 1}  ${trimmed}\n      → ${hint}`);
      }
    }
  });
}

if (violations.length > 0) {
  console.error(`\n✖ shared/ usa ${violations.length} API(s) especifica(s) de plataforma:\n`);
  console.error(violations.join('\n'));
  console.error('');
  process.exit(1);
}

console.log('✔ shared/src es agnostico de plataforma (sin DOM, sin storage, sin estilos)');
