import { useEffect, useState } from 'react';
import api, { getApiErrorMessage } from '../../api/axiosConfig.js';
import {
  PageHeader,
  ErrorNotice,
  EmptyState,
} from '../../components/ui/Workspace.jsx';
import LoanActivity from '../../components/LoanActivity.jsx';
import { currency, reference } from '../../utils/display.js';
export default function CustomerPayments() {
  const [loans, setLoans] = useState([]),
    [selected, setSelected] = useState(''),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true);
  async function load() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/loans/me');
      setLoans(data);
      setSelected((v) =>
        data.some((l) => l.id === v)
          ? v
          : data.find((l) => ['APPROVED', 'COMPLETED'].includes(l.status))
              ?.id ||
            data[0]?.id ||
            '',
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
  return (
    <>
      <PageHeader
        title="My Payments"
        eyebrow="Repayments and due dates"
        description="See each loan's payment history, remaining principal and monthly schedule."
      />
      <ErrorNotice message={error} onRetry={load} />
      {loading ? (
        <p role="status">Loading your loans…</p>
      ) : !error && !loans.length ? (
        <EmptyState
          title="No loans yet"
          description="Your loan activity will appear after you submit an application."
        />
      ) : (
        !error && (
          <section className="card feature-card">
            <label htmlFor="history-loan" className="form-label">
              Choose your loan
            </label>
            <select
              id="history-loan"
              className="form-select mb-4"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              {loans.map((l) => (
                <option key={l.id} value={l.id}>
                  LN-{reference(l.id)} · {currency(l.amount)} · {l.status}
                </option>
              ))}
            </select>
            {selected && (
              <LoanActivity key={selected} loanId={selected} customer />
            )}
          </section>
        )
      )}
    </>
  );
}
