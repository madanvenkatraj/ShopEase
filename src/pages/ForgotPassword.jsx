import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { Logo } from '../components/Header';
import { useStore } from '../context/StoreContext';
import { isValidEmail } from '../utils/format';
import '../styles/auth.css';

export default function ForgotPassword() {
  const { notify, requestPasswordReset, verifyResetCode, setNewPassword, recovery, backend } = useStore();
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [otp, setOtp] = useState(Array(6).fill(''));
  const [otpError, setOtpError] = useState('');
  const [timer, setTimer] = useState(30);
  const [pw, setPw] = useState({ next: '', confirm: '' });
  const [pwError, setPwError] = useState('');
  const boxes = useRef([]);

  // Opened from the reset link in the email (Supabase): go straight to step 3.
  useEffect(() => {
    if (recovery) setStep((s) => (s < 3 ? 3 : s));
  }, [recovery]);

  useEffect(() => {
    if (step !== 2 || timer === 0) return undefined;
    const t = setTimeout(() => setTimer((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [step, timer]);

  const sendLink = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!isValidEmail(email)) {
      setError('Enter a valid email address, like name@example.com');
      return;
    }
    // QA-030: the error goes away as soon as the email is valid
    setError('');
    setBusy(true);
    const res = await requestPasswordReset(email);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setOtp(Array(6).fill(''));
    setOtpError('');
    setStep(2);
    setTimer(30);
    setTimeout(() => boxes.current[0]?.focus(), 50);
  };

  const resend = async () => {
    const res = await requestPasswordReset(email);
    if (!res.ok) {
      setOtpError(res.error);
      return;
    }
    setTimer(30);
    notify(`A new code was sent to ${email}`);
  };

  const onOtp = (i, v) => {
    const d = v.replace(/\D/g, '').slice(-1);
    setOtp((o) => o.map((x, j) => (j === i ? d : x)));
    setOtpError('');
    if (d && i < 5) boxes.current[i + 1]?.focus();
  };

  const onOtpKey = (i, e) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) boxes.current[i - 1]?.focus();
  };

  const onPaste = (e) => {
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6).split('');
    if (digits.length) {
      e.preventDefault();
      setOtp((o) => o.map((_, j) => digits[j] || ''));
      boxes.current[Math.min(digits.length, 5)]?.focus();
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (otp.join('').length < 6) {
      setOtpError('Enter all 6 digits of the code');
      return;
    }
    setBusy(true);
    const res = await verifyResetCode(email, otp.join(''));
    setBusy(false);
    if (!res.ok) {
      setOtpError(res.error);
      return;
    }
    setOtpError('');
    setStep(3);
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (pw.next.length < 8 || !/\d/.test(pw.next)) {
      setPwError('Use at least 8 characters including a number');
      return;
    }
    if (pw.next !== pw.confirm) {
      setPwError("Passwords don't match");
      return;
    }
    setBusy(true);
    const res = await setNewPassword(pw.next);
    setBusy(false);
    if (!res.ok) {
      setPwError(res.error);
      return;
    }
    setPwError('');
    setPw({ next: '', confirm: '' });
    setStep(4);
  };

  return (
    <div className="auth auth--forgot">
      <div className="auth__card auth__card--solo forgot">
        <span className="forgot__icon"><Icon name={step === 4 ? 'check' : step === 3 ? 'lock' : 'mail'} size={28} /></span>
        <Logo />
        <h1>{step === 4 ? 'Password updated' : 'Reset your password'}</h1>

        {error && (
          <p className="form-alert form-alert--error"><Icon name="alert" size={16} /> {error}</p>
        )}

        {step === 1 && (
          <form onSubmit={sendLink} noValidate className="auth__form">
            <p className="auth__helper">Enter the email on your ShopEase account. We'll send a 6-digit code that expires in 10 minutes.</p>
            <div className="field">
              <label htmlFor="fp-email">Email</label>
              <input
                id="fp-email"
                className="input"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
              />
            </div>
            <button type="submit" className="btn btn--primary btn--block auth__submit" disabled={busy}>
              {busy ? <><span className="spinner spinner--light" /> Sending code</> : 'Send code'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={verify} noValidate className="auth__form">
            <p className="auth__helper">
              We sent a code to <strong>{email}</strong>. Check spam if it hasn't arrived.
              {backend === 'demo' ? ' Any 6 digits work in this demo.' : ' You can also use the link in the email.'}
            </p>
            <div className="otp" onPaste={onPaste}>
              {otp.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    boxes.current[i] = el;
                  }}
                  className="input otp__box"
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  onChange={(e) => onOtp(i, e.target.value)}
                  onKeyDown={(e) => onOtpKey(i, e)}
                  aria-label={`Digit ${i + 1}`}
                />
              ))}
            </div>
            {otpError && <p className="field__error"><Icon name="alert" size={14} /> {otpError}</p>}
            <button type="submit" className="btn btn--primary btn--block auth__submit" disabled={busy}>
              {busy ? <><span className="spinner spinner--light" /> Checking code</> : 'Verify code'}
            </button>
            <p className="otp__resend">
              {timer > 0 ? (
                <>Resend code in 0:{String(timer).padStart(2, '0')}</>
              ) : (
                <button type="button" className="btn btn--link" onClick={resend}>Resend code</button>
              )}
            </p>
            <button type="button" className="btn btn--link" onClick={() => { setStep(1); setOtpError(''); }}>Use a different email</button>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={savePassword} noValidate className="auth__form">
            <p className="auth__helper">Choose a new password with at least 8 characters and a number.</p>
            <div className="field">
              <label htmlFor="fp-new">New password</label>
              <input id="fp-new" className="input" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="fp-confirm">Confirm new password</label>
              <input id="fp-confirm" className="input" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} />
            </div>
            {pwError && <p className="field__error"><Icon name="alert" size={14} /> {pwError}</p>}
            <button type="submit" className="btn btn--primary btn--block auth__submit" disabled={busy}>
              {busy ? <><span className="spinner spinner--light" /> Saving</> : 'Save new password'}
            </button>
          </form>
        )}

        {step === 4 && (
          <div className="auth__form">
            <p className="auth__helper">You can now sign in with your new password. For your security, we've signed you out on other devices.</p>
            <Link to="/login" className="btn btn--primary btn--block auth__submit">Back to sign in</Link>
          </div>
        )}

        {step < 4 && (
          <p className="auth__switch">Remembered it? <Link to="/login">Back to sign in</Link></p>
        )}
      </div>
    </div>
  );
}
