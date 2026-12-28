import { useRef, useState, type KeyboardEvent } from 'react'
import { ArrowDown, ArrowUp, FileCode, Files, Plus, Trash2 } from 'lucide-react'
import { normalize } from './practice'
import { fileLanguage, languages, type PracticeFile, type Snippet, type Source } from './snippets'
import type { Note } from './workspaces'

function FormActions({ item, valid, onCancel, onDelete }: {
  item: 'snippet' | 'note'
  valid: boolean
  onCancel: () => void
  onDelete?: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  return confirming ? (
    <div className="delete-confirm">
      <p>Delete this {item} from the exam?</p>
      <div className="actions">
        <button type="button" className="button secondary" onClick={() => setConfirming(false)}>Cancel</button>
        <button type="button" className="button primary danger" onClick={onDelete}>Delete</button>
      </div>
    </div>
  ) : (
    <div className="actions">
      {onDelete && (
        <button
          type="button"
          className="icon delete"
          aria-label={`Delete ${item}`}
          onClick={() => setConfirming(true)}
        >
          <Trash2 />
        </button>
      )}
      <button type="button" className="button secondary" onClick={onCancel}>Cancel</button>
      <button type="submit" className="button primary" disabled={!valid}>Save {item}</button>
    </div>
  )
}

function LanguageField({ value, onChange }: {
  value: Source['language']
  onChange: (language: Source['language']) => void
}) {
  return (
    <label>
      Language
      <select value={value} onChange={(event) => onChange(event.target.value as Source['language'])}>
        {Object.entries(languages).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  )
}

function CodeField({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  function indent(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Tab' || event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return
    event.preventDefault()
    const field = event.currentTarget
    field.setRangeText('  ', field.selectionStart, field.selectionEnd, 'end')
    onChange(field.value)
  }
  return (
    <label>
      Code
      <textarea
        spellCheck={false}
        required
        placeholder="Paste your code here"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={indent}
      />
    </label>
  )
}

function blankFile(): PracticeFile {
  return { id: crypto.randomUUID(), name: '', language: 'text', code: '' }
}

export function SnippetEditor({ item, language, onSave, onCancel, onDelete }: {
  item?: Snippet
  language: Source['language']
  onSave: (item: Snippet) => void
  onCancel: () => void
  onDelete?: () => void
}) {
  const [title, setTitle] = useState(item?.title ?? '')
  const [question, setQuestion] = useState(item?.question ?? '')
  const [multiFile, setMultiFile] = useState(Boolean(item?.files))
  const [files, setFiles] = useState(() => item?.files ?? [blankFile()])
  const [single, setSingle] = useState<Source>(() => item && !item.files ? item : { language, code: '' })
  const addedFile = useRef<string>(null)
  const names = files.map((file) => file.name.trim()).filter(Boolean)
  const duplicateNames = new Set(names).size < names.length
  const valid = Boolean(title.trim() && (multiFile
    ? !duplicateNames && files.every((file) => file.name.trim() && file.code.trim())
    : single.code.trim()))

  function updateFile(id: string, fields: Partial<PracticeFile>) {
    setFiles((previous) => previous.map((file) => file.id === id ? { ...file, ...fields } : file))
  }

  function moveFile(from: number, to: number) {
    setFiles((previous) => {
      const next = [...previous]
      const [file] = next.splice(from, 1)
      next.splice(to, 0, file)
      return next
    })
  }

  function save() {
    if (!valid) return
    const base = {
      id: item?.id ?? crypto.randomUUID(),
      title: title.trim(),
      question: question.trim() || undefined,
    }
    onSave(multiFile
      ? { ...base, files: files.map((file) => ({ ...file, name: file.name.trim(), code: normalize(file.code) })) }
      : { ...base, language: single.language, code: normalize(single.code) })
  }

  return (
    <form onSubmit={(event) => {
      event.preventDefault()
      if ((event.nativeEvent as SubmitEvent).submitter) save()
    }}>
      {!item && (
        <div className="format" role="group" aria-label="Snippet format">
          <button type="button" className="button secondary" aria-pressed={!multiFile} onClick={() => setMultiFile(false)}>
            <FileCode /> Single snippet
          </button>
          <button type="button" className="button secondary" aria-pressed={multiFile} onClick={() => setMultiFile(true)}>
            <Files /> File by file
          </button>
        </div>
      )}
      <label>
        Title
        <input
          autoFocus
          required
          placeholder="My snippet"
          value={title}
          maxLength={100}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>
      <label>
        Question <span className="field-optional">(optional)</span>
        <textarea
          className="question-input"
          placeholder="What should you build or solve?"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
        />
      </label>
      {multiFile ? (
        <>
          <p className="editor-hint">Add files in practice order. Completing one unlocks the next.</p>
          <div className="file-fields">
            {files.map((file, index) => (
              <fieldset className="file-fields-item" key={file.id}>
                <legend>File {index + 1}</legend>
                <div className="file-field-actions">
                  {files.length > 1 && (
                    <>
                      <button type="button" className="icon" aria-label={`Move file ${index + 1} up`} disabled={index === 0} onClick={() => moveFile(index, index - 1)}><ArrowUp /></button>
                      <button type="button" className="icon" aria-label={`Move file ${index + 1} down`} disabled={index === files.length - 1} onClick={() => moveFile(index, index + 1)}><ArrowDown /></button>
                      <button type="button" className="icon delete" aria-label={`Remove file ${index + 1}`} onClick={() => setFiles((previous) => previous.filter((other) => other.id !== file.id))}><Trash2 /></button>
                    </>
                  )}
                </div>
                <div className="fields">
                  <label>
                    File name
                    <input
                      ref={(input) => {
                        if (input && addedFile.current === file.id) {
                          input.focus()
                          addedFile.current = null
                        }
                      }}
                      required
                      placeholder="e.g. train.py"
                      maxLength={180}
                      value={file.name}
                      onChange={(event) => {
                        const name = event.target.value
                        const language = file.language === fileLanguage(file.name) ? fileLanguage(name) : file.language
                        updateFile(file.id, { name, language })
                      }}
                    />
                  </label>
                  <LanguageField value={file.language} onChange={(language) => updateFile(file.id, { language })} />
                </div>
                <CodeField value={file.code} onChange={(code) => updateFile(file.id, { code })} />
              </fieldset>
            ))}
          </div>
          {duplicateNames && <p className="form-error" role="status">Give each file a unique name or path.</p>}
          <button type="button" className="button secondary" onClick={() => {
            const file = blankFile()
            addedFile.current = file.id
            setFiles((previous) => [...previous, file])
          }}>
            <Plus /> Add file
          </button>
        </>
      ) : (
        <>
          <LanguageField value={single.language} onChange={(language) => setSingle({ ...single, language })} />
          <CodeField value={single.code} onChange={(code) => setSingle({ ...single, code })} />
        </>
      )}
      <FormActions item="snippet" {...{ valid, onCancel, onDelete }} />
    </form>
  )
}

export function NoteEditor({ item, onSave, onCancel, onDelete }: {
  item?: Note
  onSave: (item: Note) => void
  onCancel: () => void
  onDelete?: () => void
}) {
  const [title, setTitle] = useState(item?.title ?? '')
  const [text, setText] = useState(item?.text ?? '')
  const valid = Boolean(title.trim() && text.trim())
  return (
    <form onSubmit={(event) => {
      event.preventDefault()
      if (valid && (event.nativeEvent as SubmitEvent).submitter)
        onSave({ id: item?.id ?? crypto.randomUUID(), title: title.trim(), text: text.trim() })
    }}>
      <label>
        Title
        <input autoFocus required placeholder="My theory note" value={title} maxLength={100} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <label>
        Note content
        <textarea
          required
          className="note-input"
          aria-describedby="note-format"
          placeholder="Write your note in plain text or Markdown."
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <p id="note-format" className="note-format">
        Use <code>$x^2$</code> for inline math. For a standalone equation, put each <code>$$</code> on its own line.
      </p>
      <FormActions item="note" {...{ valid, onCancel, onDelete }} />
    </form>
  )
}
