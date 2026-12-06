import { useEffect, useState } from 'react';
import api, { getApiErrorMessage } from '../api/axiosConfig.js';
import {
  PageHeader,
  ErrorNotice,
  StatCard,
  TableTools,
  TableFooter,
  EmptyState,
  StatusBadge,
} from '../components/ui/Workspace.jsx';
import useTable from '../hooks/useTable.js';
import { currency, reference } from '../utils/display.js';
const today = new Date().toISOString().slice(0, 10);
export default function Reports() {
  const [filters, setFilters] = useState({
      type: 'loans',
      from: today.slice(0, 8) + '01',
      to: today,
      status: 'ALL',
    }),
    [report, setReport] = useState(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const table = useTable(report?.rows || [], (r) =>
    [r.customerName, r.id, r.loanId].join(' '),
  );
  async function load(e) {
    e?.preventDefault();
    setBusy(true);
    setError('');
    try {
      setReport(
        (
          await api.get('/reports/' + filters.type, {
            params: {
              from: filters.from,
              to: filters.to,
              status: filters.status,
            },
          })
        ).data,
      );
    } catch (e) {
      setError(getApiErrorMessage(e));
      setReport(null);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function download() {
    if (!report) return;
    setBusy(true);
    setError('');
    try {
      const { data } = await api.get('/reports/' + report.type + '/csv', {
        params: { from: report.from, to: report.to, status: report.status },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = report.type + '-' + report.from + '-' + report.to + '.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError('Could not download the report. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  const statuses =
    filters.type === 'loans'
      ? ['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED']
      : ['PAID', 'UNPAID', 'LATE'];
  return (
    <>
      <PageHeader
        title="Reports"
        eyebrow="Loans and collections"
        description="Choose an inclusive date range and status. CSV includes all matching report rows; table search affects the screen only."
      />
      <section className="card feature-card mb-4">
        <form onSubmit={load} className="report-filters">
          <label>
            Report type
            <select
              className="form-select"
              value={filters.type}
              onChange={(e) =>
                setFilters({ ...filters, type: e.target.value, status: 'ALL' })
              }
            >
              <option value="loans">Loans</option>
              <option value="payments">Payments</option>
            </select>
          </label>
          <label>
            From
            <input
              className="form-control"
              type="date"
              required
              value={filters.from}
              onChange={(e) => setFilters({ ...filters, from: e.target.value })}
            />
          </label>
          <label>
            To
            <input
              className="form-control"
              type="date"
              required
              min={filters.from}
              value={filters.to}
              onChange={(e) => setFilters({ ...filters, to: e.target.value })}
            />
          </label>
          <label>
            Status
            <select
              className="form-select"
              value={filters.status}
              onChange={(e) =>
                setFilters({ ...filters, status: e.target.value })
              }
            >
              <option value="ALL">All statuses</option>
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <button className="btn btn-primary" disabled={busy}>
            Run report
          </button>
        </form>
      </section>
      <ErrorNotice message={error} />
      {report && (
        <>
          <p className="secondary-text">
            Showing {report.type} · {report.from} to {report.to} ·{' '}
            {report.status}. Loan dates are submission dates (UTC); payment
            dates are recorded payment/due dates. Status reflects the current
            record.
          </p>
          <div className="metrics-grid">
            <StatCard
              label="Matching records"
              value={report.count}
              detail="Includes all matching statuses"
            />
            <StatCard
              label={
                report.type === 'loans'
                  ? 'Requested principal'
                  : 'Recorded amount'
              }
              value={currency(report.totalAmount)}
              detail="Total amount of matching records"
            />
            <StatCard
              label="Payments received"
              value={
                report.type === 'payments' ? currency(report.paidAmount) : '—'
              }
              detail="PAID payment records only"
              icon="wallet"
            />
          </div>
          <section className="card table-card">
            <TableTools
              table={table}
              placeholder="Search report references or customers"
            >
              <button
                className="btn btn-outline-primary"
                disabled={busy}
                onClick={download}
              >
                Download CSV
              </button>
            </TableTools>
            {table.rows.length ? (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Customer / reference</th>
                      <th>Date</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map((r) => (
                      <tr key={r.id}>
                        <td>
                          {r.customerName}
                          <small className="d-block">
                            {report.type === 'loans' ? 'LN' : 'PM'}-
                            {reference(r.id)}
                          </small>
                        </td>
                        <td>{r.date}</td>
                        <td>{currency(r.amount)}</td>
                        <td>
                          <StatusBadge status={r.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No matching records"
                description="Try another period or status."
              />
            )}
            <TableFooter table={table} />
          </section>
        </>
      )}
    </>
  );
}
