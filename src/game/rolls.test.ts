import { describe, expect, it } from 'vitest'
import { Roll, RollTableKabu, RollTableMe, RollTableMulti } from './rolls'

const byName = (table: Roll[], name: string): Roll => {
  const roll = table.find(r => r.name === name)
  if (!roll) throw new Error(`roll not found: ${name}`)
  return roll
}

describe('RollTable structure', () => {
  it('has 7 multi, 3 me and 9 kabu rolls', () => {
    expect(RollTableMulti).toHaveLength(7)
    expect(RollTableMe).toHaveLength(3)
    expect(RollTableKabu).toHaveLength(9)
  })

  it('multi rolls are f=multi and me/kabu rolls are f=add', () => {
    expect(RollTableMulti.every(r => r.f === 'multi')).toBe(true)
    expect(RollTableMe.every(r => r.f === 'add')).toBe(true)
    expect(RollTableKabu.every(r => r.f === 'add')).toBe(true)
  })
})

describe('RollTableMulti judge truth table', () => {
  it('pinzoro: only [1,1,1]', () => {
    const roll = byName(RollTableMulti, 'pinzoro')
    expect(roll.judge([1, 1, 1], 3)).toBe(true)
    expect(roll.judge([1, 1, 2], 4)).toBe(false)
    expect(roll.judge([2, 2, 2], 6)).toBe(false)
    expect(roll.judge([0, 0, 0], 0)).toBe(false)
  })

  it('arashikabu: only [3,3,3]', () => {
    const roll = byName(RollTableMulti, 'arashikabu')
    expect(roll.judge([3, 3, 3], 9)).toBe(true)
    expect(roll.judge([3, 3, 2], 8)).toBe(false)
    expect(roll.judge([1, 1, 1], 3)).toBe(false)
  })

  it('kemono: only [6,6,6]', () => {
    const roll = byName(RollTableMulti, 'kemono')
    expect(roll.judge([6, 6, 6], 8)).toBe(true)
    expect(roll.judge([6, 6, 5], 7)).toBe(false)
    expect(roll.judge([7, 7, 7], 1)).toBe(false)
  })

  it('triple_seven: only [7,7,7]', () => {
    const roll = byName(RollTableMulti, 'triple_seven')
    expect(roll.judge([7, 7, 7], 1)).toBe(true)
    expect(roll.judge([7, 7, 6], 0)).toBe(false)
    expect(roll.judge([6, 6, 6], 8)).toBe(false)
  })

  it('zorome: triples other than 1/3/6/7', () => {
    const roll = byName(RollTableMulti, 'zorome')
    for (const n of [0, 2, 4, 5, 8, 9]) {
      expect(roll.judge([n, n, n], (n * 3) % 10)).toBe(true)
    }
    for (const n of [1, 3, 6, 7]) {
      expect(roll.judge([n, n, n], (n * 3) % 10)).toBe(false)
    }
    expect(roll.judge([2, 2, 3], 7)).toBe(false)
    expect(roll.judge([2, 3, 2], 7)).toBe(false)
  })

  it('shigoro: any permutation of 4/5/6, nothing else', () => {
    const roll = byName(RollTableMulti, 'shigoro')
    for (const t of [
      [4, 5, 6],
      [4, 6, 5],
      [5, 4, 6],
      [5, 6, 4],
      [6, 4, 5],
      [6, 5, 4],
    ]) {
      expect(roll.judge(t, 5)).toBe(true)
    }
    expect(roll.judge([4, 5, 5], 4)).toBe(false)
    expect(roll.judge([3, 5, 6], 4)).toBe(false)
    expect(roll.judge([4, 5, 7], 6)).toBe(false)
  })

  it('hifumi: any permutation of 1/2/3, nothing else', () => {
    const roll = byName(RollTableMulti, 'hifumi')
    for (const t of [
      [1, 2, 3],
      [1, 3, 2],
      [2, 1, 3],
      [2, 3, 1],
      [3, 1, 2],
      [3, 2, 1],
    ]) {
      expect(roll.judge(t, 6)).toBe(true)
    }
    expect(roll.judge([1, 2, 4], 7)).toBe(false)
    expect(roll.judge([0, 2, 3], 5)).toBe(false)
    expect(roll.judge([1, 1, 3], 5)).toBe(false)
  })

  it('multi calcGain multiplies src (with sign)', () => {
    expect(byName(RollTableMulti, 'pinzoro').calcGain(10, [1, 1, 1], 3)).toBe(
      50
    )
    expect(
      byName(RollTableMulti, 'arashikabu').calcGain(10, [3, 3, 3], 9)
    ).toBe(30)
    expect(byName(RollTableMulti, 'kemono').calcGain(10, [6, 6, 6], 8)).toBe(
      -60
    )
    expect(
      byName(RollTableMulti, 'triple_seven').calcGain(10, [7, 7, 7], 1)
    ).toBe(30)
    expect(byName(RollTableMulti, 'zorome').calcGain(10, [2, 2, 2], 6)).toBe(30)
    expect(byName(RollTableMulti, 'shigoro').calcGain(10, [4, 5, 6], 5)).toBe(
      20
    )
    expect(byName(RollTableMulti, 'hifumi').calcGain(10, [1, 2, 3], 6)).toBe(
      -20
    )
    expect(byName(RollTableMulti, 'pinzoro').calcGain(0, [1, 1, 1], 3)).toBe(0)
    expect(byName(RollTableMulti, 'pinzoro').calcGain(-4, [1, 1, 1], 3)).toBe(
      -20
    )
  })
})

