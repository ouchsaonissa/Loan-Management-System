import { currency } from '../utils/display.js';
import { useEffect, useState } from 'react';
import apiClient, { getApiErrorMessage } from '../api/axiosConfig.js';
export default function PaymentForm({ payment, onSaved, onCancel }) {
  const [loans, setLoans] = useState([]);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [reason, setReason] = useState('');
  const [form, setForm] = useState(() => ({
    loanId: payment?.loanId || '',
    amount: payment?.amount || '',
    paymentDate: payment?.paymentDate || new Date().toISOString().slice(0, 10),
    status: payment?.status || 'PAID',
  }));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [balance, setBalance] = useState(null);
  const [balanceError, setBalanceError] = useState('');
  useEffect(() => {
    let active = true;
    setBalance(null);
    setBalanceError('');
    if (form.loanId)
      apiClient
        .get('/payments/balance/' + form.loanId)
        .then(({ data }) => {
          if (active) setBalance(data);
        })
        .catch((error) => {
          if (active) setBalanceError(getApiErrorMessage(error));
        });
    return () => {
      active = false;
    };
  }, [form.loanId, success]);
  async function load() {
    setLoading(true);
    setError('');
    try {
      const [loanResult, customerResult] = await Promise.all([
        apiClient.get('/loans'),
        apiClient.get('/customers'),
      ]);
      const names = new Map(customerResult.data.map((c) => [c.id, c.fullName]));
      setLoans(
        loanResult.data
          .filter((l) => ['APPROVED', 'COMPLETED'].includes(l.status))
          .map((l) => ({
            ...l,
            customerName: names.get(l.customerId) || 'Customer',
          })),
      );
    } catch (error) {
      setError(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      if (payment)
        await apiClient.put('/payments/' + payment.id, form, {
          params: { reason },
        });
      else
        await apiClient.post('/payments', form, {
          headers: { 'Idempotency-Key': requestId },
        });
      setSuccess('Payment saved.');
      if (!payment) {
        setForm({ ...form, amount: '' });
        setRequestId(crypto.randomUUID());
      }
      onSaved?.();
    } catch (error) {
      setError(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="card form-card mb-3">
      <div className="card-body">
        <h4>{payment ? 'Correct payment' : 'Record payment'}</h4>
        <p className="text-muted">
          Only PAID records reduce principal. Dates use UTC. Interest is not
          included.
        </p>
        {error && (
          <div className="alert alert-danger" role="alert">
            {error}{' '}
            <button
              type="button"
              className="btn btn-sm btn-outline-danger"
              onClick={load}
            >
              Reload loans
            </button>
          </div>
        )}
        {success && (
          <div className="alert alert-success" role="status">
            {success}
          </div>
        )}
        {!loading && !loans.length && (
          <p>No approved loans are available. Approve a loan first.</p>
        )}
        {balanceError && (
          <div className="alert alert-danger" role="alert">
            {balanceError}
          </div>
        )}
        {balance && (
          <div className="balance-summary">
            <div>
              <span>Principal</span>
              <strong>{currency(balance.principal)}</strong>
            </div>
            <div>
              <span>Paid</span>
              <strong>{currency(balance.paid)}</strong>
            </div>
            <div>
              <span>Outstanding</span>
              <strong>{currency(balance.outstanding)}</strong>
            </div>
          </div>
        )}
        <form className="row g-3" onSubmit={submit}>
          <div className="col-12">
            <label htmlFor="paymentLoan" className="form-label">
              Loan
            </label>
            <select
              id="paymentLoan"
              className="form-select"
              required
              disabled={Boolean(payment) || loading}
              value={form.loanId}
              onChange={(e) => setForm({ ...form, loanId: e.target.value })}
            >
              <option value="">Select an approved loan</option>
              {loans.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.customerName} - USD {l.amount} - {l.id.slice(0, 8)}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label htmlFor="paymentAmount" className="form-label">
              Amount (USD)
            </label>
            <input
              id="paymentAmount"
              className="form-control"
              type="number"
              required
              min="0.01"
              max="9999999999.99"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </div>
          <div className="col-md-4">
            <label htmlFor="paymentDate" className="form-label">
              Payment / due date
            </label>
            <input
              id="paymentDate"
              className="form-control"
              type="date"
              required
              max={
                form.status === 'PAID'
                  ? new Date().toISOString().slice(0, 10)
                  : undefined
              }
              value={form.paymentDate}
              onChange={(e) =>
                setForm({ ...form, paymentDate: e.target.value })
              }
            />
          </div>
          <div className="col-md-4">
            <label htmlFor="paymentStatus" className="form-label">
              Status
            </label>
            <select
              id="paymentStatus"
              className="form-select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {['PAID', 'UNPAID', 'LATE'].map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </div>
          {payment && (
            <div className="col-12">
              <label htmlFor="correction-reason" className="form-label">
                Correction reason
              </label>
              <textarea
                id="correction-reason"
                className="form-control"
                required
                maxLength={1000}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          )}
          {!payment && (
            <p className="secondary-text">
              Retries of this payment request are protected against duplicate
              recording. Reference: {requestId.slice(0, 8)}.
            </p>
          )}
          <div className="col-12 form-actions">
            <button
              className="btn btn-primary me-2"
              disabled={saving || loading || !loans.length}
            >
              {saving ? 'Saving...' : 'Save payment'}
            </button>
            {onCancel && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={saving}
                onClick={onCancel}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
