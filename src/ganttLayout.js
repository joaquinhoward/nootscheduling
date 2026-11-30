/**
 * Assigns overlapping arrival labels to the lowest lane with enough space.
 * @param {{ id: string, left: number, right: number }[]} markers
 * @param {number} gap minimum horizontal spacing between labels
 */
export function assignArrivalLanes(markers, gap = 8) {
  const laneEnds = []
  const lanes = {}
  const sorted = [...markers].sort((a, b) => a.left - b.left || a.right - b.right)

  for (const marker of sorted) {
    let lane = laneEnds.findIndex((right) => marker.left >= right + gap)
    if (lane < 0) {
      lane = laneEnds.length
      laneEnds.push(marker.right)
    } else {
      laneEnds[lane] = marker.right
    }
    lanes[marker.id] = lane
  }

  return { lanes, count: Math.max(1, laneEnds.length) }
}

export function requiredArrivalPadding(chartStart, labelLefts, basePadding = 14) {
  const overflow = labelLefts.reduce((max, left) => Math.max(max, chartStart - left), 0)
  return Math.ceil(basePadding + overflow)
}