describe('RollTableMe judge truth table', () => {
  it('pink_ribbon: exactly [1,0,1] in order', () => {
    const roll = byName(RollTableMe, 'pink_ribbon')
    expect(roll.judge([1, 0, 1], 2)).toBe(true)
    expect(roll.judge([1, 1, 0], 2)).toBe(false)
    expect(roll.judge([0, 1, 1], 2)).toBe(false)
    expect(roll.judge([1, 0, 2], 3)).toBe(false)
    expect(roll.judge([1, 1, 1], 3)).toBe(false)
  })

  it('pink_ribbon calcGain is a flat 10 regardless of src', () => {
    const roll = byName(RollTableMe, 'pink_ribbon')
    expect(roll.calcGain(0, [1, 0, 1], 2)).toBe(10)
    expect(roll.calcGain(999, [1, 0, 1], 2)).toBe(10)
    expect(roll.calcGain(-5, [1, 0, 1], 2)).toBe(10)
  })

  it('pinbasami: 1 x 1 with x != 1 (x may be 0)', () => {
    const roll = byName(RollTableMe, 'pinbasami')
    expect(roll.judge([1, 0, 1], 2)).toBe(true)
    expect(roll.judge([1, 9, 1], 1)).toBe(true)
    expect(roll.judge([1, 1, 1], 3)).toBe(false)
    expect(roll.judge([2, 5, 1], 8)).toBe(false)
    expect(roll.judge([1, 5, 2], 8)).toBe(false)
  })

  it('pinbasami calcGain returns the middle digit', () => {
    const roll = byName(RollTableMe, 'pinbasami')
    expect(roll.calcGain(0, [1, 7, 1], 9)).toBe(7)
    expect(roll.calcGain(0, [1, 0, 1], 2)).toBe(0)
    expect(roll.calcGain(123, [1, 9, 1], 1)).toBe(9)
  })

  it('me: a pair plus a single >= 2, order independent', () => {
    const roll = byName(RollTableMe, 'me')
    // pair low, single high
    expect(roll.judge([2, 2, 5], 9)).toBe(true)
    expect(roll.judge([5, 2, 2], 9)).toBe(true)
    expect(roll.judge([2, 5, 2], 9)).toBe(true)
    // pair high, single low but >= 2
    expect(roll.judge([5, 5, 2], 2)).toBe(true)
    expect(roll.judge([3, 3, 2], 8)).toBe(true)
    // pair plus single of exactly 2 is the boundary
    expect(roll.judge([9, 9, 2], 0)).toBe(true)
    expect(roll.judge([1, 1, 2], 4)).toBe(true)
  })

  it('me: rejects triples, no-pair tuples and a single < 2', () => {
    const roll = byName(RollTableMe, 'me')
    expect(roll.judge([2, 2, 2], 6)).toBe(false)
    expect(roll.judge([1, 2, 3], 6)).toBe(false)
    expect(roll.judge([4, 5, 6], 5)).toBe(false)
    // pair of 2s with a 1: the single is < 2
    expect(roll.judge([2, 2, 1], 5)).toBe(false)
    expect(roll.judge([1, 2, 2], 5)).toBe(false)
    // pair of 1s / 0s with a 1 or 0 single
    expect(roll.judge([1, 1, 1], 3)).toBe(false)
    expect(roll.judge([0, 0, 1], 1)).toBe(false)
    expect(roll.judge([0, 1, 1], 2)).toBe(false)
    expect(roll.judge([2, 2, 0], 4)).toBe(false)
  })

  it('me calcGain returns the single digit, 0 when not a me', () => {
    const roll = byName(RollTableMe, 'me')
    expect(roll.calcGain(0, [2, 2, 5], 9)).toBe(5)
    expect(roll.calcGain(0, [5, 5, 2], 2)).toBe(2)
    expect(roll.calcGain(0, [1, 1, 9], 1)).toBe(9)
    expect(roll.calcGain(0, [1, 2, 3], 6)).toBe(0)
    expect(roll.calcGain(0, [2, 2, 2], 6)).toBe(0)
  })
})

describe('RollTableKabu judge truth table', () => {
  const expectedNames: Record<number, string> = {
    1: 'pin',
    2: 'nizou',
    3: 'santa',
    4: 'yotsuya',
    5: 'goke',
    6: 'roppou',
    7: 'shichiken',
    8: 'oicho',
    9: 'kabu',
  }

  it('exactly one kabu roll matches each mod 1..9, gain equals mod', () => {
    for (let mod = 1; mod <= 9; mod++) {
      const matched = RollTableKabu.filter(r => r.judge([0, 0, 0], mod))
      expect(matched).toHaveLength(1)
      expect(matched[0].name).toBe(expectedNames[mod])
      expect(matched[0].calcGain(999, [0, 0, 0], mod)).toBe(mod)
    }
  })

  it('mod 0 matches no kabu roll (tuple is irrelevant)', () => {
    expect(RollTableKabu.some(r => r.judge([9, 9, 9], 0))).toBe(false)
    expect(RollTableKabu.some(r => r.judge([0, 0, 0], 0))).toBe(false)
  })

  it('kabu judge ignores the tuple entirely', () => {
    const pin = byName(RollTableKabu, 'pin')
    expect(pin.judge([9, 8, 7], 1)).toBe(true)
    expect(pin.judge([0, 0, 0], 1)).toBe(true)
    expect(pin.judge([0, 0, 1], 2)).toBe(false)
  })
})
