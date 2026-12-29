import { describe, expect, it } from 'vitest'
import { RollTableKabu, RollTableMe, RollTableMulti } from './rolls'
import { Rule, Score } from './rule'

// A tuple/mod pair that wins nothing: no pair, no sequence, mod 0.
const blank = (): number[] => [0, 1, 3]

const makeInputs = (
  overrides: { index: number; tuple: number[]; mod: number }[]
): { tuples: number[][]; mods: number[] } => {
  const tuples = Array.from({ length: 11 }, blank)
  const mods = Array.from({ length: 11 }, () => 0)
  for (const o of overrides) {
    tuples[o.index] = o.tuple
    mods[o.index] = o.mod
  }
  return { tuples, mods }
}

const rollName = (score: Score): string =>
  typeof score.roll === 'string' ? score.roll : score.roll.name

describe('Rule.calcTuples', () => {
  it('builds the 11 lines (vertical, anti-diagonal, diagonal)', () => {
    const tuples = Rule.calcTuples(
      [0, 1, 2, 3, 4],
      [5, 6, 7, 8, 9],
      [9, 8, 7, 6, 5]
    )
    expect(tuples).toEqual([
      [0, 5, 9], // a
      [1, 6, 8], // b
      [2, 7, 7], // c
      [3, 8, 6], // d
      [4, 9, 5], // e
      [2, 6, 9], // f
      [3, 7, 8], // g
      [4, 8, 7], // h
      [0, 6, 7], // i
      [1, 7, 6], // j
      [2, 8, 5], // k
    ])
  })
})

