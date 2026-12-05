import { useEffect, useRef, useState } from 'react'
import { sendLog } from '../services/api'

const INITIAL_STATE = {
  report: null,
  visible: false,
  stage: 'question',
  feedback: '',
  error: '',
  sending: false,
  fading: false,
}

export default function ReportSurvey({ report }) {
  const [survey, setSurvey] = useState(INITIAL_STATE)
  const visibilityTimer = useRef(null)
  const closeButtonTimer = useRef(null)
  const fadeTimer = useRef(null)
  const hideTimer = useRef(null)
  const positiveDeadline = useRef(null)
  const positivePending = useRef(false)

  useEffect(() => {
    if (!report) return undefined

    positiveDeadline.current = null
    positivePending.current = false
    visibilityTimer.current = window.setTimeout(() => {
      setSurvey({ ...INITIAL_STATE, report, visible: true })
      closeButtonTimer.current = window.setTimeout(() => {
        setSurvey((current) => (
          current.report === report && current.visible
            ? { ...current, closeVisible: true }
            : current
        ))
      }, 1_000)
    }, 30_000)

    return () => {
      window.clearTimeout(visibilityTimer.current)
      window.clearTimeout(closeButtonTimer.current)
      window.clearTimeout(fadeTimer.current)
      window.clearTimeout(hideTimer.current)
    }
  }, [report])

  function updateSurvey(patch) {
    setSurvey((current) => (
      current.report === report ? { ...current, ...patch } : current
    ))
  }

  function closeSurvey() {
    window.clearTimeout(fadeTimer.current)
    window.clearTimeout(hideTimer.current)
    updateSurvey({ visible: false })
  }

  function startFade() {
    updateSurvey({ fading: true })
    hideTimer.current = window.setTimeout(() => {
      updateSurvey({ visible: false })
    }, 2_000)
  }

  function scheduleFade() {
    window.clearTimeout(fadeTimer.current)
    const delay = Math.max(0, positiveDeadline.current - Date.now())
    fadeTimer.current = window.setTimeout(() => {
      if (!positivePending.current) startFade()
    }, delay)
  }

  function scheduleFadeAfterDelay() {
    window.clearTimeout(fadeTimer.current)
    fadeTimer.current = window.setTimeout(startFade, 3_000)
  }

  async function submitPositive() {
    if (survey.sending) return
    if (positiveDeadline.current === null) positiveDeadline.current = Date.now() + 3_000
    positivePending.current = true
    updateSurvey({ stage: 'thanks', error: '', sending: true })

    try {
      await sendLog('survey-usefull/positive')
      positivePending.current = false
      updateSurvey({ sending: false })
      scheduleFade()
    } catch {
      positivePending.current = false
      window.clearTimeout(fadeTimer.current)
      updateSurvey({
        sending: false,
        error: 'Не удалось отправить отзыв. Попробуйте ещё раз.',
      })
    }
  }

  async function submitNegative() {
    updateSurvey({ stage: 'feedback', error: '', sending: true })
    try {
      await sendLog('survey-usefull/negative')
      updateSurvey({ sending: false })
    } catch {
      updateSurvey({
        sending: false,
        error: 'Не удалось отправить отзыв. Попробуйте ещё раз.',
      })
    }
  }

  async function submitFeedback(event) {
    event.preventDefault()
    if (survey.sending || !survey.feedback.trim()) return

    updateSurvey({ error: '', sending: true })
    try {
      await sendLog(`survey-usefull/negative-feedback/${survey.feedback}`)
      updateSurvey({ sending: false, stage: 'thanks', feedback: '' })
      scheduleFadeAfterDelay()
    } catch {
      updateSurvey({
        sending: false,
        error: 'Не удалось отправить отзыв. Попробуйте ещё раз.',
      })
    }
  }

  if (!survey.visible || survey.report !== report) return null

  return (
    <aside
      aria-live="polite"
      aria-label="Опрос о полезности отчёта"
      className={`fixed bottom-4 right-4 z-50 w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-border bg-white p-5 shadow-xl shadow-black/15 sm:bottom-6 sm:right-6 ${
        survey.fading ? 'survey-fade-out' : ''
      }`}
    >
      {survey.stage === 'question' && (
        <>
          <p className="font-semibold text-dark">Была ли информация вам полезна?</p>
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={submitPositive}
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark"
            >
              Да
            </button>
            <button
              type="button"
              onClick={submitNegative}
              className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-dark transition hover:bg-surface"
            >
              Нет
            </button>
            {survey.closeVisible && (
              <button
                type="button"
                onClick={closeSurvey}
                className="ml-1 text-sm font-medium text-muted underline underline-offset-2 transition hover:text-dark"
              >
                Закрыть
              </button>
            )}
          </div>
        </>
      )}

      {survey.stage === 'feedback' && (
        <form onSubmit={submitFeedback}>
          <label htmlFor="report-survey-feedback" className="font-semibold text-dark">
            Расскажите что не понравилось
          </label>
          <textarea
            id="report-survey-feedback"
            value={survey.feedback}
            onChange={(event) => updateSurvey({ feedback: event.target.value })}
            maxLength={1900}
            rows={3}
            className="mt-3 block w-full resize-y rounded-lg border border-border px-3 py-2 text-sm text-dark outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
          />
          <div className="mt-3 flex gap-2">
            <button
              type="submit"
              disabled={survey.sending || !survey.feedback.trim()}
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              Отправить
            </button>
            {survey.closeVisible && (
              <button
                type="button"
                onClick={closeSurvey}
                className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-dark transition hover:bg-surface"
              >
                Закрыть
              </button>
            )}
          </div>
        </form>
      )}

      {survey.stage === 'thanks' && (
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold text-dark">Спасибо за отзыв</p>
          {survey.error && (
            <button
              type="button"
              onClick={submitPositive}
              disabled={survey.sending}
              className="shrink-0 text-sm font-semibold text-brand hover:text-brand-dark disabled:opacity-50"
            >
              Повторить отправку
            </button>
          )}
        </div>
      )}

      {survey.error && (
        <p role="alert" className="mt-2 text-sm text-brand-dark">{survey.error}</p>
      )}
    </aside>
  )
}
