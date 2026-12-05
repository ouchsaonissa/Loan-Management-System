import { useEffect, useState } from 'react';
import apiClient, { getApiErrorMessage } from '../../api/axiosConfig';

function MyLoanApplications() {
  const [loans, setLoans] = useState([]);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLoans();
  }, []);

  const loadLoans = async () => {
    try {
      setLoading(true);
      setError('');
      const { data } = await apiClient.get('/loans/me');

      const myLoans = data;

      setLoans(myLoans);
    } catch (error) {
      setError(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'APPROVED':
        return <span className="badge bg-success">🟢 APPROVED</span>;

      case 'PENDING':
        return <span className="badge bg-warning text-dark">🟡 PENDING</span>;

      case 'REJECTED':
        return <span className="badge bg-danger">🔴 REJECTED</span>;

      default:
        return <span className="badge bg-secondary">{status}</span>;
    }
  };

  return (
    <div className="customer-page">
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}{' '}
          <button className="btn btn-sm btn-outline-danger" onClick={loadLoans}>
            Retry
          </button>
        </div>
      )}
      <h2 className="mb-4">My Loan Applications</h2>

      <div className="card shadow-sm">
        <div className="card-body">
          {loading ? (
            <p role="status">Loading applications...</p>
          ) : error ? (
            <p>Applications could not be loaded.</p>
          ) : loans.length === 0 ? (
            <div className="text-center py-4">
              <h5>No loan applications found</h5>
              <p className="text-muted mb-0">
                Apply for a loan to see your applications here.
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Amount</th>
                    <th>Term (Months)</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {loans.map((loan) => (
                    <tr key={loan.id}>
                      <td>
                        <strong>${Number(loan.amount).toLocaleString()}</strong>
                      </td>

                      <td>{loan.termMonths}</td>

                      <td>{getStatusBadge(loan.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default MyLoanApplications;
