import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import type { ExercisePlayer } from '../../web/src/player'
import type { Exercise } from './catalog'
import { base, Icon, thumb } from './ui'
import { t } from './lang'

/** The 3D part is the heaviest, so it is only fetched when an exercise is near. */
export const loadPlayer = () => import('../../web/src/player')

/** `short` leaves out the muscles, so that the sets fit on the same screen. The children stand under the body. */
export function Stage({ exercise, sex, short = false, children }: { exercise: Exercise; sex: 'male' | 'female'; short?: boolean; children?: ComponentChildren }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const player = useRef<ExercisePlayer | null>(null)
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState<'loading' | 'shown' | 'failed' | 'none'>('loading')
  const [attempt, setAttempt] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [slow, setSlow] = useState(false)
  const [muscle, setMuscle] = useState(0)
  const [mistake, setMistake] = useState(-1)
  const [wrong, setWrong] = useState(true)

  useEffect(() => {
    let gone = false
    loadPlayer()
      .then(({ ExercisePlayer }) => {
        if (gone || !canvas.current) return
        try {
          player.current = new ExercisePlayer(canvas.current, { data: `${base}data`, accent: 0xff4b33, onMuscle: (m) => setMuscle((old) => (old === m ? 0 : m)) })
        } catch {
          return setStatus('none')
        }
        // The page still scrolls when a finger moves up or down over the body.
        canvas.current.style.touchAction = 'pan-y'
        setReady(true)
      })
      .catch(() => !gone && setStatus('failed'))
    return () => {
      gone = true
      player.current?.dispose()
      player.current = null
    }
  }, [attempt])

  useEffect(() => {
    const p = player.current
    if (!ready || !p) return
    let gone = false
    setStatus('loading')
    setMuscle(0)
    setMistake(-1)
    p.load(exercise.id, sex, exercise.muscles.map((m) => m.share))
      .then((done) => !gone && done && setStatus('shown'))
      .catch((error) => {
        if (gone || (error instanceof DOMException && error.name === 'AbortError')) return
        setStatus('failed')
      })
    return () => {
      gone = true
    }
  }, [ready, exercise.id, sex, attempt])

  useEffect(() => {
    if (player.current) player.current.speed = slow ? 0.4 : 1
  }, [slow, ready])
  useEffect(() => {
    if (playing) player.current?.play()
    else player.current?.pause()
  }, [playing, ready])
  useEffect(() => player.current?.select(muscle), [muscle])
  useEffect(() => {
    if (status === 'shown') player.current?.compare(exercise.mistakes[mistake] ?? null, wrong)
  }, [mistake, wrong, status])

  const retry = () => {
    if (!player.current) setReady(false)
    setAttempt((n) => n + 1)
  }

  return (
    <div class={`stage ${short ? 'short' : ''}`}>
      <section class="view" aria-label={t('شرح التمرين')}>
        {status !== 'shown' && <img key={exercise.id} src={thumb(exercise.id, sex)} alt="" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />}
        <canvas ref={canvas} class={status === 'shown' ? '' : 'wait'} aria-label={t`${exercise.name}: لف الجسم بصباعك، ودوس على عضلة عشان تشوفها لوحدها`} />
        {status === 'loading' && <p class="state" role="status">{t('بنجهز الحركة…')}</p>}
        {status === 'failed' && <p class="state" role="alert">{t('الحركة ما اتحملتش.')}{' '}<button onClick={retry}>{t('جرب تاني')}</button></p>}
        {status === 'none' && <p class="state" role="alert">{t('جهازك مش بيدعم عرض الـ 3D. تقدر تكمل التمرين عادي.')}</p>}
        {mistake >= 0 && (
          <div class="versus" role="group" aria-label={t('شكل الأداء')}>
            <button aria-pressed={wrong} class="bad" onClick={() => setWrong(true)}><Icon name="close" />{t('الغلط')}</button>
            <button aria-pressed={!wrong} class="good" onClick={() => setWrong(false)}><Icon name="check" />{t('الصح')}</button>
          </div>
        )}
        <div class="controls">
          <button class="icon" aria-label={playing ? t('وقف الحركة') : t('شغل الحركة')} onClick={() => setPlaying(!playing)}><Icon name={playing ? 'pause' : 'play'} /></button>
          <button class="icon" aria-label={t('حركة بطيئة')} aria-pressed={slow} onClick={() => setSlow(!slow)}><Icon name="slow" /></button>
        </div>
      </section>
      <div class="info">
        {children}
        {exercise.mistakes.length > 0 && (
          <div class="mistakes" role="group" aria-label={t('أخطاء شائعة')}>
            {!short && <h2>{t('أخطاء شائعة:')}{' '}<span class="dim">{t('دوس وشوف الفرق')}</span></h2>}
            <div>
              {exercise.mistakes.map((m, i) => (
                <button key={i} aria-pressed={mistake === i} onClick={() => {
                  setMuscle(0)
                  setWrong(true)
                  setMistake(mistake === i ? -1 : i)
                  if (!short) scrollTo({ top: 0, behavior: 'smooth' })
                }}>
                  <Icon name="close" />
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        )}
        {!short && (
          <div class="muscles" role="group" aria-label={t('العضلات')}>
            <h2>{t('العضلات اللي بتشتغل')}</h2>
            {exercise.muscles.map((m, i) => (
              <button key={i} aria-pressed={muscle === i + 1} onClick={() => { setMistake(-1); setMuscle(muscle === i + 1 ? 0 : i + 1) }}>
                <span>{t(m.name)}</span>
                <i><b style={{ width: `${m.share * 100}%` }} /></i>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
