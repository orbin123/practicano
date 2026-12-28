import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initial, makeUnits, normalize, transition } from '../src/practice.ts'

test('blank lines are skipped between lines and preserved in full snippets', () => {
  const code = normalize('\r\na  \r\n  b\r\n \r\nc\n')
  assert.equal(code, 'a\n  b\n\nc')
  const lines = code.split('\n')
  assert.deepEqual(
    makeUnits(lines, 1).map((u) => u.start),
    [0, 1, 3],
  )
  assert.deepEqual(
    makeUnits(lines, 2).map((u) => u.text),
    ['a\n  b', 'c'],
  )
  assert.deepEqual(makeUnits(lines, 3), [{ start: 0, end: 4, text: code }])
})

test('level two splits long blocks without losing or repeating lines', () => {
  const lines = Array.from({ length: 19 }, (_, i) => String(i))
  const units = makeUnits(lines, 2)
  assert.ok(units.every((u) => u.end - u.start <= 6))
  assert.equal(units.map((u) => u.text).join('\n'), lines.join('\n'))
})

for (const level of [1, 2, 3]) {
  test('level ' + level + ' locks input until hidden and clears only the current unit on peek', () => {
    const units = makeUnits(['one', '  two', '', 'three', 'four'], level)
    let round = initial
    const send = (action) => (round = transition(round, action, units))
    send('start')
    for (const [index, unit] of units.entries()) {
      send({ value: unit.text })
      assert.equal(round.phase, 'review')
      send('hide')
      send({ value: unit.text + 'x' })
      assert.equal(round.phase, 'writing')
      send('peek')
      assert.equal(round.draft, '')
      assert.equal(round.index, index)
      assert.equal(round.phase, 'review')
      send('hide')
      send({ value: unit.text })
      assert.equal(round.index, index + 1)
    }
    assert.equal(round.phase, 'done')
    send('reset')
    assert.deepEqual(round, initial)
  })
}
