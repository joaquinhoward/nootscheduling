import { describe, it, expect } from 'vitest'
import { priorityScheduling } from './priority.js'

const classic = [
  { pid: 1, arrival: 0, burst: 10, priority: 3 },
  { pid: 2, arrival: 0, burst: 1, priority: 1 },
  { pid: 3, arrival: 0, burst: 2, priority: 4 },
  { pid: 4, arrival: 0, burst: 1, priority: 5 },
  { pid: 5, arrival: 0, burst: 5, priority: 2 },
]

describe('priorityScheduling', () => {
  it('runs the lowest priority number first (avg WT 8.20)', () => {
    const { gantt, results, averages } = priorityScheduling(classic)
    expect(gantt).toEqual([
      { pid: 2, start: 0, end: 1 },
      { pid: 5, start: 1, end: 6 },
      { pid: 1, start: 6, end: 16 },
      { pid: 3, start: 16, end: 18 },
      { pid: 4, start: 18, end: 19 },
    ])
    expect(results.map((r) => [r.pid, r.priority, r.completion, r.turnaround, r.waiting])).toEqual([
      [1, 3, 16, 16, 6],
      [2, 1, 1, 1, 0],
      [3, 4, 18, 18, 16],
      [4, 5, 19, 19, 18],
      [5, 2, 6, 6, 1],
    ])
    expect(averages).toEqual({ turnaround: 12, waiting: 8.2, response: 8.2 })
  })

  it('does not preempt a running job when a higher priority one arrives', () => {
    expect(
      priorityScheduling([
        { pid: 1, arrival: 0, burst: 4, priority: 2 },
        { pid: 2, arrival: 1, burst: 3, priority: 1 },
        { pid: 3, arrival: 2, burst: 1, priority: 3 },
      ]).gantt,
    ).toEqual([
      { pid: 1, start: 0, end: 4 },
      { pid: 2, start: 4, end: 7 },
      { pid: 3, start: 7, end: 8 },
    ])
  })

  it('breaks priority ties by earlier arrival, then lower process number', () => {
    expect(
      priorityScheduling([
        { pid: 1, arrival: 0, burst: 2, priority: 1 },
        { pid: 2, arrival: 2, burst: 1, priority: 2 },
        { pid: 3, arrival: 1, burst: 1, priority: 2 },
        { pid: 4, arrival: 1, burst: 1, priority: 2 },
      ]).gantt.map((b) => b.pid),
    ).toEqual([1, 3, 4, 2])
  })

  it('adds an Idle block when no process has arrived', () => {
    expect(
      priorityScheduling([
        { pid: 1, arrival: 0, burst: 2, priority: 1 },
        { pid: 2, arrival: 5, burst: 3, priority: 1 },
      ]).gantt,
    ).toEqual([
      { pid: 1, start: 0, end: 2 },
      { pid: 'Idle', start: 2, end: 5 },
      { pid: 2, start: 5, end: 8 },
    ])
  })

  it('does not mutate its input', () => {
    const input = classic.map((p) => ({ ...p }))
    priorityScheduling(input)
    expect(input).toEqual(classic)
  })
})
