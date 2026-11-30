import { describe, it, expect } from 'vitest'
import { preemptivePriority } from './preemptivePriority.js'

const examSetBQ7 = [
  { pid: 1, arrival: 0, burst: 14, priority: 3 },
  { pid: 2, arrival: 4, burst: 6, priority: 2 },
  { pid: 3, arrival: 11, burst: 16, priority: 2 },
  { pid: 4, arrival: 6, burst: 7, priority: 4 },
  { pid: 5, arrival: 5, burst: 12, priority: 1 },
]

describe('preemptivePriority', () => {
  it('matches Prefi Set B Question 7 when the aging interval exceeds the schedule', () => {
    const { gantt, results, averages } = preemptivePriority(examSetBQ7, 1000)

    expect(gantt).toEqual([
      { pid: 1, start: 0, end: 4 },
      { pid: 2, start: 4, end: 5 },
      { pid: 5, start: 5, end: 17 },
      { pid: 2, start: 17, end: 22 },
      { pid: 3, start: 22, end: 38 },
      { pid: 1, start: 38, end: 48 },
      { pid: 4, start: 48, end: 55 },
    ])
    expect(results.map((result) => [result.pid, result.priority, result.completion, result.turnaround, result.waiting])).toEqual([
      [1, 3, 48, 48, 34],
      [2, 2, 22, 18, 12],
      [3, 2, 38, 27, 11],
      [4, 4, 55, 49, 42],
      [5, 1, 17, 12, 0],
    ])
    expect(averages).toEqual({ turnaround: 30.8, waiting: 19.8, response: 10.6 })
  })

  it('preempts only for a strictly higher priority and preserves ties', () => {
    const { gantt } = preemptivePriority(
      [
        { pid: 1, arrival: 0, burst: 4, priority: 2 },
        { pid: 2, arrival: 1, burst: 1, priority: 2 },
        { pid: 3, arrival: 2, burst: 2, priority: 1 },
      ],
      1000,
    )

    expect(gantt).toEqual([
      { pid: 1, start: 0, end: 2 },
      { pid: 3, start: 2, end: 4 },
      { pid: 1, start: 4, end: 6 },
      { pid: 2, start: 6, end: 7 },
    ])
  })

  it('ages every waiting process and lets aging trigger preemption', () => {
    const { gantt, events } = preemptivePriority(
      [
        { pid: 1, arrival: 0, burst: 7, priority: 2 },
        { pid: 2, arrival: 0, burst: 2, priority: 4 },
        { pid: 3, arrival: 1, burst: 2, priority: 5 },
      ],
      2,
    )

    expect(gantt).toEqual([
      { pid: 1, start: 0, end: 6 },
      { pid: 2, start: 6, end: 8 },
      { pid: 1, start: 8, end: 9 },
      { pid: 3, start: 9, end: 11 },
    ])
    expect(events).toContainEqual({
      type: 'aging',
      time: 6,
      pid: 2,
      from: 2,
      to: 1,
      waited: 6,
    })
    expect(events).toContainEqual({
      type: 'preempt',
      time: 6,
      runningPid: 1,
      runningPriority: 2,
      selectedPid: 2,
      selectedPriority: 1,
    })
    expect(events).not.toContainEqual(expect.objectContaining({ type: 'aging', time: 2, pid: 1 }))
    expect(events).toContainEqual({
      type: 'aging',
      time: 8,
      pid: 1,
      from: 2,
      to: 1,
      waited: 2,
    })
  })

  it('ages all ready processes and clamps effective priorities at zero', () => {
    const { events, gantt } = preemptivePriority(
      [
        { pid: 1, arrival: 0, burst: 5, priority: 0 },
        { pid: 2, arrival: 0, burst: 1, priority: 2 },
        { pid: 3, arrival: 0, burst: 1, priority: 2 },
      ],
      1,
    )

    expect(gantt).toEqual([
      { pid: 1, start: 0, end: 5 },
      { pid: 2, start: 5, end: 6 },
      { pid: 3, start: 6, end: 7 },
    ])
    expect(events.filter((event) => event.type === 'aging' && event.time === 2)).toEqual([
      { type: 'aging', time: 2, pid: 2, from: 1, to: 0, waited: 2 },
      { type: 'aging', time: 2, pid: 3, from: 1, to: 0, waited: 2 },
    ])
    expect(events.some((event) => event.type === 'aging' && event.pid === 1)).toBe(false)
  })

  it('handles an arrival and aging threshold at the same time before deciding', () => {
    const { gantt, events } = preemptivePriority(
      [
        { pid: 1, arrival: 0, burst: 5, priority: 0 },
        { pid: 2, arrival: 0, burst: 1, priority: 3 },
        { pid: 3, arrival: 2, burst: 1, priority: 0 },
      ],
      2,
    )

    expect(gantt).toEqual([
      { pid: 1, start: 0, end: 5 },
      { pid: 3, start: 5, end: 6 },
      { pid: 2, start: 6, end: 7 },
    ])
    expect(events).toContainEqual({ type: 'aging', time: 2, pid: 2, from: 3, to: 2, waited: 2 })
    expect(events).toContainEqual({
      type: 'tie',
      time: 2,
      runningPid: 1,
      runningPriority: 0,
      candidatePid: 3,
      candidatePriority: 0,
    })
    expect(events).not.toContainEqual(expect.objectContaining({ type: 'preempt', time: 2 }))
  })

  it('waits idle until the first arrival and does not mutate its input', () => {
    const processes = [
      { pid: 1, arrival: 2, burst: 2, priority: 1 },
      { pid: 2, arrival: 7, burst: 1, priority: 0 },
    ]
    const original = processes.map((process) => ({ ...process }))

    expect(preemptivePriority(processes, 3).gantt).toEqual([
      { pid: 'Idle', start: 0, end: 2 },
      { pid: 1, start: 2, end: 4 },
      { pid: 'Idle', start: 4, end: 7 },
      { pid: 2, start: 7, end: 8 },
    ])
    expect(processes).toEqual(original)
  })
})