describe('Rule.calcScores', () => {
  it('returns 11 scores with ids a..k and eye strings, none won', () => {
    const { tuples, mods } = makeInputs([])
    const scores = Rule.calcScores(tuples, mods, false)
    expect(scores).toHaveLength(11)
    expect(scores.map(s => s.id)).toEqual([
      'a',
      'b',
      'c',
      'd',
      'e',
      'f',
      'g',
      'h',
      'i',
      'j',
      'k',
    ])
    expect(scores[0].eye).toBe('013')
    expect(scores.every(s => !s.won)).toBe(true)
    expect(scores.every(s => s.roll === '')).toBe(true)
    expect(scores.every(s => s.gain === undefined)).toBe(true)
  })

  it('assigns rolls by priority multi > me > kabu', () => {
    const { tuples, mods } = makeInputs([
      { index: 0, tuple: [1, 1, 1], mod: 1 }, // pinzoro over pin
      { index: 1, tuple: [4, 5, 6], mod: 5 }, // shigoro over goke
      { index: 2, tuple: [1, 0, 1], mod: 1 }, // pink_ribbon over pin
      { index: 3, tuple: [2, 2, 5], mod: 5 }, // me over goke
      { index: 4, tuple: [0, 1, 3], mod: 5 }, // goke fallback
    ])
    const scores = Rule.calcScores(tuples, mods, false)
    expect(rollName(scores[0])).toBe('pinzoro')
    expect(rollName(scores[1])).toBe('shigoro')
    expect(rollName(scores[2])).toBe('pink_ribbon')
    expect(rollName(scores[3])).toBe('me')
    expect(rollName(scores[4])).toBe('goke')
  })

  it('treats an empty add sum as 1 before the multi step', () => {
    const { tuples, mods } = makeInputs([
      { index: 0, tuple: [1, 1, 1], mod: 3 },
    ])
    const scores = Rule.calcScores(tuples, mods, false)
    expect(scores[0].gain).toBe(5) // 1 * 5, not 0 * 5
    expect(scores[0].sum).toBe(5)
  })

  it('accumulates me gains in line order', () => {
    const { tuples, mods } = makeInputs([
      { index: 0, tuple: [1, 0, 1], mod: 2 }, // pink_ribbon +10
      { index: 1, tuple: [1, 7, 1], mod: 9 }, // pinbasami +7
      { index: 2, tuple: [2, 2, 5], mod: 9 }, // me +5
    ])
    const scores = Rule.calcScores(tuples, mods, false)
    expect(scores[0].gain).toBe(10)
    expect(scores[0].sum).toBe(10)
    expect(scores[1].gain).toBe(7)
    expect(scores[1].sum).toBe(17)
    expect(scores[2].gain).toBe(5)
    expect(scores[2].sum).toBe(22)
  })

  it('runs the whole me step before the kabu step, regardless of line', () => {
    const { tuples, mods } = makeInputs([
      { index: 0, tuple: [0, 1, 3], mod: 5 }, // goke on line a
      { index: 10, tuple: [1, 0, 1], mod: 2 }, // pink_ribbon on line k
    ])
    const scores = Rule.calcScores(tuples, mods, false)
    expect(scores[10].gain).toBe(10)
    expect(scores[10].sum).toBe(10)
    expect(scores[0].gain).toBe(5)
    expect(scores[0].sum).toBe(15)
  })

  it('multiplies the accumulated add sum in the multi step', () => {
    const { tuples, mods } = makeInputs([
      { index: 0, tuple: [1, 0, 1], mod: 2 }, // +10 -> 10
      { index: 1, tuple: [0, 1, 3], mod: 9 }, // kabu +9 -> 19
      { index: 2, tuple: [1, 1, 1], mod: 3 }, // pinzoro x5
    ])
    const scores = Rule.calcScores(tuples, mods, false)
    expect(scores[2].gain).toBe(95)
    expect(scores[2].sum).toBe(95)
  })

  it('chains multiple multi rolls, each replacing the sum', () => {
    const { tuples, mods } = makeInputs([
      { index: 0, tuple: [1, 1, 1], mod: 3 }, // 1 * 5 = 5
      { index: 1, tuple: [2, 2, 2], mod: 6 }, // 5 * 3 = 15
    ])
    const scores = Rule.calcScores(tuples, mods, false)
    expect(scores[0].gain).toBe(5)
    expect(scores[1].gain).toBe(15)
    expect(scores[1].sum).toBe(15)
  })

  it('chains negative multi rolls (hifumi then kemono)', () => {
    const { tuples, mods } = makeInputs([
      { index: 0, tuple: [1, 2, 3], mod: 6 }, // 1 * -2 = -2
      { index: 1, tuple: [6, 6, 6], mod: 8 }, // -2 * -6 = 12
    ])
    const scores = Rule.calcScores(tuples, mods, false)
    expect(scores[0].gain).toBe(-2)
    expect(scores[1].gain).toBe(12)
    expect(scores[1].sum).toBe(12)
  })

  it('clamps multi gains to +9999', () => {
    const overrides = Array.from({ length: 11 }, (_, i) => ({
      index: i,
      tuple: [1, 1, 1],
      mod: 3,
    }))
    const { tuples, mods } = makeInputs(overrides)
    const scores = Rule.calcScores(tuples, mods, false)
    expect(scores[10].gain).toBe(9999)
    expect(scores[10].sum).toBe(9999)
  })

  it('clamps multi gains to -9999', () => {
    const overrides = Array.from({ length: 10 }, (_, i) => ({
      index: i,
      tuple: [1, 1, 1],
      mod: 3,
    }))
    overrides.push({ index: 10, tuple: [1, 2, 3], mod: 6 }) // 9999 * -2
    const { tuples, mods } = makeInputs(overrides)
    const scores = Rule.calcScores(tuples, mods, false)
    expect(scores[10].gain).toBe(-9999)
    expect(scores[10].sum).toBe(-9999)
  })

  it('revolution flips only the multi gain sign', () => {
    const single = makeInputs([{ index: 0, tuple: [1, 1, 1], mod: 3 }])
    const singleScores = Rule.calcScores(single.tuples, single.mods, true)
    expect(singleScores[0].gain).toBe(-5)
    expect(singleScores[0].sum).toBe(-5)

    const mixed = makeInputs([
      { index: 0, tuple: [1, 0, 1], mod: 2 }, // me +10, not flipped
      { index: 1, tuple: [1, 1, 1], mod: 3 }, // 10 * 5 = 50 -> -50
    ])
    const mixedScores = Rule.calcScores(mixed.tuples, mixed.mods, true)
    expect(mixedScores[0].gain).toBe(10)
    expect(mixedScores[1].gain).toBe(-50)
    expect(mixedScores[1].sum).toBe(-50)
  })
})

