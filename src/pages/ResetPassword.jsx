import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck, ArrowRight } from 'lucide-react';

import AuthLayout from '../components/AuthLayout';
import Field from '../components/Field';
import api from '../services/api';

export default function ResetPassword() {
  const navigate = useNavigate();

  const [resetToken] = useState(
    () => sessionStorage.getItem('passwordResetToken')
  );

  const [form, setForm] = useState({
    newPassword: '',
    confirmPassword: ''
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  function change(field) {
    return e => {
      setForm(previous => ({
        ...previous,
        [field]: e.target.value
      }));
    };
  }

  async function submit(e) {
    e.preventDefault();

    setError('');
    setSuccess('');

    if (form.newPassword !== form.confirmPassword) {
      setError('New password and confirm password do not match.');
      return;
    }

    if (form.newPassword.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    setBusy(true);

    try {
      const response = await api.post('/auth/reset-password', {
        resetToken,
        newPassword: form.newPassword,
        confirmPassword: form.confirmPassword
      });

      setSuccess(
        response.data.message || 'Password reset successful.'
      );

      sessionStorage.removeItem('passwordResetToken');

      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 1500);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to reset password. Your reset session may have expired.'
      );
    } finally {
      setBusy(false);
    }
  }

  if (!resetToken) {
    return <Navigate to="/forgot-password" replace />;
  }

  return (
    <AuthLayout eyebrow="CREATE NEW PASSWORD">

      <div className="heading">
        <h2>Reset your password</h2>
        <p>
          Create a strong new password for your AuthSpace account.
        </p>
      </div>

      <form className="form" onSubmit={submit}>

        <Field
          label="New password"
          icon={Lock}
          type="password"
          placeholder="Enter new password"
          autoComplete="new-password"
          value={form.newPassword}
          onChange={change('newPassword')}
          minLength={8}
          required
        />

        <Field
          label="Confirm new password"
          icon={Lock}
          type="password"
          placeholder="Enter password again"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={change('confirmPassword')}
          minLength={8}
          required
        />

        <p className="field-hint">
          Use at least 8 characters. Your password is stored securely
          using BCrypt on the backend.
        </p>

        {error && <div className="error">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        <button className="primary" disabled={busy}>
          {busy ? 'Updating password...' : (
            <>
              Reset password
              <ShieldCheck size={17} />
            </>
          )}
        </button>

      </form>

      <p className="switch">
        <Link to="/login">
          Back to login
          <ArrowRight size={14} />
        </Link>
      </p>

    </AuthLayout>
  );
}