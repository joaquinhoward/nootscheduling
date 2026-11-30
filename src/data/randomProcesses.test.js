import { describe, it, expect } from 'vitest'
import { randomPriorities, randomProcesses } from './randomProcesses.js'
import { validateLists, validatePriorities } from '../algorithms/validation.js'

describe('randomProcesses', () => {
  it('uses the low end of every range', () => {
    expect(randomProcesses(() => 0)).toEqual({ arrival: '0 0 0', burst: '1 1 1' })
  })

  it('uses the high end of every range', () => {
    expect(randomProcesses(() => 0.999)).toEqual({
      arrival: '10 10 10 10 10 10',
      burst: '10 10 10 10 10 10',
    })
  })

  it('always produces valid input', () => {
    for (let i = 0; i < 200; i += 1) {
      const { arrival, burst } = randomProcesses()
      expect(validateLists(arrival, burst).processes).not.toBeNull()
    }
  })
})

describe('randomPriorities', () => {
  it('uses 1 to 5', () => {
    expect(randomPriorities(3, () => 0)).toBe('1 1 1')
    expect(randomPriorities(2, () => 0.999)).toBe('5 5')
  })

  it('always produces one valid priority per process', () => {
    for (let count = 1; count <= 10; count += 1) {
      expect(validatePriorities(randomPriorities(count), count).priorities).toHaveLength(count)
    }
  })
})
