import { describe, expect, it } from 'vitest'
import { hrnn } from './hrnn.js'

describe('hrnn', () => {
  it('lets waiting outweigh a shorter burst and computes standard metrics', () => {
    const processes = Object.freeze([
      Object.freeze({ pid: 3, arrival: 5, burst: 2 }),
      Object.freeze({ pid: 1, arrival: 0, burst: 6 }),
      Object.freeze({ pid: 2, arrival: 1, burst: 4 }),
    ])
    const { gantt, results, averages } = hrnn(processes)
    expect(gantt).toEqual([
      { pid: 1, start: 0, end: 6 },
      { pid: 2, start: 6, end: 10 },
      { pid: 3, start: 10, end: 12 },
    ])
    expect(results.map(({ pid, completion, turnaround, waiting, response }) => (
      [pid, completion, turnaround, waiting, response]
    ))).toEqual([[1, 6, 6, 0, 0], [2, 10, 9, 5, 5], [3, 12, 7, 5, 5]])
    expect(averages).toEqual({ turnaround: 7.33, waiting: 3.33, response: 3.33 })
  })

  it('jumps idle gaps and includes arrivals exactly at completion', () => {
    expect(hrnn([
      { pid: 3, arrival: 8, burst: 3 },
      { pid: 2, arrival: 5, burst: 3 },
      { pid: 1, arrival: 2, burst: 1 },
    ]).gantt).toEqual([
      { pid: 'Idle', start: 0, end: 2 },
      { pid: 1, start: 2, end: 3 },
      { pid: 'Idle', start: 3, end: 5 },
      { pid: 2, start: 5, end: 8 },
      { pid: 3, start: 8, end: 11 },
    ])
  })

  it('breaks exact ties by arrival, then by PID', () => {
    const { gantt } = hrnn([
      { pid: 4, arrival: 0, burst: 6 },
      { pid: 2, arrival: 4, burst: 2 },
      { pid: 3, arrival: 1, burst: 5 },
      { pid: 1, arrival: 0, burst: 6 },
    ])
    expect(gantt.map(({ pid }) => pid)).toEqual([1, 4, 2, 3])

    expect(hrnn([
      { pid: 2, arrival: 4, burst: 2 },
      { pid: 3, arrival: 1, burst: 5 },
      { pid: 1, arrival: 0, burst: 6 },
    ]).gantt.map(({ pid }) => pid)).toEqual([1, 3, 2])
  })

  it('compares ratios before rounding them for display', () => {
    expect(hrnn([
      { pid: 1, arrival: 0, burst: 1000 },
      { pid: 2, arrival: 1, burst: 1000 },
      { pid: 3, arrival: 2, burst: 998 },
    ]).gantt.map(({ pid }) => pid)).toEqual([1, 3, 2])
  })
})
