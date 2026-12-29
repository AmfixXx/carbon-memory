// Run with Node >=20 after reviewing both VC sources. This tool only writes to stdout.
// Review every changed field and update the bilingual annotations in updates.js separately.
import {loadSource} from './check.js';

const [posts, catalog] = await Promise.all(['posts','catalog'].map(name => loadSource(name)));
const lines = [
  '// Compact comparison baseline. Dates are UTC. No article text or images.',
  'export const checked = ' + JSON.stringify(new Date().toISOString().slice(0,10)) + ';',
  '// Slug, publication time and SHA-256 of the headline.',
  'export const posts = [',
  ...posts.map(({slug,timestamp,fingerprint}) => '  ' + JSON.stringify([slug,timestamp,fingerprint]) + ','),
  '];',
  '// Scan count, CT volume IDs, segment count, ink map count and editorial status.',
  'export const catalog = {',
  ...Object.entries(catalog).map(([id,row]) => '  ' + JSON.stringify(id) + ': ' + JSON.stringify(row) + ','),
  '};'
];
console.log(lines.join('\n'));
