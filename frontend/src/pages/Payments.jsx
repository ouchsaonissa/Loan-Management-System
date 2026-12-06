import { useEffect, useState } from 'react';
import apiClient, { getApiErrorMessage } from '../api/axiosConfig.js';
import PaymentForm from './PaymentForm.jsx';
import Icon from '../components/ui/Icon.jsx';
import {
  PageHeader,
  StatCard,
  StatusBadge,
  TableTools,
  TableFooter,
  EmptyState,
  ErrorNotice,
  Dialog,
} from '../components/ui/Workspace.jsx';
import useTable from '../hooks/useTable.js';
import {
  currency,
  initials,
  reference,
  recentFirst,
} from '../utils/display.js';
export default function Payments() {
  const [payments, setPayments] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState('');
  const [editor, setEditor] = useState(null),
    [deleting, setDeleting] = useState('');
  const [removal, setRemoval] = useState(null),
    [reason, setReason] = useState('');
  const table = useTable(payments, (p) =>
    [
      p.customerName,
      p.loanId,
      'LN-' + reference(p.loanId),
      p.id,
      p.paymentDate,
    ].join(' '),
  );
  async function load() {
    setLoading(true);
    setError('');
    try {
      const [p, l, c] = await Promise.all([
        apiClient.get('/payments'),
        apiClient.get('/loans'),
        apiClient.get('/customers'),
      ]);
      const names = new Map(c.data.map((item) => [item.id, item.fullName]));
      const loanNames = new Map(
        l.data.map((item) => [item.id, names.get(item.customerId)]),
      );
      setPayments(
        recentFirst(p.data).map((item) => ({
          ...item,
          customerName:
            loanNames.get(item.loanId) || 'Customer profile unavailable',
        })),
      );
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function remove(payment) {
    setDeleting(payment.id);
    setError('');
    try {
      await apiClient.delete('/payments/' + payment.id, { params: { reason } });
      setRemoval(null);
      await load();
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setDeleting('');
    }
  }
  const value = (v) => (loading ? '...' : error ? '-' : v);
  const paid =
    payments
      .filter((p) => p.status === 'PAID')
      .reduce((sum, p) => sum + Math.round(Number(p.amount) * 100), 0) / 100;
  return (
    <>
      <PageHeader
        eyebrow="Collections and records"
        title="Payments"
        description="Record payments and keep principal balances up to date."
      >
        <button className="btn btn-primary" onClick={() => setEditor({})}>
          <Icon name="plus" size={17} />
          Record payment
        </button>
      </PageHeader>
      <ErrorNotice message={error} onRetry={load} />
      <div className="metrics-grid payment-metrics">
        <StatCard
          label="Payments received"
          value={value(currency(paid))}
          detail="Total of PAID payment records"
          icon="wallet"
          tone="teal"
        />
        <StatCard
          label="Paid records"
          value={value(payments.filter((p) => p.status === 'PAID').length)}
          detail="Payments applied to principal"
          icon="check"
          tone="blue"
        />
        <StatCard
          label="Unpaid records"
          value={value(payments.filter((p) => p.status === 'UNPAID').length)}
          detail="Not yet marked as paid"
          icon="clock"
          tone="amber"
        />
        <StatCard
          label="Late records"
          value={value(payments.filter((p) => p.status === 'LATE').length)}
          detail="Marked late by an administrator"
          icon="calendar"
          tone="slate"
        />
      </div>
      <section className="card table-card">
        <TableTools
          table={table}
          placeholder="Search payments or customers"
          statuses={['PAID', 'UNPAID', 'LATE']}
        />
        <p className="table-scroll-hint">
          Swipe the table to see all columns and actions.
        </p>
        <div
          className="table-responsive"
          tabIndex={0}
          aria-label="Scrollable records"
        >
          <table className="table table-hover align-middle">
            <thead>
              <tr>
                <th>Customer / loan</th>
                <th>Amount</th>
                <th>Payment / due date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5">
                    <EmptyState
                      title="Loading payments..."
                      description="Your payment records will appear here."
                      icon="wallet"
                    />
                  </td>
                </tr>
              ) : !table.rows.length ? (
                <tr>
                  <td colSpan="5">
                    <EmptyState
                      title={
                        error
                          ? 'Payments unavailable'
                          : payments.length
                            ? 'No matching payments'
                            : 'No payments recorded yet'
                      }
                      description={
                        error
                          ? 'Use Retry above to load payment records.'
                          : payments.length
                            ? 'Try another customer, loan reference, date, or status.'
                            : 'Record the first payment on an approved loan to get started.'
                      }
                      icon="wallet"
                    />
                  </td>
                </tr>
              ) : (
                table.rows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="person-cell">
                        <span className="avatar">
                          {initials(p.customerName)}
                        </span>
                        <div>
                          <strong>{p.customerName}</strong>
                          <small>LN-{reference(p.loanId)}</small>
                        </div>
                      </div>
                    </td>
                    <td className="amount-cell">
                      <strong>{currency(p.amount)}</strong>
                    </td>
                    <td>
                      {p.paymentDate}
                      <div className="secondary-text">UTC date</div>
                    </td>
                    <td>
                      <StatusBadge status={p.status} />
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => setEditor(p)}
                        >
                          Correct
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          disabled={Boolean(deleting)}
                          onClick={() => {
                            setRemoval(p);
                            setReason('');
                          }}
                        >
                          {deleting === p.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <TableFooter table={table} />
      </section>
      {removal && (
        <Dialog
          title="Delete payment"
          footer={false}
          onClose={() => {
            if (!deleting) setRemoval(null);
          }}
        >
          <form
            className="d-grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              remove(removal);
            }}
          >
            <p>
              The loan balance will be recalculated. The original record and
              deletion reason remain in Audit History.
            </p>
            <label>
              Deletion reason
              <textarea
                className="form-control mt-2"
                required
                maxLength={1000}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            {error && (
              <p role="alert" className="text-danger">
                {error}
              </p>
            )}
            <button className="btn btn-danger" disabled={!!deleting}>
              Confirm deletion
            </button>
          </form>
        </Dialog>
      )}
      {editor && (
        <Dialog
          title={editor.id ? 'Correct payment' : 'Record payment'}
          eyebrow="Payment record"
          footer={false}
          onClose={() => setEditor(null)}
        >
          <PaymentForm
            key={editor.id || 'new'}
            payment={editor.id ? editor : undefined}
            onCancel={() => setEditor(null)}
            onSaved={() => {
              setEditor(null);
              load();
            }}
          />
        </Dialog>
      )}
    </>
  );
}
