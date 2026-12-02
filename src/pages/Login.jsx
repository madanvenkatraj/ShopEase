import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import { Logo } from '../components/Header';
import { useStore } from '../context/StoreContext';
import { isValidEmail } from '../utils/format';
import '../styles/auth.css';

export function AuthAside({ title, points }) {
  return (
    <aside className="auth__aside">
      <span className="hangtag auth__tag">Members save 12% on average</span>
      <h2>{title}</h2>
      <ul>
        {points.map((p) => (
          <li key={p}><Icon name="check" size={18} stroke={2.4} /> {p}</li>
        ))}
      </ul>
      <p className="auth__quote">“Ordered a mattress on Monday, slept on it Wednesday.” Neha, Pune</p>
    </aside>
  );
}

export function SocialButtons() {
  const { notify } = useStore();
  const soon = (name) => notify(`${name} sign-in isn't available yet. Use your email instead.`, 'info');
  return (
    <div className="social">
      <button type="button" className="btn btn--ghost" onClick={() => soon('Google')}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
        Google
      </button>
      <button type="button" className="btn btn--ghost" onClick={() => soon('Apple')}>
        <svg width="16" height="18" viewBox="0 0 17 20" aria-hidden="true"><path fill="currentColor" d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.6 4.8 2 5.8 1.1 7.4c-1.9 3.2-.5 8 1.3 10.6.9 1.3 1.9 2.7 3.3 2.6 1.3-.1 1.8-.9 3.4-.9s2 .9 3.4.8c1.4 0 2.3-1.3 3.2-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.9-1.1-3-4.3zM11.5 3c.7-.9 1.2-2.1 1.1-3.3-1 0-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.2 1.1.1 2.3-.6 3-1.5z" /></svg>
        Apple
      </button>
    </div>
  );
}

export default function Login() {
  const { signIn, notify, backend } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (loading) return;
    const errs = {};
    if (!email.trim()) errs.email = 'Enter your email address';
    else if (!isValidEmail(email)) errs.email = 'Enter an email address like name@example.com';
    if (!password) errs.password = 'Enter your password';
    else if (password.length < 6) errs.password = 'Password must be at least 6 characters';
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) return;

    setLoading(true);
    if (backend === 'demo') await new Promise((r) => setTimeout(r, 700));
    const res = await signIn({ email, password, remember });
    setLoading(false);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    notify(`Signed in as ${email.trim()}`);
    navigate(location.state?.from || '/', { replace: true });
  };

  return (
    <div className="auth auth--login">
      <div className="auth__shell">
        <AuthAside title="Welcome back to the bazaar." points={['Track every order in one place', 'Early access to Thursday drops', 'Saved addresses for one-tap checkout']} />
        <div className="auth__card">
          <Logo />
          <h1>Sign in</h1>
          <p className="auth__sub">
            {backend === 'demo'
              ? 'Use the email you shop with. Demo tip: any valid email and a 6+ character password works.'
              : 'Use the email and password you registered with.'}
          </p>
          <SocialButtons />
          <div className="auth__divider"><span>or sign in with email</span></div>
          <form onSubmit={submit} noValidate className="auth__form">
            {formError && (
              <p className="form-alert form-alert--error" role="alert"><Icon name="alert" size={16} /> {formError}</p>
            )}
            <div className={`field ${errors.email ? 'field--invalid' : ''}`}>
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                className="input"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'login-email-error' : undefined}
              />
              {errors.email && <p className="field__error" id="login-email-error"><Icon name="alert" size={14} /> {errors.email}</p>}
            </div>
            <div className={`field ${errors.password ? 'field--invalid' : ''}`}>
              <label htmlFor="login-password">Password</label>
              <div className="input-wrap">
                <input
                  id="login-password"
                  className="input"
                  type={show ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'login-password-error' : undefined}
                />
                <button type="button" className="icon-btn input-wrap__btn" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
                  <Icon name={show ? 'eyeOff' : 'eye'} size={18} />
                </button>
              </div>
              {errors.password && <p className="field__error" id="login-password-error"><Icon name="alert" size={14} /> {errors.password}</p>}
            </div>
            <div className="auth__row">
              <label className="check">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                Keep me signed in
              </label>
              <Link to="/forgot-password">Forgot password?</Link>
            </div>
            <button type="submit" className="btn btn--primary btn--block auth__submit" disabled={loading}>
              {loading ? <><span className="spinner spinner--light" /> Signing in</> : 'Sign in'}
            </button>
          </form>
          <p className="auth__switch">
            New to ShopEase? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
