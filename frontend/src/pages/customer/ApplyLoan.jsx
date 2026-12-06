import { useState } from 'react';
import apiClient, { getApiErrorMessage } from '../../api/axiosConfig.js';
import Icon from '../../components/ui/Icon.jsx';
import { PageHeader } from '../../components/ui/Workspace.jsx';
import { currency } from '../../utils/display.js';
export default function ApplyLoan({ onNavigate }) {
  const [amount, setAmount] = useState(''),
    [termMonths, setTermMonths] = useState(''),
    [saving, setSaving] = useState(false),
    [feedback, setFeedback] = useState(null);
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
    } catch (e) {
      setFeedback({ type: 'danger', message: getApiErrorMessage(e) });
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="customer-page">
      <PageHeader
        eyebrow="A new step forward"
        title="Apply for a loan"
        description="Tell us what you need. We will keep you updated as your request is reviewed."
      />
      <div className="form-page-grid">
        <section className="card form-card">
          <div className="card-body">
            <div className="form-title-row">
              <span className="stat-icon tone-teal">
                <Icon name="file" />
              </span>
              <div>
                <h2>Loan request</h2>
                <p className="text-muted">
                  Choose an amount and a repayment term.
                </p>
              </div>
            </div>
            {feedback && (
              <div className={'alert alert-' + feedback.type} role="alert">
                {feedback.message}
                {feedback.type === 'success' && (
                  <button
                    className="btn btn-sm btn-outline-secondary mt-2"
                    onClick={() => onNavigate('/customer/my-applications')}
                  >
                    View applications <Icon name="arrow" size={14} />
                  </button>
                )}
              </div>
            )}
            <form className="row g-3" onSubmit={submit}>
              <div className="col-12">
                <label htmlFor="applicationAmount" className="form-label">
                  Amount (USD)
                </label>
                <div className="money-input">
                  <span>$</span>
                  <input
                    id="applicationAmount"
                    className="form-control"
                    type="number"
                    min="1"
                    max="9999999999.99"
                    step="0.01"
                    placeholder="0.00"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    aria-describedby="amount-help"
                  />
                </div>
                <p id="amount-help" className="form-help">
                  Enter at least $1.00, with no more than two decimal places.
                </p>
              </div>
              <div className="col-12">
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
                  placeholder="Enter a term in months"
                  required
                  value={termMonths}
                  onChange={(e) => setTermMonths(e.target.value)}
                  aria-describedby="term-help"
                />
                <div className="term-options">
                  {[12, 24, 36, 48].map((term) => (
                    <button
                      key={term}
                      type="button"
                      className={
                        'term-option' +
                        (Number(termMonths) === term ? ' selected' : '')
                      }
                      aria-pressed={Number(termMonths) === term}
                      onClick={() => setTermMonths(String(term))}
                    >
                      {term} months
                    </button>
                  ))}
                </div>
                <p id="term-help" className="form-help">
                  Choose a whole number from 1 to 600 months.
                </p>
              </div>
              <div className="col-12">
                <div className="application-summary">
                  <div>
                    <span>Requested amount</span>
                    <strong>{amount ? currency(amount) : '$0.00'}</strong>
                  </div>
                  <div>
                    <span>Requested term</span>
                    <strong>
                      {termMonths ? termMonths + ' months' : 'Not selected'}
                    </strong>
                  </div>
                </div>
                <p className="form-help">
                  <Icon name="info" size={13} /> Review your amount and term
                  before submitting. All requests are subject to approval.
                </p>
              </div>
              <div className="col-12 form-actions">
                <button className="btn btn-primary" disabled={saving}>
                  {saving ? 'Submitting...' : 'Submit application'}
                  <Icon name="arrow" size={15} />
                </button>
              </div>
            </form>
          </div>
        </section>
        <aside className="form-aside">
          <h2>What happens next?</h2>
          <ol className="process-list">
            <li>
              <span>1</span>
              <div>
                <strong>Submit your application</strong>
                <p>Your request is linked to your customer profile.</p>
              </div>
            </li>
            <li>
              <span>2</span>
              <div>
                <strong>We review your details</strong>
                <p>
                  An administrator checks your application and income
                  information.
                </p>
              </div>
            </li>
            <li>
              <span>3</span>
              <div>
                <strong>Follow your progress</strong>
                <p>
                  Open My Applications to see the decision when your review is
                  complete.
                </p>
              </div>
            </li>
          </ol>
          <div className="aside-note">
            <Icon name="shield" size={17} />
            <p>
              This form creates a request. It does not guarantee approval or
              transfer any funds.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
