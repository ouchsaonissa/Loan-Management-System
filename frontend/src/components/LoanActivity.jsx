import { useEffect, useState } from 'react';
import api, { getApiErrorMessage } from '../api/axiosConfig.js';
import { currency, reference, shortDate } from '../utils/display.js';
import {
  ErrorNotice,
  StatusBadge,
  TableTools,
  TableFooter,
} from './ui/Workspace.jsx';
import useTable from '../hooks/useTable.js';

export default function LoanActivity({ loanId, customer = false }) {
  const [data, setData] = useState(null),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true);
  const [firstDue, setFirstDue] = useState(
      new Date().toISOString().slice(0, 10),
    ),
    [saving, setSaving] = useState(false);
  const payments = useTable(data?.payments || [], (p) =>
    [p.id, p.paymentDate, p.status].join(' '),
  );
  const schedule = useTable(data?.schedule || [], (p) =>
    [p.number, p.dueDate, p.status].join(' '),
  );
  async function load() {
    setLoading(true);
    setError('');
    try {
      setData(
        (
          await api.get(
            '/loans/' + (customer ? 'me/' : '') + loanId + '/details',
          )
        ).data,
      );
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, [loanId, customer]);
  async function initialize(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.put('/loans/' + loanId + '/schedule', {
        firstDueDate: firstDue,
      });
      await load();
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }
  if (loading) return <p role="status">Loading loan activity…</p>;
  if (error) return <ErrorNotice message={error} onRetry={load} />;
  if (!data) return null;
  const funded = ['APPROVED', 'COMPLETED'].includes(data.loan.status);
  return (
    <div className="loan-activity">
      <h3>Repayments and balance</h3>
      {funded ? (
        <div className="balance-summary">
          <div>
            <span>Principal</span>
            <strong>{currency(data.loan.amount)}</strong>
          </div>
          <div>
            <span>Paid</span>
            <strong>{currency(data.paid)}</strong>
          </div>
          <div>
            <span>Outstanding</span>
            <strong>{currency(data.outstanding)}</strong>
          </div>
          <div>
            <span>Overdue</span>
            <strong>
              {data.scheduleAvailable
                ? currency(data.overdue)
                : 'Schedule not set'}
            </strong>
          </div>
        </div>
      ) : (
        <p>This application has no active repayment balance yet.</p>
      )}
      <h3>Payment history</h3>
      <p className="secondary-text">
        PAID records reduce principal. UNPAID and LATE records are not money
        received.
      </p>
      {data.payments.length ? (
        <>
          <TableTools
            table={payments}
            placeholder="Search payment history"
            statuses={['PAID', 'UNPAID', 'LATE']}
          />
          <p className="table-scroll-hint">
            Swipe to see payment amounts and status.
          </p>
          <div
            className="table-responsive"
            tabIndex={0}
            aria-label="Scrollable payment history"
          >
            <table className="table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.rows.map((p) => (
                  <tr key={p.id}>
                    <td title={p.id}>PM-{reference(p.id)}</td>
                    <td>{p.paymentDate}</td>
                    <td>{currency(p.amount)}</td>
                    <td>
                      <StatusBadge status={p.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <TableFooter table={payments} />
        </>
      ) : (
        <p>No payments recorded for this loan.</p>
      )}
      <h3>Monthly repayment schedule</h3>
      {data.scheduleAvailable ? (
        <>
          <p className="secondary-text">
            Principal only. Payments are allocated to the earliest instalments
            first. Dates use UTC; any rounding difference is in the final
            payment.
          </p>
          <TableTools
            table={schedule}
            placeholder="Search due dates"
            statuses={['PAID', 'OVERDUE', 'DUE', 'UPCOMING']}
          />
          <p className="table-scroll-hint">
            Swipe to see paid amounts, remaining amounts and status.
          </p>
          <div
            className="table-responsive"
            tabIndex={0}
            aria-label="Scrollable repayment schedule"
          >
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Due date</th>
                  <th>Principal due</th>
                  <th>Paid</th>
                  <th>Remaining</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {schedule.rows.map((s) => (
                  <tr key={s.number}>
                    <td>{s.number}</td>
                    <td>{s.dueDate}</td>
                    <td>{currency(s.amount)}</td>
                    <td>{currency(s.paid)}</td>
                    <td>{currency(s.outstanding)}</td>
                    <td>
                      <StatusBadge status={s.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <TableFooter table={schedule} />
        </>
      ) : (
        <>
          <p>
            {funded
              ? 'This older loan has no recorded first due date. An administrator can set it without guessing the original approval date.'
              : 'A schedule is created when this loan is approved.'}
          </p>
          {!customer && funded && (
            <form onSubmit={initialize} className="inline-feature-form">
              <label>
                First due date
                <input
                  className="form-control"
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  required
                  value={firstDue}
                  onChange={(e) => setFirstDue(e.target.value)}
                />
              </label>
              <button className="btn btn-primary" disabled={saving}>
                Set first due date
              </button>
            </form>
          )}
        </>
      )}
      <h3>Decision history</h3>
      {data.decisions.length ? (
        <ol className="activity-list">
          {data.decisions.map((d, i) => (
            <li key={i}>
              <strong>{d.action.replace('LOAN_', '')}</strong>
              <span>{shortDate(d.occurredAt)}</span>
              <p>{d.reason}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p>{data.loan.decisionReason || 'No recorded decision history yet.'}</p>
      )}
    </div>
  );
}
