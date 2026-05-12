import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { BookOpen, ChevronRight, Loader2, Sparkles, Trophy } from 'lucide-react'
import { toast } from 'react-toastify'
import DotField from './components/DotField'
import SplashCursor from './components/SplashCursor'
import './App.css'

const TRIVIA_URL = 'https://the-trivia-api.com/v2/questions'

const CATEGORY_OPTIONS: { label: string; slug: string }[] = [
  { label: 'Arts & Literature', slug: 'arts_and_literature' },
  { label: 'Film & TV', slug: 'film_and_tv' },
  { label: 'Food & Drink', slug: 'food_and_drink' },
  { label: 'General Knowledge', slug: 'general_knowledge' },
  { label: 'Geography', slug: 'geography' },
  { label: 'History', slug: 'history' },
  { label: 'Music', slug: 'music' },
  { label: 'Science', slug: 'science' },
  { label: 'Society & Culture', slug: 'society_and_culture' },
  { label: 'Sport & Leisure', slug: 'sport_and_leisure' },
]

type DifficultyFilter = 'easy' | 'medium' | 'hard' | 'mixed'

type ApiQuestion = {
  id: string
  category: string
  correctAnswer: string
  incorrectAnswers: string[]
  question: { text: string }
  difficulty: string
  type: string
}

