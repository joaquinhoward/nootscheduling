import { describe, it, expect } from 'vitest'
import { EXAMPLES } from './examples.js'
import { validateAgingInterval, validateLists, validatePriorities, validateQuantum, validateQueues } from '../algorithms/validation.js'

describe('EXAMPLES', () => {
  it('has the spec examples', () => {
    expect(EXAMPLES.map((e) => e.id)).toEqual([
      'lecture-fcfs',
      'lecture-rr',
      'idle-gap',
      'rr-arrivals',
      'sjf-arrivals',
      'srtf-arrivals',
      'lrtf-arrivals',
      'ljf-arrivals',
      'mlfq-demotion',
      'mlq-fixed-priority',
      'hrnn-waiting',
      'priority-classic',
      'priority-preemptive-exam-b7',
      'priority-aging',
    ])
  })

  it.each(EXAMPLES)('$id is valid input', (example) => {
    expect(validateLists(example.arrival, example.burst).processes).not.toBeNull()
    expect(validateQuantum(example.quantum).error).toBeNull()
    if (example.algorithm === 'priority' || example.algorithm === 'priority-preemptive') {
      const count = validateLists(example.arrival, example.burst).processes.length
      expect(validatePriorities(example.priority, count).errors).toEqual([])
    }
    if (example.algorithm === 'mlq') {
      const count = validateLists(example.arrival, example.burst).processes.length
      expect(validateQueues(example.queues, count).errors).toEqual([])
    }
    if (example.algorithm === 'priority-preemptive') {
      expect(validateAgingInterval(example.agingInterval).error).toBeNull()
    }
  })
})
