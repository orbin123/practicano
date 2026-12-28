import { samples, type Snippet } from './snippets'

export type Mode = 'practical' | 'theory'
export type Note = { id: string; title: string; text: string }
export type Exam = {
  id: string
  name: string
  snippets: Snippet[]
  notes: Note[]
  selectedSnippet: string
  selectedNote: string
}

export type Preferences = {
  exams: Exam[]
  examId: string
  mode: Mode
  level: number
  dark: boolean
  fontSize: number
}

type PreviousPreferences = Pick<Preferences, 'level' | 'dark' | 'fontSize'> & {
  snippets: Snippet[]
  selected: string
}

export const defaultSize = 15
export const storageKey = 'practicano.v2'

function readStorage<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null')
  } catch {
    return null
  }
}

export function load(): Preferences {
  const stored = readStorage<Preferences>(storageKey)
  if (stored?.exams?.length) return stored

  const { snippets, selected, level, dark, fontSize } = readStorage<PreviousPreferences>('practicano.v1') ?? {
    snippets: samples,
    selected: samples[0].id,
    level: 1,
    dark: false,
    fontSize: defaultSize,
  }
  const exam: Exam = {
    id: 'default',
    name: 'My Exam',
    snippets,
    selectedSnippet: selected,
    notes: [],
    selectedNote: '',
  }
  return { exams: [exam], examId: exam.id, mode: 'practical', level, dark, fontSize }
}