describe('Rule.getStep', () => {
  const scoreWith = (roll: Score['roll']): Score => ({
    id: 'a',
    eye: '000',
    tuple: [0, 0, 0],
    mod: 0,
    won: true,
    roll,
  })

  it('string (unwon) roll defaults to kabu', () => {
    expect(Rule.getStep(scoreWith(''))).toBe('kabu')
  })

  it('pink_ribbon / pinbasami / me are me step even though f=add', () => {
    for (const roll of RollTableMe) {
      expect(Rule.getStep(scoreWith(roll))).toBe('me')
    }
  })

  it('kabu table rolls are kabu step', () => {
    for (const roll of RollTableKabu) {
      expect(Rule.getStep(scoreWith(roll))).toBe('kabu')
    }
  })

  it('multi table rolls are multi step', () => {
    for (const roll of RollTableMulti) {
      expect(Rule.getStep(scoreWith(roll))).toBe('multi')
    }
  })
})

describe('Rule.calcCurrentScores', () => {
  const fake = (
    rollNameToFind: string,
    table: typeof RollTableMulti,
    sum: number
  ): Score => {
    const roll = table.find(r => r.name === rollNameToFind)
    if (!roll) throw new Error(`roll not found: ${rollNameToFind}`)
    return {
      id: 'a',
      eye: '000',
      tuple: [0, 0, 0],
      mod: 0,
      won: true,
      roll,
      gain: sum,
      sum,
    }
  }

  it('empty / unwon scores give [0, 0, 0, 0]', () => {
    expect(Rule.calcCurrentScores([])).toEqual([0, 0, 0, 0])
    const unwon: Score = {
      id: 'a',
      eye: '013',
      tuple: [0, 1, 3],
      mod: 0,
      won: false,
      roll: '',
    }
    expect(Rule.calcCurrentScores([unwon])).toEqual([0, 0, 0, 0])
  })

  it('me only: kabu and multi fall back to the me max', () => {
    const scores = [
      fake('pink_ribbon', RollTableMe, 10),
      fake('me', RollTableMe, 17),
      fake('pinbasami', RollTableMe, 12),
    ]
    expect(Rule.calcCurrentScores(scores)).toEqual([17, 17, 17, 0])
  })

  it('kabu takes the max kabu sum, multi falls back to it', () => {
    const scores = [
      fake('pink_ribbon', RollTableMe, 10),
      fake('goke', RollTableKabu, 15),
      fake('pin', RollTableKabu, 11),
    ]
    expect(Rule.calcCurrentScores(scores)).toEqual([10, 15, 15, 0])
  })

  it('multi takes the LAST multi sum, not the max', () => {
    const scores = [
      fake('pink_ribbon', RollTableMe, 10),
      fake('goke', RollTableKabu, 15),
      fake('pinzoro', RollTableMulti, 50),
      fake('hifumi', RollTableMulti, 30),
    ]
    expect(Rule.calcCurrentScores(scores)).toEqual([10, 15, 30, 0])
  })

  it('integrates with calcScores output', () => {
    const { tuples, mods } = makeInputs([
      { index: 0, tuple: [1, 0, 1], mod: 2 },
      { index: 1, tuple: [1, 1, 1], mod: 3 },
    ])
    const scores = Rule.calcScores(tuples, mods, false)
    expect(Rule.calcCurrentScores(scores)).toEqual([10, 10, 50, 0])
  })
})

