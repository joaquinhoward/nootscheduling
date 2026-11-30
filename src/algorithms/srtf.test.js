import { describe, it, expect } from 'vitest'
import { srtf } from './srtf.js'

describe('srtf', () => {
  it('preempts when a process arrives with a shorter remaining time', () => {
    const { gantt, results, averages } = srtf([
      { pid: 1, arrival: 0, burst: 8 },
      { pid: 2, arrival: 1, burst: 4 },
      { pid: 3, arrival: 2, burst: 9 },
      { pid: 4, arrival: 3, burst: 5 },
    ])

    expect(gantt).toEqual([
      { pid: 1, start: 0, end: 1 },
      { pid: 2, start: 1, end: 5 },
      { pid: 4, start: 5, end: 10 },
      { pid: 1, start: 10, end: 17 },
      { pid: 3, start: 17, end: 26 },
    ])
    expect(results.map((r) => [r.pid, r.completion, r.turnaround, r.waiting, r.response])).toEqual([
      [1, 17, 17, 9, 0],
      [2, 5, 4, 0, 0],
      [3, 26, 24, 15, 15],
      [4, 10, 7, 2, 2],
    ])
    expect(averages).toEqual({ turnaround: 13, waiting: 6.5, response: 4.25 })
  })

  it('keeps the earlier process on a remaining-time tie and merges adjacent blocks', () => {
    expect(
      srtf([
        { pid: 1, arrival: 0, burst: 4 },
        { pid: 2, arrival: 1, burst: 3 },
      ]).gantt,
    ).toEqual([
      { pid: 1, start: 0, end: 4 },
      { pid: 2, start: 4, end: 7 },
    ])
  })

  it('breaks equal remaining-time and arrival ties by lower process number', () => {
    expect(
      srtf([
        { pid: 2, arrival: 0, burst: 2 },
        { pid: 1, arrival: 0, burst: 2 },
      ]).gantt.map((block) => block.pid),
    ).toEqual([1, 2])
  })

  it('adds idle blocks and does not mutate its input', () => {
    const processes = [
      { pid: 1, arrival: 2, burst: 2 },
      { pid: 2, arrival: 7, burst: 1 },
    ]
    const original = processes.map((process) => ({ ...process }))

    expect(srtf(processes).gantt).toEqual([
      { pid: 'Idle', start: 0, end: 2 },
      { pid: 1, start: 2, end: 4 },
      { pid: 'Idle', start: 4, end: 7 },
      { pid: 2, start: 7, end: 8 },
    ])
    expect(processes).toEqual(original)
  })
})
