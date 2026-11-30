import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { processColor } from '../colors.js'
import { assignArrivalLanes, requiredArrivalPadding } from '../ganttLayout.js'

const EDGE_GAP = 24
const ARRIVAL_LANE_SPACING = 28

/**
 * Renders a Gantt timeline: [{ pid, start, end }], where pid is a process
 * number or "Idle". Block widths are proportional to their duration. Playback
 * progress fills a block in place without splitting it.
 */
export default function GanttChart({ gantt, results, currentTime }) {
  const scrollRef = useRef(null)
  const [arrivalLanes, setArrivalLanes] = useState({})
  const [leftPadding, setLeftPadding] = useState(14)
  const laneCount = Math.max(1, ...Object.values(arrivalLanes).map((lane) => lane + 1))

  useLayoutEffect(() => {
    const container = scrollRef.current
    if (!container) return undefined

    const measureLanes = () => {
      const markers = [...container.querySelectorAll('.gantt-arrival-marker')]
        .map((marker) => {
          const label = marker.querySelector('.gantt-arrival-label')
          const { left, right } = label.getBoundingClientRect()
          return { id: marker.dataset.arrivalTime, left, right }
        })
      const firstBlock = container.querySelector('.gantt-block')
      if (firstBlock && markers.length > 0) {
        const chartStart = firstBlock.getBoundingClientRect().left
        const requiredPadding = requiredArrivalPadding(
          chartStart,
          markers.map((marker) => marker.left),
        )
        setLeftPadding((current) => (current === requiredPadding ? current : requiredPadding))
      }
      const { lanes: nextLanes } = assignArrivalLanes(markers)

      setArrivalLanes((current) => {
        const keys = Object.keys(nextLanes)
        if (
          keys.length === Object.keys(current).length &&
          keys.every((time) => current[time] === nextLanes[time])
        ) {
          return current
        }
        return nextLanes
      })
    }

    measureLanes()
    window.addEventListener('resize', measureLanes)
    return () => window.removeEventListener('resize', measureLanes)
  }, [gantt, results])

  // Keep the current block in view when the chart is wider than its card.
  // Only the chart scrolls sideways; the page itself does not move.
  useEffect(() => {
    const container = scrollRef.current
    if (!container) return
    const block = container.querySelector('.gantt-current')
    if (!block) {
      container.scrollLeft = 0 // step 0: back to the start
      return
    }
    const left = block.offsetLeft
    const right = left + block.offsetWidth
    const viewLeft = container.scrollLeft
    const viewRight = viewLeft + container.clientWidth
    if (left < viewLeft + EDGE_GAP) {
      container.scrollLeft = Math.max(0, left - EDGE_GAP)
    } else if (right > viewRight - EDGE_GAP) {
      container.scrollLeft = right - container.clientWidth + EDGE_GAP
    }
  }, [currentTime, gantt])

  return (
    <div className="gantt-scroll" ref={scrollRef} style={{ paddingLeft: `${leftPadding}px` }}>
      <div
        className="gantt"
        role="list"
        aria-label="Gantt chart"
        style={{ paddingTop: `${36 + (laneCount - 1) * ARRIVAL_LANE_SPACING}px` }}
      >
        {gantt.map((block, index) => {
          const isIdle = block.pid === 'Idle'
          const progress = Math.max(0, Math.min(1, (currentTime - block.start) / (block.end - block.start)))
          const reached = progress === 1
          const isProgress = progress > 0 && progress < 1
          const isCurrent = currentTime > block.start && currentTime <= block.end
          const name = isIdle ? 'Idle' : `P${block.pid}`
          const arrivals = new Map()
          for (const result of results) {
            if (!Number.isFinite(result.arrival)) continue
            const atStart = index === 0 && result.arrival === block.start
            if (!atStart && (result.arrival <= block.start || result.arrival > block.end)) continue
            const processes = arrivals.get(result.arrival) ?? []
            processes.push(result)
            arrivals.set(result.arrival, processes)
          }
          const classes = [
            'gantt-block',
            isIdle && 'gantt-idle',
            reached && !isIdle && 'gantt-reached',
            isProgress && !isIdle && 'gantt-progress',
            progress === 0 && 'gantt-pending',
            isCurrent && 'gantt-current',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <div
              key={index}
              role="listitem"
              className={classes}
              style={{
                flexGrow: block.end - block.start,
                '--progress': `${progress * 100}%`,
                ...(isIdle ? {} : { '--accent': processColor(block.pid) }),
              }}
            >
              <span className="gantt-label" title={`${name}: ${block.start} to ${block.end}`}>
                {name}
              </span>
              {[...arrivals.entries()]
                .sort(([a], [b]) => a - b)
                .map(([time, processes]) => {
                  const arrivedNames = processes.map((process) => `P${process.pid}`).join(', ')
                  const lane = arrivalLanes[time] ?? 0
                  const markerClasses = [
                    'gantt-arrival-marker',
                    time <= currentTime && 'gantt-arrival-reached',
                  ]
                    .filter(Boolean)
                    .join(' ')
                  return (
                    <span
                      key={time}
                      data-arrival-time={time}
                      className={markerClasses}
                      style={{
                        left: `${((time - block.start) / (block.end - block.start)) * 100}%`,
                        top: `${-34 - lane * ARRIVAL_LANE_SPACING}px`,
                      }}
                      aria-label={`${arrivedNames} arrive at ${time}`}
                    >
                      <span className="gantt-arrival-label" title={`T=${time}`}>
                        {arrivedNames}
                      </span>
                      <span
                        className="gantt-arrival-tick"
                        style={{ height: `${12 + lane * ARRIVAL_LANE_SPACING}px` }}
                        aria-hidden="true"
                      />
                    </span>
                  )
                })}
              <span className="gantt-time gantt-time-start">{block.start}</span>
              {index === gantt.length - 1 && <span className="gantt-time gantt-time-end">{block.end}</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
