import { useEffect, useState } from 'react';
import apiClient, { getApiErrorMessage } from '../api/axiosConfig.js';
import Icon from '../components/ui/Icon.jsx';
import {
  PageHeader,
  StatCard,
  StatusBadge,
  ErrorNotice,
  EmptyState,
} from '../components/ui/Workspace.jsx';
import {
  currency,
  shortDate,
  initials,
  recentFirst,
} from '../utils/display.js';
export default function Dashboard({ onNavigate }) {
  const [customers, setCustomers] = useState([]),
    [loans, setLoans] = useState([]),
    [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState('');
  async function load() {
    setLoading(true);
    setError('');
    try {
      const [c, l, p] = await Promise.all([
        apiClient.get('/customers'),
        apiClient.get('/loans'),
        apiClient.get('/payments'),
      ]);
      setCustomers(c.data);
      setLoans(l.data);
      setPayments(p.data);
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  const statuses = ['PENDING', 'APPROVED', 'COMPLETED', 'REJECTED'];
  const counts = Object.fromEntries(
    statuses.map((s) => [s, loans.filter((l) => l.status === s).length]),
  );
  const principal =
    loans
      .filter((l) => ['APPROVED', 'COMPLETED'].includes(l.status))
      .reduce((sum, l) => sum + Math.round(Number(l.amount) * 100), 0) / 100;
  const received =
    payments
      .filter((p) => p.status === 'PAID')
      .reduce((sum, p) => sum + Math.round(Number(p.amount) * 100), 0) / 100;
  const names = new Map(customers.map((c) => [c.id, c]));
  const value = (v) => (loading ? '...' : error ? '-' : v);
  return (
    <>
      <PageHeader
        eyebrow="Admin workspace"
        title="Dashboard"
        description="A clear picture of your customers, loans, and payments."
      >
        <span className="date-label">
          <Icon name="calendar" size={16} />
          {new Date().toLocaleDateString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </span>
      </PageHeader>
      <ErrorNotice message={error} onRetry={load} />
      <section className="overview-hero">
        <div>
          <p className="eyebrow">Your lending overview</p>
          <h2>Welcome back.</h2>
          <p>
            {loading
              ? 'Loading your latest workspace activity...'
              : error
                ? 'Use Retry above to load your workspace activity.'
                : counts.PENDING
                  ? counts.PENDING +
                    ' applications are awaiting a decision. Review customer details and move each request forward.'
                  : 'Your workspace is up to date. Manage customers and keep every application moving.'}
          </p>
          <button
            className="btn btn-primary"
            onClick={() => onNavigate('/admin/loans')}
          >
            Review applications <Icon name="arrow" size={16} />
          </button>
        </div>
        <div className="hero-figure">
          <span>Total approved principal</span>
          <strong>{value(currency(principal))}</strong>
          <small>Approved and completed loans</small>
        </div>
      </section>
      <div className="metrics-grid">
        <StatCard
          label="Customers"
          value={value(customers.length)}
          detail="Profiles in your workspace"
          icon="users"
        />
        <StatCard
          label="Active loans"
          value={value(counts.APPROVED)}
          detail="Approved and still open"
          icon="file"
          tone="teal"
        />
        <StatCard
          label="Pending review"
          value={value(counts.PENDING)}
          detail="Applications awaiting a decision"
          icon="clock"
          tone="amber"
        />
        <StatCard
          label="Payments received"
          value={value(currency(received))}
          detail="Recorded PAID payments"
          icon="wallet"
          tone="teal"
        />
      </div>
      <div className="dashboard-columns">
        <section className="card">
          <div className="card-body">
            <div className="section-heading">
              <div>
                <h2>Application pipeline</h2>
                <p>Where your loan applications stand</p>
              </div>
              <span className="record-count">{value(loans.length)} total</span>
            </div>
            {loading ? (
              <p className="text-muted" role="status">
                Loading applications...
              </p>
            ) : error ? (
              <p className="text-muted">Pipeline unavailable.</p>
            ) : (
              <>
                <div
                  className="pipeline-track"
                  role="img"
                  aria-label={statuses
                    .map((s) => counts[s] + ' ' + s.toLowerCase())
                    .join(', ')}
                >
                  {statuses.map(
                    (s) =>
                      counts[s] > 0 && (
                        <span
                          key={s}
                          className={'pipeline-' + s.toLowerCase()}
                          style={{ flex: counts[s] }}
                        />
                      ),
                  )}
                </div>
                <div className="pipeline-legend">
                  {statuses.map((s) => (
                    <div className="pipeline-item" key={s}>
                      <i className={'pipeline-' + s.toLowerCase()} />
                      <span>{s.charAt(0) + s.slice(1).toLowerCase()}</span>
                      <strong>{counts[s]}</strong>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
        <section className="card">
          <div className="card-body">
            <div className="section-heading">
              <div>
                <h2>Quick actions</h2>
                <p>Keep the day's work moving</p>
              </div>
            </div>
            <div className="quick-actions">
              {[
                [
                  'Add a customer',
                  'Create a customer profile',
                  'users',
                  '/admin/customer-form',
                ],
                [
                  'Create a loan',
                  'Start a new application',
                  'file',
                  '/admin/loan-form',
                ],
                [
                  'Record a payment',
                  'Update a loan payment',
                  'wallet',
                  '/admin/payment-form',
                ],
              ].map(([title, description, icon, route]) => (
                <button
                  key={route}
                  className="quick-action"
                  onClick={() => onNavigate(route)}
                >
                  <span>
                    <Icon name={icon} size={17} />
                  </span>
                  <div>
                    <strong>{title}</strong>
                    <small>{description}</small>
                  </div>
                  <Icon name="chevron" size={14} />
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
      <section className="card table-card">
        <div className="card-body">
          <div className="section-heading">
            <div>
              <h2>Recent applications</h2>
              <p>The latest requests across your workspace</p>
            </div>
            <button
              className="btn btn-sm btn-outline-secondary"
              onClick={() => onNavigate('/admin/loans')}
            >
              View all <Icon name="arrow" size={14} />
            </button>
          </div>
          {loading ? (
            <EmptyState
              title="Loading your workspace..."
              description="Your recent applications will appear here."
            />
          ) : error ? (
            <EmptyState
              title="Applications unavailable"
              description="Use Retry above to load your workspace."
            />
          ) : !loans.length ? (
            <EmptyState
              title="Your first application starts here"
              description="Add a customer, then create a loan to start tracking applications."
            />
          ) : (
            <div className="table-responsive">
              <table className="table align-middle">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Principal</th>
                    <th>Term</th>
                    <th>Status</th>
                    <th>Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {recentFirst(loans)
                    .slice(0, 5)
                    .map((l) => {
                      const customer = names.get(l.customerId);
                      return (
                        <tr key={l.id}>
                          <td>
                            <div className="person-cell">
                              <span className="avatar">
                                {initials(customer?.fullName)}
                              </span>
                              <div>
                                <strong>
                                  {customer?.fullName ||
                                    'Customer profile unavailable'}
                                </strong>
                                <small>
                                  {customer?.email || 'No email available'}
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
                          <td>{shortDate(l.createdAt)}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
