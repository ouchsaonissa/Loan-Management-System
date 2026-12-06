import { useEffect, useState } from 'react';
import api, { getApiErrorMessage } from '../../api/axiosConfig.js';
import { clearSession } from '../../api/session.js';
import { PageHeader, ErrorNotice } from '../../components/ui/Workspace.jsx';
export default function AccountSettings({ onNavigate }) {
  const [form, setForm] = useState(null),
    [password, setPassword] = useState({
      currentPassword: '',
      newPassword: '',
      confirm: '',
    }),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [saving, setSaving] = useState(false);
  async function load() {
    setError('');
    try {
      setForm((await api.get('/account/profile')).data);
    } catch (e) {
      setError(getApiErrorMessage(e));
    }
  }
  useEffect(() => {
    let active = true;
    api
      .get('/account/profile')
      .then(({ data }) => {
        if (active) setForm(data);
      })
      .catch((e) => {
        if (active) setError(getApiErrorMessage(e));
      });
    return () => {
      active = false;
    };
  }, []);
  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const { data } = await api.put('/account/profile', form);
      setForm(data);
      localStorage.setItem('fullName', data.fullName);
      window.dispatchEvent(new Event('auth-changed'));
      setNotice('Profile updated.');
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }
  async function change(e) {
    e.preventDefault();
    setNotice('');
    setError('');
    if (password.newPassword !== password.confirm) {
      setError('New passwords do not match.');
      return;
    }
    if (new TextEncoder().encode(password.newPassword).length > 72) {
      setError('Use a password of at most 72 UTF-8 bytes.');
      return;
    }
    setSaving(true);
    try {
      await api.put('/account/password', {
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
      });
      clearSession();
      onNavigate('/login');
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <PageHeader
        title="Account Settings"
        eyebrow="Your profile and security"
        description="Keep your contact details current and manage your password."
      />
      <ErrorNotice message={error} onRetry={!form ? load : undefined} />
      {notice && (
        <p role="status" className="alert alert-success">
          {notice}
        </p>
      )}
      <div className="settings-grid">
        <section className="card feature-card">
          <h2>Personal details</h2>
          {form ? (
            <form className="row g-3" onSubmit={save}>
              {[
                ['fullName', 'Full name', 150],
                ['gender', 'Gender', 30],
                ['email', 'Email', 150],
                ['phoneNumber', 'Phone number', 30],
                ['address', 'Address', 255],
                ['job', 'Occupation', 100],
                ['monthlyIncome', 'Monthly income (USD)', null],
              ].map(([key, label, max]) => (
                <div className="col-md-6" key={key}>
                  <label className="form-label" htmlFor={'profile-' + key}>
                    {label}
                  </label>
                  <input
                    id={'profile-' + key}
                    className="form-control"
                    required
                    maxLength={max || undefined}
                    type={
                      key === 'email'
                        ? 'email'
                        : key === 'monthlyIncome'
                          ? 'number'
                          : 'text'
                    }
                    min={key === 'monthlyIncome' ? 0 : undefined}
                    max={key === 'monthlyIncome' ? '9999999999.99' : undefined}
                    step={key === 'monthlyIncome' ? '.01' : undefined}
                    value={form[key] ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, [key]: e.target.value })
                    }
                  />
                </div>
              ))}
              <div className="col-12">
                <button className="btn btn-primary" disabled={saving}>
                  Save profile
                </button>
              </div>
            </form>
          ) : (
            <p>Loading profile…</p>
          )}
        </section>
        <section className="card feature-card">
          <h2>Change password</h2>
          <p>
            Changing your password signs out all sessions. Sign in again with
            the new password.
          </p>
          <form onSubmit={change} className="d-grid gap-3">
            {[
              ['currentPassword', 'Current password'],
              ['newPassword', 'New password'],
              ['confirm', 'Confirm new password'],
            ].map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  className="form-control mt-2"
                  type="password"
                  autoComplete={
                    key === 'currentPassword'
                      ? 'current-password'
                      : 'new-password'
                  }
                  required
                  minLength={key === 'currentPassword' ? undefined : 6}
                  maxLength={72}
                  value={password[key]}
                  onChange={(e) =>
                    setPassword({ ...password, [key]: e.target.value })
                  }
                />
              </label>
            ))}
            <button className="btn btn-primary" disabled={saving}>
              Change password and sign out
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
