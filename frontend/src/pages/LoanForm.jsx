import { useEffect, useState } from 'react';
import apiClient, { getApiErrorMessage } from '../api/axiosConfig.js';
export default function LoanForm({ loan, onSaved, onCancel }) {
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState(() => ({
    customerId: loan?.customerId || '',
    amount: loan?.amount || '',
    termMonths: loan?.termMonths || '',
  }));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await apiClient.get('/customers');
      setCustomers(data);
    } catch (error) {
      setError(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };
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
      const payload = { ...form, termMonths: Number(form.termMonths) };
      if (loan) await apiClient.put('/loans/' + loan.id, payload);
      else await apiClient.post('/loans', payload);
      setSuccess('Loan saved.');
      if (!loan) setForm({ customerId: '', amount: '', termMonths: '' });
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
        <h4>{loan ? 'Edit pending loan' : 'Create loan'}</h4>
        <p className="text-muted">
          Select a customer and enter the requested principal and term. Only
          pending applications can be edited.
        </p>
        {error && (
          <div className="alert alert-danger" role="alert">
            {error}{' '}
            <button
              type="button"
              className="btn btn-sm btn-outline-danger"
              onClick={load}
            >
              Reload customers
            </button>
          </div>
        )}
        {success && (
          <div className="alert alert-success" role="status">
            {success}
          </div>
        )}
        <form className="row g-3" onSubmit={submit}>
          <div className="col-12">
            <label htmlFor="loanCustomer" className="form-label">
              Customer
            </label>
            <select
              id="loanCustomer"
              className="form-select"
              required
              disabled={Boolean(loan) || loading}
              value={form.customerId}
              onChange={(e) => setForm({ ...form, customerId: e.target.value })}
            >
              <option value="">
                {loading ? 'Loading...' : 'Select customer'}
              </option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} - {c.email}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-6">
            <label htmlFor="loanAmount" className="form-label">
              Principal (USD)
            </label>
            <input
              id="loanAmount"
              className="form-control"
              type="number"
              required
              min="1"
              max="9999999999.99"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </div>
          <div className="col-md-6">
            <label htmlFor="loanTerm" className="form-label">
              Term (months)
            </label>
            <input
              id="loanTerm"
              className="form-control"
              type="number"
              required
              min="1"
              max="600"
              step="1"
              value={form.termMonths}
              onChange={(e) => setForm({ ...form, termMonths: e.target.value })}
            />
          </div>
          <div className="col-12 form-actions">
            <button
              className="btn btn-primary me-2"
              disabled={saving || loading || !customers.length}
            >
              {saving ? 'Saving...' : 'Save loan'}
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
