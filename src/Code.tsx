import { useLayoutEffect, useMemo, useRef } from 'react'
import type { ReactNode, KeyboardEvent, UIEvent } from 'react'
import { Check, CodeXml, Eye, EyeOff, Pencil, SquareTerminal } from 'lucide-react'
import Prism from 'prismjs'
import 'prismjs/components/prism-typescript'
import 'prismjs/components/prism-python'
import 'prismjs/components/prism-java'
import 'prismjs/components/prism-c'
import 'prismjs/components/prism-cpp'
import 'prismjs/components/prism-swift'
import 'prismjs/components/prism-rust'
import 'prismjs/components/prism-go'
import 'prismjs/components/prism-sql'
import 'prismjs/components/prism-bash'
import 'prismjs/components/prism-yaml'
import 'prismjs/components/prism-docker'
import { languages, type Source } from './snippets'
import type { Round, Action, Unit } from './practice'

// Split tokens (including multiline comments) into rows without injecting HTML.
function colorize(snippet: Source) {
  const rows: ReactNode[][] = [[]]
  const grammar = Prism.languages[snippet.language]
  function visit(token: Prism.TokenStream, type = '') {
    if (typeof token === 'string') {
      token.split('\n').forEach((chunk, i) => {
        if (i) rows.push([])
        const row = rows[rows.length - 1]
        if (chunk)
          row.push(
            <span key={row.length} className={type}>
              {chunk}
            </span>,
          )
      })
    } else if (Array.isArray(token)) {
      token.forEach((t) => visit(t, type))
    } else visit(token.content, 'token ' + token.type)
  }
  try {
    visit(grammar ? Prism.tokenize(snippet.code, grammar) : snippet.code)
  } catch {
    return snippet.code.split('\n')
  }
  return rows
}

export function Language({ language }: { language: Source['language'] }) {
  return (
    <span className="language">
      {language === 'javascript' && <b>JS</b>}
      {languages[language]}
    </span>
  )
}

type Props = {
  snippet: Source
  units: Unit[]
  round: Round
  send: (action: Action) => void
  edit: () => void
  noun: string
  fontSize: number
  isFile: boolean
}

