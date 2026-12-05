import test from 'node:test'
import assert from 'node:assert/strict'
import { buildDromSearchLinks, tagDromUrl } from '../src/utils/dromLinks.js'
import {
  getComparisonConclusion,
  getDomesticPrice,
  getImportRestrictions,
} from '../src/utils/comparison.js'
import { filterOptions, uniqueOptions } from '../src/utils/selectOptions.js'

const selection = {
  modificationTitle: '1.5 л, (110 л.с.), бензин',
  frame: 'HATCHBACK',
}
const report = (russia = 2_000_000, japan = 1_500_000) => ({
  price_change_chart: { recommendedPrice: russia },
  japan_import_response: {
    result: { totalPrice: { value: japan, currency: 'RUB' } },
  },
})

test('search preserves the model filters and uses the report year for both destinations', () => {
  const links = buildDromSearchLinks(
    'https://auto.drom.ru/region25/toyota/rav4/generation5/restyling0/suv/?w=1&price_stats=1&pts=2',
    '2020',
  )
  const result = new URL(links.underOrder)
  assert.equal(result.pathname, '/region25/toyota/rav4/generation5/restyling0/suv/')
  assert.equal(result.searchParams.get('whereabouts[]'), '2')
  assert.equal(result.searchParams.get('minyear'), '2020')
  assert.equal(result.searchParams.get('maxyear'), '2020')
  assert.equal(result.searchParams.has('pts'), false)
  assert.equal(new URL(links.domestic).searchParams.get('w'), '1')
  assert.equal(result.searchParams.has('w'), false)
})

test('domestic search is separate from under-order search', () => {
  const links = buildDromSearchLinks('https://auto.drom.ru/toyota/rav4/', '2020')
  assert.equal(new URL(links.domestic).searchParams.get('whereabouts[]'), '0')
  assert.equal(new URL(links.domestic).searchParams.get('unsold'), '1')
  assert.equal(new URL(links.underOrder).searchParams.get('whereabouts[]'), '2')
})

test('missing or untrusted model links use the auction model or the general Drom section', () => {
  for (const source of [
    undefined,
    'https://example.com/toyota/rav4/',
    'http://auto.drom.ru/toyota/rav4/',
  ]) {
    const links = buildDromSearchLinks(source, '2020')
    assert.equal(links.matchesModel, false)
    const result = new URL(links.underOrder)
    assert.equal(result.origin, 'https://auto.drom.ru')
    assert.equal(result.pathname, '/')
    assert.equal(result.searchParams.get('whereabouts[]'), '2')
    assert.equal(result.searchParams.has('minyear'), false)
  }
  const fallback = buildDromSearchLinks('', '2020', 'https://www.drom.ru/world/japan/toyota/rav4/')
  assert.equal(fallback.matchesModel, true)
  assert.equal(new URL(fallback.underOrder).pathname, '/toyota/rav4/')
})

test('conclusions distinguish Japan, Russia, close prices, and unavailable/non-RUB totals', () => {
  assert.equal(getComparisonConclusion(report(), selection).kind, 'japan')
  assert.equal(
    getComparisonConclusion(report(2_000_000, 2_500_000), selection).kind,
    'russia',
  )
  assert.equal(
    getComparisonConclusion(report(2_000_000, 1_900_000), selection).kind,
    'close',
  )
  assert.equal(
    getComparisonConclusion(report(null), selection).kind,
    'incomplete',
  )
  assert.equal(
    getComparisonConclusion(report(2_000_000, null), selection).kind,
    'incomplete',
  )
  const foreign = report()
  foreign.japan_import_response.result.totalPrice.currency = 'JPY'
  assert.equal(getComparisonConclusion(foreign, selection).kind, 'incomplete')
})

