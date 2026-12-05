import { useState } from 'react'
import { GitCompareArrows } from 'lucide-react'
import clsx from 'clsx'
import {
  getFirms,
  getModels,
  getYears,
  getFrames,
  getGenerations,
  getModifications,
  getRegions,
} from '../services/api'
import { FRAME_LABELS, WHEEL_OPTIONS } from '../constants/catalog'
import useCatalog from '../hooks/useCatalog'
import SearchableSelect from './SearchableSelect'

const defaults = {
  regionId: '0',
  firmId: '',
  modelId: '',
  wheel: '',
  year: '',
  frame: '',
  generationId: '',
  modificationId: '',
}
const cascade = [
  'firmId',
  'modelId',
  'wheel',
  'year',
  'frame',
  'generationId',
  'modificationId',
]

export default function CarSearchForm({
  onSubmit,
  disabled = false,
  initialSelection = {},
  onDraftChange,
  children,
}) {
  const [selection, setSelection] = useState(() =>
    Object.fromEntries(
      Object.entries(defaults).map(([key, value]) => [
        key,
        String(initialSelection[key] ?? value),
      ]),
    ),
  )
  const {
    regionId,
    firmId: selectedFirmId,
    modelId: selectedModelId,
    wheel: draftWheel,
    year: selectedYear,
    frame: selectedFrame,
    generationId: selectedGenerationId,
    modificationId: selectedModificationId,
  } = selection
  const regions = useCatalog(getRegions, 'regions')
  const firms = useCatalog(getFirms, 'firms')
  const firmId =
    selectedFirmId ||
    (firms.items.length === 1 ? String(firms.items[0].id) : '')
  const models = useCatalog(() => getModels(firmId), firmId, !!firmId)
  const modelId =
    selectedModelId ||
    (models.items.length === 1 ? String(models.items[0].id) : '')
  const chosenModel = models.items.find((model) => String(model.id) === modelId)
  const wheels = WHEEL_OPTIONS.filter((option) =>
    chosenModel?.wheels.includes(option.value),
  )
  const wheel = draftWheel || (wheels.length === 1 ? wheels[0].value : '')
  const years = useCatalog(
    () => getYears(modelId, wheel),
    `${modelId}:${wheel}`,
    !!modelId && !!wheel,
  )
  const year =
    selectedYear || (years.items.length === 1 ? String(years.items[0]) : '')
  const frames = useCatalog(
    () => getFrames(modelId, year, wheel),
    `${modelId}:${year}:${wheel}`,
    !!modelId && !!year && !!wheel,
  )
  const frame =
    selectedFrame || (frames.items.length === 1 ? String(frames.items[0]) : '')
  const generations = useCatalog(
    () => getGenerations(modelId, year, frame, wheel),
    `${modelId}:${year}:${frame}:${wheel}`,
    !!frame && !!year && !!modelId && !!wheel,
  )
  const generationId =
    selectedGenerationId ||
    (generations.items.length === 1
      ? String(generations.items[0].id)
      : '')
  const modifications = useCatalog(
    () => getModifications(modelId, year, frame, generationId, wheel),
    `${modelId}:${year}:${frame}:${generationId}:${wheel}`,
    !!generationId && !!frame && !!year && !!modelId && !!wheel,
  )
  const modificationId =
    selectedModificationId ||
    (modifications.items.length === 1
      ? String(modifications.items[0].id)
      : '')
  const activeSelection = {
    ...selection,
    firmId,
    modelId,
    wheel,
    year,
    frame,
    generationId,
    modificationId,
  }

  const change = (field, value) => {
    if (activeSelection[field] === value) return
    onDraftChange?.(field, value)
    setSelection((previous) => {
      const next = { ...previous, [field]: value }
      if (field === 'regionId') return next
      const index = cascade.indexOf(field)
      cascade.slice(index + 1).forEach((key) => {
        next[key] = defaults[key]
      })
      if (field === 'modelId') {
        const available =
          models.items.find((model) => String(model.id) === value)?.wheels ?? []
        next.wheel = available.includes(previous.wheel)
          ? previous.wheel
          : (available[0] ?? '')
      }
      return next
    })
  }
  const catalogs = [
    regions,
    firms,
    models,
    years,
    frames,
    generations,
    modifications,
  ]
  const fields = [
    {
      key: 'regionId',
      label: 'Регион',
      catalog: regions,
      options: regions.items.map((item) => ({
        value: item.code,
        label: item.name,
      })),
      placeholder: 'Выберите регион',
    },
    {
      key: 'firmId',
      label: 'Марка',
      catalog: firms,
      options: firms.items.map((item) => ({
        value: item.id,
        label: item.title,
      })),
      placeholder: 'Начните вводить марку',
    },
    {
      key: 'modelId',
      label: 'Модель',
      catalog: models,
      options: models.items.map((item) => ({
        value: item.id,
        label: item.title,
      })),
      blocked: !firmId,
    },
    {
      key: 'wheel',
      label: 'Руль',
      options: wheels,
      blocked: !modelId || models.loading,
    },
    {
      key: 'year',
      label: 'Год для расчёта',
      catalog: years,
      options: years.items.map((item) => ({ value: item, label: item })),
      blocked: !modelId || !wheel,
    },
    {
      key: 'frame',
      label: 'Кузов',
      catalog: frames,
      options: frames.items.map((item) => ({
        value: item,
        label: FRAME_LABELS[item] || item,
      })),
      blocked: !year,
    },
    {
      key: 'generationId',
      label: 'Поколение',
      catalog: generations,
      options: generations.items.map((item) => ({
        value: item.id,
        label: item.title,
      })),
      blocked: !frame,
    },
    {
      key: 'modificationId',
      label: 'Модификация',
      catalog: modifications,
      options: modifications.items.map((item) => ({
        value: item.id,
        label: item.title,
      })),
      blocked: !generationId,
    },
  ]
  let parentsValid = true
  const fieldStates = fields.map((field) => {
    const confirmed = field.options.some(
      (option) => String(option.value) === String(activeSelection[field.key]),
    )
    const filled = parentsValid && confirmed
    const available =
      parentsValid &&
      !filled &&
      !field.blocked &&
      !disabled &&
      !field.catalog?.loading &&
      !field.catalog?.error &&
      field.options.length > 0
    parentsValid = filled
    return { ...field, filled, available }
  })
  const isReady =
    !catalogs.some((catalog) => catalog.loading || catalog.error) &&
    fieldStates.every((field) => field.filled)
  const filledCount = fieldStates.filter((field) => field.filled).length
  const firstEmpty = fieldStates.findIndex((field) => !field.filled)
  const nextBlocked =
    firstEmpty >= 0 &&
    fieldStates[firstEmpty]?.available &&
    fieldStates[firstEmpty + 1]?.blocked
      ? firstEmpty + 1
      : -1
  const blockedHint =
    nextBlocked >= 0
      ? `Сначала заполните поле «${fieldStates[firstEmpty].label}»`
      : null
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (!isReady || disabled) return
        onSubmit?.({
          ...activeSelection,
          firm: firms.items.find((item) => String(item.id) === firmId),
          model: chosenModel,
          generation: generations.items.find(
            (item) => String(item.id) === generationId,
          ),
          modification: modifications.items.find(
            (item) => String(item.id) === modificationId,
          ),
          region: regions.items.find((item) => String(item.code) === regionId),
        })
      }}
      className="space-y-4"
    >
      <div className="space-y-1.5" role="status" aria-live="polite">
        <p className="text-sm font-semibold text-dark">
          {filledCount === fields.length
            ? 'Всё заполнено'
            : `Заполнено ${filledCount} из ${fields.length}`}
        </p>
        <div className="h-1.5 overflow-hidden rounded-full bg-surface" aria-hidden="true">
          <div
            className={clsx(
              'h-full rounded-full transition-all',
              filledCount === fields.length ? 'bg-emerald-600' : 'bg-dark',
            )}
            style={{ width: `${(filledCount / fields.length) * 100}%` }}
          />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {fieldStates.map((field, index) => (
          <SearchableSelect
            key={field.key}
            label={field.label}
            value={activeSelection[field.key]}
            options={field.options}
            onChange={(value) => change(field.key, value)}
            disabled={disabled || field.blocked}
            loading={field.catalog?.loading}
            error={field.catalog?.error}
            onRetry={field.catalog?.retry}
            highlight={field.available}
            note={
              field.available
                ? 'Заполните поле'
                : index === nextBlocked
                  ? blockedHint
                  : null
            }
            placeholder={
              field.placeholder ??
              `Выберите ${field.label.toLocaleLowerCase('ru')}`
            }
          />
        ))}
      </div>
      {children}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={!isReady || disabled}
          className={clsx(
            'inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold transition-all',
            isReady && !disabled
              ? 'bg-brand text-white shadow-lg shadow-brand/25 hover:bg-brand-dark'
              : 'cursor-not-allowed bg-border text-muted',
          )}
        >
          <GitCompareArrows className="h-4 w-4" />
          Рассчитать сравнение
        </button>
      </div>
    </form>
  )
}
