'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { generateCalendar, toMarkdown, toCSV } = require('../src/index.js');

const PILLARS = ['Positioning', 'Trust', 'Offers'];

describe('generateCalendar', () => {
  it('generates 13 posts for 3/week over 30 days starting Monday', () => {
    // 2026-12-07 is a Monday. Week offsets for 3/week are [0, 2, 5]
    // (Mon, Wed, Sat — the most even spread): 3 per full week (12),
    // plus day 28 (Monday of the partial 5th week) -> 13.
    const rows = generateCalendar({ pillars: PILLARS, postsPerWeek: 3, startDate: '2026-12-07' });
    assert.equal(rows.length, 13);
    assert.equal(rows[0].date, '2026-12-07');
    assert.equal(rows[0].day, 'Monday');
    assert.equal(rows[1].date, '2026-12-09');
    assert.equal(rows[2].date, '2026-12-12');
    assert.equal(rows[12].date, '2027-01-04');
  });

  it('generates 5 posts for 1/week over 30 days', () => {
    const rows = generateCalendar({ pillars: PILLARS, postsPerWeek: 1, startDate: '2026-12-07' });
    assert.equal(rows.length, 5);
    assert.deepEqual(rows.map((r) => r.date), [
      '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28', '2027-01-04',
    ]);
  });

  it('generates 30 posts for 7/week over 30 days', () => {
    const rows = generateCalendar({ pillars: PILLARS, postsPerWeek: 7, startDate: '2026-12-07' });
    assert.equal(rows.length, 30);
    assert.equal(rows[29].date, '2027-01-05');
  });

  it('rotates pillars round-robin and cycles formats', () => {
    const rows = generateCalendar({ pillars: PILLARS, postsPerWeek: 3, startDate: '2026-12-07' });
    assert.deepEqual(rows.slice(0, 4).map((r) => r.pillar),
      ['Positioning', 'Trust', 'Offers', 'Positioning']);
    assert.deepEqual(rows.slice(0, 4).map((r) => r.format),
      ['Post', 'Carousel', 'Reel', 'Thread']);
  });

  it('cycles topics per pillar without repeating the same topic twice in a row', () => {
    const rows = generateCalendar({ pillars: ['Positioning'], postsPerWeek: 7, startDate: '2026-12-07' });
    const topics = rows.map((r) => r.topic);
    assert.equal(new Set(topics).size, 6); // 6 templates, then they repeat
    assert.notEqual(topics[0], topics[1]);
    assert.equal(topics[0], topics[6]); // deterministic cycle
  });

  it('uses custom topic lists when a pillar object is given', () => {
    const rows = generateCalendar({
      pillars: [{ name: 'Offers', topics: ['Offer A', 'Offer B'] }],
      postsPerWeek: 2,
      startDate: '2026-12-07',
      days: 7,
    });
    assert.deepEqual(rows.map((r) => r.topic), ['Offer A', 'Offer B']);
  });

  it('is deterministic: same input gives the same calendar', () => {
    const opts = { pillars: PILLARS, postsPerWeek: 3, startDate: '2026-12-07' };
    assert.deepEqual(generateCalendar(opts), generateCalendar(opts));
  });

  it('respects a custom days window', () => {
    const rows = generateCalendar({ pillars: PILLARS, postsPerWeek: 3, startDate: '2026-12-07', days: 7 });
    assert.equal(rows.length, 3);
  });

  it('throws on bad input', () => {
    assert.throws(() => generateCalendar({ pillars: [], postsPerWeek: 3, startDate: '2026-12-07' }), /non-empty array/);
    assert.throws(() => generateCalendar({ pillars: PILLARS, postsPerWeek: 0, startDate: '2026-12-07' }), /between 1 and 7/);
    assert.throws(() => generateCalendar({ pillars: PILLARS, postsPerWeek: 8, startDate: '2026-12-07' }), /between 1 and 7/);
    assert.throws(() => generateCalendar({ pillars: PILLARS, postsPerWeek: 3, startDate: '2026-13-01' }), /not a real calendar date/);
    assert.throws(() => generateCalendar({ pillars: PILLARS, postsPerWeek: 3, startDate: '07/12/2026' }), /YYYY-MM-DD/);
    assert.throws(() => generateCalendar({ pillars: PILLARS, postsPerWeek: 3, startDate: '2026-02-30' }), /not a real calendar date/);
  });
});

describe('toMarkdown / toCSV', () => {
  const rows = generateCalendar({ pillars: PILLARS, postsPerWeek: 1, startDate: '2026-12-07', days: 7 });

  it('renders a Markdown table with a header', () => {
    const md = toMarkdown(rows);
    assert.ok(md.startsWith('| Date | Day | Pillar | Topic | Format |'));
    assert.ok(md.includes('| 2026-12-07 | Monday | Positioning |'));
  });

  it('renders CSV with a header row', () => {
    const csv = toCSV(rows);
    assert.ok(csv.startsWith('date,day,pillar,topic,format\n'));
    assert.ok(csv.includes('2026-12-07,Monday,Positioning,'));
  });

  it('quotes CSV cells containing commas', () => {
    const csv = toCSV([{ date: '2026-12-07', day: 'Monday', pillar: 'A', topic: 'Hello, world', format: 'Post' }]);
    assert.ok(csv.includes('"Hello, world"'));
  });
});
