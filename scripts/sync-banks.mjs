import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const HUB2_DATA = path.resolve(ROOT, '..', 'hub_2.0', 'src', 'data');
const OUT_PATH = path.join(ROOT, 'public', 'data', 'curriculum-banks.js');

const ALLOWED_COURSES = new Set(['1ESO', '2ESO', '3ESO', '4ESO', '1BACH']);
const SHOWDOWN_TABS = [
  'DB_PassedTenses',
  'DB_FalseFriends',
  'DB_PhrasalVerbs',
  'DB_ErrorHunter',
  'DB_Collocations',
  'DB_Connectors'
];

const COURSES_META = {
  '1ESO': { code: '1ESO', label: '1º ESO', cefr: 'A1', decMaxUnit: 2, maxUnit: 8 },
  '2ESO': { code: '2ESO', label: '2º ESO', cefr: 'A2', decMaxUnit: 2, maxUnit: 8 },
  '3ESO': { code: '3ESO', label: '3º ESO', cefr: 'A2+/B1', decMaxUnit: 2, maxUnit: 8 },
  '4ESO': { code: '4ESO', label: '4º ESO', cefr: 'B1', decMaxUnit: 2, maxUnit: 8 },
  '1BACH': { code: '1BACH', label: '1º Bachillerato', cefr: 'B1+/B2', decMaxUnit: 2, maxUnit: 8 },
  'MIX': { code: 'MIX', label: 'All Levels (1º ESO–1º Bach)', cefr: 'A1–B2', decMaxUnit: 2, maxUnit: 8 }
};

function isAllowedItem(item) {
  return item && ALLOWED_COURSES.has(String(item.course || '').toUpperCase().trim());
}

async function run() {
  if (!fs.existsSync(HUB2_DATA)) {
    throw new Error(`Could not find hub_2.0 data directory at: ${HUB2_DATA}`);
  }
  const mod = file => pathToFileURL(path.join(HUB2_DATA, file)).href;

  const [{ IRREGULAR_VERBS }, { VOCAB_BANK, SPEAKING_TOPICS }, { ROSCO_CLUES, LA_PISTA_CHALLENGES, WORD_SEARCH_PANELS, DONDE_ESTAN_SETS }, { ARENAS_BANK }] =
    await Promise.all([
      import(mod('verbs-bank.js')),
      import(mod('vocab-bank.js')),
      import(mod('pasapalabra-bank.js')),
      import(mod('arenas-bank.js'))
    ]);

  const verbs = IRREGULAR_VERBS.filter(isAllowedItem);
  const vocab = VOCAB_BANK.filter(isAllowedItem);

  const rosco = {};
  for (const [letter, list] of Object.entries(ROSCO_CLUES)) {
    rosco[letter] = (list || []).filter(isAllowedItem);
  }

  const showdown = {};
  for (const tab of SHOWDOWN_TABS) {
    showdown[tab] = (ARENAS_BANK[tab] || []).filter(isAllowedItem);
  }

  const minis = {
    laPista: (LA_PISTA_CHALLENGES || []).filter(isAllowedItem),
    wordSearch: (WORD_SEARCH_PANELS || []).filter(isAllowedItem),
    dondeEstan: (DONDE_ESTAN_SETS || []).filter(isAllowedItem)
  };

  const counts = {};
  for (const c of ALLOWED_COURSES) counts[c] = { verbs: 0, vocab: 0, rosco: 0, showdown: 0 };
  verbs.forEach(x => counts[x.course].verbs++);
  vocab.forEach(x => counts[x.course].vocab++);
  Object.values(rosco).flat().forEach(x => counts[x.course].rosco++);
  Object.values(showdown).flat().forEach(x => counts[x.course].showdown++);

  // Safety check: ensure zero 2BACH or C1C2 leaked
  const serialized = JSON.stringify({ verbs, vocab, rosco, showdown, minis });
  if (serialized.includes('"2BACH"') || serialized.includes('"C1C2"')) {
    throw new Error('Security filter failed: 2BACH or C1C2 found in exported curriculum banks!');
  }

  const header = `/* Auto-generated from hub_2.0/src/data (1ESO..1BACH only — 2BACH & C1C2 excluded). */`;
  const content = [
    header,
    `export const ALLOWED_COURSE_ORDER = ['1ESO', '2ESO', '3ESO', '4ESO', '1BACH'];`,
    `export const COURSES_META = ${JSON.stringify(COURSES_META, null, 2)};`,
    `export const VERBS_BANK = ${JSON.stringify(verbs)};`,
    `export const VOCAB_BANK = ${JSON.stringify(vocab)};`,
    `export const SPEAKING_TOPICS = ${JSON.stringify(SPEAKING_TOPICS)};`,
    `export const ROSCO_CLUES = ${JSON.stringify(rosco)};`,
    `export const SHOWDOWN_BANKS = ${JSON.stringify(showdown)};`,
    `export const PASAPALABRA_MINIS = ${JSON.stringify(minis)};`,
    ''
  ].join('\n');

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, content, 'utf8');

  console.log('✅ Synced curriculum banks (1ESO -> 1BACH ONLY) to public/data/curriculum-banks.js');
  console.table(counts);
  console.log('   La Pista:', minis.laPista.length, '| Word Search:', minis.wordSearch.length, '| Memory Matrix:', minis.dondeEstan.length);
}

run().catch(err => {
  console.error('❌ sync-banks failed:', err);
  process.exit(1);
});
