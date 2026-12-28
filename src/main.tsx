import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ClipboardList,
  FileCode,
  Files,
  FolderOpen,
  Keyboard,
  Lightbulb,
  Lock,
  Maximize,
  Minimize,
  Minus,
  Moon,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Settings,
  Sun,
  Trophy,
  X,
} from 'lucide-react'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/jetbrains-mono'
import { Code, Language } from './Code'
import { NoteEditor, SnippetEditor } from './Editors'
import { initial, levels, makeUnits, transition, type Action } from './practice'
import type { Snippet } from './snippets'
import { defaultSize, load, storageKey, type Exam, type Mode, type Note, type Preferences } from './workspaces'
import './style.css'

declare global {
  interface Window {
    desktop?: {
      mac: boolean
      toggleFullscreen: () => void
      onFullscreen: (callback: (full: boolean) => void) => () => void
      onZoom: (callback: (step: number) => void) => () => void
    }
  }
}

const minSize = 10
const maxSize = 32
const TheoryReader = lazy(() => import('./Theory').then(({ TheoryReader }) => ({ default: TheoryReader })))
const NoteList = lazy(() => import('./Theory').then(({ NoteList }) => ({ default: NoteList })))
const descriptions = [
  'Hide and recall one line at a time.',
  'Practice groups of up to six lines.',
  'Hide all the code and rewrite it in one go.',
]
const titles = {
  exams: 'Exams',
  newExam: 'New exam',
  library: 'Snippet library',
  notes: 'Theory notes',
  settings: 'Settings',
  shortcuts: 'Keyboard shortcuts',
  edit: 'Edit snippet',
  create: 'New snippet',
  editNote: 'Edit theory note',
  createNote: 'New theory note',
  restart: 'Restart practice?',
}
type Modal = keyof typeof titles

function Bars({ level }: { level: number }) {
  return (
    <span className="bars" aria-hidden>
      {[1, 2, 3].map((i) => (
        <i key={i} style={{ height: 4 * i + 3, opacity: i <= level ? 1 : 0.26 }} />
      ))}
    </span>
  )
}

