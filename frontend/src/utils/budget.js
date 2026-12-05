export const budgetChips = [1_000_000, 2_000_000, 3_000_000]

export function formatAmountInput(value) {
  const text = String(value ?? '')
  return /^\d+$/.test(text) ? text.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : text
}

function parseAmount(value) {
  const digits = String(value ?? '').replace(/\s/g, '')
  if (!digits) return null
  const amount = Number(digits)
  return /^\d+$/.test(digits) && Number.isSafeInteger(amount) ? amount : NaN
}

/** Пробелы в любом виде: обычные, \u00a0, \u202f. */
function stripSpaces(value) {
  return String(value ?? '').replace(/[\s\u00a0\u202f]/g, '')
}

/** Положительное целое из URL/поля: 0, дробное, отрицательное и мусор — пусто. */
function normalizePositiveInteger(value) {
  const text = stripSpaces(value)
  if (!text) return ''
  if (/^\d+$/.test(text)) return text.replace(/^0+/, '')
  const amount = Number(text)
  if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount <= 0) {
    return ''
  }
  return String(amount)
}

/** Значение бюджета из URL/поля: положительное целое без пробелов, иначе пусто. */
export function normalizeAmountInput(value) {
  return normalizePositiveInteger(value)
}

/** Цена лота: только положительное целое, иначе пусто (параметр price не отправляется). */
export function normalizeLotPrice(value) {
  return normalizePositiveInteger(value)
}

export function parseBudget(from, to) {
  const min = parseAmount(from)
  const max = parseAmount(to)
  if (min === null && max === null) return { budget: null }
  if (Number.isNaN(min) || Number.isNaN(max)) {
    return { error: 'Введите целую сумму в рублях.' }
  }
  if (max === null || max === 0) {
    return { error: 'Укажите положительную верхнюю границу бюджета.' }
  }
  if (min > max) return { error: 'Бюджет «от» не может быть больше бюджета «до».' }
  return { budget: { min: min ?? 0, max } }
}

function priceStatus(value, { min, max }) {
  if (!Number.isFinite(value) || value <= 0) return { kind: 'unknown' }
  const remaining = Math.round(max - value)
  return {
    kind: value > max ? 'over' : value < min ? 'below' : 'fits',
    amount: Math.abs(remaining),
  }
}

export function compareBudget(budget, domestic, imported) {
  const russia = priceStatus(domestic, budget)
  const japan = priceStatus(imported, budget)
  const fits = (status) => status.kind === 'fits' || status.kind === 'below'
  let kind = 'unknown'
  if (fits(russia) && fits(japan)) kind = 'both'
  else if (fits(russia)) kind = 'russia'
  else if (fits(japan)) kind = 'japan'
  else if (russia.kind === 'over' && japan.kind === 'over') kind = 'neither'
  return { kind, russia, japan }
}
