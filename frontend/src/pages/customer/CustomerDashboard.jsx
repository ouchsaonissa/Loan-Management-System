import { useEffect, useState } from 'react';
import apiClient, { getApiErrorMessage } from '../../api/axiosConfig.js';
import Icon from '../../components/ui/Icon.jsx';
import {
  PageHeader,
  StatCard,
  StatusBadge,
  EmptyState,
  ErrorNotice,
} from '../../components/ui/Workspace.jsx';
import {
  currency,
  shortDate,
  reference,
  recentFirst,
} from '../../utils/display.js';
export default function CustomerDashboard({ onNavigate }) {
  const [loans, setLoans] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState('');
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
  const value = (v) => (loading ? '...' : error ? '-' : v);
  const count = (s) => loans.filter((l) => l.status === s).length;
  const name = (localStorage.getItem('fullName') || 'there').split(' ')[0];
  return (
    <div className="customer-page">
      <PageHeader
        eyebrow="Your personal loan space"
        title="Overview"
        description="Follow your applications and see what happens next."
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
      <section className="overview-hero">
        <div>
          <p className="eyebrow">Welcome back, {name}</p>
          <h2>Every application. One clear view.</h2>
          <p>
            {loading
              ? 'Loading your latest applications...'
              : error
                ? 'Use Retry above to load your applications.'
                : count('PENDING')
                  ? 'You have ' +
                    count('PENDING') +
                    ' application' +
                    (count('PENDING') === 1 ? '' : 's') +
                    ' awaiting review. You can follow each decision in My Applications.'
                  : 'Ready for your next step? Submit a request or check the status of your existing applications.'}
          </p>
          <button
            className="btn btn-primary"
            onClick={() => onNavigate('/customer/apply-loan')}
          >
            Apply for Loan <Icon name="arrow" size={16} />
          </button>
        </div>
        <div className="hero-figure">
          <span>Latest request</span>
          <strong>
            {value(loans[0] ? currency(loans[0].amount) : 'No requests yet')}
          </strong>
          {loans[0] ? (
            <>
              <small>Submitted {shortDate(loans[0].createdAt)}</small>
              <div className="mt-2">
                <StatusBadge status={loans[0].status} />
              </div>
            </>
          ) : (
            <small>Your applications will appear here</small>
          )}
        </div>
      </section>
      <div className="metrics-grid">
        <StatCard
          label="Total applications"
          value={value(loans.length)}
          detail="Your complete application history"
          icon="file"
        />
        <StatCard
          label="Under review"
          value={value(count('PENDING'))}
          detail="Waiting for an administrator"
          icon="clock"
          tone="amber"
        />
        <StatCard
          label="Approved"
          value={value(count('APPROVED'))}
          detail="Approved and currently open"
          icon="check"
          tone="blue"
        />
        <StatCard
          label="Completed"
          value={value(count('COMPLETED'))}
          detail="Loans with principal fully paid"
          icon="shield"
          tone="teal"
        />
      </div>
      <div className="dashboard-columns">
        <section className="card table-card">
          <div className="card-body">
            <div className="section-heading">
              <div>
                <h2>Your recent applications</h2>
                <p>A quick look at your latest requests</p>
              </div>
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={() => onNavigate('/customer/my-applications')}
              >
                View all <Icon name="arrow" size={14} />
              </button>
            </div>
            {loading ? (
              <EmptyState
                title="Loading your applications..."
                description="Your requests will appear here."
              />
            ) : error ? (
              <EmptyState
                title="Applications unavailable"
                description="Use Retry above to load your applications."
              />
            ) : !loans.length ? (
              <EmptyState
                title="A fresh start"
                description="You haven't submitted an application yet. When you do, you can follow its progress here."
              >
                <button
                  className="btn btn-primary"
                  onClick={() => onNavigate('/customer/apply-loan')}
                >
                  Start an application
                </button>
              </EmptyState>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Amount</th>
                      <th>Term</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loans.slice(0, 4).map((l) => (
                      <tr key={l.id}>
                        <td>
                          <strong>LN-{reference(l.id)}</strong>
                          <div className="secondary-text">
                            {shortDate(l.createdAt)}
                          </div>
                        </td>
                        <td className="amount-cell">
                          <strong>{currency(l.amount)}</strong>
                        </td>
                        <td>{l.termMonths} months</td>
                        <td>
                          <StatusBadge status={l.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
        <aside className="form-aside">
          <h2>From request to decision</h2>
          <ol className="process-list">
            <li>
              <span>1</span>
              <div>
                <strong>Send your request</strong>
                <p>Choose the amount and term that match your needs.</p>
              </div>
            </li>
            <li>
              <span>2</span>
              <div>
                <strong>Follow the review</strong>
                <p>
                  An administrator reviews your application and customer
                  profile.
                </p>
              </div>
            </li>
            <li>
              <span>3</span>
              <div>
                <strong>See the decision</strong>
                <p>Check My Applications for your updated status.</p>
              </div>
            </li>
          </ol>
        </aside>
      </div>
    </div>
  );
}
