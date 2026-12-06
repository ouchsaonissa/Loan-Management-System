import { useState } from 'react';
import apiClient, { getApiErrorMessage } from '../api/axiosConfig.js';
const blank = {
  fullName: '',
  gender: '',
  email: '',
  phoneNumber: '',
  address: '',
  job: '',
  monthlyIncome: '',
};
const fields = [
  ['fullName', 'Full name', 'text', 150],
  ['gender', 'Gender', 'text', 30],
  ['email', 'Email', 'email', 150],
  ['phoneNumber', 'Phone number', 'tel', 30],
  ['address', 'Address', 'text', 255],
  ['job', 'Occupation', 'text', 100],
  ['monthlyIncome', 'Monthly income (USD)', 'number'],
];
export default function CustomerForm({ customer, onSaved, onCancel }) {
  const [form, setForm] = useState(() => ({ ...blank, ...customer }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    setSuccess('');
    const payload = Object.fromEntries(
      Object.keys(blank).map((key) => [key, String(form[key]).trim()]),
    );
    try {
      if (customer) await apiClient.put('/customers/' + customer.id, payload);
      else await apiClient.post('/customers', payload);
      setSuccess('Customer saved.');
      if (!customer) setForm(blank);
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
        <h4>{customer ? 'Edit customer' : 'Add customer'}</h4>
        <p className="text-muted">
          Keep this profile accurate for application reviews. All fields are
          required.
        </p>
        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}
        {success && (
          <div className="alert alert-success" role="status">
            {success}
          </div>
        )}
        <form className="row g-3" onSubmit={submit}>
          {fields.map(([name, label, type, maxLength]) => (
            <div className="col-md-6" key={name}>
              <label className="form-label" htmlFor={'customer-' + name}>
                {label}
              </label>
              <input
                id={'customer-' + name}
                className="form-control"
                type={type}
                required
                maxLength={maxLength}
                min={type === 'number' ? '0' : undefined}
                max={type === 'number' ? '9999999999.99' : undefined}
                step={type === 'number' ? '0.01' : undefined}
                value={form[name]}
                onChange={(e) => setForm({ ...form, [name]: e.target.value })}
              />
            </div>
          ))}
          <div className="col-12 form-actions">
            <button className="btn btn-primary me-2" disabled={saving}>
              {saving ? 'Saving...' : 'Save customer'}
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