describe('Rule.addComboScore', () => {
  it('combo 0 and 1 leave the multi sum unchanged in slot 3', () => {
    expect(Rule.addComboScore([10, 15, 50, 0], 0)).toEqual([10, 15, 50, 50])
    expect(Rule.addComboScore([10, 15, 50, 0], 1)).toEqual([10, 15, 50, 50])
  })

  it('combo 2..10 multiplies by the combo count', () => {
    expect(Rule.addComboScore([10, 15, 50, 0], 2)).toEqual([10, 15, 50, 100])
    expect(Rule.addComboScore([10, 15, 50, 0], 5)).toEqual([10, 15, 50, 250])
    expect(Rule.addComboScore([10, 15, 50, 0], 10)).toEqual([10, 15, 50, 500])
  })

  it('combo above 10 is capped at x10', () => {
    expect(Rule.addComboScore([10, 15, 50, 0], 11)).toEqual([10, 15, 50, 500])
    expect(Rule.addComboScore([10, 15, 50, 0], 100)).toEqual([10, 15, 50, 500])
  })

  it('clamps the combo result to +/-9999', () => {
    expect(Rule.addComboScore([0, 0, 2000, 0], 6)).toEqual([0, 0, 2000, 9999])
    expect(Rule.addComboScore([0, 0, -2000, 0], 6)).toEqual([
      0, 0, -2000, -9999,
    ])
    expect(Rule.addComboScore([0, 0, -50, 0], 2)).toEqual([0, 0, -50, -100])
  })

  it('does not mutate the input array', () => {
    const input = [10, 15, 50, 0]
    Rule.addComboScore(input, 5)
    expect(input).toEqual([10, 15, 50, 0])
  })
})

describe('Rule.getReaches', () => {
  const noReach1 = [0, 0, 0, 0, 0]
  const noReach2 = [1, 4, 7, 8, 9]

  it('no reach pairs anywhere gives []', () => {
    expect(Rule.getReaches(noReach1, noReach2)).toEqual([])
  })

  it('detects reaches on multiple lines in a..k order', () => {
    // a = (1,1), e = (9,9); every other line is a non-reach pair
    expect(Rule.getReaches([1, 0, 0, 0, 9], [1, 4, 7, 8, 9])).toEqual([
      'a',
      'e',
    ])
  })

  it('detects a reach on the f line (eyes1[2] x eyes2[1])', () => {
    expect(Rule.getReaches([0, 0, 4, 0, 0], [1, 5, 7, 8, 9])).toEqual(['f'])
  })

  it('every double (n,n) is a reach on line a', () => {
    for (const n of [0, 1, 2, 3, 4, 5, 6, 7, 9]) {
      expect(Rule.getReaches([n, 0, 0, 0, 0], [n, 8, 4, 7, 8])).toEqual(['a'])
    }
    // (8,8) also makes line i = (eyes1[0], eyes2[1]) = (8,8) a reach
    expect(Rule.getReaches([8, 0, 0, 0, 0], [8, 8, 4, 7, 8])).toEqual([
      'a',
      'i',
    ])
  })

  it('adjacent reach pairs are reaches on line a', () => {
    const pairs: [number, number][] = [
      [4, 5],
      [5, 4],
      [4, 6],
      [6, 4],
      [5, 6],
      [6, 5],
      [1, 2],
      [2, 1],
      [1, 3],
      [3, 1],
      [2, 3],
      [3, 2],
    ]
    for (const [x, y] of pairs) {
      expect(Rule.getReaches([x, 0, 0, 0, 0], [y, 8, 4, 7, 8])).toEqual(['a'])
    }
  })

  it('near-miss pairs are not reaches', () => {
    const pairs: [number, number][] = [
      [0, 1],
      [1, 0],
      [3, 4],
      [4, 3],
      [6, 7],
      [7, 8],
      [9, 8],
      [0, 9],
      [5, 7],
    ]
    for (const [x, y] of pairs) {
      expect(Rule.getReaches([x, 0, 0, 0, 0], [y, 8, 4, 7, 8])).toEqual([])
    }
  })
})

