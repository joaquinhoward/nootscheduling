import { describe, it, expect } from 'vitest'
import { EXAMPLES } from './examples.js'
import { validateLists, validatePriorities, validateQuantum } from '../algorithms/validation.js'

describe('EXAMPLES', () => {
  it('has the spec examples', () => {
    expect(EXAMPLES.map((e) => e.id)).toEqual([
      'lecture-fcfs',
      'lecture-rr',
      'idle-gap',
      'rr-arrivals',
      'sjf-arrivals',
      'srtf-arrivals',
      'priority-classic',
    ])
  })

  it.each(EXAMPLES)('$id is valid input', (example) => {
    expect(validateLists(example.arrival, example.burst).processes).not.toBeNull()
    expect(validateQuantum(example.quantum).error).toBeNull()
    if (example.algorithm === 'priority') {
      const count = validateLists(example.arrival, example.burst).processes.length
      expect(validatePriorities(example.priority, count).errors).toEqual([])
    }
  })
})
