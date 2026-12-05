import clsx from 'clsx'

const MODES = [
  { value: 'simple', label: 'Простой отчет' },
  { value: 'pro', label: 'Полный отчет' },
]

export default function ModeSwitch({ mode, onChange }) {
  return (
    <div
      role="group"
      aria-label="Режим отображения"
      className="grid grid-cols-2 gap-2 border-b border-border bg-surface p-2.5 sm:p-3"
    >
      {MODES.map(({ value, label }) => {
        const active = mode === value
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(value)}
            className={clsx(
              'flex items-center justify-center rounded-xl border px-3 py-3.5 text-center text-sm font-semibold leading-tight transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:text-base',
              active
                ? 'border-brand/30 bg-brand-light text-brand-dark'
                : 'border-border bg-white text-dark hover:border-brand/30 hover:bg-surface',
            )}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
