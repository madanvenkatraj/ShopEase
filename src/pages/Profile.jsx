import { useState } from 'react';
import { Link } from 'react-router-dom';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import Modal from '../components/Modal';
import { useStore } from '../context/StoreContext';
import { rewardHistory } from '../data/seed';
import { formatDate, isValidEmail, isValidPhone, isValidPincode, toDigits, toMobile } from '../utils/format';
import PageLoader from '../components/PageLoader';
import { STATES } from './Checkout';
import '../styles/profile.css';

const emptyAddr = { label: 'Home', name: '', phone: '', pincode: '', city: '', state: '', line1: '', line2: '', notes: '', isDefault: false };

export default function Profile() {
  const { user, orders, wishlist, addresses, update, notify, saveProfile, authReady, backend } = useStore();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(user || {});
  const [draftErrors, setDraftErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [addrOpen, setAddrOpen] = useState(false);
  const [addr, setAddr] = useState(emptyAddr);
  const [addrErrors, setAddrErrors] = useState({});

  if (!authReady) return <PageLoader />;

  if (!user) {
    return (
      <div className="container page">
        <EmptyState icon="user" title="Sign in to see your profile" text="Your orders, addresses and reward points live here once you sign in." actionLabel="Sign in" actionTo="/login" />
      </div>
    );
  }

  const initials = user.name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'SE';

  // QA-035: Save changes validates, saves and returns to view mode
  const saveChanges = async (e) => {
    e?.preventDefault();
    if (saving) return;
    const er = {};
    if (!draft.name?.trim() || draft.name.trim().length < 2) er.name = 'Enter your full name';
    if (!isValidEmail(draft.email || '')) er.email = 'Enter an email address like name@example.com';
    if (draft.phone && !isValidPhone(draft.phone)) er.phone = 'Enter a 10-digit mobile number';
    setDraftErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    const res = await saveProfile({
      name: draft.name.trim(),
      email: backend === 'demo' ? draft.email.trim() : user.email,
      phone: draft.phone || '',
      dob: draft.dob || '',
      gender: draft.gender,
      bio: (draft.bio || '').trim(),
    });
    setSaving(false);
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    setEditing(false);
    notify('Your profile has been updated');
  };

  const saveAddress = () => {
    const e = {};
    if (!addr.name.trim()) e.name = 'Enter a name';
    if (!isValidPhone(addr.phone)) e.phone = 'Enter a 10-digit mobile number';
    if (!isValidPincode(addr.pincode)) e.pincode = 'Enter a 6-digit pin code';
    if (!addr.city.trim()) e.city = 'Enter a city';
    if (!addr.state) e.state = 'Select a state';
    if (!addr.line1.trim()) e.line1 = 'Enter house number and street';
    setAddrErrors(e);
    if (Object.keys(e).length) return;
    update((s) => {
      const next = { ...addr, id: `a${Date.now()}`, isDefault: addr.isDefault || s.addresses.length === 0 };
      return {
        addresses: next.isDefault ? [...s.addresses.map((a) => ({ ...a, isDefault: false })), next] : [...s.addresses, next],
      };
    });
    setAddrOpen(false);
    setAddr(emptyAddr);
    notify('Address saved');
  };

  const removeAddress = (id) => {
    update((s) => {
      const left = s.addresses.filter((a) => a.id !== id);
      // keep one default address when the default one is removed
      if (left.length && !left.some((a) => a.isDefault)) left[0] = { ...left[0], isDefault: true };
      return { addresses: left };
    });
    notify('Address removed', 'info');
  };

  const makeDefault = (id) => {
    update((s) => ({ addresses: s.addresses.map((a) => ({ ...a, isDefault: a.id === id })) }));
    notify('Default address updated');
  };

  const af = (k, label, props = {}) => (
    <div className={`field ${addrErrors[k] ? 'field--invalid' : ''} ${props.wide ? 'span-2' : ''}`}>
      <label htmlFor={`ad-${k}`}>{label}</label>
      <input id={`ad-${k}`} className="input" value={addr[k]} onChange={(e) => setAddr((a) => ({ ...a, [k]: props.clean ? props.clean(e.target.value) : e.target.value }))} {...props.input} />
      {addrErrors[k] && <p className="field__error">{addrErrors[k]}</p>}
    </div>
  );

  return (
    <div className="container page">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Your account' }]} />

      <section className="pf-hero">
        <div className="pf-hero__cover" />
        <div className="pf-hero__avatar" aria-hidden="true">{initials}</div>
        <div className="pf-hero__main">
          <div>
            <h1 className="pf-hero__name">{user.name}</h1>
            <p className="muted">{user.email}. Member since {user.memberSince}</p>
          </div>
          <Link to="/settings" className="btn btn--ghost btn--sm"><Icon name="settings" size={16} /> Account settings</Link>
        </div>
        <dl className="pf-stats">
          <div><dt>Orders</dt><dd>{orders.length}</dd></div>
          <div><dt>Wishlist</dt><dd>{wishlist.length}</dd></div>
          <div><dt>Reward points</dt><dd>{user.rewardPoints.toLocaleString('en-IN')}</dd></div>
          <div><dt>Saved addresses</dt><dd>{addresses.length}</dd></div>
        </dl>
      </section>

      <div className="pf-grid">
        <div className="pf-col">
          <section className="card">
            <div className="card-head">
              <h2 className="card__title">Personal information</h2>
              {!editing && (
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setDraft(user); setDraftErrors({}); setEditing(true); }}>
                  <Icon name="edit" size={16} /> Edit
                </button>
              )}
            </div>
            {editing ? (
              <form className="form-grid" onSubmit={saveChanges} noValidate>
                <div className={`field ${draftErrors.name ? 'field--invalid' : ''}`}>
                  <label htmlFor="pf-name">Full name</label>
                  <input id="pf-name" className="input" autoComplete="name" value={draft.name || ''} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
                  {draftErrors.name && <p className="field__error"><Icon name="alert" size={14} /> {draftErrors.name}</p>}
                </div>
                <div className={`field ${draftErrors.email ? 'field--invalid' : ''}`}>
                  <label htmlFor="pf-email">Email</label>
                  <input id="pf-email" className="input" type="email" autoComplete="email" value={draft.email || ''} readOnly={backend !== 'demo'} onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))} />
                  {backend !== 'demo' && <p className="field__hint">Your sign-in email can't be changed here.</p>}
                  {draftErrors.email && <p className="field__error"><Icon name="alert" size={14} /> {draftErrors.email}</p>}
                </div>
                <div className={`field ${draftErrors.phone ? 'field--invalid' : ''}`}>
                  <label htmlFor="pf-phone">Mobile number</label>
                  <input id="pf-phone" className="input" inputMode="numeric" autoComplete="tel-national" maxLength={16} value={draft.phone || ''} onChange={(e) => setDraft((d) => ({ ...d, phone: toMobile(e.target.value) }))} />
                  {draftErrors.phone && <p className="field__error"><Icon name="alert" size={14} /> {draftErrors.phone}</p>}
                </div>
                <div className="field">
                  <label htmlFor="pf-dob">Date of birth</label>
                  <input id="pf-dob" className="input" type="date" value={draft.dob || ''} max="2010-12-31" onChange={(e) => setDraft((d) => ({ ...d, dob: e.target.value }))} />
                </div>
                <div className="field">
                  <label htmlFor="pf-gender">Gender</label>
                  <select id="pf-gender" className="input" value={draft.gender || 'Prefer not to say'} onChange={(e) => setDraft((d) => ({ ...d, gender: e.target.value }))}>
                    <option>Female</option>
                    <option>Male</option>
                    <option>Non-binary</option>
                    <option>Prefer not to say</option>
                  </select>
                </div>
                <div className="field span-2">
                  <label htmlFor="pf-bio">About me</label>
                  <textarea id="pf-bio" className="input" rows={3} maxLength={300} value={draft.bio || ''} onChange={(e) => setDraft((d) => ({ ...d, bio: e.target.value }))} placeholder="A line or two about what you like to shop for" />
                </div>
                <div className="form-actions span-2">
                  <button type="button" className="btn btn--ghost" onClick={() => { setEditing(false); setDraftErrors({}); }}>Cancel</button>
                  <button type="submit" className="btn btn--primary" disabled={saving}>
                    {saving ? <><span className="spinner spinner--light" /> Saving</> : 'Save changes'}
                  </button>
                </div>
              </form>
            ) : (
              <dl className="pf-info">
                <div><dt>Full name</dt><dd>{user.name}</dd></div>
                <div><dt>Email</dt><dd>{user.email}</dd></div>
                <div><dt>Mobile</dt><dd>{user.phone ? `+91 ${user.phone}` : 'Not added'}</dd></div>
                <div><dt>Date of birth</dt><dd>{user.dob ? formatDate(user.dob, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Not added'}</dd></div>
                <div><dt>Gender</dt><dd>{user.gender || 'Not added'}</dd></div>
              </dl>
            )}
          </section>

          <section className="card">
            <h2 className="card__title">About me</h2>
            <p className="pf-bio">{user.bio || <span className="muted">Nothing here yet. Use Edit above to add a few words about yourself.</span>}</p>
          </section>
        </div>

        <div className="pf-col">
          <section className="card pf-addresses">
            <div className="card-head">
              <h2 className="card__title">Saved addresses</h2>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setAddr({ ...emptyAddr, name: user.name, phone: user.phone }); setAddrErrors({}); setAddrOpen(true); }}>
                <Icon name="plus" size={16} /> Add address
              </button>
            </div>
            {addresses.length === 0 ? (
              <p className="muted">No saved addresses yet. Add one to check out faster.</p>
            ) : (
              <ul className="pf-addr-list">
                {addresses.map((a) => (
                  <li key={a.id}>
                    <p className="pf-addr__top">
                      <strong>{a.label}</strong>
                      {a.isDefault && <span className="badge badge--success">Default</span>}
                    </p>
                    <p>{a.name}</p>
                    <p className="muted">{a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} {a.pincode}</p>
                    <p className="muted">Phone {a.phone}</p>
                    <div className="pf-addr__actions">
                      {!a.isDefault && <button type="button" className="btn btn--link" onClick={() => makeDefault(a.id)}>Set as default</button>}
                      <button type="button" className="btn btn--link pf-addr__remove" onClick={() => removeAddress(a.id)}>Remove</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="card-head">
              <h2 className="card__title">Reward points</h2>
              <span className="pf-points"><Icon name="sparkle" size={16} /> {user.rewardPoints.toLocaleString('en-IN')} points</span>
            </div>
            <p className="muted pf-points__note">100 points = ₹10 off. Points expire 12 months after they're earned.</p>
            <div className="table-wrap">
              <table className="table rewards-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Activity</th>
                    <th className="num">Points</th>
                    <th className="num">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {rewardHistory.map((r) => (
                    <tr key={r.date + r.activity}>
                      <td>{r.date}</td>
                      <td>{r.activity}</td>
                      <td className={`num ${r.points.startsWith('-') ? 'pts-neg' : 'pts-pos'}`}>{r.points}</td>
                      <td className="num">{r.balance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      <Modal
        open={addrOpen}
        onClose={() => setAddrOpen(false)}
        title="Add a new address"
        className="address-modal"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setAddrOpen(false)}>Cancel</button>
            <button type="button" className="btn btn--primary" onClick={saveAddress}>Save address</button>
          </>
        }
      >
        <div className="form-grid addr-form">
          <div className="field span-2">
            <span className="field-label">Save as</span>
            <div className="seg">
              {['Home', 'Work', 'Other'].map((t) => (
                <button key={t} type="button" className={`chip ${addr.label === t ? 'is-active' : ''}`} onClick={() => setAddr((a) => ({ ...a, label: t }))} aria-pressed={addr.label === t}>{t}</button>
              ))}
            </div>
          </div>
          {af('name', 'Full name', { wide: true })}
          {af('phone', 'Mobile number', { input: { inputMode: 'numeric', maxLength: 16, autoComplete: 'tel-national' }, clean: toMobile })}
          {af('pincode', 'Pin code', { input: { inputMode: 'numeric', maxLength: 8, autoComplete: 'postal-code' }, clean: (v) => toDigits(v, 6) })}
          {af('line1', 'House number and street', { wide: true })}
          {af('line2', 'Area, colony or landmark', { wide: true })}
          {af('city', 'City')}
          <div className={`field ${addrErrors.state ? 'field--invalid' : ''}`}>
            <label htmlFor="ad-state">State</label>
            <select id="ad-state" className="input" value={addr.state} onChange={(e) => setAddr((a) => ({ ...a, state: e.target.value }))}>
              <option value="">Select state</option>
              {STATES.map((s) => <option key={s}>{s}</option>)}
            </select>
            {addrErrors.state && <p className="field__error">{addrErrors.state}</p>}
          </div>
          <div className="field span-2">
            <label htmlFor="ad-notes">Delivery instructions</label>
            <textarea id="ad-notes" className="input" placeholder="Optional, e.g. leave with the security guard" value={addr.notes || ''} onChange={(e) => setAddr((a) => ({ ...a, notes: e.target.value }))} />
          </div>
          <label className="check span-2">
            <input type="checkbox" checked={addr.isDefault} onChange={(e) => setAddr((a) => ({ ...a, isDefault: e.target.checked }))} />
            Make this my default address
          </label>
        </div>
      </Modal>
    </div>
  );
}
