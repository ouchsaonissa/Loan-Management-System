import { useEffect, useState } from 'react';
import apiClient, { getApiErrorMessage } from '../api/axiosConfig.js';
import PaymentForm from './PaymentForm.jsx';
export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editor, setEditor] = useState(null);
  const [deleting, setDeleting] = useState('');
  async function load() {
    setLoading(true);
    setError('');
    try {
      const [p, l, c] = await Promise.all([
        apiClient.get('/payments'),
        apiClient.get('/loans'),
        apiClient.get('/customers'),
      ]);
      const customerNames = new Map(
        c.data.map((customer) => [customer.id, customer.fullName]),
      );
      const loanNames = new Map(
        l.data.map((loan) => [loan.id, customerNames.get(loan.customerId)]),
      );
      setPayments(
        p.data.map((payment) => ({
          ...payment,
          customerName: loanNames.get(payment.loanId) || 'Customer',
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
  async function remove(payment) {
    if (
      !window.confirm(
        'Delete this payment correction? The loan balance and completion status will be recalculated.',
      )
    )
      return;
    setDeleting(payment.id);
    setError('');
    try {
      await apiClient.delete('/payments/' + payment.id);
      await load();
    } catch (error) {
      setError(getApiErrorMessage(error));
    } finally {
      setDeleting('');
    }
  }
  return (
    <>
      {editor && (
        <PaymentForm
          key={editor.id || 'new'}
          payment={editor.id ? editor : undefined}
          onCancel={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            load();
          }}
        />
      )}
      <div className="card table-card">
        <div className="card-body">
          <div className="d-flex justify-content-between mb-3">
            <h4>Payments</h4>
            <button className="btn btn-primary" onClick={() => setEditor({})}>
              Record payment
            </button>
          </div>
          {error && (
            <div className="alert alert-danger" role="alert">
              {error}{' '}
              <button className="btn btn-sm btn-outline-danger" onClick={load}>
                Retry
              </button>
            </div>
          )}
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Loan reference</th>
                  <th>Amount</th>
                  <th>Payment / due date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6">Loading payments...</td>
                  </tr>
                ) : !payments.length ? (
                  <tr>
                    <td colSpan="6">
                      {error
                        ? 'Payments could not be loaded.'
                        : 'No payments recorded yet.'}
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id}>
                      <td>{p.customerName}</td>
                      <td title={p.loanId}>{p.loanId.slice(0, 8)}</td>
                      <td>
                        {Number(p.amount).toLocaleString('en-US', {
                          style: 'currency',
                          currency: 'USD',
                        })}
                      </td>
                      <td>{p.paymentDate}</td>
                      <td>
                        <span
                          className={
                            'badge ' +
                            (p.status === 'PAID'
                              ? 'text-bg-success'
                              : p.status === 'LATE'
                                ? 'text-bg-danger'
                                : 'text-bg-warning')
                          }
                        >
                          {p.status}
                        </span>
                      </td>
                      <td>
                        <div className="d-flex gap-2">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => setEditor(p)}
                          >
                            Correct
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            disabled={Boolean(deleting)}
                            onClick={() => remove(p)}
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
        </div>
      </div>
    </>
  );
}
