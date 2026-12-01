import { describe, expect, it } from 'vitest'
import { EXAMPLES } from '../data/examples.js'
import { describeStep, playbackTimes } from '../playback.js'
import { mlq } from './mlq.js'
import { validateLists, validateQueues } from './validation.js'

describe('mlq', () => {
  it('runs the bundled example with fixed queues and narrates each scheduling boundary', () => {
    const example = EXAMPLES.find(({ id }) => id === 'mlq-fixed-priority')
    const { processes } = validateLists(example.arrival, example.burst)
    const { queues } = validateQueues(example.queues, processes.length)
    const { gantt, results, averages, events } = mlq(
      processes.map((p, i) => ({ ...p, queue: queues[i] })), Number(example.quantum),
    )

    expect(gantt.map(({ pid, start, end }) => [pid, start, end])).toEqual([
      [1, 0, 1], [2, 1, 2], [3, 2, 4], [4, 4, 5], [3, 5, 6],
      [2, 6, 9], [1, 9, 14], [5, 14, 15],
    ])
    expect(results.map(({ queue }) => queue)).toEqual(queues)
    expect(averages).toEqual({ turnaround: 7.8, waiting: 4.8, response: 2.2 })
    expect(playbackTimes(gantt, results, events)).toEqual([0, 1, 2, 3, 4, 5, 6, 9, 14, 15])
    const describeAt = (step) => describeStep(gantt, results, step, 'mlq', events)
    expect(describeAt(1)).toContain('Q2 preempts P1 (Q3).')
    expect(describeAt(4)).toContain("P3's quantum expires")
    expect(describeAt(6)).toContain('P2 resumes in Q2.')
    expect(describeAt(7)).toContain('P1 resumes in Q3.')
  })

  it('keeps adjacent quanta separate, uses PID order for simultaneous arrivals, and idles across gaps', () => {
    const { gantt, events } = mlq([
      { pid: 2, arrival: 2, burst: 3, queue: 1 },
      { pid: 1, arrival: 2, burst: 2, queue: 1 },
      { pid: 3, arrival: 10, burst: 1, queue: 2 },
    ], 2)
    expect(gantt.map(({ pid, start, end }) => [pid, start, end])).toEqual([
      ['Idle', 0, 2], [1, 2, 4], [2, 4, 6], [2, 6, 7], ['Idle', 7, 10], [3, 10, 11],
    ])
    expect(events.filter(({ type }) => type === 'mlq-quantum').map(({ pid }) => pid)).toEqual([2])
  })

  it('selects the shortest Q3 burst only after finishing the interrupted turn', () => {
    const { gantt } = mlq([
      { pid: 1, arrival: 0, burst: 6, queue: 3 },
      { pid: 2, arrival: 1, burst: 4, queue: 3 },
      { pid: 3, arrival: 2, burst: 2, queue: 2 },
      { pid: 4, arrival: 3, burst: 1, queue: 3 },
    ], 2)
    expect(gantt.map(({ pid }) => pid)).toEqual([1, 3, 1, 4, 2])
  })

  it.each(['', '1', '1 4', '0 2', '1 2.5'])('rejects invalid queue input %j', (input) => {
    expect(validateQueues(input, 2).queues).toBeNull()
  })
})
