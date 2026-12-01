import { describe, it, expect } from 'vitest'
import { ljf } from './ljf.js'

describe('ljf', () => {
  it('runs the longest arrived job next', () => {
    const { gantt, averages } = ljf([
      { pid: 1, arrival: 0, burst: 3 },
      { pid: 2, arrival: 1, burst: 5 },
      { pid: 3, arrival: 2, burst: 2 },
    ])
    expect(gantt).toEqual([
      { pid: 1, start: 0, end: 3 },
      { pid: 2, start: 3, end: 8 },
      { pid: 3, start: 8, end: 10 },
    ])
    expect(averages).toEqual({ turnaround: 6, waiting: 2.67, response: 2.67 })
  })

  it('orders jobs that all arrive at 0 by descending burst', () => {
    const { gantt } = ljf([
      { pid: 1, arrival: 0, burst: 6 },
      { pid: 2, arrival: 0, burst: 8 },
      { pid: 3, arrival: 0, burst: 7 },
      { pid: 4, arrival: 0, burst: 3 },
    ])
    expect(gantt.map((b) => b.pid)).toEqual([2, 3, 1, 4])
  })

  it('breaks burst ties by arrival, then process number', () => {
    const { gantt } = ljf([
      { pid: 1, arrival: 0, burst: 2 },
      { pid: 2, arrival: 1, burst: 4 },
      { pid: 3, arrival: 1, burst: 4 },
      { pid: 4, arrival: 0, burst: 4 },
    ])
    expect(gantt.map((b) => b.pid)).toEqual([4, 2, 3, 1])
  })

  it('does not preempt and idles across gaps', () => {
    const { gantt } = ljf([
      { pid: 1, arrival: 2, burst: 2 },
      { pid: 2, arrival: 3, burst: 9 },
    ])
    expect(gantt).toEqual([
      { pid: 'Idle', start: 0, end: 2 },
      { pid: 1, start: 2, end: 4 },
      { pid: 2, start: 4, end: 13 },
    ])
  })
})
