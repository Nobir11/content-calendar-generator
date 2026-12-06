#!/usr/bin/env node
'use strict';

// CLI: content-calendar-generator --pillars "A,B,C" --per-week 3 --start 2026-12-07
//      [--days 30] [--format md|csv|both] [--out file]

const fs = require('node:fs');
const { generateCalendar, toMarkdown, toCSV } = require('../src/index.js');

function usage() {
  return [
    'Usage: content-calendar-generator --pillars "A,B,C" --per-week N --start YYYY-MM-DD',
    '         [--days 30] [--format md|csv|both] [--out file]',
    '',
    'Options:',
    '  --pillars "A,B,C"   Comma-separated pillar names (required).',
    '  --per-week N        Posts per week, 1-7 (required).',
    '  --start YYYY-MM-DD  First day of the calendar (required).',
    '  --days N            Length of the calendar in days (default 30).',
    '  --format md|csv|both  Output format (default md).',
    '  --out file          Write to a file instead of stdout.',
    '  --help              Show this help.',
  ].join('\n');
}

function parseArgs(argv) {
  const opts = { pillars: undefined, perWeek: undefined, start: undefined, days: 30, format: 'md', out: undefined };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      console.log(usage());
      process.exit(0);
    } else if (arg === '--pillars') {
      opts.pillars = argv[++i];
    } else if (arg.startsWith('--pillars=')) {
      opts.pillars = arg.slice('--pillars='.length);
    } else if (arg === '--per-week') {
      opts.perWeek = Number(argv[++i]);
    } else if (arg.startsWith('--per-week=')) {
      opts.perWeek = Number(arg.split('=')[1]);
    } else if (arg === '--start') {
      opts.start = argv[++i];
    } else if (arg.startsWith('--start=')) {
      opts.start = arg.slice('--start='.length);
    } else if (arg === '--days') {
      opts.days = Number(argv[++i]);
    } else if (arg.startsWith('--days=')) {
      opts.days = Number(arg.split('=')[1]);
    } else if (arg === '--format') {
      opts.format = argv[++i];
    } else if (arg.startsWith('--format=')) {
      opts.format = arg.slice('--format='.length);
    } else if (arg === '--out') {
      opts.out = argv[++i];
    } else if (arg.startsWith('--out=')) {
      opts.out = arg.slice('--out='.length);
    } else if (arg.startsWith('--')) {
      console.error(`Unknown option: ${arg}\n${usage()}`);
      process.exit(2);
    } else {
      console.error(`Unexpected argument: ${arg}\n${usage()}`);
      process.exit(2);
    }
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.pillars || opts.perWeek === undefined || !opts.start) {
    console.error('Missing required options.\n' + usage());
    process.exit(2);
  }
  if (!['md', 'csv', 'both'].includes(opts.format)) {
    console.error(`Unknown format "${opts.format}" (use md, csv, or both).`);
    process.exit(2);
  }

  let rows;
  try {
    rows = generateCalendar({
      pillars: opts.pillars.split(',').map((p) => p.trim()).filter(Boolean),
      postsPerWeek: opts.perWeek,
      startDate: opts.start,
      days: opts.days,
    });
  } catch (err) {
    console.error('Error: ' + err.message);
    process.exit(2);
  }

  let output;
  if (opts.format === 'md') output = toMarkdown(rows);
  else if (opts.format === 'csv') output = toCSV(rows);
  else output = toMarkdown(rows) + '\n' + toCSV(rows);

  if (opts.out) {
    fs.writeFileSync(opts.out, output, 'utf8');
    console.log(`Wrote ${rows.length} posts to ${opts.out}`);
  } else {
    process.stdout.write(output);
  }
}

main();
