// ROUTY build check: validates JS syntax and JSON files.
import { execSync } from 'node:child_process';
import { readdirSync, statSync, readFileSync } from 'node:fs';
import { join, extname } from 'node:path';

const root = process.cwd();
let errors = 0;

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git' || name === '.vercel') continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

const files = walk(root);
const jsFiles = files.filter(f => extname(f) === '.js');
const jsonFiles = files.filter(f => extname(f) === '.json');

for (const f of jsFiles) {
  try {
    execSync(`node --check "${f}"`, { stdio: 'pipe' });
  } catch (e) {
    console.error('SYNTAX ERROR:', f);
    console.error(e.stderr?.toString() || e.message);
    errors++;
  }
}
for (const f of jsonFiles) {
  try {
    JSON.parse(readFileSync(f, 'utf8'));
  } catch (e) {
    console.error('INVALID JSON:', f, e.message);
    errors++;
  }
}

if (errors > 0) {
  console.error(`\nBuild check failed: ${errors} error(s).`);
  process.exit(1);
}
console.log(`Build check passed: ${jsFiles.length} JS files, ${jsonFiles.length} JSON files validated.`);