describe('Rule.getZoneRolls', () => {
  it('detects each of the 9 zone tuples', () => {
    const zones: { tuple: number[]; name: string }[] = [
      { tuple: [1, 1, 0], name: '110' },
      { tuple: [3, 5, 9], name: '359' },
      { tuple: [4, 2, 7], name: '427' },
      { tuple: [4, 8, 8], name: '488' },
      { tuple: [5, 0, 1], name: '501' },
      { tuple: [5, 6, 4], name: '564' },
      { tuple: [7, 1, 2], name: '712' },
      { tuple: [8, 9, 3], name: '893' },
      { tuple: [9, 3, 1], name: '931' },
    ]
    for (const z of zones) {
      expect(Rule.getZoneRolls([z.tuple])).toEqual([z.name])
    }
  })

  it('preserves tuple order, not zone order, and counts duplicates', () => {
    expect(
      Rule.getZoneRolls([
        [9, 3, 1],
        [1, 1, 0],
        [1, 1, 0],
      ])
    ).toEqual(['931', '110', '110'])
  })

  it('near misses and empty input give []', () => {
    expect(Rule.getZoneRolls([])).toEqual([])
    expect(Rule.getZoneRolls([[1, 1, 1]])).toEqual([])
    expect(Rule.getZoneRolls([[1, 1, 2]])).toEqual([])
    expect(Rule.getZoneRolls([[4, 8, 7]])).toEqual([])
    expect(Rule.getZoneRolls([[0, 1, 1]])).toEqual([])
  })
})

describe('Rule.getNextSpeed', () => {
  it('score < 0: slows down, more at higher speeds, floor band unchanged', () => {
    const cases: [number, number][] = [
      [0, 0],
      [1, 1],
      [2, 1],
      [3, 2],
      [4, 2],
      [5, 3],
      [6, 3],
      [7, 4],
      [8, 4],
      [9, 5],
      [10, 5],
      [15, 10],
    ]
    for (const [speed, expected] of cases) {
      expect(Rule.getNextSpeed(speed, -1)).toBe(expected)
    }
  })

  it('score 0..49: +1 only in the lowest band, then slows down', () => {
    const cases: [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 2],
      [3, 3],
      [4, 3],
      [5, 4],
      [6, 4],
      [7, 5],
      [8, 5],
      [9, 6],
      [10, 6],
      [14, 10],
    ]
    for (const [speed, expected] of cases) {
      expect(Rule.getNextSpeed(speed, 0)).toBe(expected)
      expect(Rule.getNextSpeed(speed, 49)).toBe(expected)
    }
  })

  it('score 50..99: +1 up to the 4..5 band, then slows down', () => {
    const cases: [number, number][] = [
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 4],
      [5, 5],
      [6, 5],
      [7, 6],
      [8, 6],
      [9, 7],
      [10, 7],
      [13, 10],
    ]
    for (const [speed, expected] of cases) {
      expect(Rule.getNextSpeed(speed, 50)).toBe(expected)
      expect(Rule.getNextSpeed(speed, 99)).toBe(expected)
    }
  })

  it('score >= 100: +1 in every band below 10, unchanged at 10+', () => {
    const cases: [number, number][] = [
      [1, 2],
      [2, 3],
      [4, 5],
      [6, 7],
      [8, 9],
      [9, 10],
      [10, 10],
      [20, 20],
    ]
    for (const [speed, expected] of cases) {
      expect(Rule.getNextSpeed(speed, 100)).toBe(expected)
    }
  })

  it('score band boundaries at -1/0, 49/50 and 99/100 (speed 5)', () => {
    expect(Rule.getNextSpeed(5, -1)).toBe(3)
    expect(Rule.getNextSpeed(5, 0)).toBe(4)
    expect(Rule.getNextSpeed(5, 49)).toBe(4)
    expect(Rule.getNextSpeed(5, 50)).toBe(5)
    expect(Rule.getNextSpeed(5, 99)).toBe(5)
    expect(Rule.getNextSpeed(5, 100)).toBe(6)
  })
})

