import { useId } from 'react'
import clsx from 'clsx'
import { budgetChips } from '../utils/budget'

const chipLabel = (amount) => `${amount / 1_000_000} млн ₽`

export default function BudgetFields({ values, onChange, error, disabled }) {
  const invalid = Boolean(error)
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
        Бюджет
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <BudgetInput
          label="Бюджет от, ₽"
          value={values.from}
          invalid={invalid}
          onChange={(from) => onChange({ from })}
        />
        <BudgetInput
          label="Бюджет до, ₽"
          value={values.to}
          invalid={invalid}
          onChange={(to) => onChange({ to })}
        />
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-brand-dark">{error}</p>}
    </fieldset>
  )
}

function BudgetInput({ label, value, invalid, onChange }) {
  const id = useId()
  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
      >
        {label}
      </label>
      <input
        id={id}
        type="number"
        min="0"
        step="1"
        inputMode="numeric"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Не указан"
        aria-invalid={invalid || undefined}
        className={clsx(
          'block w-full rounded-xl border bg-white px-3.5 py-3 text-sm text-dark outline-none transition placeholder:text-muted/80 hover:border-brand/35 focus:border-brand focus:ring-4 focus:ring-brand/10 disabled:cursor-not-allowed disabled:bg-surface disabled:opacity-60',
          invalid ? 'border-brand-soft focus:border-brand/50 focus:ring-brand/10' : 'border-border',
        )}
      />
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {budgetChips.map((amount) => (
          <button
            key={amount}
            type="button"
            aria-label={`${label}: ${chipLabel(amount)}`}
            onClick={() => onChange(String(amount))}
            className="rounded-lg border border-border bg-white px-2.5 py-1 text-xs font-semibold text-muted transition hover:border-brand/40 hover:text-brand-dark focus-visible:outline-2 focus-visible:outline-brand"
          >
            {chipLabel(amount)}
          </button>
        ))}
      </div>
    </div>
  )
}
