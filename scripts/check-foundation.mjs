import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { ONBOARDING_CURSOR_ROUTES } from '../src/data.js';
import { ACTIVE_ONBOARDING_ROUTES } from '../src/features/profile/navigation.js';

const root = resolve(import.meta.dirname, '..');
const read = (path) => readFileSync(join(root, path), 'utf8');
const checks = [];
const verifyOriginal = process.argv.includes('--verify-original');
const check = (label, ok) => { checks.push([label, ok]); if (!ok) process.exitCode = 1; };
const source = JSON.parse(read('docs/design/original-source-sha256.json'));
// The approved 2026-11-30 visual refresh retired these baseline assets.
// Keep --verify-original strict; the ordinary check verifies the current design.
const retiredAssets = new Set([
  'public/assets/expert-man.jpg', 'public/assets/expert-woman.jpg',
  'public/assets/flower-person-large.png', 'public/assets/flower-person-medium.png',
  'public/assets/flower-person-small.png', 'public/assets/flower-person-tall.png',
  'public/assets/privacy-flower.png', 'public/assets/ready-daisy.png',
  'public/assets/welcome-figures.png',
]);
for (const [file, digest] of Object.entries(source)) {
  if (!verifyOriginal && retiredAssets.has(file)) continue;
  const path = join(root, file);
  check(`${verifyOriginal ? 'original bytes' : 'source exists'}: ${file}`, existsSync(path) && (!verifyOriginal || createHash('sha256').update(readFileSync(path)).digest('hex') === digest));
}
for (const file of ['public/brand/theia-logo-light.webp', 'public/brand/theia-logo-dark.webp']) {
  check(`current brand asset: ${file}`, existsSync(join(root, file)));
}
const liveSourceFiles = readdirSync(join(root, 'src'), { recursive: true }).filter(file => /\.(jsx?|css)$/.test(file));
for (const file of retiredAssets) {
  check(`retired asset has no live reference: ${file}`, liveSourceFiles.every(sourceFile => !read(`src/${sourceFile}`).includes(file.replace('public', ''))));
}
check('complete onboarding source', ACTIVE_ONBOARDING_ROUTES.length === 8 && ONBOARDING_CURSOR_ROUTES.length === 26 && new Set(ONBOARDING_CURSOR_ROUTES).size === 26);
check('RTL App', read('src/App.jsx').includes('dir="rtl"'));
check('designer chat component present', read('src/screens/Main.jsx').includes('function Chat('));
check('backend API snapshot', read('contracts/openapi/backend-openapi.snapshot.yaml').includes('/api/v1/conversations/{id}/turns:'));
check('loopback proxy', read('vite.config.js').includes('127.0.0.1:8080') && !read('vite.config.js').includes('allowedHosts: true'));
for (const file of ['AGENTS.md','MVP_SCOPE.md','PRODUCT_CONSTITUTION.md','TECHNICAL_CONSTITUTION.md','FRONTEND_DESIGN_SPEC.md','REPO_MAP.md','NEXT_AGENT_TASKS.md','README_FA.md','VALIDATION_REPORT.md','docs/integration/UI_BACKEND_GAP_MATRIX.md','docs/roadmap/BACKEND_FRONTEND_INTEGRATION_PLAN.md']) {
  check(`agent doc ${file}`, existsSync(join(root,file)));
}
const skills = readdirSync(join(root, '.agents/skills'), { withFileTypes: true }).filter(d=>d.isDirectory());
check('exactly 7 specialist skills',skills.length===7);
for (const d of skills) {
  check(`skill ${d.name}`, existsSync(join(root,'.agents/skills',d.name,'SKILL.md')) && existsSync(join(root,'.agents/skills',d.name,'agents/openai.yaml')));
}
const failed=checks.filter(([,ok])=>!ok);
console.log(`Tia foundation checks: ${checks.length-failed.length}/${checks.length} passed`);
for (const [label] of failed) console.error('FAIL:',label);
