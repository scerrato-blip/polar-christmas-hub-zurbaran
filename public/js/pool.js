/* ============================================================================
 * CURRICULUM & CHRISTMAS POOL ENGINE (1º ESO -> 1º BACH + MIX)
 * Strictly excludes 2º Bachillerato & C1-C2.
 * Supports Term Filter ('dec' = Units 0..2 | 'all' = All Units) + Christmas Bonus.
 * ============================================================================ */

import {
  ALLOWED_COURSE_ORDER,
  COURSES_META,
  VERBS_BANK,
  VOCAB_BANK,
  SPEAKING_TOPICS,
  ROSCO_CLUES,
  SHOWDOWN_BANKS,
  PASAPALABRA_MINIS
} from '../data/curriculum-banks.js';
import {
  CHRISTMAS_VOCAB,
  CHRISTMAS_SPEAKING_TOPICS,
  CHRISTMAS_ROSCO_CLUES,
  CHRISTMAS_TRIVIA
} from '../data/christmas-bank.js';

export { ALLOWED_COURSE_ORDER, COURSES_META };

const seenSessionIds = new Map(); // bucket -> Set

export function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function drawNonRepeating(bucket, items, count, idFn = x => x.id || x.base || x.word || x.answer || x.prompt) {
  if (!Array.isArray(items) || !items.length) return [];
  const uniq = [];
  const dedup = new Set();
  for (const it of items) {
    const k = String(idFn(it) || '');
    if (k && dedup.has(k)) continue;
    if (k) dedup.add(k);
    uniq.push(it);
  }
  if (!seenSessionIds.has(bucket)) seenSessionIds.set(bucket, new Set());
  const used = seenSessionIds.get(bucket);
  const fresh = shuffle(uniq.filter(x => !used.has(String(idFn(x) || ''))));
  if (fresh.length >= count) {
    const picked = fresh.slice(0, count);
    picked.forEach(x => used.add(String(idFn(x) || '')));
    return picked;
  }
  const picked = [...fresh];
  const pickedKeys = new Set(picked.map(x => String(idFn(x) || '')));
  const recycled = shuffle(uniq.filter(x => !pickedKeys.has(String(idFn(x) || ''))));
  const extra = recycled.slice(0, Math.max(0, count - picked.length));
  used.clear();
  [...picked, ...extra].forEach(x => used.add(String(idFn(x) || '')));
  return shuffle([...picked, ...extra]);
}

function filterByCourseAndScope(items, course, unitScope) {
  const maxUnit = unitScope === 'dec' ? 2 : 8;
  const normalizedCourse = course === 'MIX' ? 'MIX' : (ALLOWED_COURSE_ORDER.includes(course) ? course : '3ESO');

  if (normalizedCourse === 'MIX') {
    return items.filter(it => Number(it.unit || 0) <= maxUnit || it.isChristmas);
  }

  const targetIdx = ALLOWED_COURSE_ORDER.indexOf(normalizedCourse);
  const current = [];
  const spiral = [];
  for (const it of items) {
    const cIdx = ALLOWED_COURSE_ORDER.indexOf(it.course);
    if (cIdx < 0) continue;
    const u = Number(it.unit || 0);
    if (cIdx === targetIdx && u <= maxUnit) {
      current.push(it);
    } else if (cIdx < targetIdx) {
      spiral.push(it);
    }
  }
  if (!current.length && !spiral.length) return items;
  return { current, spiral };
}

export function getBalancedPool(items, course, unitScope, count, bucket, idFn) {
  const res = filterByCourseAndScope(items, course, unitScope);
  if (Array.isArray(res)) {
    return drawNonRepeating(bucket, res, count, idFn);
  }
  const { current, spiral } = res;
  const desiredSpiral = spiral.length ? Math.round(count * 0.3) : 0;
  const desiredCurrent = Math.min(current.length, count - desiredSpiral);
  const partCur = drawNonRepeating(`${bucket}:cur`, current, desiredCurrent, idFn);
  const partSpi = drawNonRepeating(`${bucket}:spi`, spiral, count - partCur.length, idFn);
  const combined = [...partCur, ...partSpi];
  if (combined.length < count) {
    const usedIds = new Set(combined.map(x => String(idFn(x) || '')));
    const rem = shuffle([...current, ...spiral]).filter(x => !usedIds.has(String(idFn(x) || '')));
    return shuffle([...combined, ...rem.slice(0, count - combined.length)]);
  }
  return shuffle(combined);
}

export function getVerbsPool(course, unitScope, count = 10) {
  return getBalancedPool(VERBS_BANK, course, unitScope, count, `verbs:${course}:${unitScope}`, v => v.id || v.base);
}

export function getAllEligibleVerbs(course, unitScope) {
  const res = filterByCourseAndScope(VERBS_BANK, course, unitScope);
  return Array.isArray(res) ? res : [...res.current, ...res.spiral];
}

