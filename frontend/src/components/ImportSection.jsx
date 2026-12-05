import { Fragment, useId, useState } from 'react'
import { ChevronDown, CircleHelp, Percent, Wallet } from 'lucide-react'
import clsx from 'clsx'
import {
  componentLabel,
  currencySign,
  formatCentralBankRate,
  formatMoney,
  formatNumber,
  formatPriceComponent,
  numericValue,
} from '../utils/format'

const COST_GROUPS = [
  {
    label: 'Пошлина и сборы',
    items: [
      { label: 'Пошлина', names: ['CUSTOMS_DUTY'] },
      { label: 'Таможенный сбор', names: ['CUSTOMS_FEE'] },
      { label: 'Утилизационный сбор', names: ['RECYCLING_FEE'] },
      { label: 'Акциз', names: ['EXCISE_TAX'] },
      { label: 'НДС', names: ['VAT'] },
    ],
  },
  {
    label: 'Доставка и оформление',
    items: [
      { label: 'Расходы по Японии', names: ['SPENDING_ABROAD'] },
      { label: 'Фрахт во Владивосток', names: ['FREIGHT_TO_VLADIVOSTOK'] },
      {
        label: 'Расходы по оформлению в РФ',
        names: ['SPENDING_TO_VLADIVOSTOK', 'REGISTRATION_COSTS'],
      },
      { label: 'Комиссия компании', names: ['COMPANY_COMMISSION'] },
    ],
  },
]

const IMPORT_COUNTRY_LABELS = {
  japan: 'Япония',
}

