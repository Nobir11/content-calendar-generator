'use strict';

// Generate a deterministic content calendar from content pillars.
// Given pillars, a cadence (posts per week) and a start date, posts are
// placed on evenly-spaced days inside each 7-day week, pillars rotate
// round-robin, topics cycle through a fixed template list, and formats
// cycle Post -> Carousel -> Reel -> Thread. Same input always gives the
// same calendar, so it can be regenerated or diffed safely.

const FORMATS = ['Post', 'Carousel', 'Reel', 'Thread'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const TOPIC_TEMPLATES = [
  'The truth about {pillar}',
  '3 mistakes in {pillar}',
  'Why {pillar} matters more than you think',
  "A beginner's guide to {pillar}",
  '{pillar}: what nobody tells you',
  'How I approach {pillar} in 15 minutes a day',
];

function parseDate(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    throw new Error('startDate must be a YYYY-MM-DD date string');
  }
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    throw new Error(`startDate "${iso}" is not a real calendar date`);
  }
  return date;
}

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date, n) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + n);
  return next;
}

function normalisePillars(pillars) {
  if (!Array.isArray(pillars) || pillars.length === 0) {
    throw new Error('pillars must be a non-empty array');
  }
  return pillars.map((p) => {
    if (typeof p === 'string') {
      if (!p.trim()) throw new Error('pillar names must not be empty');
      return { name: p.trim(), topics: null };
    }
    if (p && typeof p === 'object' && typeof p.name === 'string' && p.name.trim()) {
      const topics = Array.isArray(p.topics) && p.topics.length > 0
        ? p.topics.map(String)
        : null;
      return { name: p.name.trim(), topics };
    }
    throw new Error('each pillar must be a string or { name, topics? }');
  });
}

function weekOffsets(postsPerWeek) {
  // Evenly-spaced days inside a 7-day week, e.g. 3/week -> Mon, Wed, Fri.
  const offsets = [];
  for (let i = 0; i < postsPerWeek; i++) {
    offsets.push(Math.round((i * 7) / postsPerWeek));
  }
  return offsets;
}

function topicFor(pillar, index) {
  if (pillar.topics) return pillar.topics[index % pillar.topics.length];
  const template = TOPIC_TEMPLATES[index % TOPIC_TEMPLATES.length];
  return template.replace('{pillar}', pillar.name);
}

/**
 * Generate a content calendar.
 * @param {{ pillars: (string | { name: string, topics?: string[] })[], postsPerWeek: number, startDate: string, days?: number }} options
 * @returns {{ date: string, day: string, pillar: string, topic: string, format: string }[]}
 */
function generateCalendar(options) {
  const { pillars, postsPerWeek, startDate, days = 30 } = options ?? {};
  const normalised = normalisePillars(pillars);
  if (!Number.isInteger(postsPerWeek) || postsPerWeek < 1 || postsPerWeek > 7) {
    throw new Error('postsPerWeek must be an integer between 1 and 7');
  }
  if (!Number.isInteger(days) || days < 1) {
    throw new Error('days must be a positive integer');
  }
  const start = parseDate(startDate);
  const offsets = weekOffsets(postsPerWeek);

  const rows = [];
  let postIndex = 0;
  for (let dayOffset = 0; dayOffset < days; dayOffset++) {
    if (!offsets.includes(dayOffset % 7)) continue;
    const date = addDays(start, dayOffset);
    const pillar = normalised[postIndex % normalised.length];
    rows.push({
      date: formatDate(date),
      day: DAY_NAMES[date.getUTCDay()],
      pillar: pillar.name,
      topic: topicFor(pillar, Math.floor(postIndex / normalised.length)),
      format: FORMATS[postIndex % FORMATS.length],
    });
    postIndex++;
  }
  return rows;
}

function toMarkdown(rows) {
  const header = '| Date | Day | Pillar | Topic | Format |\n|---|---|---|---|---|';
  const lines = rows.map((r) => `| ${r.date} | ${r.day} | ${r.pillar} | ${r.topic} | ${r.format} |`);
  return [header, ...lines].join('\n') + '\n';
}

function csvCell(value) {
  const s = String(value);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function toCSV(rows) {
  const header = 'date,day,pillar,topic,format';
  const lines = rows.map((r) => [r.date, r.day, r.pillar, r.topic, r.format].map(csvCell).join(','));
  return [header, ...lines].join('\n') + '\n';
}

module.exports = { generateCalendar, toMarkdown, toCSV };