export function Code({ snippet, units, round, send, edit, noun, fontSize, isFile }: Props) {
  const rows = useMemo(() => colorize(snippet), [snippet])
  const lines = useMemo(() => snippet.code.split('\n'), [snippet])
  const left = useRef<HTMLDivElement>(null)
  const right = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const { phase, index, draft, peeked } = round
  const writing = phase === 'writing'
  const review = phase === 'review'
  const active = writing || review
  const unit = units[index]
  const completed = unit?.start ?? rows.length
  const draftLines = draft.split('\n')
  const hasError = writing && !unit.text.startsWith(draft)
  const firstError = hasError
    ? draftLines.findIndex((line, i) => {
        const target = lines[completed + i]
        return i < draftLines.length - 1 ? target !== line : !target?.startsWith(line)
      })
    : -1

  // The visible text sets the height of a logical row in both panes. While the
  // answer is hidden only the draft determines the height, including soft wraps.
  useLayoutEffect(() => {
    if (!active) return
    const answers = left.current!.querySelectorAll<HTMLElement>('.row')
    const references = right.current!.querySelectorAll<HTMLElement>('.row')
    const mirrors = new Map<Element, HTMLElement>()
    const observer = new ResizeObserver((entries) => {
      for (const { target, contentRect } of entries) {
        mirrors.get(target)!.style.height = contentRect.height + 'px'
      }
    })
    references.forEach((row, i) => {
      const drafting = writing && i >= unit.start && i < unit.end
      const source = drafting ? answers[i] : row
      const mirror = drafting ? row : answers[i]
      mirrors.set(source, mirror)
      observer.observe(source)
    })
    return () => {
      observer.disconnect()
      mirrors.forEach((row) => row.style.removeProperty('height'))
    }
  }, [unit, active, writing])

  useLayoutEffect(() => {
    const pane = right.current!
    if (phase === 'idle') pane.scrollTop = 0
    if (!active) return

    const current = pane.querySelectorAll<HTMLElement>('.current')
    const first = current[0]
    const last = current[current.length - 1]
    const top = first.offsetTop + first.parentElement!.offsetTop
    const bottom = top + last.offsetTop - first.offsetTop + last.offsetHeight
    if (top < pane.scrollTop || bottom > pane.scrollTop + pane.clientHeight - 12) {
      pane.scrollTop = Math.max(0, top - Math.max(0, Math.min(48, pane.clientHeight - (bottom - top))))
    }
    left.current!.scrollTop = pane.scrollTop
    if (input.current) {
      input.current.focus({ preventScroll: true })
      input.current.setSelectionRange(input.current.value.length, input.current.value.length)
    }
  }, [phase, unit])

  function scroll(event: UIEvent<HTMLDivElement>) {
    if (!active && phase !== 'done') return
    const from = event.currentTarget
    const to = (from === left.current ? right : left).current!
    if (Math.abs(to.scrollTop - from.scrollTop) > 1) to.scrollTop = from.scrollTop
  }

  function insert(event: KeyboardEvent<HTMLTextAreaElement>) {
    const el = event.currentTarget
    if (event.metaKey || event.ctrlKey || event.nativeEvent.isComposing) return
    if (event.key !== 'Tab' && event.key !== 'Enter') return
    if (event.shiftKey && event.key === 'Tab') return
    event.preventDefault()
    const before = draft.slice(0, el.selectionStart)
    const row = before.split('\n').length
    const indent = lines[unit.start + row]?.match(/^[ \t]*/)?.[0] || ''
    const tab = snippet.code.includes('\t') ? '\t' : '  '
    if (event.key === 'Enter' && draftLines.length >= unit.end - unit.start) return
    const text = event.key === 'Tab' ? tab : '\n' + indent
    el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end')
    send({ value: el.value })
  }

  function rowClass(i: number) {
    return (
      'row' +
      (active && i >= unit.start && i < unit.end ? ' current' : '') +
      (i < completed ? ' completed' : '')
    )
  }
  const toggle = () => send(writing ? 'peek' : 'hide')
  const label = (writing ? 'Peek at ' : 'Hide ') + noun

  return (
    <div className="workspace" style={{ '--font': fontSize + 'px' } as React.CSSProperties}>
      <section className="panel">
        <header>
          <h2>
            <SquareTerminal />
            Your code
          </h2>
          <div className="progress" aria-live="polite">
            <div className="track">
              <i style={{ width: (completed / rows.length) * 100 + '%' }} />
            </div>
            <span>
              {completed} / {rows.length} lines
            </span>
          </div>
        </header>
        <div className="pane left" ref={left} onScroll={scroll}>
          {phase === 'idle' ? (
            <div className="welcome">
              <img src="./practice.svg" alt="" />
              <h3>Ready to practice?</h3>
              <p>
                Start practice, then hide {noun === 'snippet' || noun === 'file' ? 'the ' + noun : 'a ' + noun}{' '}
                <span className="direction">on the right</span>
                <span className="below">below</span> <br />
                to type it here from memory.
              </p>
            </div>
          ) : (
            <div className="sheet">
              {rows.slice(0, completed).map((row, i) => (
                <div className={rowClass(i)} key={i}>
                  <span className="number">{i + 1}</span>
                  <code>{row}</code>
                </div>
              ))}
              {active && (
                <div className="entry">
                  {rows.slice(completed, unit.end).map((_, offset) => (
                    <div
                      className={rowClass(completed + offset) + (firstError === offset ? ' error' : '')}
                      key={offset}
                    >
                      <span className="number">{completed + offset + 1}</span>
                      {writing ? (
                        <code className="sizer" aria-hidden="true">
                          {draftLines[offset]}
                        </code>
                      ) : (
                        offset === 0 && (
                          <span className="prompt">
                            {peeked ? 'Cleared. ' : ''}Hide {noun} to{' '}
                            {peeked ? 'try again' : 'start typing'}
                          </span>
                        )
                      )}
                    </div>
                  ))}
                  {writing && (
                    <textarea
                      key={index}
                      ref={input}
                      aria-label="Type from memory"
                      aria-invalid={hasError}
                      wrap="soft"
                      spellCheck={false}
                      autoCapitalize="off"
                      autoCorrect="off"
                      autoComplete="off"
                      value={draft}
                      onKeyDown={insert}
                      onChange={(e) =>
                        send({
                          value: e.target.value
                            .replace(/\r/g, '')
                            .split('\n')
                            .slice(0, unit.end - unit.start)
                            .join('\n'),
                        })
                      }
                    />
                  )}
                </div>
              )}
              {active &&
                rows.slice(unit.end).map((_, offset) => (
                  <div className="row" key={unit.end + offset}>
                    <span className="number">{unit.end + offset + 1}</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      </section>
      <section className="panel reference">
        <header>
          <h2>
            <CodeXml />
            Reference
          </h2>
          {active ? (
            <button className="small-action" onClick={toggle}>
              {writing ? <Eye /> : <EyeOff />}
              {label}
            </button>
          ) : (
            <div className="meta">
              <Language language={snippet.language} />
              <i />
              <button className="icon" title="Edit snippet" aria-label="Edit snippet" onClick={edit}>
                <Pencil />
              </button>
            </div>
          )}
        </header>
        <div className="pane right" ref={right} onScroll={scroll}>
          <div className="sheet">
            {rows.map((row, i) => {
              const current = active && i >= unit.start && i < unit.end
              return (
                <div
                  key={i}
                  className={rowClass(i)}
                  onClick={current ? toggle : undefined}
                  title={current ? label : undefined}
                >
                  <span className="number">{i + 1}</span>
                  {current && writing ? <span className="mask" /> : <code>{row}</code>}
                  {i < completed && lines[i] && <Check className="correct" />}
                </div>
              )
            })}
          </div>
        </div>
      </section>
      <div className="sr" role="status">
        {phase === 'done'
          ? (isFile ? 'File complete' : 'Practice complete')
          : active
            ? (writing ? 'Type from memory' : 'Review') + ' starting at line ' + (completed + 1)
            : ''}
      </div>
    </div>
  )
}
