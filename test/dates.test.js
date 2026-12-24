const test = require('node:test');
const assert = require('node:assert/strict');
const { dayNumber, today, toIso, weekday, isDate, targetDay, daysLeft, longDate, inWeeks } = require('../dates.js');

const on = iso => dayNumber(...iso.split('-').map(Number));
const left = (date, now, yearly = false) => daysLeft({ date, yearly }, on(now));

test('counts whole days', () => {
  assert.equal(left('2026-12-25', '2026-12-24'), 1);
  assert.equal(left('2026-12-25', '2026-12-25'), 0);
  assert.equal(left('2026-12-25', '2026-12-28'), -3);
  assert.equal(left('2027-12-24', '2026-12-24'), 365);
  assert.equal(left('2028-12-24', '2027-12-24'), 366);   // crosses 29 February 2028
});

test('the clocks changing does not shift the count', () => {
  assert.equal(left('2027-03-29', '2027-03-27'), 2);     // UK clocks go forward on 28 March 2027
  assert.equal(left('2027-11-01', '2027-10-30'), 2);     // and back on 31 October 2027
});

test('today uses the date on the phone, not the time', () => {
  assert.equal(today(new Date(2026, 11, 24, 0, 0, 1)), on('2026-12-24'));
  assert.equal(today(new Date(2026, 11, 24, 23, 59, 59)), on('2026-12-24'));
});

test('yearly events move on once the day has passed', () => {
  assert.equal(left('2020-12-25', '2026-12-24', true), 1);
  assert.equal(left('2020-12-25', '2026-12-25', true), 0);
  assert.equal(left('2020-12-25', '2026-12-26', true), 364);
  assert.equal(left('2030-06-01', '2026-06-01', true), 1461);   // not started yet, so wait for the first one
});

test('a 29 February birthday falls on 1 March in other years', () => {
  assert.equal(toIso(targetDay({ date: '2024-02-29', yearly: true }, on('2027-01-01'))), '2027-03-01');
  assert.equal(toIso(targetDay({ date: '2024-02-29', yearly: true }, on('2028-01-01'))), '2028-02-29');
  assert.equal(toIso(targetDay({ date: '2024-02-29', yearly: true }, on('2027-03-01'))), '2027-03-01');
  assert.equal(toIso(targetDay({ date: '2024-02-29', yearly: true }, on('2027-03-02'))), '2028-02-29');
});

test('dates read the way we write them', () => {
  assert.equal(longDate(on('2026-12-24')), 'Thursday 24 December 2026');
  assert.equal(longDate(on('1969-07-20')), 'Sunday 20 July 1969');
  assert.equal(weekday(on('2026-12-21')), 0);
});

test('weeks and days', () => {
  assert.equal(inWeeks(14), '2 weeks');
  assert.equal(inWeeks(8), '1 week and 1 day');
  assert.equal(inWeeks(87), '12 weeks and 3 days');
});

test('turns down dates that do not exist or are half typed', () => {
  for (const bad of ['', '2026-02-30', '2026-13-01', '0026-12-25', '25/12/2026', undefined, null]) assert.equal(isDate(bad), false, String(bad));
  assert.equal(isDate('2028-02-29'), true);
});