export default function ImportSection({ data, compact = false, onSwitchToPro }) {
  const [feeExpanded, setFeeExpanded] = useState(false)
  const total = data?.result?.totalPrice
  const details = data?.result?.details || {}
  const rates = data?.centralBankCurrencyRate?.form || {}

  const rows = Object.entries(details)
    .filter(([, component]) => component != null)
    .map(([name, component]) => ({
      name,
      label: componentLabel(name),
      display: formatPriceComponent(component),
      value: numericValue(component),
    }))

  const rowsByName = new Map(rows.map((row) => [row.name, row]))
  const groupedNames = new Set([
    'PRICE',
    'SPENDING_AND_REGISTRATION',
    'CUSTOMS_DUTY_AND_FEES',
    ...COST_GROUPS.flatMap((group) =>
      group.items.flatMap((item) => item.names),
    ),
  ])
  const groups = COST_GROUPS.map((group) => ({
    ...group,
    itemRows: group.items
      .map((item) => {
        const itemRows = item.names
          .map((name) => rowsByName.get(name))
          .filter(Boolean)
        if (itemRows.length === 0) return null
        return {
          key: item.names.join('-'),
          label: item.label,
          display: itemRows.map((row) => row.display).join(' + '),
        }
      })
      .filter(Boolean),
  })).filter((group) => group.itemRows.length > 0)
  const otherRows = rows.filter((row) => !groupedNames.has(row.name))
  if (otherRows.length > 0) {
    groups.push({
      label: 'Другие расходы',
      itemRows: otherRows,
    })
  }
  const priceRow = rowsByName.get('PRICE')
  const recyclingRow = rowsByName.get('RECYCLING_FEE')
  const customsParts = ['CUSTOMS_DUTY', 'CUSTOMS_FEE']
    .map((name) => rowsByName.get(name))
    .filter((row) => row?.value != null)
  const customsSummary = rowsByName.get('CUSTOMS_DUTY_AND_FEES')
  // The API summary also includes the recycling fee.
  const customsValue =
    customsParts.length > 0
      ? customsParts.reduce((sum, row) => sum + row.value, 0)
      : customsSummary?.value != null
        ? Math.max(customsSummary.value - (recyclingRow?.value || 0), 0)
        : null
  const customsRow =
    customsValue === null
      ? null
      : {
          name: 'customs',
          label: 'Таможня (Пошлина + таможенный сбор)',
          value: customsValue,
        }

  const mainCosts = [
    priceRow && { ...priceRow, label: 'Цена авто в Японии' },
    customsRow,
    recyclingRow && { ...recyclingRow, label: 'Утилизационный сбор' },
    rowsByName.get('SPENDING_AND_REGISTRATION') && {
      ...rowsByName.get('SPENDING_AND_REGISTRATION'),
      label: 'Доставка и оформление',
    },
  ].filter((row) => row?.value != null)
  const totalValue = Number(total?.value)
  const hasTotalValue = Number.isFinite(totalValue) && totalValue > 0

  return (
    <div className="space-y-4">
      {/* Итог + курс */}
      <div className={compact ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-1 lg:grid-cols-3 gap-4'}>
        <div className={compact ? 'rounded-2xl bg-gradient-to-br from-brand-dark to-darker p-6 text-white' : 'lg:col-span-2 rounded-2xl bg-gradient-to-br from-brand-dark to-darker p-6 text-white'}>
          <div className="flex items-center gap-2 mb-3">
            <Wallet className="w-4 h-4 opacity-80" />
            <span className="text-xs uppercase tracking-wider opacity-80 font-semibold">
              Итого «под ключ»
            </span>
          </div>
          <div className="text-4xl font-extrabold tracking-tight tabular-nums">
            {formatMoney(total)}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm opacity-85">
            <span>
              Цена лота:{' '}
              <strong>
                {data.form?.price
                  ? `${formatNumber(data.form.price)} ${currencySign(data.form.currency)}`
                  : '—'}
              </strong>
            </span>
            <span>
              Направление:{' '}
              <strong>
                {IMPORT_COUNTRY_LABELS[data.importCountry?.toLowerCase()] ||
                  data.importCountry ||
                  'Япония'}
              </strong>
            </span>
            <span>
              Цель:{' '}
              <strong>
                {data.form?.importPurpose === 'RESALE'
                  ? 'перепродажа'
                  : 'личное пользование'}
              </strong>
            </span>
          </div>
          {compact && (
            <p className="mt-4 border-t border-white/20 pt-3 text-xs leading-5 text-white/80">
              Доступна детализация расходов, переключитесь в режим{' '}
              <button
                type="button"
                onClick={onSwitchToPro}
                className="font-bold text-white underline decoration-white/70 underline-offset-2 transition hover:text-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Полный отчет
              </button>
            </p>
          )}
        </div>

        {!compact && <div className="bg-white border border-border rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Percent className="w-4 h-4 text-brand-dark" />
            <span className="text-xs uppercase tracking-wider font-semibold text-muted">
              Курс ЦБ РФ
            </span>
          </div>
          <p className="text-sm leading-6 text-muted mb-3">
            {data.centralBankCurrencyRate?.date || 'Дата не указана'}
          </p>
          <div className="space-y-2">
            {Object.entries(rates).length === 0 && (
              <p className="text-sm text-muted">Курсы не переданы</p>
            )}
            {Object.entries(rates).map(([code, rate]) => (
              <div
                key={code}
                className="flex items-baseline justify-between gap-2"
              >
                <span className="text-sm font-semibold text-dark">{code}</span>
                <span className="text-sm text-muted">
                  {formatCentralBankRate(rate)}
                </span>
              </div>
            ))}
          </div>
        </div>}
      </div>

      {/* Структура затрат */}
      {!compact && <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3 bg-white border border-border rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface">
              <tr>
                <th className="text-left px-4 py-2.5 font-semibold text-muted text-xs uppercase tracking-wider">
                  Статья расходов
                </th>
                <th className="text-right px-4 py-2.5 font-semibold text-muted text-xs uppercase tracking-wider">
                  Сумма
                </th>
              </tr>
            </thead>
            <tbody>
              {priceRow && (
                <tr className="border-t border-border">
                  <td className="px-4 py-2.5 font-semibold text-dark">
                    {priceRow.label}
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-dark whitespace-nowrap tabular-nums">
                    {priceRow.display}
                  </td>
                </tr>
              )}
              {groups.map((group) => (
                <Fragment key={group.label}>
                  <tr className="border-t border-border bg-surface/70">
                    <td
                      colSpan={2}
                      className="px-4 py-2 font-semibold text-dark"
                    >
                      {group.label}
                    </td>
                  </tr>
                  {group.itemRows.map((row) =>
                    row.key === 'RECYCLING_FEE' ? (
                      <RecyclingFeeRow
                        key={row.key}
                        row={row}
                        expanded={feeExpanded}
                        onToggle={() => setFeeExpanded((value) => !value)}
                      />
                    ) : (
                      <tr
                        key={row.key || row.name}
                        className="border-t border-border/60"
                      >
                        <td className="px-4 py-2 pl-7 text-muted">{row.label}</td>
                        <td className="px-4 py-2 text-right text-dark whitespace-nowrap tabular-nums">
                          {row.display}
                        </td>
                      </tr>
                    ),
                  )}
                </Fragment>
              ))}
              {!priceRow && groups.length === 0 && (
                <tr>
                  <td colSpan={2} className="px-4 py-6 text-center text-muted">
                    Детализация не передана
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-2 bg-white border border-border rounded-2xl p-5">
          <h3 className="text-xs uppercase tracking-wider font-semibold text-muted mb-4">
            Из чего складывается цена
          </h3>
          <div className="space-y-3">
            {(!hasTotalValue || mainCosts.length === 0) && (
              <p className="text-sm text-muted">Нет данных для диаграммы</p>
            )}
            {hasTotalValue &&
              mainCosts.map((row) => (
                <div key={row.name}>
                  <div className="flex items-baseline justify-between gap-2 mb-1">
                    <span className="min-w-0 flex-1 text-sm leading-5 text-muted">
                      {row.label}
                    </span>
                    <span className="shrink-0 whitespace-nowrap pl-2 text-xs font-semibold text-dark tabular-nums">
                      {formatNumber(row.value)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-surface overflow-hidden">
                    <div
                      className="h-full rounded-full bg-brand/70"
                      style={{
                        width: `${Math.min(Math.max((row.value / totalValue) * 100, 0), 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>}

      {/* Параметры запроса к калькулятору */}
      {!compact && data.form && (
        <div className="bg-white border border-border rounded-2xl p-5">
          <h3 className="text-xs uppercase tracking-wider font-semibold text-muted mb-3">
            Параметры расчёта
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-4 gap-y-3 text-sm">
            <Param
              label="Цена"
              value={
                data.form.price
                  ? `${formatNumber(data.form.price)} ${currencySign(data.form.currency)}`
                  : '—'
              }
            />
            <Param
              label="Возраст"
              value={vehicleAgeLabel(data.form.vehicleAge)}
            />
            <Param
              label="Двигатель"
              value={engineTypeLabel(data.form.engineType)}
            />
            <Param
              label="Объём"
              value={
                data.form.engineVolumeInCubicCentimeters ? (
                  <>
                    <span>
                      {formatNumber(
                        Number(data.form.engineVolumeInCubicCentimeters) / 1000,
                        1,
                      )}{' '}
                      л
                    </span>{' '}
                    <span className="text-muted font-normal">
                      ({formatNumber(data.form.engineVolumeInCubicCentimeters)}{' '}
                      см³)
                    </span>
                  </>
                ) : (
                  '—'
                )
              }
            />
            <Param
              label="Мощность"
              value={
                data.form.engineHorsePower
                  ? `${formatNumber(data.form.engineHorsePower)} л.с.`
                  : '—'
              }
            />
            <Param
              label="Цель"
              value={importPurposeLabel(data.form.importPurpose)}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function RecyclingFeeRow({ row, expanded, onToggle }) {
  const id = useId()
  return (
    <Fragment>
      <tr className="border-t border-border/60">
        <td className="px-4 py-2 pl-7 text-muted">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{row.label}</span>
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={id}
              onClick={onToggle}
              className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-xs font-semibold text-brand-dark transition hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-brand"
            >
              <CircleHelp className="h-3.5 w-3.5" aria-hidden="true" />
              {expanded ? 'Скрыть пояснение' : 'Что это'}
              <ChevronDown
                aria-hidden="true"
                className={clsx('h-3.5 w-3.5 transition-transform', expanded && 'rotate-180')}
              />
            </button>
          </div>
        </td>
        <td className="px-4 py-2 text-right text-dark whitespace-nowrap tabular-nums">
          {row.display}
        </td>
      </tr>
      <tr hidden={!expanded} className="border-t border-border/60">
        <td colSpan={2} className="bg-surface/60 px-4 py-3 pl-7">
          <div id={id} className="max-w-[72ch] space-y-2 text-sm leading-6 text-muted">
            <p>
              Утилизационный сбор — разовый платёж за будущую утилизацию
              автомобиля, его платят при ввозе.
            </p>
            <p>
              Ориентир для физлица при ввозе для себя:{' '}
              <strong className="font-semibold text-dark">5 200 ₽</strong> — для
              автомобиля старше трёх лет с двигателем внутреннего сгорания
              объёмом до 3 000 см³ и мощностью до 117,68 кВт (≈160 л.с.) при
              выполнении условий льготы. Для электромобилей и последовательных
              гибридов граница другая — 58,84 кВт по максимальной 30-минутной
              мощности. Свыше порогов применяется коммерческая ставка.
            </p>
            <p>
              Сумма в строке выше берётся из ответа калькулятора. Уточните{' '}
              <a
                href="https://news.drom.ru/101656.html"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand-dark underline decoration-brand-soft underline-offset-2 hover:text-brand"
              >
                на Дроме
              </a>{' '}
              или{' '}
              <a
                href="https://customs.gov.ru/fiz/uplata-tamozhennyx-platezhej/uplata-utilizaczionnogo-sbora/utilizaczionnyj-sbor-na-kolesnye-transportnye-sredstva/ischislenie-utilizaczionnogo-sbora"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand-dark underline decoration-brand-soft underline-offset-2 hover:text-brand"
              >
                в справочнике
              </a>
              .
            </p>
          </div>
        </td>
      </tr>
    </Fragment>
  )
}

function vehicleAgeLabel(value) {
  const labels = {
    UNDER_3: 'до 3 лет',
    FROM_3_TO_5: 'от 3 до 5 лет',
    OVER_5: 'старше 5 лет',
  }
  return labels[value] || value?.replace(/_/g, ' ').toLowerCase()
}

function engineTypeLabel(value) {
  const labels = {
    DIESEL_OR_GASOLINE: 'бензин / дизель',
    ELECTRIC_MOTOR: 'электро',
  }
  return labels[value] || value?.replace(/_/g, ' ').toLowerCase()
}

function importPurposeLabel(value) {
  const labels = {
    USAGE: 'для себя',
    RESALE: 'перепродажа',
  }
  return labels[value] || value?.replace(/_/g, ' ').toLowerCase()
}

function Param({ label, value }) {
  return (
    <div>
      <div className="text-xs font-medium uppercase tracking-wide text-muted">
        {label}
      </div>
      <div className="font-semibold text-dark truncate">{value || '—'}</div>
    </div>
  )
}
