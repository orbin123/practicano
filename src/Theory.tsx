import { useMemo } from 'react'
import { Fragment, jsx, jsxs } from 'react/jsx-runtime'
import { BookOpen, Check, Eye, EyeOff } from 'lucide-react'
import { toJsxRuntime } from 'hast-util-to-jsx-runtime'
import rehypeKatex from 'rehype-katex'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import 'katex/dist/katex.min.css'
import type { Note } from './workspaces'

const markdown = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkRehype)
  .use(rehypeSanitize, {
    ...defaultSchema,
    attributes: {
      ...defaultSchema.attributes,
      code: [
        ...(defaultSchema.attributes?.code ?? []),
        ['className', 'math-inline', 'math-display'],
      ],
    },
  })

// Sanitize the note before KaTeX adds its own MathML and layout styles.
const equations = markdown().use(rehypeKatex)

function noteTree(text: string, renderMath = false) {
  const processor = renderMath ? equations : markdown
  const tree = processor.runSync(processor.parse(text))
  if (tree.children.some((node) => node.type === 'element')) return tree
  return {
    ...tree,
    children: [{ type: 'element', tagName: 'p', properties: {}, children: [{ type: 'text', value: text }] }],
  } satisfies typeof tree
}

export function NoteList({ notes, selected, choose }: {
  notes: Note[]
  selected?: string
  choose: (id: string) => void
}) {
  return (
    <div className="list">
      {notes.length === 0 && <p className="empty-list">No theory notes in this exam yet.</p>}
      {notes.map((note) => {
        const count = noteTree(note.text).children.filter((node) => node.type === 'element').length
        return (
          <button key={note.id} className={`choice${note.id === selected ? ' selected' : ''}`} onClick={() => choose(note.id)}>
            <div>
              <strong>{note.title}</strong>
              <small>{count} {count === 1 ? 'block' : 'blocks'}</small>
            </div>
            {note.id === selected && <Check />}
          </button>
        )
      })}
    </div>
  )
}

function renderBlocks(text: string) {
  return noteTree(text, true).children
    .filter((node) => node.type === 'element')
    .map((node) => ({
      name: node.tagName === 'p' ? 'paragraph' : 'block',
      content: toJsxRuntime(node, {
        Fragment, jsx, jsxs,
        components: {
          a: ({ href, ...props }) => <a href={href} {...props} target={href?.startsWith('#') ? undefined : '_blank'} rel="noopener noreferrer" />,
          img: ({ alt }) => <>{alt}</>,
        },
      }),
    }))
}

export function TheoryReader({ note, hidden, toggle, revealAll, fontSize }: {
  note: Note
  hidden: Set<number>
  toggle: (index: number) => void
  revealAll: () => void
  fontSize: number
}) {
  const blocks = useMemo(() => renderBlocks(note.text), [note.text])
  return (
    <section className="panel theory-reader" aria-label="Theory reader">
      <header>
        <h2><BookOpen /> <span aria-live="polite">{hidden.size} of {blocks.length} hidden</span></h2>
        <button className="button secondary reveal-all" disabled={!hidden.size} onClick={revealAll}>
          <Eye /> Reveal all
        </button>
      </header>
      <div className="pane">
        <div className="reading-page" style={{ fontSize: fontSize + 2 }}>
          {blocks.map((block, index) => {
            const covered = hidden.has(index)
            return (
              <div
                key={index}
                className={`recall-block${covered ? ' covered' : ''}`}
                onClick={(event) => {
                  if (!(event.target instanceof Element) || event.target.closest('a, button')) return
                  const selection = window.getSelection()
                  if (selection?.type === 'Range' && event.currentTarget.contains(selection.anchorNode)) return
                  toggle(index)
                }}
              >
                <div className="block-content" aria-hidden={covered || undefined}>{block.content}</div>
                <button
                  className={covered ? 'recall-prompt' : 'icon block-toggle'}
                  aria-label={`${covered ? 'Reveal' : 'Hide'} ${block.name} ${index + 1}`}
                  title={covered ? 'Reveal ' + block.name : 'Hide ' + block.name}
                  onClick={() => toggle(index)}
                >
                  {covered
                    ? <><Eye /> {block.name === 'paragraph' ? 'Paragraph hidden' : 'Block hidden'} <small>Click to reveal</small></>
                    : <EyeOff />}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
