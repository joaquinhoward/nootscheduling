import { describe, it, expect } from 'vitest'
import { assignArrivalLanes, requiredArrivalPadding } from './ganttLayout.js'

describe('assignArrivalLanes', () => {
  it('moves colliding labels to new lanes and reuses a free lane', () => {
    expect(
      assignArrivalLanes([
        { id: '0', left: 0, right: 40 },
        { id: '1', left: 20, right: 60 },
        { id: '3', left: 45, right: 90 },
        { id: '4', left: 100, right: 130 },
      ]),
    ).toEqual({
      lanes: { 0: 0, 1: 1, 3: 2, 4: 0 },
      count: 3,
    })
  })

  it('keeps labels on one lane when their spacing is sufficient', () => {
    expect(
      assignArrivalLanes([
        { id: '0', left: 0, right: 20 },
        { id: '5', left: 28, right: 48 },
      ]),
    ).toEqual({
      lanes: { 0: 0, 5: 0 },
      count: 1,
    })
  })
})

describe('requiredArrivalPadding', () => {
  it('keeps the normal gutter when labels fit past the chart start', () => {
    expect(requiredArrivalPadding(14, [18, 30, 42])).toBe(14)
  })

  it('adds only enough gutter to keep a label inside the left edge', () => {
    expect(requiredArrivalPadding(14, [-8, 24])).toBe(36)
  })
})
