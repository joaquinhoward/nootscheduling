import { describe, it, expect } from 'vitest'
import { mlfq } from './mlfq.js'

const blocks = (gantt) => gantt.map(({ pid, start, end }) => [pid, start, end])

describe('mlfq', () => {
  it('demotes processes that use a whole quantum (q = 2)', () => {
    const { gantt, averages, events } = mlfq([
      { pid: 1, arrival: 0, burst: 6 },
      { pid: 2, arrival: 0, burst: 3 },
    ], 2)
    expect(blocks(gantt)).toEqual([[1, 0, 2], [2, 2, 4], [1, 4, 8], [2, 8, 9]])
    expect(averages).toEqual({ turnaround: 8.5, waiting: 4, response: 1 })
    expect(events.filter((e) => e.type === 'mlfq-demote').map((e) => [e.pid, e.from, e.to])).toEqual([
      [1, 1, 2], [2, 1, 2],
    ])
  })

  it('sinks a long job to the FCFS queue', () => {
    const { gantt, events } = mlfq([{ pid: 1, arrival: 0, burst: 20 }], 2)
    expect(blocks(gantt)).toEqual([[1, 0, 2], [1, 2, 6], [1, 6, 20]])
    expect(events.filter((e) => e.type === 'mlfq-demote').map((e) => e.to)).toEqual([2, 3])
  })

  it('lets a Q1 arrival preempt a lower queue; the preempted process keeps its remaining quantum', () => {
    const { gantt, events } = mlfq([
      { pid: 1, arrival: 0, burst: 8 },
      { pid: 2, arrival: 3, burst: 1 },
    ], 2)
    // P1: Q1 0-2, demoted; Q2 (quantum 4) 2-3, preempted by P2 at 3; P2 3-4; P1 resumes 4-7 with 3 units of quantum left, is demoted to Q3, and finishes 7-9.
    expect(blocks(gantt)).toEqual([[1, 0, 2], [1, 2, 3], [2, 3, 4], [1, 4, 7], [1, 7, 9]])
    expect(events.filter((e) => e.type === 'mlfq-preempt').map((e) => [e.time, e.pid, e.queue])).toEqual([[3, 1, 2]])
  })

  it('idles across gaps and orders simultaneous arrivals by pid', () => {
    const { gantt } = mlfq([
      { pid: 2, arrival: 2, burst: 1 },
      { pid: 1, arrival: 2, burst: 1 },
    ], 2)
    expect(blocks(gantt)).toEqual([['Idle', 0, 2], [1, 2, 3], [2, 3, 4]])
  })
})
