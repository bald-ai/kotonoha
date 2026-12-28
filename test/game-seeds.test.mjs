// The seeds of the ending (docs/STORY.md §0 and §1.4). IV-3 and IV-4 answer what was said on the way up, sometimes hours before. Whoever rebuilds a place and leaves one of
// these lines out breaks the ending, and nobody notices: the place itself is as good as before. So this test knows them all: the place, the line, and who answers it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collect } from '../tools/strings.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = path.join(root, 'src/scenes');
const SEEDS = [
  ['prologue', 'pro.1', 'One letter left: "Delivered." and "One word left." answer it'],
  ['prologue', 'pro.2', 'no name, oranges: III-4 warms the envelope and her name comes'],
  ['prologue', 'pro.3', 'not supposed to open it: "This one you may open."'],
  ['prologue', 'pro.9', 'the scarf is too long for one person: in the last picture it is exactly long enough'],
  ['a1s1', 'fox.leaf', 'the fox eats a leaf with two signs: in IV-4 it gives it back. And it gives her another one "by accident"'],
  ['a1s1', 'fox.meet', 'as if she were late: the scene that was missing, IV-4'],
  ['a1s1', 'name.1', 'a person, then you (name.2), then her name (name.3)'],
  ['a1s1', 's11.big', 'his favourite word: he once wrote it on a pair of chopsticks'],
  ['a1s5', 'act1.close1', 'the fox is made of paper'],
  ['a1s5', 'act1.close2', 'it fits into the envelope'],
  ['a2s1', 'n.first', '"Tegami is here! Your Tegami?" becomes "A letter! Your letter?"'],
  ['a2s1', 'fox.name', 'everybody calls it Tegami'],
  ['a2s2', 'acc.2', 'by accident: "It was never an accident."'],
  ['a2s2', 's22.big', 'the word on the chopsticks'],
  ['a2s2', 'pool.tegami', 'she tries the word too early'],
  ['a2s3', 'fr.fox', '"A fox?"'],
  ['a2s3', 'fr.no', '"No. That\'s Tegami." becomes "No. It\'s a letter."'],
  ['a2s3', 'name.2', 'you'],
  ['a2f', 'n.read', '"Has Tegami read it?" becomes "Have you read the letter?"'],
  ['a2f', 's2f.ask', 'the player has to know what she asked'],
  ['a3s1', 'acc.3', 'by accident'],
  ['a3s1', 'ch.tegami', '"Tegami, good!" becomes "Letter, good!"'],
  ['a3s2', 's32.cup', 'his last cup: the letter asks her to have some coffee'],
  ['a3s3', 's33.plate', 'Robot is what he is, Karel is who he is: Tegami is a what, too'],
  ['a3s4', 's34.almost', 'everybody has a present, almost'],
  ['a3s4', 'name.3', 'her name'],
  ['a3s4', 'act3.close', 'you have lost your own letter'],
  ['a4s1', 'acc.4', 'by accident'],
  ['a4s3', 's43.tag', 'one word left'],
];

test('no seed of the ending is lost: every line that IV-3 and IV-4 answer is still said in its place', () => {
  const { strings } = collect(), spoken = fs.readFileSync(path.join(root, 'src/lang/lines.ts'), 'utf8'), files = fs.readdirSync(dir).filter((f) => f.endsWith('.ts'));
  for (const [place, id, why] of SEEDS) {
    const code = files.filter((f) => f.startsWith(place)).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
    assert.ok(code.includes(`'${id}'`), `Error: ${place} does not say ${id} any more. It is a seed of the ending: ${why}. (docs/STORY.md §1.4; ask voice for a shorter line, but do not leave it out)`);
    assert.ok(strings.has(id) || spoken.includes(`['${id}'`), `Error: ${id} has no text`);
  }
});
test('"by accident" is said on the way up, for "It was never an accident."', () => {
  const { strings } = collect(); assert.match(strings.get('rev.why') ?? '', /accident/);
  for (const id of ['fox.leaf', 'acc.2', 'acc.3', 'acc.4']) assert.match(strings.get(id) ?? '', /by accident/i, `Error: ${id} must say "by accident" (IV-4: "${strings.get('rev.why')}")`);
});
