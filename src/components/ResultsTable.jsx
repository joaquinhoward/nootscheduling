import { processColor } from '../colors.js'
import { effectivePrioritiesAtTime } from '../playback.js'

/**
 * Per-process results. Processes that have not finished by `time` show "—",
 * so the table fills in as playback moves. Averages show once `complete`.
 * Priority columns appear when the results carry priorities.
 */
export default function ResultsTable({ results, averages, time, complete, algorithm, events = [] }) {
  const dash = <span className="muted">—</span>
  const showQueue = algorithm === 'mlq'
  const showPriority = results.some((r) => r.priority !== undefined)
  const showCurrentPriority = algorithm === 'priority-preemptive'
  const currentPriorities = showCurrentPriority ? effectivePrioritiesAtTime(results, events, time) : null
  return (
    <div className="table-scroll">
      <table className="results">
        <thead>
          <tr>
            <th scope="col">Process</th>
            <th scope="col">Arrival</th>
            <th scope="col">Burst</th>
            {showQueue && <th scope="col">Queue</th>}
            {showPriority && <th scope="col">{showCurrentPriority ? 'Base priority' : 'Priority'}</th>}
            {showCurrentPriority && <th scope="col">Current priority</th>}
            <th scope="col">Completion</th>
            <th scope="col">Turnaround</th>
            <th scope="col">Waiting</th>
            <th scope="col">Response</th>
          </tr>
        </thead>
        <tbody>
          {results.map((r) => {
            const done = r.completion <= time
            return (
              <tr key={r.pid} className={done ? '' : 'row-pending'}>
                <th scope="row">
                  <span className="swatch" style={{ background: processColor(r.pid) }} />P{r.pid}
                </th>
                <td>{r.arrival}</td>
                <td>{r.burst}</td>
                {showQueue && <td>Q{r.queue}</td>}
                {showPriority && <td>{r.priority}</td>}
                {showCurrentPriority && <td>{currentPriorities.get(r.pid) ?? dash}</td>}
                <td>{done ? r.completion : dash}</td>
                <td>{done ? r.turnaround : dash}</td>
                <td>{done ? r.waiting : dash}</td>
                <td>{done ? r.response : dash}</td>
              </tr>
            )
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={4 + Number(showQueue) + Number(showPriority) + Number(showCurrentPriority)}>
              Average
            </th>
            <td>{complete ? averages.turnaround.toFixed(2) : dash}</td>
            <td>{complete ? averages.waiting.toFixed(2) : dash}</td>
            <td>{complete ? averages.response.toFixed(2) : dash}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