describe('Rule.getTime', () => {
  it('rule_1_* and rule_2_* pass elapsed seconds through, clamped at 0', () => {
    for (const rule of [
      'rule_1_2943',
      'rule_1_8390',
      'rule_1_37654',
      'rule_2_2943',
      'rule_2_8390',
      'rule_2_37654',
    ] as const) {
      expect(Rule.getTime(rule, 0)).toBe(0)
      expect(Rule.getTime(rule, 123)).toBe(123)
      expect(Rule.getTime(rule, -5)).toBe(0)
    }
  })

  it('rule_3_0409 counts down from 249s and clamps at 0', () => {
    expect(Rule.getTime('rule_3_0409', 0)).toBe(249)
    expect(Rule.getTime('rule_3_0409', 100)).toBe(149)
    expect(Rule.getTime('rule_3_0409', 249)).toBe(0)
    expect(Rule.getTime('rule_3_0409', 250)).toBe(0)
  })

  it('rule_3_2009 counts down from 1209s and clamps at 0', () => {
    expect(Rule.getTime('rule_3_2009', 0)).toBe(1209)
    expect(Rule.getTime('rule_3_2009', 1209)).toBe(0)
    expect(Rule.getTime('rule_3_2009', 99999)).toBe(0)
  })

  it('rule_3_6819 counts down from 4099s and clamps at 0', () => {
    expect(Rule.getTime('rule_3_6819', 0)).toBe(4099)
    expect(Rule.getTime('rule_3_6819', 4099)).toBe(0)
    expect(Rule.getTime('rule_3_6819', 4100)).toBe(0)
  })
})

describe('Rule.isAchieved', () => {
  it('rule_1_*/rule_2_* are achieved at the exact score threshold', () => {
    const cases = [
      { rule: 'rule_1_2943', threshold: 2943 },
      { rule: 'rule_2_2943', threshold: 2943 },
      { rule: 'rule_1_8390', threshold: 8390 },
      { rule: 'rule_2_8390', threshold: 8390 },
      { rule: 'rule_1_37654', threshold: 37654 },
      { rule: 'rule_2_37654', threshold: 37654 },
    ] as const
    for (const c of cases) {
      expect(Rule.isAchieved(c.rule, 0, c.threshold - 1)).toBe(false)
      expect(Rule.isAchieved(c.rule, 0, c.threshold)).toBe(true)
      expect(Rule.isAchieved(c.rule, 0, c.threshold + 1)).toBe(true)
      // elapsed time alone never achieves a score rule
      expect(Rule.isAchieved(c.rule, Number.MAX_SAFE_INTEGER, 0)).toBe(false)
    }
  })

  it('rule_3_* are achieved at the exact elapsed-time threshold (ms)', () => {
    const cases = [
      { rule: 'rule_3_0409', thresholdMs: 249 * 1000 },
      { rule: 'rule_3_2009', thresholdMs: 1209 * 1000 },
      { rule: 'rule_3_6819', thresholdMs: 4099 * 1000 },
    ] as const
    for (const c of cases) {
      expect(Rule.isAchieved(c.rule, c.thresholdMs - 1, 0)).toBe(false)
      expect(Rule.isAchieved(c.rule, c.thresholdMs, 0)).toBe(true)
      expect(Rule.isAchieved(c.rule, c.thresholdMs + 1, 0)).toBe(true)
      // score alone never achieves a time rule
      expect(Rule.isAchieved(c.rule, 0, Number.MAX_SAFE_INTEGER)).toBe(false)
    }
  })
})
