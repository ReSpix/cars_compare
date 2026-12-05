import test from 'node:test'
import assert from 'node:assert/strict'
import {
  budgetChips,
  compareBudget,
  formatAmountInput,
  normalizeAmountInput,
  normalizeLotPrice,
  parseBudget,
} from '../src/utils/budget.js'
import { tagDromUrl } from '../src/utils/dromLinks.js'

test('budget inputs take any amount and offer three million-ruble chips', () => {
  assert.deepEqual(budgetChips, [1000000, 2000000, 3000000])
  assert.deepEqual(parseBudget('2700000', '3500000').budget, { min: 2700000, max: 3500000 })
  assert.deepEqual(parseBudget('2 700 000', '3 500 000').budget, { min: 2700000, max: 3500000 })
  assert.deepEqual(parseBudget('450\u202f000', '3 830 000').budget, { min: 450000, max: 3830000 })
  assert.deepEqual(parseBudget('', '300000').budget, { min: 0, max: 300000 })
  assert.deepEqual(parseBudget('', ''), { budget: null })
  for (const [min, max] of [
    ['500000', ''],
    ['500000', '300000'],
    ['', 'abc'],
    ['', '0'],
    ['1000000.5', '2000000'],
    ['1000000', '1500000.5'],
  ]) {
    assert.ok(parseBudget(min, max).error)
  }
})

test('amount fields display digit grouping without changing invalid input', () => {
  assert.equal(formatAmountInput('1000000'), '1 000 000')
  assert.equal(formatAmountInput('3500000'), '3 500 000')
  assert.equal(formatAmountInput(''), '')
  assert.equal(formatAmountInput('1000000.5'), '1000000.5')
})

test('URL budget and lot price are normalized before they reach the form or API', () => {
  assert.equal(normalizeAmountInput('3 500 000'), '3500000')
  assert.equal(normalizeAmountInput(' 2 700 000 '), '2700000')
  assert.equal(normalizeAmountInput('3\u00a0500\u00a0000'), '3500000')
  assert.equal(normalizeAmountInput('3\u202f500\u202f000'), '3500000')
  assert.equal(normalizeAmountInput('0350000'), '350000')
  assert.equal(normalizeAmountInput('850000.0'), '850000')
  assert.equal(normalizeAmountInput('8.5e5'), '850000')
  assert.equal(normalizeAmountInput('8,5'), '')
  assert.equal(normalizeAmountInput(''), '')
  assert.equal(normalizeAmountInput('abc'), '')
  assert.equal(normalizeAmountInput('-100'), '')
  assert.equal(normalizeAmountInput('0'), '')
  assert.equal(normalizeLotPrice('850000'), '850000')
  assert.equal(normalizeLotPrice(' 850 000 '), '850000')
  assert.equal(normalizeLotPrice('850\u00a0000'), '850000')
  assert.equal(normalizeLotPrice('850000.0'), '850000')
  assert.equal(normalizeLotPrice('8.5e5'), '850000')
  assert.equal(normalizeLotPrice('8,5'), '')
  assert.equal(normalizeLotPrice('abc'), '')
  assert.equal(normalizeLotPrice('-500'), '')
  assert.equal(normalizeLotPrice('0'), '')
  assert.equal(normalizeLotPrice('Infinity'), '')
  assert.equal(normalizeLotPrice('NaN'), '')
  assert.equal(normalizeLotPrice(''), '')
  assert.equal(normalizeLotPrice('1.5'), '')
})

test('both prices at or below the maximum fit, including below the minimum', () => {
  const budget = { min: 800000, max: 1000000 }
  assert.deepEqual(compareBudget(budget, 750000, 1000000), {
    kind: 'both',
    russia: { kind: 'below', amount: 250000 },
    japan: { kind: 'fits', amount: 0 },
  })
  assert.equal(compareBudget(budget, 1000010, 1200000).kind, 'neither')
  assert.equal(compareBudget(budget, 1000010, 900000).kind, 'japan')
  assert.equal(compareBudget(budget, 900000, null).kind, 'russia')
  assert.equal(compareBudget(budget, null, 1200000).kind, 'unknown')
})

test('UTM tags preserve Drom search filters and reject foreign destinations', () => {
  const original = 'https://auto.drom.ru/do-2000000/?grouping=1&whereabouts%5B%5D=2&minyear=2022'
  const tagged = new URL(tagDromUrl(original, 'budget_search'))
  assert.equal(tagged.pathname, '/do-2000000/')
  assert.equal(tagged.searchParams.get('grouping'), '1')
  assert.equal(tagged.searchParams.get('whereabouts[]'), '2')
  assert.equal(tagged.searchParams.get('minyear'), '2022')
  assert.equal(tagged.searchParams.get('utm_source'), 'cars_compare')
  assert.equal(tagged.searchParams.get('utm_medium'), 'referral')
  assert.equal(tagged.searchParams.get('utm_campaign'), 'mvp')
  assert.equal(tagged.searchParams.get('utm_content'), 'budget_search')
  assert.equal(tagDromUrl('https://auto.drom.ru.example.org/', 'budget_search'), null)
})
