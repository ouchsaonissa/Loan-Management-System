import { useState } from 'react';
import apiClient, { getApiErrorMessage } from '../../api/axiosConfig.js';
function ApplyLoan() {
  const [amount, setAmount] = useState('');
  const [termMonths, setTermMonths] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      await apiClient.post('/loans/me', {
        amount,
        termMonths: Number(termMonths),
      });
      setAmount('');
      setTermMonths('');
      setFeedback({
        type: 'success',
        message: 'Your loan application was submitted for review.',
      });
    } catch (error) {
      setFeedback({ type: 'danger', message: getApiErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="card form-card">
      <div className="card-body">
        <h2>Apply for a loan</h2>
        <p className="text-muted">
          Enter the amount in USD and your repayment term.
        </p>
        {feedback && (
          <div className={'alert alert-' + feedback.type} role="alert">
            {feedback.message}
          </div>
        )}
        <form className="row g-3" onSubmit={submit}>
          <div className="col-md-6">
            <label htmlFor="applicationAmount" className="form-label">
              Amount (USD)
            </label>
            <input
              id="applicationAmount"
              className="form-control"
              type="number"
              min="1"
              max="9999999999.99"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="col-md-6">
            <label htmlFor="applicationTerm" className="form-label">
              Term (months)
            </label>
            <input
              id="applicationTerm"
              className="form-control"
              type="number"
              min="1"
              max="600"
              step="1"
              required
              value={termMonths}
              onChange={(e) => setTermMonths(e.target.value)}
            />
          </div>
          <div className="col-12">
            <button className="btn btn-primary" disabled={saving}>
              {saving ? 'Submitting...' : 'Submit application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
export default ApplyLoan;
