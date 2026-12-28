export const levels = ['Line by line', 'Block by block', 'Full snippet']
export type Unit = { start: number; end: number; text: string }

export function normalize(code: string) {
  return code
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .replace(/^\n+|\n+$/g, '')
}

// End is exclusive. Blank separators count towards progress automatically.
export function makeUnits(lines: string[], level: number): Unit[] {
  const units: Unit[] = []
  let start = 0
  while (start < lines.length) {
    if (!lines[start].trim()) {
      start++
      continue
    }
    let end = start + 1
    if (level === 2) {
      while (end < lines.length && lines[end].trim()) end++
      // Split long paragraphs into roughly equal groups of at most six lines.
      const length = end - start
      end = start + Math.ceil(length / Math.ceil(length / 6))
    }
    if (level === 3) end = lines.length
    units.push({ start, end, text: lines.slice(start, end).join('\n') })
    start = end
  }
  return units
}

export type Round = {
  phase: 'idle' | 'review' | 'writing' | 'done'
  index: number
  draft: string
  peeked: boolean
}

export const initial: Round = { phase: 'idle', index: 0, draft: '', peeked: false }

export type Action = 'start' | 'reset' | 'hide' | 'peek' | { value: string }

export function transition(round: Round, action: Action, units: Unit[]): Round {
  if (action === 'reset') return initial
  if (action === 'start') return { ...initial, phase: 'review' }
  const unit = units[round.index]
  if (!unit) return round
  if (action === 'hide' && round.phase === 'review') {
    return { ...round, phase: 'writing', draft: unit.text.match(/^[ \t]*/)?.[0] ?? '', peeked: false }
  }
  if (round.phase !== 'writing') return round
  if (action === 'peek') return { ...round, phase: 'review', draft: '', peeked: true }
  if (typeof action !== 'object') return round
  if (action.value !== unit.text) return { ...round, draft: action.value }
  const index = round.index + 1
  return { ...initial, index, phase: index === units.length ? 'done' : 'review' }
}