type QuizQuestion = {
  id: string
  prompt: string
  choices: string[]
  correctIndex: number
  category: string
  difficulty: string
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function toQuizQuestion(q: ApiQuestion): QuizQuestion {
  const choices = shuffle([q.correctAnswer, ...q.incorrectAnswers])
  return {
    id: q.id,
    prompt: q.question.text,
    choices,
    correctIndex: choices.indexOf(q.correctAnswer),
    category: q.category,
    difficulty: q.difficulty,
  }
}

function buildQuery(categorySlug: string, difficulty: DifficultyFilter, limit: number): string {
  const params = new URLSearchParams()
  params.set('categories', categorySlug)
  params.set('types', 'text_choice')
  params.set('limit', String(limit))
  if (difficulty !== 'mixed') {
    params.set('difficulties', difficulty)
  }
  return `${TRIVIA_URL}?${params.toString()}`
}

const LETTERS = ['A', 'B', 'C', 'D'] as const

const App = () => {
  const [phase, setPhase] = useState<'menu' | 'loading' | 'play' | 'results'>('menu')
  const [categorySlug, setCategorySlug] = useState('history')
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('hard')
  const [roundCount, setRoundCount] = useState(10)
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [revealed, setRevealed] = useState(false)

  const cardRef = useRef<HTMLDivElement>(null)
  const categoryLabel = useMemo(
    () => CATEGORY_OPTIONS.find((c) => c.slug === categorySlug)?.label ?? categorySlug,
    [categorySlug],
  )

  const current = questions[index]

  useLayoutEffect(() => {
    const el = cardRef.current
    if (phase !== 'play' || !el || !current) return
    gsap.fromTo(
      el,
      { opacity: 0, y: 28 },
      { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' },
    )
  }, [phase, index, current?.id])

  const startQuiz = useCallback(async () => {
    setPhase('loading')
    const url = buildQuery(categorySlug, difficulty, roundCount)
    try {
      const res = await fetch(url)
      if (!res.ok) {
        throw new Error(`Request failed (${res.status})`)
      }
      const data: unknown = await res.json()
      if (!Array.isArray(data) || data.length === 0) {
        toast.error('No questions returned. Try different settings.')
        setPhase('menu')
        return
      }
      const mapped = (data as ApiQuestion[])
        .filter((q) => q.type === 'text_choice' && q.question?.text)
        .map(toQuizQuestion)
      if (mapped.length === 0) {
        toast.error('Could not parse questions from the API.')
        setPhase('menu')
        return
      }
      setQuestions(mapped)
      setIndex(0)
      setScore(0)
      setPicked(null)
      setRevealed(false)
      setPhase('play')
    } catch (e) {
      console.error(e)
      toast.error('Could not reach The Trivia API. Check your connection.')
      setPhase('menu')
    }
  }, [categorySlug, difficulty, roundCount])

  const onPick = (choiceIndex: number) => {
    if (picked !== null || revealed || !current) return
    setPicked(choiceIndex)
    setRevealed(true)
    const correct = choiceIndex === current.correctIndex
    if (correct) {
      setScore((s) => s + 1)
      toast.success('Correct!', { autoClose: 1200 })
    } else {
      toast.error('Not quite — correct answer highlighted.')
    }
    window.setTimeout(() => {
      if (index + 1 >= questions.length) {
        setPhase('results')
        return
      }
      setIndex((i) => i + 1)
      setPicked(null)
      setRevealed(false)
    }, 1600)
  }

  const diffClass =
    current?.difficulty === 'easy'
      ? 'diff-easy'
      : current?.difficulty === 'medium'
        ? 'diff-medium'
        : 'diff-hard'

  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-0 h-[100dvh] w-full">
        <DotField
          dotRadius={1.5}
          dotSpacing={14}
          bulgeStrength={67}
          glowRadius={160}
          sparkle={false}
          waveAmplitude={0}
          gradientFrom="rgba(232, 197, 71, 0.22)"
          gradientTo="rgba(90, 120, 200, 0.12)"
          glowColor="rgba(10, 14, 23, 0.82)"
          aria-hidden
        />
      </div>
      <div className="app relative z-10">
      <header className="app-header">
        <h1>Legendary Millionaire</h1>
        <p>Trivia powered by The Trivia API</p>
      </header>

      {phase === 'menu' && (
        <div className="panel">
          <div className="field">
            <label>Category</label>
            <div className="select-row">
              {CATEGORY_OPTIONS.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  className={`chip ${categorySlug === c.slug ? 'active' : ''}`}
                  onClick={() => setCategorySlug(c.slug)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Difficulty</label>
            <div className="select-row">
              {(
                [
                  { v: 'easy' as const, t: 'Easy' },
                  { v: 'medium' as const, t: 'Medium' },
                  { v: 'hard' as const, t: 'Hard' },
                  { v: 'mixed' as const, t: 'Mixed' },
                ] satisfies { v: DifficultyFilter; t: string }[]
              ).map(({ v, t }) => (
                <button
                  key={v}
                  type="button"
                  className={`chip ${difficulty === v ? 'active' : ''}`}
                  onClick={() => setDifficulty(v)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Number of questions</label>
            <div className="select-row">
              {[5, 10, 15].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`chip ${roundCount === n ? 'active' : ''}`}
                  onClick={() => setRoundCount(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <button type="button" className="primary-btn" onClick={startQuiz}>
            <Sparkles size={20} aria-hidden />
            Start quiz
          </button>
        </div>
      )}

      {phase === 'loading' && (
        <div className="panel" style={{ textAlign: 'center' }}>
          <Loader2 className="spin" size={40} color="var(--gold)" aria-label="Loading" />
          <p style={{ marginTop: 16, color: 'var(--text-muted)' }}>Fetching questions…</p>
        </div>
      )}

      {phase === 'play' && current && (
        <div className="panel">
          <div className="quiz-meta">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span className="badge">
                <BookOpen size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                {categoryLabel}
              </span>
              <span className={`badge ${diffClass}`}>{current.difficulty}</span>
            </div>
            <span className="progress-text">
              Question {index + 1} / {questions.length}
            </span>
          </div>

          <div ref={cardRef} className="question-card">
            <p className="question-text">{current.prompt}</p>
            <div className="answers">
              {current.choices.map((text, i) => {
                let cls = 'answer-btn'
                if (revealed) {
                  if (i === current.correctIndex) cls += ' correct'
                  else if (i === picked && i !== current.correctIndex) cls += ' wrong'
                }
                return (
                  <button
                    key={`${current.id}-${i}`}
                    type="button"
                    className={cls}
                    disabled={revealed}
                    onClick={() => onPick(i)}
                  >
                    <span className="letter">{LETTERS[i]}</span>
                    <span>{text}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="score-strip">
            <span>
              Score: <strong>{score}</strong>
            </span>
            <span style={{ opacity: 0.7 }}>Pick the best answer</span>
          </div>
        </div>
      )}

      {phase === 'results' && (
        <div className="panel results">
          <h2>
            <Trophy
              size={28}
              color="var(--gold)"
              style={{ verticalAlign: 'middle', marginRight: 8 }}
              aria-hidden
            />
            Quiz complete
          </h2>
          <p>
            You answered <strong style={{ color: 'var(--gold)' }}>{score}</strong> out of{' '}
            <strong>{questions.length}</strong> correctly in <strong>{categoryLabel}</strong>
            {difficulty !== 'mixed' && (
              <>
                {' '}
                at <strong>{difficulty}</strong> difficulty.
              </>
            )}
            {difficulty === 'mixed' && <> with mixed difficulties.</>}
          </p>
          <button
            type="button"
            className="primary-btn"
            onClick={() => {
              setPhase('menu')
              setQuestions([])
            }}
          >
            <ChevronRight size={20} aria-hidden />
            Play again
          </button>
        </div>
      )}

      <footer className="footer-credit">
        Questions from{' '}
        <a href="https://the-trivia-api.com/" target="_blank" rel="noreferrer">
          The Trivia API
        </a>
        {' '}
        (CC BY-NC 4.0).
      </footer>
      </div>
      <SplashCursor RAINBOW_MODE={false} COLOR="#e8c547" DYE_RESOLUTION={1024} />
    </>
  )
}

export default App
