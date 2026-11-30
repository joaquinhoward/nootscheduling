import { describe, it, expect } from 'vitest'
import { lrtf } from './lrtf.js'

describe('lrtf', () => {
  it('preempts as remaining times drop and tie-breaks by arrival then PID', () => {
    const { gantt, results, averages } = lrtf([
      { pid: 1, arrival: 0, burst: 2 },
      { pid: 2, arrival: 0, burst: 4 },
      { pid: 3, arrival: 0, burst: 8 },
    ])

    expect(gantt).toEqual([
      { pid: 3, start: 0, end: 4 },
      { pid: 2, start: 4, end: 5 },
      { pid: 3, start: 5, end: 6 },
      { pid: 2, start: 6, end: 7 },
      { pid: 3, start: 7, end: 8 },
      { pid: 1, start: 8, end: 9 },
      { pid: 2, start: 9, end: 10 },
      { pid: 3, start: 10, end: 11 },
      { pid: 1, start: 11, end: 12 },
      { pid: 2, start: 12, end: 13 },
      { pid: 3, start: 13, end: 14 },
    ])
    expect(results.map((r) => [r.pid, r.completion, r.turnaround, r.waiting, r.response])).toEqual([
      [1, 12, 12, 10, 8],
      [2, 13, 13, 9, 4],
      [3, 14, 14, 6, 0],
    ])
    expect(averages).toEqual({ turnaround: 13, waiting: 8.33, response: 4 })
  })

  it('preempts when a newly arrived process has a longer remaining time', () => {
    const { gantt, results, averages } = lrtf([
      { pid: 1, arrival: 1, burst: 2 },
      { pid: 2, arrival: 2, burst: 4 },
      { pid: 3, arrival: 3, burst: 6 },
      { pid: 4, arrival: 4, burst: 8 },
    ])

    expect(gantt).toEqual([
      { pid: 'Idle', start: 0, end: 1 },
      { pid: 1, start: 1, end: 2 },
      { pid: 2, start: 2, end: 3 },
      { pid: 3, start: 3, end: 4 },
      { pid: 4, start: 4, end: 7 },
      { pid: 3, start: 7, end: 8 },
      { pid: 4, start: 8, end: 9 },
      { pid: 3, start: 9, end: 10 },
      { pid: 4, start: 10, end: 11 },
      { pid: 2, start: 11, end: 12 },
      { pid: 3, start: 12, end: 13 },
      { pid: 4, start: 13, end: 14 },
      { pid: 2, start: 14, end: 15 },
      { pid: 3, start: 15, end: 16 },
      { pid: 4, start: 16, end: 17 },
      { pid: 1, start: 17, end: 18 },
      { pid: 2, start: 18, end: 19 },
      { pid: 3, start: 19, end: 20 },
      { pid: 4, start: 20, end: 21 },
    ])
    expect(results.map((r) => [r.pid, r.completion, r.turnaround, r.waiting, r.response])).toEqual([
      [1, 18, 17, 15, 0],
      [2, 19, 17, 13, 0],
      [3, 20, 17, 11, 0],
      [4, 21, 17, 9, 0],
    ])
    expect(averages).toEqual({ turnaround: 17, waiting: 12, response: 0 })
  })

  it('keeps the earlier process on a remaining-time tie and merges adjacent blocks', () => {
    expect(
      lrtf([
        { pid: 1, arrival: 0, burst: 5 },
        { pid: 2, arrival: 1, burst: 4 },
      ]).gantt,
    ).toEqual([
      { pid: 1, start: 0, end: 2 },
      { pid: 2, start: 2, end: 3 },
      { pid: 1, start: 3, end: 4 },
      { pid: 2, start: 4, end: 5 },
      { pid: 1, start: 5, end: 6 },
      { pid: 2, start: 6, end: 7 },
      { pid: 1, start: 7, end: 8 },
      { pid: 2, start: 8, end: 9 },
    ])
  })

  it('adds idle blocks and does not mutate its input', () => {
    const processes = [
      { pid: 1, arrival: 2, burst: 2 },
      { pid: 2, arrival: 7, burst: 1 },
    ]
    const original = processes.map((process) => ({ ...process }))

    expect(lrtf(processes).gantt).toEqual([
      { pid: 'Idle', start: 0, end: 2 },
      { pid: 1, start: 2, end: 4 },
      { pid: 'Idle', start: 4, end: 7 },
      { pid: 2, start: 7, end: 8 },
    ])
    expect(processes).toEqual(original)
  })
})