export function getVocabPool(course, unitScope, includeChristmas = true, count = 20) {
  const base = includeChristmas ? [...VOCAB_BANK, ...CHRISTMAS_VOCAB] : [...VOCAB_BANK];
  return getBalancedPool(base, course, unitScope, count, `vocab:${course}:${unitScope}:${includeChristmas}`, v => v.word);
}

export function getAllEligibleVocab(course, unitScope, includeChristmas = true) {
  const base = includeChristmas ? [...VOCAB_BANK, ...CHRISTMAS_VOCAB] : [...VOCAB_BANK];
  const res = filterByCourseAndScope(base, course, unitScope);
  return Array.isArray(res) ? res : [...res.current, ...res.spiral];
}

export function getSpeakingTopics(includeChristmas = true) {
  return includeChristmas ? [...CHRISTMAS_SPEAKING_TOPICS, ...SPEAKING_TOPICS] : [...SPEAKING_TOPICS];
}

export function buildRoscoSet(course, unitScope, includeChristmas = true) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const maxUnit = unitScope === 'dec' ? 2 : 8;
  const targetIdx = course === 'MIX' ? ALLOWED_COURSE_ORDER.length - 1 : Math.max(0, ALLOWED_COURSE_ORDER.indexOf(course));

  return letters.map(letter => {
    const curList = ROSCO_CLUES[letter] || [];
    const xmasList = includeChristmas ? (CHRISTMAS_ROSCO_CLUES[letter] || []) : [];
    const merged = [...curList, ...xmasList];

    const eligible = merged.filter(item => {
      if (course === 'MIX') return Number(item.unit || 0) <= maxUnit || item.isChristmas;
      const idx = ALLOWED_COURSE_ORDER.indexOf(item.course);
      return idx >= 0 && (idx < targetIdx || (idx === targetIdx && Number(item.unit || 0) <= maxUnit));
    });

    const pool = eligible.length ? eligible : merged;
    let chosenPool = pool;
    if (includeChristmas && xmasList.length && Math.random() < 0.34) {
      const eligibleXmas = pool.filter(x => x.isChristmas);
      if (eligibleXmas.length) chosenPool = eligibleXmas;
    } else if (course !== 'MIX') {
      const exactCourse = pool.filter(x => x.course === course);
      if (exactCourse.length && Math.random() < 0.65) chosenPool = exactCourse;
    }

    const pick = drawNonRepeating(`rosco:${letter}`, chosenPool, 1, x => x.answer)[0] || pool[0];
    return {
      letter,
      answer: pick.answer,
      type: pick.type || 'starts',
      clue: pick.clue,
      course: pick.course,
      isChristmas: !!pick.isChristmas,
      status: 'pending'
    };
  });
}

export function getShowdownPool(course, unitScope, includeChristmas = true, count = 10, categoryFilter = 'ALL') {
  if (categoryFilter === 'CHRISTMAS') {
    return getBalancedPool(CHRISTMAS_TRIVIA, course, unitScope, count, `sd:CHRISTMAS:${course}:${unitScope}`, q => q.id);
  }

  const tabs = categoryFilter === 'ALL'
    ? Object.values(SHOWDOWN_BANKS).flat()
    : (SHOWDOWN_BANKS[categoryFilter] || []);

  if (includeChristmas && categoryFilter === 'ALL') {
    const xmasCount = Math.max(2, Math.round(count * 0.3));
    const xmasRes = filterByCourseAndScope(CHRISTMAS_TRIVIA, course, unitScope);
    const xmasList = Array.isArray(xmasRes) ? xmasRes : [...xmasRes.current, ...xmasRes.spiral];
    const xmasPicked = drawNonRepeating(`sd:xmas:${course}`, xmasList, xmasCount, q => q.id);
    const curPicked = getBalancedPool(tabs, course, unitScope, count - xmasPicked.length, `sd:cur:${course}:${unitScope}`, q => q.id);
    return shuffle([...xmasPicked, ...curPicked]);
  }

  return getBalancedPool(tabs, course, unitScope, count, `sd:${categoryFilter}:${course}:${unitScope}`, q => q.id);
}

export function getPasapalabraMinis(course, unitScope) {
  const filterList = list => {
    const res = filterByCourseAndScope(list, course, unitScope);
    return Array.isArray(res) ? res : [...res.current, ...res.spiral];
  };
  return {
    laPista: filterList(PASAPALABRA_MINIS.laPista || []),
    wordSearch: filterList(PASAPALABRA_MINIS.wordSearch || []),
    dondeEstan: filterList(PASAPALABRA_MINIS.dondeEstan || [])
  };
}

export function getCatalogCounts(course, unitScope, includeChristmas) {
  return {
    verbs: getAllEligibleVerbs(course, unitScope).length,
    vocab: getAllEligibleVocab(course, unitScope, includeChristmas).length,
    rosco: Object.values(ROSCO_CLUES).flat().length + (includeChristmas ? 52 : 0),
    showdown: Object.values(SHOWDOWN_BANKS).flat().length + (includeChristmas ? CHRISTMAS_TRIVIA.length : 0)
  };
}
