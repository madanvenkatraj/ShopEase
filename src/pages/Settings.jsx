import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ACCENTS } from '../App';
import Breadcrumb from '../components/Breadcrumb';
import Icon from '../components/Icon';
import Modal from '../components/Modal';
import { useStore } from '../context/StoreContext';
import { loginActivity } from '../data/seed';
import '../styles/settings.css';

const nav = [
  { id: 'account', label: 'Account', icon: 'user', target: 'account' },
  { id: 'notifications', label: 'Notifications', icon: 'bell', target: 'notifications' },
  { id: 'appearance', label: 'Appearance', icon: 'palette', target: 'appearance' },
  { id: 'privacy', label: 'Privacy', icon: 'shield', target: 'privacy' },
  { id: 'security', label: 'Security', icon: 'lock', target: 'security' },
];

const LANGUAGES = ['English', 'हिन्दी (Hindi)', 'தமிழ் (Tamil)', 'తెలుగు (Telugu)', 'ಕನ್ನಡ (Kannada)', 'বাংলা (Bengali)', 'मराठी (Marathi)'];

function Switch({ checked, onChange, label, hint }) {
  return (
    <label className="switch-row">
      <span>
        <strong>{label}</strong>
        {hint && <small>{hint}</small>}
      </span>
      <span className="switch">
        <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="switch__track" aria-hidden="true" />
      </span>
    </label>
  );
}

function LanguagePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div className={`dropdown lang-dropdown ${open ? 'is-open' : ''}`} ref={ref}>
      <button type="button" className="input dropdown__trigger" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Icon name="globe" size={18} /> {value}
        <Icon name="chevronDown" size={16} className="dropdown__chev" />
      </button>
      <ul className="dropdown-menu" role="listbox" aria-label="Language">
        {LANGUAGES.map((l) => (
          <li key={l} role="option" aria-selected={value === l}>
            <button type="button" onClick={() => { onChange(l); setOpen(false); }}>
              {l} {value === l && <Icon name="check" size={16} />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Settings() {
  const { prefs, update, notify, resetDemo, deleteAccount, changePassword: savePassword, signOutOtherDevices, user, backend, orders, addresses, wishlist, cart } = useStore();
  const navigate = useNavigate();
  const [active, setActive] = useState('account');
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState({});
  // Every switch on this page is saved with the account preferences.
  const privacy = prefs.privacy || { reviews: true, personalised: true, partners: false };
  const setPrivacy = (k, v, msg) => {
    update((s) => ({ prefs: { ...s.prefs, privacy: { ...privacy, ...(s.prefs.privacy || {}), [k]: v } } }));
    notify(msg, 'info');
  };
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState('');

  const setPref = (k, v, msg) => {
    update((s) => ({ prefs: { ...s.prefs, [k]: v } }));
    if (msg) notify(msg);
  };

  const go = (item) => {
    setActive(item.id);
    document.getElementById(`set-${item.target}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (busy) return;
    const er = {};
    if (!pw.current) er.current = 'Enter your current password';
    if (pw.next.length < 8 || !/\d/.test(pw.next)) er.next = 'Use at least 8 characters including a number';
    else if (pw.next === pw.current) er.next = 'New password must be different from the current one';
    if (!pw.confirm) er.confirm = 'Re-enter the new password';
    // QA-098: the confirmation must match the new password
    else if (pw.confirm !== pw.next) er.confirm = "Passwords don't match";
    setPwErrors(er);
    if (Object.keys(er).length) return;
    setBusy('password');
    const res = await savePassword(pw.current, pw.next);
    setBusy('');
    if (!res.ok) {
      setPwErrors({ [res.field || 'current']: res.error });
      return;
    }
    setPw({ current: '', next: '', confirm: '' });
    notify('Password updated. Use it the next time you sign in.');
  };

  const downloadData = () => {
    const data = { exportedAt: new Date().toISOString(), profile: user, addresses, orders, wishlist, cart, preferences: prefs };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shopease-my-data.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    notify('Your data has been downloaded');
  };

  const signOutOthers = async () => {
    const res = await signOutOtherDevices();
    if (res.ok) setPref('othersSignedOut', true);
    notify(res.ok ? 'Signed out of all other devices' : res.error, res.ok ? 'info' : 'error');
  };

  const sessions = loginActivity.map((r) => (prefs.othersSignedOut && r.status === 'Signed in' ? { ...r, status: 'Signed out' } : r));

  const confirmDelete = async () => {
    setBusy('delete');
    const res = await deleteAccount();
    setBusy('');
    setDeleteOpen(false);
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    notify('Your account has been deleted', 'info');
    navigate('/');
  };

  const pwField = (k, label, auto) => (
    <div className={`field ${pwErrors[k] ? 'field--invalid' : ''}`}>
      <label htmlFor={`pw-${k}`}>{label}</label>
      <input
        id={`pw-${k}`}
        className="input"
        type="password"
        autoComplete={auto}
        value={pw[k]}
        onChange={(e) => {
          setPw((p) => ({ ...p, [k]: e.target.value }));
          if (pwErrors[k]) setPwErrors((er) => ({ ...er, [k]: undefined }));
        }}
      />
      {pwErrors[k] && <p className="field__error"><Icon name="alert" size={14} /> {pwErrors[k]}</p>}
    </div>
  );

  return (
    <div className="container page page--settings">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Your account', to: '/profile' }, { label: 'Settings' }]} />
      <div className="page-head">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-sub">Control how ShopEase looks, talks to you and keeps your account safe.</p>
        </div>
      </div>

      <div className="settings">
        <nav className="settings-nav" aria-label="Settings sections">
          {nav.map((n) => (
            <button key={n.id} type="button" className={`settings-nav__item ${active === n.id ? 'is-active' : ''}`} onClick={() => go(n)}>
              <Icon name={n.icon} size={18} /> {n.label}
            </button>
          ))}
        </nav>

        <div className="settings-body">
          <section id="set-account" className="card settings-section">
            <h2 className="card__title">Account</h2>
            <div className="settings-grid">
              <div className="field">
                <span className="field-label">Language</span>
                <LanguagePicker
                  value={prefs.language}
                  onChange={(l) => setPref('language', l, l === 'English' ? 'Language set to English' : `${l} saved as your preferred language. Pages are shown in English while translations are being added.`)}
                />
              </div>
              <div className="field">
                <label htmlFor="set-currency">Currency</label>
                <select
                  id="set-currency"
                  className="input"
                  value={prefs.currency || 'INR'}
                  onChange={(e) => setPref('currency', e.target.value, e.target.value === 'INR' ? 'Currency set to Indian rupee' : `${e.target.value} saved as your display preference. ShopEase prices and payments stay in Indian rupees (₹).`)}
                >
                  <option value="INR">Indian rupee (₹)</option>
                  <option value="USD">US dollar ($)</option>
                  <option value="AED">UAE dirham (AED)</option>
                </select>
              </div>
            </div>
          </section>

          <section id="set-notifications" className="card settings-section">
            <h2 className="card__title">Notifications</h2>
            <Switch label="Order updates by email" hint="Confirmations, shipping and delivery" checked={prefs.email} onChange={(v) => setPref('email', v, v ? 'Email updates on' : 'Email updates off')} />
            <Switch label="SMS alerts" hint="Delivery OTPs are always sent" checked={prefs.sms} onChange={(v) => setPref('sms', v, v ? 'SMS alerts on' : 'SMS alerts off')} />
            <Switch label="Push notifications" hint="On the ShopEase app and this browser" checked={prefs.push} onChange={(v) => setPref('push', v, v ? 'Push notifications on' : 'Push notifications off')} />
            <Switch label="Offers and deals" hint="At most one message a week" checked={prefs.offers} onChange={(v) => setPref('offers', v, v ? "You'll hear about deals" : 'Deal messages off')} />
          </section>

          <section id="set-appearance" className="card settings-section">
            <h2 className="card__title">Appearance</h2>
            <p className="muted settings-note">Pick an accent colour for buttons and highlights across the store.</p>
            <div className="accent-grid" role="radiogroup" aria-label="Accent colour">
              {Object.entries(ACCENTS).map(([key, a]) => (
                <button key={key} type="button" role="radio" aria-checked={prefs.accent === key} className={`accent ${prefs.accent === key ? 'is-active' : ''}`} onClick={() => setPref('accent', key, `${a.name} accent applied`)}>
                  <span className="accent__swatch" style={{ background: a.value }} />
                  {a.name}
                  {prefs.accent === key && <Icon name="check" size={16} />}
                </button>
              ))}
            </div>
          </section>

          <section id="set-privacy" className="card settings-section">
            <h2 className="card__title">Privacy</h2>
            <Switch label="Show my reviews publicly" hint="Your first name and city appear with reviews" checked={privacy.reviews} onChange={(v) => setPrivacy('reviews', v, v ? 'Your reviews are public' : 'Your reviews are now private')} />
            <Switch label="Personalised recommendations" hint="Based on what you browse and buy" checked={privacy.personalised} onChange={(v) => setPrivacy('personalised', v, v ? 'Personalised recommendations on' : 'Personalised recommendations off')} />
            <Switch label="Share data with brand partners" hint="For warranty registration and offers" checked={privacy.partners} onChange={(v) => setPrivacy('partners', v, v ? 'Sharing with brand partners on' : 'Sharing with brand partners off')} />
            <button type="button" className="btn btn--ghost btn--sm settings-inline-btn" onClick={downloadData} disabled={!user}>
              <Icon name="download" size={16} /> Download my data
            </button>
          </section>

          <section id="set-security" className="card settings-section">
            <h2 className="card__title">Security</h2>
            {!user && <p className="muted settings-note">Sign in to change your password.</p>}
            <form className="pw-form" onSubmit={changePassword} noValidate hidden={!user}>
              <h3>Change password</h3>
              {pwField('current', 'Current password', 'current-password')}
              <div className="settings-grid">
                {pwField('next', 'New password', 'new-password')}
                {pwField('confirm', 'Confirm new password', 'new-password')}
              </div>
              <button type="submit" className="btn btn--primary" disabled={busy === 'password'}>
                {busy === 'password' ? <><span className="spinner spinner--light" /> Updating</> : 'Update password'}
              </button>
            </form>
            <Switch label="Two-step verification" hint="Ask for an OTP when signing in on a new device" checked={Boolean(prefs.twoFactor)} onChange={(v) => { setPref('twoFactor', v); notify(v ? 'Two-step verification is on' : 'Two-step verification is off', v ? 'success' : 'info'); }} />
            <h3 className="settings-sub">Where you're signed in</h3>
            <div className="activity-wrap">
              <table className="table activity-table">
                <thead>
                  <tr>
                    <th>Device</th>
                    <th>Location</th>
                    <th>IP address</th>
                    <th>Last active</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((r) => (
                    <tr key={r.ip}>
                      <td>{r.device}</td>
                      <td>{r.location}</td>
                      <td className="mono">{r.ip}</td>
                      <td>{r.time}</td>
                      <td><span className={`badge ${r.status === 'Active now' ? 'badge--success' : r.status === 'Signed in' ? 'badge--info' : 'badge--neutral'}`}>{r.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="button" className="btn btn--ghost btn--sm settings-inline-btn" onClick={signOutOthers}>
              <Icon name="logout" size={16} /> Sign out of all other devices
            </button>
          </section>

          <section className="card settings-section danger-zone">
            <h2 className="card__title">Reset and delete</h2>
            {backend === 'demo' ? (
              <div className="danger-row">
                <span>
                  <strong>Reset demo data</strong>
                  <small>Restores the sample cart, wishlist, orders and addresses.</small>
                </span>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => { resetDemo(); notify('Demo data restored'); }}>Reset data</button>
              </div>
            ) : (
              <div className="danger-row">
                <span>
                  <strong>Clear cart and wishlist</strong>
                  <small>Empties your cart and wishlist on every device.</small>
                </span>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => { resetDemo(); notify('Cart and wishlist cleared'); }}>Clear</button>
              </div>
            )}
            <div className="danger-row" hidden={!user}>
              <span>
                <strong>Delete account</strong>
                <small>Permanently removes your profile, orders and saved details.</small>
              </span>
              <button type="button" className="btn btn--danger btn--sm" onClick={() => setDeleteOpen(true)}>Delete account</button>
            </div>
          </section>
        </div>
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete your account?"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setDeleteOpen(false)}>Keep my account</button>
            <button type="button" className="btn btn--danger" onClick={confirmDelete} disabled={busy === 'delete'}>
              {busy === 'delete' ? 'Deleting…' : 'Delete account'}
            </button>
          </>
        }
      >
        <p>This removes your order history, saved addresses and reward points. It can't be undone.</p>
      </Modal>
    </div>
  );
}