test('verdict difference matches the cheaper side and Drom links keep their filters and tags', () => {
  const japan = getComparisonConclusion(report(2_000_000, 1_500_000), selection)
  assert.equal(japan.kind, 'japan')
  assert.equal(japan.difference, 500_000)
  const russia = getComparisonConclusion(report(2_000_000, 2_500_000), selection)
  assert.equal(russia.kind, 'russia')
  assert.equal(russia.difference, 500_000)
  const close = getComparisonConclusion(report(2_000_000, 1_900_000), selection)
  assert.equal(close.kind, 'close')
  assert.equal(close.difference, 100_000)
  assert.equal(getComparisonConclusion(report(2_000_000, null), selection).difference, undefined)
  const auction = new URL(tagDromUrl('https://www.drom.ru/world/japan/', 'auction_statistics'))
  assert.equal(auction.pathname, '/world/japan/')
  assert.equal(auction.searchParams.get('utm_content'), 'auction_statistics')
  const links = buildDromSearchLinks('https://auto.drom.ru/toyota/rav4/', '2020')
  const domestic = new URL(tagDromUrl(links.domestic, 'domestic-search'))
  assert.equal(domestic.searchParams.get('whereabouts[]'), '0')
  assert.equal(domestic.searchParams.get('minyear'), '2020')
  assert.equal(domestic.searchParams.get('utm_content'), 'domestic-search')
})

test('restriction warnings take priority over a cheap estimate or missing price', () => {
  assert.equal(
    getComparisonConclusion(report(), {
      ...selection,
      modificationTitle: '2.0 л, бензин',
    }).kind,
    'restricted',
  )
  assert.equal(
    getComparisonConclusion(
      {},
      { ...selection, modificationTitle: '1.5 л, гибрид' },
    ).kind,
    'restricted',
  )
  assert.equal(
    getImportRestrictions(
      {},
      { ...selection, modificationTitle: '1.9 л, бензин' },
    ).length,
    0,
  )
  const changed = { auctions: { avg_price_jpy: 7_000_000 } }
  assert.equal(
    getImportRestrictions(changed, {
      ...selection,
      price: '2_000_000'.replaceAll('_', ''),
    }).length,
    0,
  )
  assert.equal(getImportRestrictions(changed, selection).length, 1)
})

test('search deduplicates numeric/string ids, ignores case and ё, and prioritizes prefix matches', () => {
  const options = uniqueOptions([
    { value: 9, label: 'Toyota' },
    { value: '9', label: 'Toyota' },
    { value: 2, label: 'Новая Toyota' },
    { value: 3, label: 'Бёрн' },
  ])
  assert.equal(options.length, 3)
  assert.deepEqual(
    filterOptions(options, 'TOY').map((item) => item.value),
    ['9', '2'],
  )
  assert.equal(filterOptions(options, 'бер')[0].label, 'Бёрн')
  assert.equal(filterOptions(options, 'no-match').length, 0)
})

test('missing Drom estimates fall back to distinct listings with positive prices', () => {
  const data = {
    ...report(null),
    similar_cars: {
      bulls: [
        { url: 'a', price: 4_500_000 },
        { url: 'b', price: 3_700_000 },
        { url: 'c', price: 3_420_000 },
        { url: 'd', price: 3_700_000 },
        { url: 'a', price: 4_500_000 },
        { url: 'e', price: 0 },
        { url: 'f', price: null },
        { url: 'g', price: 'invalid' },
      ],
    },
  }
  assert.deepEqual(getDomesticPrice(data), {
    value: 3_830_000,
    source: 'listing_average',
    sampleCount: 4,
  })
  assert.equal(getComparisonConclusion(data, selection).kind, 'japan')
  data.price_change_chart.recommendedPrice = 2_000_000
  assert.deepEqual(getDomesticPrice(data), {
    value: 2_000_000,
    source: 'drom_estimate',
    sampleCount: null,
  })
})

test('an empty listing sample never becomes a zero-ruble estimate', () => {
  const data = {
    ...report(null),
    similar_cars: { bulls: [{ url: 'a', price: 0 }] },
  }
  assert.deepEqual(getDomesticPrice(data), {
    value: null,
    source: null,
    sampleCount: 0,
  })
  assert.equal(getComparisonConclusion(data, selection).kind, 'incomplete')
})

test('a small-engine Prius warning explains the Japanese export restriction', () => {
  const result = getComparisonConclusion(report(), {
    modificationTitle: '1.8 л, (98 л.с.), бензин, гибрид',
    frame: 'LIFTBACK',
  })
  assert.equal(result.kind, 'restricted')
  assert.match(result.title, /экспорта из Японии/)
  assert.match(result.description, /другой маршрут/)
  assert.doesNotMatch(result.description, /30–45/)
  assert.match(result.restrictions[0], /до 1,9 л/)
})
