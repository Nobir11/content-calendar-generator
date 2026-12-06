# content-calendar-generator

Generate a 30-day content calendar (Markdown table + CSV) from content
pillars, a cadence (posts per week), and a start date. The output is
deterministic — the same input always produces the same calendar.

## Install

```sh
npm install -g content-calendar-generator
# or use it locally
npm install
```

## Library

```js
const { generateCalendar, toMarkdown, toCSV } = require('content-calendar-generator');

const rows = generateCalendar({
  pillars: ['Positioning', 'Trust', 'Offers'],
  postsPerWeek: 3,
  startDate: '2026-12-07',
});
// 13 rows: Mon/Wed/Fri each week for 30 days.
// { date: '2026-12-07', day: 'Monday', pillar: 'Positioning',
//   topic: 'The truth about Positioning', format: 'Post' }

console.log(toMarkdown(rows));
console.log(toCSV(rows));
```

Pillars can also carry their own topic lists:

```js
generateCalendar({
  pillars: [{ name: 'Offers', topics: ['Offer A', 'Offer B'] }],
  postsPerWeek: 2,
  startDate: '2026-12-07',
});
```

## CLI

```sh
content-calendar-generator --pillars "Positioning,Trust,Offers" --per-week 3 --start 2026-12-07
content-calendar-generator --pillars "Positioning,Trust" --per-week 2 --start 2026-12-07 --format csv --out calendar.csv
```

Example output (`--format md`):

```markdown
| Date | Day | Pillar | Topic | Format |
|---|---|---|---|---|
| 2026-12-07 | Monday | Positioning | The truth about Positioning | Post |
| 2026-12-09 | Wednesday | Trust | The truth about Trust | Carousel |
| 2026-12-12 | Saturday | Offers | The truth about Offers | Reel |
```

## How it works

- Posts land on evenly-spaced days inside each 7-day week (3/week = Mon, Wed, Sat).
- Pillars rotate round-robin; topics cycle through a fixed template list (or
  your own list per pillar); formats cycle Post → Carousel → Reel → Thread.
- Dates are computed in UTC, so the calendar is identical in any timezone.

## License

MIT — see [LICENSE](LICENSE).
