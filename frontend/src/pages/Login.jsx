import { useState } from 'react';
import apiClient, { getApiErrorMessage } from '../api/axiosConfig.js';
import { saveSession } from '../api/session.js';

function Login({ onLogin, onShowRegister, notice }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const { data } = await apiClient.post('/auth/login', {
        username,
        password,
      });
      const loginData = {
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        userId: data.userId,
        customerId:
          data.role?.toUpperCase() === 'CUSTOMER' ? data.customerId : '',
        username: data.username,
        fullName: data.fullName,
        role: data.role?.toUpperCase(),
      };

      saveSession(loginData);

      onLogin(loginData);
    } catch (loginError) {
      const message = getApiErrorMessage(
        loginError,
        'Login failed. Please check your username and password.',
      );
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-header">
          <div className="login-logo" aria-hidden="true">
            LMS
          </div>
          <p className="login-kicker">Loan Management System</p>
          <h1 id="login-title">Welcome back</h1>
          <p className="login-subtitle">
            Sign in to continue managing customers, loans, and payments.
          </p>
        </div>

        {notice && (
          <div className="alert alert-warning" role="alert">
            {notice}
          </div>
        )}
        {error && <div className="alert alert-danger py-2">{error}</div>}

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="login-field">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              name="username"
              type="text"
              placeholder="Enter username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="Enter password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          <button
            className="login-button"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className="auth-switch-text">
          New to LMS?{' '}
          <a
            className="auth-switch-link"
            href="/register"
            onClick={(event) => {
              event.preventDefault();
              onShowRegister();
            }}
          >
            Create an account
          </a>
        </p>
      </section>
    </main>
  );
}

export default Login;
