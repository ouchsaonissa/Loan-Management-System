import { useEffect, useState } from 'react';
import apiClient, { getApiErrorMessage } from '../api/axiosConfig.js';
import LoanForm from './LoanForm.jsx';
import LoanActivity from '../components/LoanActivity.jsx';
import Icon from '../components/ui/Icon.jsx';
import {
  PageHeader,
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
  shortDate,
  initials,
  reference,
  recentFirst,
} from '../utils/display.js';
export default function Loans() {
  const [loans, setLoans] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState('');
  const [editor, setEditor] = useState(null),
    [selected, setSelected] = useState(null),
    [busy, setBusy] = useState(''),
    [feedback, setFeedback] = useState(null);
  const [decision, setDecision] = useState(null),
    [reason, setReason] = useState(''),
    [notes, setNotes] = useState('');
  const table = useTable(loans, (l) =>
    [l.id, 'LN-' + reference(l.id), l.customerName, l.customer?.email].join(
      ' ',
    ),
  );
  async function load() {
    setLoading(true);
    setError('');
    try {
      const [l, c] = await Promise.all([
        apiClient.get('/loans'),
        apiClient.get('/customers'),
      ]);
      const customers = new Map(c.data.map((item) => [item.id, item]));
      setLoans(
        recentFirst(l.data).map((item) => ({
          ...item,
          customer: customers.get(item.customerId),
          customerName:
            customers.get(item.customerId)?.fullName ||
            'Customer profile unavailable',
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
  async function action(loan, type) {
    if (type !== 'delete') {
      setDecision({ loan, type });
      setReason('');
      setNotes('');
      return;
    }
    if (
      !window.confirm(
        type === 'delete'
          ? 'Delete this loan application?'
          : 'Are you sure you want to ' + type + ' this loan?',
      )
    )
      return;
    setBusy(loan.id);
    setFeedback(null);
    try {
      if (type === 'delete') await apiClient.delete('/loans/' + loan.id);
      else await apiClient.put('/loans/' + loan.id + '/' + type);
      setFeedback({
        type: 'success',
        message:
          type === 'delete'
            ? 'Application deleted.'
            : 'Loan ' +
              (type === 'approve' ? 'approved' : 'rejected') +
              ' successfully.',
      });
      await load();
    } catch (e) {
      setFeedback({ type: 'danger', message: getApiErrorMessage(e) });
    } finally {
      setBusy('');
    }
  }
  async function decide(event) {
    event.preventDefault();
    setBusy(decision.loan.id);
    setFeedback(null);
    try {
      await apiClient.put('/loans/' + decision.loan.id + '/' + decision.type, {
        reason,
        privateNotes: notes,
      });
      setDecision(null);
      setFeedback({
        type: 'success',
        message:
          'Loan ' +
          (decision.type === 'approve' ? 'approved' : 'rejected') +
          ' successfully.',
      });
      await load();
    } catch (e) {
      setFeedback({ type: 'danger', message: getApiErrorMessage(e) });
    } finally {
      setBusy('');
    }
  }
  return (
    <>
      <PageHeader
        eyebrow="Applications and decisions"
        title="Loans"
        description="Review requests, check customer details, and manage each decision."
      >
        <button className="btn btn-primary" onClick={() => setEditor({})}>
          <Icon name="plus" size={17} />
          Create loan
        </button>
      </PageHeader>
      <ErrorNotice message={error} onRetry={load} />
      {feedback && (
        <div className={'alert alert-' + feedback.type} role="alert">
          {feedback.message}
        </div>
      )}
      <section className="card table-card">
        <TableTools
          table={table}
          placeholder="Search loans or customers"
          statuses={['PENDING', 'APPROVED', 'COMPLETED', 'REJECTED']}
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
                <th>Customer / reference</th>
                <th>Principal</th>
                <th>Term</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5">
                    <EmptyState
                      title="Loading applications..."
                      description="Your loan records will appear here."
                    />
                  </td>
                </tr>
              ) : !table.rows.length ? (
                <tr>
                  <td colSpan="5">
                    <EmptyState
                      title={
                        error
                          ? 'Loans unavailable'
                          : loans.length
                            ? 'No matching applications'
                            : 'No applications yet'
                      }
                      description={
                        error
                          ? 'Use Retry above to reload the applications.'
                          : loans.length
                            ? 'Try another name, reference, or status.'
                            : 'Create a loan for a customer or wait for their first application.'
                      }
                    />
                  </td>
                </tr>
              ) : (
                table.rows.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <div className="person-cell">
                        <span className="avatar">
                          {initials(l.customerName)}
                        </span>
                        <div>
                          <strong>{l.customerName}</strong>
                          <small>
                            LN-{reference(l.id)} / {shortDate(l.createdAt)}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td className="amount-cell">
                      <strong>{currency(l.amount)}</strong>
                    </td>
                    <td>{l.termMonths} months</td>
                    <td>
                      <StatusBadge status={l.status} />
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => setSelected(l)}
                        >
                          View
                        </button>
                        {l.status === 'PENDING' && (
                          <>
                            <button
                              className="btn btn-sm btn-outline-primary"
                              disabled={Boolean(busy)}
                              onClick={() => setEditor(l)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-sm btn-success"
                              disabled={Boolean(busy)}
                              onClick={() => action(l, 'approve')}
                            >
                              {busy === l.id ? 'Saving...' : 'Approve'}
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              disabled={Boolean(busy)}
                              onClick={() => action(l, 'reject')}
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {['PENDING', 'REJECTED'].includes(l.status) && (
                          <button
                            className="btn btn-sm btn-outline-danger"
                            disabled={Boolean(busy)}
                            onClick={() => action(l, 'delete')}
                          >
                            Delete
                          </button>
                        )}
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
      {decision && (
        <Dialog
          title={decision.type === 'approve' ? 'Approve loan' : 'Reject loan'}
          footer={false}
          onClose={() => {
            if (!busy) setDecision(null);
          }}
        >
          <form className="d-grid gap-3" onSubmit={decide}>
            <p>
              {decision.type === 'approve'
                ? 'Approval credits the customer demo account and sets the first payment due one month from today.'
                : 'The customer will see your decision reason.'}
            </p>
            <label>
              Customer-visible reason
              <textarea
                className="form-control mt-2"
                required
                maxLength={1000}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <label>
              Private admin notes (optional)
              <textarea
                className="form-control mt-2"
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
            {feedback?.type === 'danger' && (
              <p role="alert" className="text-danger">
                {feedback.message}
              </p>
            )}
            <button className="btn btn-primary" disabled={!!busy}>
              {busy
                ? 'Saving…'
                : decision.type === 'approve'
                  ? 'Confirm approval'
                  : 'Confirm rejection'}
            </button>
          </form>
        </Dialog>
      )}
      {editor && (
        <Dialog
          title={editor.id ? 'Edit pending loan' : 'Create loan'}
          eyebrow="Loan application"
          footer={false}
          onClose={() => setEditor(null)}
        >
          <LoanForm
            key={editor.id || 'new'}
            loan={editor.id ? editor : undefined}
            onCancel={() => setEditor(null)}
            onSaved={() => {
              setEditor(null);
              load();
            }}
          />
        </Dialog>
      )}
      {selected && (
        <Dialog
          title="Loan details"
          eyebrow={'LN-' + reference(selected.id)}
          onClose={() => setSelected(null)}
        >
          <div className="dialog-loan-total">
            <div>
              <p>Requested principal</p>
              <strong>{currency(selected.amount)}</strong>
            </div>
            <StatusBadge status={selected.status} />
          </div>
          <dl className="detail-grid">
            {[
              ['Customer', selected.customerName],
              ['Term', selected.termMonths + ' months'],
              ['Email', selected.customer?.email || '-'],
              ['Phone', selected.customer?.phoneNumber || '-'],
              ['Occupation', selected.customer?.job || '-'],
              [
                'Monthly income',
                selected.customer
                  ? currency(selected.customer.monthlyIncome)
                  : '-',
              ],
              ['Submitted', shortDate(selected.createdAt)],
              ['Loan reference', 'LN-' + reference(selected.id)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {selected.decisionReason && (
            <p>
              <strong>Decision reason:</strong> {selected.decisionReason}
            </p>
          )}
          <LoanActivity loanId={selected.id} />
        </Dialog>
      )}
    </>
  );
}
