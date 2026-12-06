import Icon from '../components/ui/Icon.jsx';
import { useState } from 'react';
import apiClient, { getApiErrorMessage } from '../api/axiosConfig.js';
import { saveSession } from '../api/session.js';

const CUSTOMER_ROLE = 'CUSTOMER';

function Register({ onBackToLogin, onRegisterSuccess }) {
  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    gender: '',
    email: '',
    phoneNumber: '',
    address: '',
    job: '',
    monthlyIncome: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((currentFormData) => ({
      ...currentFormData,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match. Please confirm your password.');
      return;
    }

    if (new TextEncoder().encode(formData.password).length > 72) {
      setError('Your password is too long. Use a shorter password.');
      return;
    }
    setIsSubmitting(true);

    try {
      const payload = {
        fullName: formData.fullName.trim(),
        username: formData.username.trim(),
        gender: formData.gender,
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        address: formData.address.trim(),
        job: formData.job.trim(),
        monthlyIncome: formData.monthlyIncome,
        password: formData.password,
        role: CUSTOMER_ROLE,
      };

      const response = await apiClient.post('/auth/register', payload);

      const registerData = response.data;
      const loginData = {
        accessToken: registerData.accessToken,
        refreshToken: registerData.refreshToken,
        userId: registerData.userId,
        customerId: registerData.customerId,
        username: registerData.username,
        fullName: registerData.fullName,
        role: registerData.role?.toUpperCase(),
      };

      saveSession(loginData);

      onRegisterSuccess(loginData);
    } catch (registerError) {
      setError(
        getApiErrorMessage(
          registerError,
          'Registration failed. Please check your details.',
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <section
        className="login-card register-card"
        aria-labelledby="register-title"
      >
        <div className="login-header register-header">
          <div className="login-logo" aria-hidden="true">
            <Icon name="bank" size={27} />
          </div>
          <p className="login-kicker">Loan Management System</p>
          <h1 id="register-title">Create your customer account</h1>
          <p className="login-subtitle">
            Create your customer account to apply for loans and track your
            applications.
          </p>
        </div>

        {error && <div className="alert alert-danger py-2">{error}</div>}

        <form className="login-form register-form" onSubmit={handleSubmit}>
          <div className="login-field">
            <label htmlFor="fullName">Full Name</label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              placeholder="Enter full name"
              autoComplete="name"
              value={formData.fullName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="registerUsername">Username</label>
            <input
              id="registerUsername"
              name="username"
              type="text"
              placeholder="Choose username"
              autoComplete="username"
              value={formData.username}
              onChange={handleChange}
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="Enter email address"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="gender">Gender</label>
            <select
              id="gender"
              name="gender"
              value={formData.gender}
              onChange={handleChange}
              required
            >
              <option value="">Select gender</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="login-field">
            <label htmlFor="phoneNumber">Phone Number</label>
            <input
              id="phoneNumber"
              name="phoneNumber"
              type="tel"
              placeholder="Enter phone number"
              autoComplete="tel"
              value={formData.phoneNumber}
              onChange={handleChange}
              required
            />
          </div>

          <div className="login-field register-full-width">
            <label htmlFor="address">Address</label>
            <textarea
              id="address"
              name="address"
              placeholder="Enter address"
              autoComplete="street-address"
              rows="3"
              value={formData.address}
              onChange={handleChange}
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="job">Job</label>
            <input
              id="job"
              name="job"
              type="text"
              placeholder="Enter job"
              value={formData.job}
              onChange={handleChange}
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="monthlyIncome">Monthly Income</label>
            <input
              id="monthlyIncome"
              name="monthlyIncome"
              type="number"
              min="0"
              step="0.01"
              placeholder="Enter monthly income"
              value={formData.monthlyIncome}
              onChange={handleChange}
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="registerPassword">Password</label>
            <input
              id="registerPassword"
              name="password"
              type="password"
              placeholder="Create password"
              autoComplete="new-password"
              minLength={6}
              maxLength={72}
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              placeholder="Confirm password"
              autoComplete="new-password"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
            />
          </div>

          <button
            className="login-button"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <p className="auth-switch-text">
          Already have an account?{' '}
          <a
            className="auth-switch-link"
            href="/login"
            onClick={(event) => {
              event.preventDefault();
              onBackToLogin();
            }}
          >
            Back to Login
          </a>
        </p>
      </section>
    </main>
  );
}

export default Register;
