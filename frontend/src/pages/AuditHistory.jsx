import { useEffect, useState } from 'react';
import api, { getApiErrorMessage } from '../api/axiosConfig.js';
import {
  PageHeader,
  ErrorNotice,
  TableTools,
  TableFooter,
  EmptyState,
  Dialog,
} from '../components/ui/Workspace.jsx';
import useTable from '../hooks/useTable.js';
import { reference, currency } from '../utils/display.js';
function Snapshot({ value }) {
  if (!value) return <p>No record</p>;
  const data = JSON.parse(value);
  return (
    <dl className="detail-grid">
      {[
        ['id', 'Reference', (v) => reference(v)],
        ['amount', 'Amount', currency],
        ['status', 'Status'],
        ['paymentDate', 'Payment date'],
        ['termMonths', 'Term (months)'],
        ['decisionReason', 'Decision reason'],
        ['firstDueDate', 'First due date'],
        ['decidedAt', 'Decision time', (v) => new Date(v).toLocaleString()],
      ]
        .filter(([key]) => data[key] != null)
        .map(([key, label, format]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{format ? format(data[key]) : data[key]}</dd>
          </div>
        ))}
    </dl>
  );
}
export default function AuditHistory() {
  const [events, setEvents] = useState([]),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true),
    [selected, setSelected] = useState(null);
  const table = useTable(events, (e) =>
    [e.subjectId, e.kind, e.actor, e.reason].join(' '),
  );
  async function load() {
    setLoading(true);
    setError('');
    try {
      setEvents((await api.get('/audit')).data);
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  return (
    <>
      <PageHeader
        title="Audit History"
        eyebrow="Administrative changes"
        description="Who changed a record, when, why, and what changed. Deleted payment history remains here."
      >
        <button className="btn btn-outline-secondary" onClick={load}>
          Refresh history
        </button>
      </PageHeader>
      <ErrorNotice message={error} onRetry={load} />
      <section className="card table-card">
        <TableTools
          table={table}
          placeholder="Search actor, reference or reason"
        />
        {loading ? (
          <p className="p-4">Loading history…</p>
        ) : !table.rows.length ? (
          <EmptyState
            title="No matching history"
            description="New decisions and payment changes appear here. Older actions cannot be reconstructed."
          />
        ) : (
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Action / reference</th>
                  <th>Actor</th>
                  <th>Time</th>
                  <th>Reason</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {table.rows.map((e) => (
                  <tr key={e.id}>
                    <td>
                      {e.kind.replaceAll('_', ' ')}
                      <small className="d-block" title={e.subjectId}>
                        {reference(e.subjectId)}
                      </small>
                    </td>
                    <td>{e.actor}</td>
                    <td>{new Date(e.occurredAt).toLocaleString()}</td>
                    <td>{e.reason}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => setSelected(e)}
                      >
                        View changes
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <TableFooter table={table} />
      </section>
      {selected && (
        <Dialog title="Recorded changes" onClose={() => setSelected(null)}>
          <dl className="detail-grid">
            <div>
              <dt>Actor</dt>
              <dd>{selected.actor}</dd>
            </div>
            <div>
              <dt>Reason</dt>
              <dd>{selected.reason}</dd>
            </div>
            <div>
              <dt>Private admin notes</dt>
              <dd>{selected.privateNotes || 'None'}</dd>
            </div>
          </dl>
          {[
            ['Before', selected.beforeValue],
            ['After', selected.afterValue],
          ].map(([label, value]) => (
            <div key={label}>
              <h3>{label}</h3>
              <Snapshot value={value} />
            </div>
          ))}
        </Dialog>
      )}
    </>
  );
}
