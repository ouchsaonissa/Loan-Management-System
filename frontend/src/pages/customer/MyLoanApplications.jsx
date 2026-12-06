import { useEffect, useState } from 'react';
import LoanActivity from '../../components/LoanActivity.jsx';
import apiClient, { getApiErrorMessage } from '../../api/axiosConfig.js';
import Icon from '../../components/ui/Icon.jsx';
import {
  PageHeader,
  StatusBadge,
  TableTools,
  TableFooter,
  EmptyState,
  ErrorNotice,
  Dialog,
} from '../../components/ui/Workspace.jsx';
import useTable from '../../hooks/useTable.js';
import {
  currency,
  shortDate,
  reference,
  recentFirst,
} from '../../utils/display.js';
export default function MyLoanApplications({ onNavigate }) {
  const [loans, setLoans] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [selected, setSelected] = useState(null);
  const table = useTable(loans, (l) =>
    [
      l.id,
      'LN-' + reference(l.id),
      l.amount,
      l.termMonths,
      shortDate(l.createdAt),
    ].join(' '),
  );
  async function load() {
    setLoading(true);
    setError('');
    try {
      const { data } = await apiClient.get('/loans/me');
      setLoans(recentFirst(data));
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  const description = {
    PENDING: 'Your request is awaiting an administrator decision.',
    APPROVED: 'Your application has been approved.',
    REJECTED: 'Your application was not approved.',
    COMPLETED: 'The principal on this loan has been fully paid.',
  };
  return (
    <div className="customer-page">
      <PageHeader
        eyebrow="Your application history"
        title="My Loan Applications"
        description="See your requests, review their details, and follow each decision."
      >
        <button
          className="btn btn-primary"
          onClick={() => onNavigate('/customer/apply-loan')}
        >
          <Icon name="plus" size={17} />
          New application
        </button>
      </PageHeader>
      <ErrorNotice message={error} onRetry={load} />
      <section className="card table-card">
        <TableTools
          table={table}
          placeholder="Search applications"
          statuses={['PENDING', 'APPROVED', 'REJECTED', 'COMPLETED']}
        />
        {loading ? (
          <EmptyState
            title="Loading applications..."
            description="Your application history will appear here."
          />
        ) : error ? (
          <EmptyState
            title="Applications unavailable"
            description="Use Retry above to load your applications."
          />
        ) : !table.rows.length ? (
          <EmptyState
            title={
              loans.length
                ? 'No matching applications'
                : 'No loan applications found'
            }
            description={
              loans.length
                ? 'Try another reference, amount, or status.'
                : 'Your applications will appear here once you submit your first request.'
            }
          >
            {!loans.length && (
              <button
                className="btn btn-primary"
                onClick={() => onNavigate('/customer/apply-loan')}
              >
                Start an application
              </button>
            )}
          </EmptyState>
        ) : (
          <>
            <div className="table-responsive applications-desktop">
              <table className="table align-middle">
                <thead>
                  <tr>
                    <th>Application</th>
                    <th>Amount</th>
                    <th>Term</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <strong>LN-{reference(l.id)}</strong>
                        <div className="secondary-text">
                          Submitted {shortDate(l.createdAt)}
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
                        <button
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => setSelected(l)}
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="applications-mobile">
              {table.rows.map((l) => (
                <article key={l.id} className="application-card">
                  <div className="application-card-top">
                    <span className="secondary-text">LN-{reference(l.id)}</span>
                    <StatusBadge status={l.status} />
                  </div>
                  <strong>{currency(l.amount)}</strong>
                  <dl>
                    <div>
                      <dt>Term</dt>
                      <dd>{l.termMonths} months</dd>
                    </div>
                    <div>
                      <dt>Submitted</dt>
                      <dd>{shortDate(l.createdAt)}</dd>
                    </div>
                  </dl>
                  <button
                    className="btn btn-sm btn-outline-secondary mt-3"
                    onClick={() => setSelected(l)}
                  >
                    View details <Icon name="arrow" size={14} />
                  </button>
                </article>
              ))}
            </div>
          </>
        )}
        <TableFooter table={table} />
      </section>
      {selected && (
        <Dialog
          title="Application details"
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
          <p className="form-help mt-3">{description[selected.status]}</p>
          <ol className="loan-progress">
            <li className="is-done">
              <span>
                <Icon name="check" size={13} />
              </span>
              Submitted
            </li>
            <li
              className={
                selected.status === 'PENDING' ? 'is-current' : 'is-done'
              }
            >
              <span>
                {selected.status === 'PENDING' ? (
                  '2'
                ) : (
                  <Icon name="check" size={13} />
                )}
              </span>
              Review
            </li>
            <li className={selected.status === 'PENDING' ? '' : 'is-done'}>
              <span>
                {selected.status === 'PENDING' ? (
                  '3'
                ) : (
                  <Icon name="check" size={13} />
                )}
              </span>
              {selected.status === 'COMPLETED'
                ? 'Completed'
                : selected.status === 'APPROVED'
                  ? 'Approved'
                  : selected.status === 'REJECTED'
                    ? 'Not approved'
                    : 'Decision'}
            </li>
          </ol>
          <dl className="detail-grid">
            <div>
              <dt>Term</dt>
              <dd>{selected.termMonths} months</dd>
            </div>
            <div>
              <dt>Submitted</dt>
              <dd>{shortDate(selected.createdAt)}</dd>
            </div>
            <div>
              <dt>Application reference</dt>
              <dd>LN-{reference(selected.id)}</dd>
            </div>
            <div>
              <dt>Currency</dt>
              <dd>US dollars (USD)</dd>
            </div>
          </dl>
          {selected.decisionReason && (
            <p>
              <strong>Decision reason:</strong> {selected.decisionReason}
            </p>
          )}
          <LoanActivity loanId={selected.id} customer />
        </Dialog>
      )}
    </div>
  );
}
