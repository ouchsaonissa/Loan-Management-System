import { useEffect, useState } from 'react';
import apiClient, { getApiErrorMessage } from '../api/axiosConfig.js';
import CustomerForm from './CustomerForm.jsx';
export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editor, setEditor] = useState(null);
  const [deleting, setDeleting] = useState('');
  async function load() {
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
  }
  useEffect(() => {
    load();
  }, []);
  async function remove(customer) {
    if (
      !window.confirm(
        'Delete ' +
          customer.fullName +
          '? Customers with loan history or registered accounts cannot be deleted.',
      )
    )
      return;
    setDeleting(customer.id);
    setError('');
    try {
      await apiClient.delete('/customers/' + customer.id);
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
        <CustomerForm
          key={editor.id || 'new'}
          customer={editor.id ? editor : undefined}
          onCancel={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            load();
          }}
        />
      )}
      <div className="card table-card">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h4>Customers</h4>
            <button className="btn btn-primary" onClick={() => setEditor({})}>
              Add customer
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
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Address</th>
                  <th>Occupation</th>
                  <th>Monthly income</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7">Loading customers...</td>
                  </tr>
                ) : !customers.length ? (
                  <tr>
                    <td colSpan="7">
                      {error
                        ? 'Customer records could not be loaded.'
                        : 'No customers yet. Add one to get started.'}
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.id}>
                      <td>{c.fullName}</td>
                      <td>{c.email}</td>
                      <td>{c.phoneNumber}</td>
                      <td>{c.address}</td>
                      <td>{c.job}</td>
                      <td>
                        {Number(c.monthlyIncome).toLocaleString('en-US', {
                          style: 'currency',
                          currency: 'USD',
                        })}
                      </td>
                      <td>
                        <div className="d-flex gap-2">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => setEditor(c)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            disabled={Boolean(deleting)}
                            onClick={() => remove(c)}
                          >
                            {deleting === c.id ? 'Deleting...' : 'Delete'}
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