function App() {
  const [prefs, setPrefs] = useState(load)
  const [fullscreen, setFullscreen] = useState(window.desktop?.mac ?? false)
  const [saveError, setSaveError] = useState(false)
  const [round, setRound] = useState(initial)
  const [fileIndex, setFileIndex] = useState(0)
  const [hidden, setHidden] = useState(() => new Set<number>())
  const [modal, setModal] = useState<Modal | null>(null)
  const [menu, setMenu] = useState(false)
  const [examName, setExamName] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const levelMenu = useRef<HTMLDivElement>(null)
  const currentStep = useRef<HTMLLIElement>(null)

  const { exams, examId, mode, level, dark, fontSize } = prefs
  const theory = mode === 'theory'
  const exam = exams.find((item) => item.id === examId) ?? exams[0]
  const { snippets, notes, selectedSnippet, selectedNote } = exam
  const snippet = snippets.find((item) => item.id === selectedSnippet) ?? snippets[0]
  const note = notes.find((item) => item.id === selectedNote) ?? notes[0]
  const files = snippet?.files
  const source = files ? files[fileIndex] : snippet
  const units = useMemo(() => source ? makeUnits(source.code.split('\n'), level) : [], [source, level])
  const noun = ['line', 'block', files ? 'file' : 'snippet'][level - 1]
  const { phase } = round
  const active = phase === 'writing' || phase === 'review'
  const done = phase === 'done'
  const nextFile = done ? files?.[fileIndex + 1] : undefined
  const complete = done && !nextFile
  const inProgress = !complete && (fileIndex > 0 || phase !== 'idle')
  const retry = phase === 'writing' && !units[round.index].text.startsWith(round.draft)
  const warning = inProgress && <p className="warning">Changing the level or snippet restarts practice.</p>
  const content = theory ? note : snippet
  const levelName = (i: number) => i === 2 && files ? 'Full file' : levels[i]
  let status = ''
  if (saveError) status = 'Storage unavailable. Your changes will only last for this session.'
  else if (theory && note) status = 'Click a block to hide it. Recall it, then click again to check.'
  else if (!theory && complete) status = files
    ? 'Practice complete! You recalled every file.'
    : 'Practice complete! You recalled the entire snippet.'
  else if (!theory && nextFile) status = 'File complete. The next file is unlocked.'
  else if (!theory && retry) status = 'There’s a mismatch on the highlighted line. Check your typing and spacing.'
  else if (!theory && source) status = 'Peeking clears your current ' + noun + '. ' + (
    level === 3 ? 'You’ll start over from the beginning.' : 'Completed lines stay intact.'
  )

  const zoom = useCallback((step: number) => {
    setPrefs((prev) => ({
      ...prev,
      fontSize: step === 0 ? defaultSize : Math.max(minSize, Math.min(maxSize, prev.fontSize + step)),
    }))
  }, [])

  useEffect(() => {
    const offZoom = window.desktop?.onZoom(zoom)
    const offScreen = window.desktop?.onFullscreen(setFullscreen)
    return () => {
      offZoom?.()
      offScreen?.()
    }
  }, [zoom])

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(prefs))
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
  }, [prefs])

  useEffect(() => {
    if (modal && !dialog.current?.open) dialog.current?.showModal()
    if (!modal) dialog.current?.close()
  }, [modal])

  useEffect(() => {
    if (!theory) currentStep.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [fileIndex, files, theory])

  function update(values: Partial<Preferences>) {
    setPrefs((prev) => ({ ...prev, ...values }))
  }

  function updateExam(values: Partial<Exam>) {
    setPrefs((prev) => ({
      ...prev,
      exams: prev.exams.map((item) => item.id === exam.id ? { ...item, ...values } : item),
    }))
  }

  function send(action: Action) {
    setRound((prev) => transition(prev, action, units))
  }

  function close() {
    setModal(null)
  }

  function resetPractice() {
    setRound(initial)
    setFileIndex(0)
    setMenu(false)
  }

  function practiceAction() {
    if (nextFile) {
      setFileIndex(fileIndex + 1)
      send('reset')
      return
    }
    if (complete) setFileIndex(0)
    send('start')
  }

  useEffect(() => {
    function outside(event: PointerEvent) {
      if (!levelMenu.current?.contains(event.target as Node)) setMenu(false)
    }
    function command(event: KeyboardEvent) {
      if (modal) return
      if (event.key === 'Escape') setMenu(false)
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        ['+', '=', '-', '0'].includes(event.key)
      ) {
        event.preventDefault()
        zoom(event.key === '0' ? 0 : event.key === '-' ? -1 : 1)
        return
      }
      if (
        theory || !source ||
        event.repeat || event.isComposing || event.target instanceof HTMLSelectElement ||
        event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)
      ) return

      event.preventDefault()
      setMenu(false)
      if (active) send(phase === 'review' ? 'hide' : 'peek')
      else practiceAction()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', command)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', command)
    }
  })

  function chooseExam(id: string) {
    if (id !== exam.id) {
      update({ examId: id })
      resetPractice()
      setHidden(new Set())
    }
    close()
  }

  function createExam() {
    const name = examName.trim()
    if (!name) return
    const item: Exam = {
      id: crypto.randomUUID(),
      name,
      snippets: [],
      notes: [],
      selectedSnippet: '',
      selectedNote: '',
    }
    update({ exams: [...exams, item], examId: item.id })
    resetPractice()
    setHidden(new Set())
    close()
  }

  function chooseSnippet(id: string) {
    if (id !== snippet?.id) {
      updateExam({ selectedSnippet: id })
      resetPractice()
    }
    close()
  }

  function saveSnippet(item: Snippet) {
    updateExam({
      snippets: modal === 'create' ? [item, ...snippets] : snippets.map((previous) => previous.id === item.id ? item : previous),
      selectedSnippet: item.id,
    })
    resetPractice()
    close()
  }

  function deleteSnippet() {
    const remaining = snippets.filter((item) => item.id !== snippet?.id)
    updateExam({ snippets: remaining, selectedSnippet: remaining[0]?.id ?? '' })
    resetPractice()
    close()
  }

  function chooseNote(id: string) {
    if (id !== note?.id) {
      updateExam({ selectedNote: id })
      setHidden(new Set())
    }
    close()
  }

  function saveNote(item: Note) {
    updateExam({
      notes: modal === 'createNote' ? [item, ...notes] : notes.map((previous) => previous.id === item.id ? item : previous),
      selectedNote: item.id,
    })
    setHidden(new Set())
    close()
  }

  function deleteNote() {
    const remaining = notes.filter((item) => item.id !== note?.id)
    updateExam({ notes: remaining, selectedNote: remaining[0]?.id ?? '' })
    setHidden(new Set())
    close()
  }

  function toggleBlock(index: number) {
    setHidden((previous) => {
      const next = new Set(previous)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  const levelList = levels.map((name, i) => (
    <button
      key={name}
      className={'choice' + (level === i + 1 ? ' selected' : '')}
      aria-pressed={level === i + 1}
      onClick={() => {
        if (level !== i + 1) {
          update({ level: i + 1 })
          resetPractice()
          close()
        } else setMenu(false)
      }}
    >
      <Bars level={i + 1} />
      <div>
        <strong>Level {i + 1} · {levelName(i)}</strong>
        <small>{descriptions[i]}</small>
      </div>
      {level === i + 1 && <Check />}
    </button>
  ))
  const openLibrary = () => setModal(theory ? 'notes' : 'library')
  const addContent = () => setModal(theory ? 'createNote' : 'create')

  return (
    <div className={'app' + (dark ? ' dark' : '')}>
      <nav className={window.desktop?.mac ? (fullscreen ? 'mac' : 'mac windowed') : ''}>
        <div className="wrap">
          <div className="nav-start">
            <div className="brand">
              <img src="./cat.svg" alt="" />
              Practicano
            </div>
            <button className="exam-trigger" aria-label={'Exams, current exam ' + exam.name} title="Switch or create an exam" onClick={() => setModal('exams')}>
              <FolderOpen />
              <span>{exam.name}</span>
              <ChevronDown />
            </button>
          </div>
          <div className="links">
            <div className="mode-select">
              <select aria-label="Study mode" value={mode} onChange={(event) => {
                update({ mode: event.target.value as Mode })
                setMenu(false)
              }}>
                <option value="practical">Practical</option>
                <option value="theory">Theory</option>
              </select>
              <ChevronDown aria-hidden />
            </div>
            <button onClick={openLibrary} aria-label={theory ? 'Theory notes' : 'Snippets'} title={theory ? 'Theory notes' : 'Snippets'}>
              {theory ? <BookOpen /> : <FolderOpen />}
              <span>{theory ? 'Notes' : 'Snippets'}</span>
            </button>
            <button className="nav-add" onClick={addContent} aria-label={theory ? 'Add theory note' : 'Add snippet'} title={theory ? 'Add theory note' : 'Add snippet'}>
              <Plus />
              <span>{theory ? 'Add note' : 'Add snippet'}</span>
            </button>
            <i />
            <button onClick={() => setModal('settings')} aria-label="Settings" title="Settings">
              <Settings />
            </button>
            <button
              className="icon"
              aria-label={dark ? 'Light mode' : 'Dark mode'}
              title={dark ? 'Light mode' : 'Dark mode'}
              onClick={() => update({ dark: !dark })}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            {window.desktop && (
              <button
                className="icon"
                aria-label={fullscreen ? 'Exit full screen' : 'Enter full screen'}
                title={fullscreen ? 'Exit full screen' : 'Enter full screen'}
                onClick={window.desktop.toggleFullscreen}
              >
                {fullscreen ? <Minimize /> : <Maximize />}
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="wrap">
        <div className="toolbar">
          <h1>
            {content ? (
              <button onClick={openLibrary} title={theory ? 'Choose theory note' : 'Choose snippet'}>
                <span>{content.title}</span>
                <ChevronDown />
              </button>
            ) : theory ? 'Theory notes' : 'Practicals'}
          </h1>
          {theory && note && (
            <div className="controls theory-controls">
              <button className="button secondary" onClick={() => setModal('editNote')}>
                <Pencil /> Edit note
              </button>
            </div>
          )}
          {!theory && source && (
            <div className="controls">
              <div className="level" ref={levelMenu}>
                <button className="button secondary" onClick={() => setMenu(!menu)} aria-expanded={menu}>
                  <Bars level={level} /> Level {level}
                  <span className="detail"><em>·</em>{levelName(level - 1)}</span>
                  <ChevronDown />
                </button>
                {menu && <div className="dropdown">{levelList}{warning}</div>}
              </div>
              {inProgress && (
                <button className="button secondary" onClick={() => setModal('restart')}>
                  <RotateCcw /> Restart
                </button>
              )}
              {!active && (
                <button className="button primary start" onClick={practiceAction}>
                  {nextFile ? <ArrowRight /> : complete ? <RotateCcw /> : <Play fill="currentColor" />}
                  {nextFile ? 'Next file' : complete ? 'Practice again' : 'Start practice'}
                </button>
              )}
            </div>
          )}
        </div>

        {!content ? (
          <section className="panel empty-workspace">
            <div className="welcome">
              <div className="empty-icon">{theory ? <BookOpen /> : <FileCode />}</div>
              <h3>{theory ? 'No theory notes yet' : 'No snippets yet'}</h3>
              <p>{theory ? 'Add a note and hide paragraphs as you read to recall them.' : 'Add a single snippet or a file-by-file exercise for this exam.'}</p>
              <button className="button primary" onClick={addContent}>
                <Plus /> {theory ? 'New theory note' : 'New snippet'}
              </button>
            </div>
          </section>
        ) : theory && note ? (
          <Suspense fallback={<section className="panel theory-reader" aria-busy="true" />}>
            <TheoryReader key={note.id} {...{ note, hidden, fontSize }} toggle={toggleBlock} revealAll={() => setHidden(new Set())} />
          </Suspense>
        ) : !theory && source && (
          <>
            {snippet?.question && (
              <section className="practice-question" aria-labelledby="practice-question-title">
                <h2 id="practice-question-title"><ClipboardList /> Question</h2>
                <p>{snippet.question}</p>
              </section>
            )}
            {files && (
              <div className="file-route">
                <div className="file-count" aria-live="polite">
                  <Files />
                  <span>{fileIndex + Number(done)} / {files.length} files recalled</span>
                </div>
                <ol aria-label="Practice files">
                  {files.map((file, index) => {
                    const current = index === fileIndex
                    const finished = index < fileIndex || (current && done)
                    const locked = index > fileIndex && !(nextFile && index === fileIndex + 1)
                    return (
                      <li key={file.id} ref={current ? currentStep : undefined} aria-current={current ? 'step' : undefined} className={current ? 'current-file' : ''} title={file.name}>
                        {finished ? <Check className="success" /> : locked ? <Lock /> : <FileCode />}
                        <span>{file.name}</span>
                        <span className="sr">{finished ? 'Completed' : locked ? 'Locked' : current ? 'Current file' : 'Unlocked'}</span>
                      </li>
                    )
                  })}
                </ol>
              </div>
            )}
            <Code key={files?.[fileIndex].id ?? snippet?.id} snippet={source} isFile={Boolean(files)} {...{ units, round, send, noun, fontSize }} edit={() => setModal('edit')} />
          </>
        )}

        <footer>
          <div className={saveError || (!theory && retry) ? 'mismatch' : !theory && done ? 'success' : ''} role="status">
            {status && (!theory && complete && !saveError ? <Trophy /> : <Lightbulb />)}
            {status}
          </div>
          {content && (
            <div className="tools">
              <div className="zoom" role="group" aria-label={theory ? 'Reading zoom' : 'Code zoom'} onMouseDown={(event) => event.preventDefault()}>
                <button aria-label="Zoom out" title="Zoom out (⌘ −)" disabled={fontSize <= minSize} onClick={() => zoom(-1)}><Minus /></button>
                <button aria-label="Reset zoom" title="Reset zoom (⌘ 0)" onClick={() => zoom(0)}>{theory ? fontSize + 2 : fontSize} px</button>
                <button aria-label="Zoom in" title="Zoom in (⌘ +)" disabled={fontSize >= maxSize} onClick={() => zoom(1)}><Plus /></button>
              </div>
              {!theory && (
                <button aria-label="Shortcuts" onClick={() => setModal('shortcuts')}>
                  <Keyboard />
                  <span>Shortcuts</span>
                </button>
              )}
            </div>
          )}
        </footer>
      </main>

      <dialog
        ref={dialog}
        className={modal || ''}
        onCancel={close}
        onClick={(event) => {
          if (event.target === dialog.current) close()
        }}
        aria-labelledby="modal-title"
      >
        {modal && (
          <div className="modal" key={modal}>
            <div className="heading">
              <h2 id="modal-title">{titles[modal]}</h2>
              <button className="icon" aria-label="Close" onClick={close}><X /></button>
            </div>
            {modal === 'exams' && (
              <>
                <div className="list">
                  {exams.map((item) => (
                    <button key={item.id} className={'choice exam-choice' + (item.id === exam.id ? ' selected' : '')} onClick={() => chooseExam(item.id)}>
                      <FolderOpen />
                      <div>
                        <strong>{item.name}</strong>
                        <small>{item.snippets.length} {item.snippets.length === 1 ? 'practical' : 'practicals'} · {item.notes.length} {item.notes.length === 1 ? 'note' : 'notes'}</small>
                      </div>
                      {item.id === exam.id && <Check />}
                    </button>
                  ))}
                </div>
                <div className="actions">
                  <button className="button primary" onClick={() => {
                    setExamName('')
                    setModal('newExam')
                  }}><Plus /> New exam</button>
                </div>
              </>
            )}
            {modal === 'newExam' && (
              <form onSubmit={(event) => {
                event.preventDefault()
                createExam()
              }}>
                <label>
                  Exam name
                  <input autoFocus required maxLength={100} value={examName} placeholder="e.g. Cloud certification" onChange={(event) => setExamName(event.target.value)} />
                </label>
                <div className="actions">
                  <button type="button" className="button secondary" onClick={() => setModal('exams')}>Cancel</button>
                  <button type="submit" className="button primary" disabled={!examName.trim()}>Create exam</button>
                </div>
              </form>
            )}
            {modal === 'library' && (
              <>
                <div className="list">
                  {snippets.length === 0 && <p className="empty-list">No snippets in this exam yet.</p>}
                  {snippets.map((item) => (
                    <button key={item.id} className={'choice' + (item.id === snippet?.id ? ' selected' : '')} onClick={() => chooseSnippet(item.id)}>
                      <div>
                        <strong>{item.title}</strong>
                        <small>
                          {item.files
                            ? `File by file · ${item.files.length} ${item.files.length === 1 ? 'file' : 'files'}`
                            : <><Language language={item.language} /> · {item.code.split('\n').length} lines</>}
                        </small>
                      </div>
                      {item.id === snippet?.id && <Check />}
                    </button>
                  ))}
                </div>
                {warning}
                <div className="actions">
                  <button className="button primary" onClick={() => setModal('create')}><Plus /> New snippet</button>
                </div>
              </>
            )}
            {modal === 'notes' && (
              <>
                <Suspense fallback={null}>
                  <NoteList {...{ notes }} selected={note?.id} choose={chooseNote} />
                </Suspense>
                <div className="actions">
                  <button className="button primary" onClick={() => setModal('createNote')}><Plus /> New theory note</button>
                </div>
              </>
            )}
            {modal === 'settings' && (
              <>
                {!theory && (
                  <>
                    <h4>Practice level</h4>
                    {levelList}
                    {warning}
                  </>
                )}
                <h4>{theory ? 'Reading size' : 'Code size'}</h4>
                <div className="sizes">
                  {[13, 15, 17, 19].map((size) => (
                    <button key={size} className={'button secondary' + (fontSize === size ? ' selected' : '')} onClick={() => update({ fontSize: size })}>
                      {theory ? size + 2 : size} px
                    </button>
                  ))}
                </div>
              </>
            )}
            {modal === 'shortcuts' && (
              <>
                {[
                  files ? 'Start practice, advance a file or repeat' : 'Start or repeat practice',
                  'Hide the highlighted ' + noun,
                  'Peek and clear your attempt',
                  'Indent',
                  'New line in a block or ' + (files ? 'file' : 'snippet'),
                ].map((cmd, i) => (
                  <div key={cmd} className="shortcut">
                    {cmd}
                    <span>{i < 3 && <kbd>⌘</kbd>} <kbd>{i === 3 ? 'Tab' : 'Enter'}</kbd></span>
                  </div>
                ))}
                <div className="shortcut">
                  Zoom in, out or reset
                  <span><kbd>⌘</kbd> <kbd>+</kbd> / <kbd>−</kbd> / <kbd>0</kbd></span>
                </div>
                <p>⌘ Enter changes with the practice step. Use Ctrl Enter on Windows or Linux.</p>
              </>
            )}
            {(modal === 'edit' || modal === 'create') && (
              <SnippetEditor
                item={modal === 'edit' ? snippet : undefined}
                language={source?.language ?? 'javascript'}
                onSave={saveSnippet}
                onCancel={close}
                onDelete={modal === 'edit' ? deleteSnippet : undefined}
              />
            )}
            {(modal === 'editNote' || modal === 'createNote') && (
              <NoteEditor item={modal === 'editNote' ? note : undefined} onSave={saveNote} onCancel={close} onDelete={modal === 'editNote' ? deleteNote : undefined} />
            )}
            {modal === 'restart' && (
              <>
                <p>{files
                  ? 'This clears your file progress and takes you back to the first file.'
                  : 'This clears your progress and takes you back to the start of the snippet.'}</p>
                <div className="actions">
                  <button className="button secondary" onClick={close}>Cancel</button>
                  <button className="button primary" onClick={() => {
                    resetPractice()
                    close()
                  }}>Restart</button>
                </div>
              </>
            )}
          </div>
        )}
      </dialog>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
