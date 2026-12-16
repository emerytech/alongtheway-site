// Run locally with a trusted Along the Way checkout. CI only needs the public JSON.
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

if (!process.argv[2]) throw new Error('Usage: node scripts/sync-willow.mjs /path/to/along-the-way');
const source = resolve(process.argv[2], 'mobile/src/lib/willow/library.ts');
const { library } = await import(pathToFileURL(source));
const topics = library.map(({ id, section, title, questions, answer }) =>
  ({ id, section, title, questions: questions.slice(1), answer }));
assert.equal(new Set(topics.map(t => t.id)).size, topics.length);
await writeFile(new URL('../src/components/willow-topics.json', import.meta.url), JSON.stringify(topics, null, 2) + '\n');
