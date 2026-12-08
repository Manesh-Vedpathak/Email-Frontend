import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail, ShieldCheck, ArrowRight, RefreshCw,
  KeyRound, ArrowLeft
} from 'lucide-react';

import AuthLayout from '../components/AuthLayout';
import Field from '../components/Field';
import api from '../services/api';

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [captchaText, setCaptchaText] = useState('');
  const [captcha, setCaptcha] = useState(null);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadCaptcha() {
    try {
      const response = await api.get('/auth/captcha');
      setCaptcha(response.data);
      setCaptchaText('');
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load CAPTCHA. Please try again.'
      );
    }
  }

  async function sendOtp(e) {
    e.preventDefault();

    setError('');
    setMessage('');
    setBusy(true);

    try {
      const response = await api.post('/auth/forgot-password', {
        email: email.trim()
      });

      setMessage(
        response.data.message ||
        'If the account exists, a verification code has been sent.'
      );

      setStep(2);
      await loadCaptcha();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to send OTP. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function resendOtp() {
    setError('');
    setMessage('');
    setBusy(true);

    try {
      const response = await api.post('/auth/resend-otp', {
        email: email.trim()
      });

      setMessage(response.data.message || 'Please check your email.');
      await loadCaptcha();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to resend OTP. Please try again later.'
      );
      await loadCaptcha();
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(e) {
    e.preventDefault();

    setError('');
    setMessage('');
    setBusy(true);

    try {
      const response = await api.post('/auth/verify-otp', {
        email: email.trim(),
        otp: otp.trim(),
        captchaId: captcha?.captchaId,
        captchaText: captchaText.trim()
      });

      if (!response.data.resetToken) {
        throw new Error('Reset token was not received.');
      }

      // Keep the reset token in session storage, not in the URL.
      sessionStorage.setItem(
        'passwordResetToken',
        response.data.resetToken
      );

      navigate('/reset-password');

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'OTP verification failed. Please try again.'
      );

      // Backend CAPTCHA challenges are one-time use.
      // Fetch a new CAPTCHA after every verification attempt.
      await loadCaptcha();

    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout eyebrow="ACCOUNT RECOVERY">

      {step === 1 ? (
        <>
          <div className="heading">
            <h2>Forgot password?</h2>
            <p>
              Enter your registered email address.
              We'll send you a verification code.
            </p>
          </div>

          <form className="form" onSubmit={sendOtp}>

            <Field
              label="Email address"
              icon={Mail}
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />

            {error && <div className="error">{error}</div>}
            {message && <div className="success-message">{message}</div>}

            <button className="primary" disabled={busy}>
              {busy ? 'Sending OTP...' : (
                <>
                  Send verification code
                  <ArrowRight size={17} />
                </>
              )}
            </button>

          </form>

          <p className="switch">
            Remember your password?{' '}
            <Link to="/login">Back to login</Link>
          </p>
        </>
      ) : (
        <>
          <div className="heading">
            <h2>Verify your email</h2>
            <p>
              Enter the six-digit OTP sent to
              <strong> {email}</strong>.
            </p>
          </div>

          <form className="form" onSubmit={verifyOtp}>

            <Field
              label="Verification OTP"
              icon={KeyRound}
              type="text"
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={e =>
                setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
              }
              inputMode="numeric"
              maxLength={6}
              required
            />

            <div className="captcha-section">
              <label className="field-label">Security CAPTCHA</label>

              {captcha?.imageBase64 ? (
                <div className="captcha-image-wrap">
                  <img
                    src={`data:image/png;base64,${captcha.imageBase64}`}
                    alt="CAPTCHA challenge"
                    className="captcha-image"
                  />

                  <button
                    type="button"
                    className="captcha-refresh"
                    onClick={loadCaptcha}
                    title="Refresh CAPTCHA"
                  >
                    <RefreshCw size={17} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={loadCaptcha}
                >
                  Load CAPTCHA
                </button>
              )}

              <input
                className="captcha-input"
                type="text"
                placeholder="Enter CAPTCHA text"
                value={captchaText}
                onChange={e => setCaptchaText(e.target.value)}
                autoComplete="off"
                required
              />
            </div>

            {error && <div className="error">{error}</div>}
            {message && <div className="success-message">{message}</div>}

            <button
              className="primary"
              disabled={busy || !captcha}
            >
              {busy ? 'Verifying...' : (
                <>
                  Verify OTP
                  <ShieldCheck size={17} />
                </>
              )}
            </button>

            <button
              type="button"
              className="secondary-button"
              onClick={resendOtp}
              disabled={busy}
            >
              Resend OTP
            </button>

          </form>

          <button
            type="button"
            className="back-button"
            onClick={() => {
              setStep(1);
              setOtp('');
              setCaptcha(null);
              setCaptchaText('');
              setError('');
              setMessage('');
            }}
          >
            <ArrowLeft size={15} />
            Change email address
          </button>
        </>
      )}

    </AuthLayout>
  );
}