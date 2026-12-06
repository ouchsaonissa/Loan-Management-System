import { useEffect, useState } from 'react';
import apiClient, { getApiErrorMessage } from '../api/axiosConfig.js';
import CustomerForm from './CustomerForm.jsx';
import Icon from '../components/ui/Icon.jsx';
import {
  PageHeader,
  TableTools,
  TableFooter,
  EmptyState,
  ErrorNotice,
  Dialog,
} from '../components/ui/Workspace.jsx';
import useTable from '../hooks/useTable.js';
import {
  currency,
  shortDate,
  initials,
  recentFirst,
} from '../utils/display.js';
export default function Customers() {
  const [customers, setCustomers] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState('');
  const [editor, setEditor] = useState(null),
    [selected, setSelected] = useState(null),
    [deleting, setDeleting] = useState('');
  const table = useTable(customers, (c) =>
    [c.fullName, c.email, c.phoneNumber, c.address, c.job].join(' '),
  );
  async function load() {
    setLoading(true);
    setError('');
    try {
      const { data } = await apiClient.get('/customers');
      setCustomers(recentFirst(data));
    } catch (e) {
      setError(getApiErrorMessage(e));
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
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setDeleting('');
    }
  }
  return (
    <>
      <PageHeader
        eyebrow="People and profiles"
        title="Customers"
        description="Keep customer contact and income details in one place."
      >
        <button className="btn btn-primary" onClick={() => setEditor({})}>
          <Icon name="plus" size={17} />
          Add customer
        </button>
      </PageHeader>
      <ErrorNotice message={error} onRetry={load} />
      <section className="card table-card">
        <TableTools table={table} placeholder="Search customers" />
        <p className="table-scroll-hint">
          Swipe the table to see all columns and actions.
        </p>
        <div
          className="table-responsive"
          tabIndex={0}
          aria-label="Scrollable customer records"
        >
          <table className="table table-hover align-middle">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Contact</th>
                <th>Occupation</th>
                <th>Monthly income</th>
                <th>Added</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6">
                    <EmptyState
                      title="Loading customers..."
                      description="Your customer profiles will appear here."
                      icon="users"
                    />
                  </td>
                </tr>
              ) : !table.rows.length ? (
                <tr>
                  <td colSpan="6">
                    <EmptyState
                      icon="users"
                      title={
                        error
                          ? 'Customers unavailable'
                          : customers.length
                            ? 'No matching customers'
                            : 'Your customer directory starts here'
                      }
                      description={
                        error
                          ? 'Use Retry above to load the directory.'
                          : customers.length
                            ? 'Try searching by name, email, phone, or occupation.'
                            : 'Add your first customer to start managing loan applications.'
                      }
                    />
                  </td>
                </tr>
              ) : (
                table.rows.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="person-cell">
                        <span className="avatar">{initials(c.fullName)}</span>
                        <div>
                          <strong>{c.fullName}</strong>
                          <small>{c.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      {c.phoneNumber}
                      <div className="secondary-text">{c.address}</div>
                    </td>
                    <td>{c.job}</td>
                    <td className="amount-cell">
                      <strong>{currency(c.monthlyIncome)}</strong>
                    </td>
                    <td>{shortDate(c.createdAt)}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => setSelected(c)}
                        >
                          View
                        </button>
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
        <TableFooter table={table} />
      </section>
      {editor && (
        <Dialog
          title={editor.id ? 'Edit customer' : 'Add customer'}
          eyebrow="Customer profile"
          footer={false}
          onClose={() => setEditor(null)}
        >
          <CustomerForm
            key={editor.id || 'new'}
            customer={editor.id ? editor : undefined}
            onCancel={() => setEditor(null)}
            onSaved={() => {
              setEditor(null);
              load();
            }}
          />
        </Dialog>
      )}
      {selected && (
        <Dialog
          title={selected.fullName}
          eyebrow="Customer profile"
          onClose={() => setSelected(null)}
        >
          <div className="person-cell">
            <span className="avatar">{initials(selected.fullName)}</span>
            <div>
              <strong>{selected.fullName}</strong>
              <small>{selected.email}</small>
            </div>
          </div>
          <dl className="detail-grid">
            {[
              ['Phone', selected.phoneNumber],
              ['Gender', selected.gender],
              ['Occupation', selected.job],
              ['Monthly income', currency(selected.monthlyIncome)],
              ['Address', selected.address],
              ['Customer since', shortDate(selected.createdAt)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </Dialog>
      )}
    </>
  );
}
