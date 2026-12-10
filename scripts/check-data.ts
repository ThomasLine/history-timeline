// Check every event's Wikipedia link and fill in its Wikidata id.
//
//   npm run data:check            report only
//   npm run data:check -- --write also save missing Wikidata ids to data/events.json
//
// What it reports:
// - Wikipedia titles that no longer exist (the detail panel can't load them).
// - Titles that are now redirects (still work, but we store an old name).
// - Wikidata ids that are missing or differ from what Wikipedia says.
// - How many language editions of Wikipedia cover each event, next to its significance:
//   a rough check on our scores (docs/significance.md).

import { readFileSync, writeFileSync } from 'node:fs';
import { countWikipedias, createWikidataClient } from '../src/api/wikidata.ts';
import { validateEvents } from '../src/timeline/events.ts';
import { formatYear } from '../src/timeline/format.ts';
import type { TimelineEvent } from '../src/timeline/types.ts';

const FILE = 'data/events.json';
const write = process.argv.includes('--write');

// Validated at the end, after missing Wikidata ids are filled in: new events don't have
// one yet, and validateEvents requires it.
const events = JSON.parse(readFileSync(FILE, 'utf8')) as TimelineEvent[];
const client = createWikidataClient();

const linked = events.filter((e) => e.wikipedia !== null);
console.log(`Checking ${linked.length} Wikipedia titles…`);
const infos = await client.lookupTitles(linked.map((e) => e.wikipedia!));
const infoByTitle = new Map(infos.map((info) => [info.requested, info]));

const problems: string[] = [];
let filled = 0;
for (const event of linked) {
  const info = infoByTitle.get(event.wikipedia!)!;
  if (info.missing) {
    problems.push(`${event.id}: Wikipedia has no article "${event.wikipedia}"`);
    continue;
  }
  if (info.redirected) {
    problems.push(`${event.id}: "${event.wikipedia}" now redirects to "${info.current}"`);
  }
  if (info.wikidata === null) {
    problems.push(`${event.id}: the article has no Wikidata item`);
  } else if (event.wikidata === null) {
    event.wikidata = info.wikidata;
    filled++;
  } else if (event.wikidata !== info.wikidata) {
    problems.push(`${event.id}: wikidata is ${event.wikidata}, Wikipedia says ${info.wikidata}`);
  }
}

// Significance next to the number of Wikipedia editions, grouped by score.
const ids = linked.map((e) => e.wikidata).filter((id): id is string => id !== null);
const entities = await client.getEntities(ids);
const editions = new Map(entities.map((e) => [e.id, countWikipedias(e.sitelinks ?? {})]));

console.log('\nSignificance and number of Wikipedia language editions');
for (const significance of [5, 4, 3, 2, 1]) {
  const rows = events
    .filter((e) => e.significance === significance && e.wikidata)
    .map((e) => ({ e, n: editions.get(e.wikidata!) ?? 0 }))
    .sort((a, b) => b.n - a.n);
  if (rows.length === 0) continue;
  const counts = rows.map((r) => r.n).sort((a, b) => a - b);
  const median = counts[Math.floor(counts.length / 2)];
  console.log(`\n  ${significance}  (median ${median} editions)`);
  for (const { e, n } of rows) {
    console.log(`     ${String(n).padStart(4)}  ${e.title} (${formatYear(e.start)})`);
  }
}

console.log(problems.length ? `\nProblems (${problems.length}):` : '\nNo problems found.');
for (const p of problems) console.log(`  - ${p}`);

if (filled > 0) {
  if (write) {
    validateEvents(events); // throws, and writes nothing, if anything else is wrong
    writeFileSync(FILE, JSON.stringify(events, null, 2) + '\n');
    console.log(
      `\nSaved ${filled} Wikidata ids to ${FILE}. Run "npm run format" before committing.`,
    );
  } else {
    console.log(`\n${filled} Wikidata ids can be filled in. Run with --write to save them.`);
  }
}
if (problems.length > 0) process.exitCode = 1;
