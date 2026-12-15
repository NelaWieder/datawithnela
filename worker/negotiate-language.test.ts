import assert from 'node:assert/strict';
import { test } from 'node:test';
import { negotiateLanguage } from './negotiate-language.ts';

test('Polish browser gets Polish', () => {
  assert.equal(negotiateLanguage('pl-PL,pl;q=0.9,en-US;q=0.8,en;q=0.7'), 'pl');
});

test('English ranked above Polish gets English', () => {
  assert.equal(negotiateLanguage('en-GB,en;q=0.9,pl;q=0.8'), 'en');
});

test('Polish with a higher weight wins regardless of order', () => {
  assert.equal(negotiateLanguage('en;q=0.5,pl;q=0.9'), 'pl');
});

test('equal weights keep the first listed language', () => {
  assert.equal(negotiateLanguage('pl,en'), 'pl');
  assert.equal(negotiateLanguage('en,pl'), 'en');
});

test('other languages fall back to English', () => {
  assert.equal(negotiateLanguage('de-DE,de;q=0.9'), 'en');
});

test('Polish explicitly refused with q=0 is ignored', () => {
  assert.equal(negotiateLanguage('pl;q=0,de'), 'en');
});

test('missing, empty or malformed headers fall back to English', () => {
  assert.equal(negotiateLanguage(null), 'en');
  assert.equal(negotiateLanguage(''), 'en');
  assert.equal(negotiateLanguage('pl;q=abc'), 'en');
  assert.equal(negotiateLanguage(';;;,,'), 'en');
});

test('a language that only starts with "pl" is not Polish', () => {
  assert.equal(negotiateLanguage('plt'), 'en');
});
