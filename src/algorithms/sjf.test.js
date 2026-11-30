import { describe, it, expect } from 'vitest'
import { sjf } from './sjf.js'

const classic = [
  { pid: 1, arrival: 0, burst: 7 },
  { pid: 2, arrival: 2, burst: 4 },
  { pid: 3, arrival: 4, burst: 1 },
  { pid: 4, arrival: 5, burst: 4 },
]

describe('sjf', () => {
  it('runs the shortest arrived job next (avg WT 4.00)', () => {
    const { gantt, results, averages } = sjf(classic)
    expect(gantt).toEqual([
      { pid: 1, start: 0, end: 7 },
      { pid: 3, start: 7, end: 8 },
      { pid: 2, start: 8, end: 12 },
      { pid: 4, start: 12, end: 16 },
    ])
    expect(results.map((r) => [r.pid, r.completion, r.turnaround, r.waiting])).toEqual([
      [1, 7, 7, 0],
      [2, 12, 10, 6],
      [3, 8, 4, 3],
      [4, 16, 11, 7],
    ])
    expect(averages).toEqual({ turnaround: 8, waiting: 4, response: 4 })
  })

  it('orders jobs that all arrive at 0 by burst (avg WT 7.00)', () => {
    const { gantt, averages } = sjf([
      { pid: 1, arrival: 0, burst: 6 },
      { pid: 2, arrival: 0, burst: 8 },
      { pid: 3, arrival: 0, burst: 7 },
      { pid: 4, arrival: 0, burst: 3 },
    ])
    expect(gantt.map((b) => b.pid)).toEqual([4, 1, 3, 2])
    expect(averages).toEqual({ turnaround: 13, waiting: 7, response: 7 })
  })

  it('does not preempt a running job when a shorter one arrives', () => {
    expect(
      sjf([
        { pid: 1, arrival: 0, burst: 8 },
        { pid: 2, arrival: 1, burst: 1 },
      ]).gantt,
    ).toEqual([
      { pid: 1, start: 0, end: 8 },
      { pid: 2, start: 8, end: 9 },
    ])
  })

  it('breaks burst ties by earlier arrival', () => {
    expect(
      sjf([
        { pid: 1, arrival: 0, burst: 2 },
        { pid: 2, arrival: 2, burst: 3 },
        { pid: 3, arrival: 1, burst: 3 },
      ]).gantt.map((b) => b.pid),
    ).toEqual([1, 3, 2])
  })

  it('breaks burst and arrival ties by lower process number', () => {
    expect(
      sjf([
        { pid: 2, arrival: 0, burst: 3 },
        { pid: 1, arrival: 0, burst: 3 },
      ]).gantt.map((b) => b.pid),
    ).toEqual([1, 2])
  })

  it('adds Idle blocks when no process has arrived', () => {
    expect(
      sjf([
        { pid: 1, arrival: 2, burst: 2 },
        { pid: 2, arrival: 7, burst: 1 },
      ]).gantt,
    ).toEqual([
      { pid: 'Idle', start: 0, end: 2 },
      { pid: 1, start: 2, end: 4 },
      { pid: 'Idle', start: 4, end: 7 },
      { pid: 2, start: 7, end: 8 },
    ])
  })

  it('does not mutate its input', () => {
    const input = classic.map((p) => ({ ...p }))
    sjf(input)
    expect(input).toEqual(classic)
  })
})
