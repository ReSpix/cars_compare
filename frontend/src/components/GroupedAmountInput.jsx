import { useRef } from 'react'
import { formatAmountInput } from '../utils/budget'

function caretPosition(value, digitsBeforeCaret) {
  if (digitsBeforeCaret === 0) return 0
  let digits = 0
  for (let index = 0; index < value.length; index += 1) {
    if (/\d/.test(value[index])) digits += 1
    if (digits === digitsBeforeCaret) return index + 1
  }
  return value.length
}

export default function GroupedAmountInput({ value, onChange, ...props }) {
  const inputRef = useRef(null)

  function handleChange(event) {
    const input = event.currentTarget
    const start = input.selectionStart ?? input.value.length
    const end = input.selectionEnd ?? start
    const digitsBeforeStart = input.value.slice(0, start).replace(/\D/g, '').length
    const digitsBeforeEnd = input.value.slice(0, end).replace(/\D/g, '').length
    const nextValue = input.value.replace(/[\s\u00a0\u202f]/g, '')
    onChange(nextValue)

    requestAnimationFrame(() => {
      if (document.activeElement !== inputRef.current) return
      const formatted = formatAmountInput(nextValue)
      inputRef.current.setSelectionRange(
        caretPosition(formatted, digitsBeforeStart),
        caretPosition(formatted, digitsBeforeEnd),
      )
    })
  }

  return (
    <input
      {...props}
      ref={inputRef}
      type="text"
      inputMode="numeric"
      value={formatAmountInput(value)}
      onChange={handleChange}
    />
  )
}
