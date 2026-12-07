import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Breadcrumb from '../components/Breadcrumb';
import Icon from '../components/Icon';
import { useStore } from '../context/StoreContext';
import { isValidEmail, isValidPhone, toMobile } from '../utils/format';
import '../styles/contact.css';

const topics = ['Where is my order?', 'Return or exchange', 'Refund status', 'Payment issue', 'Product question', 'Feedback about the website', 'Something else'];

const faqs = [
  ['How do I return an item?', 'Go to Orders, choose the item and select Return. Most items can be returned within 7 days of delivery. A pickup is scheduled within 48 hours.'],
  ['When will I get my refund?', 'Refunds to UPI and cards are processed within 2 business days of pickup. Banks can take up to 5 more days to show it on your statement.'],
  ['Do you deliver to my pin code?', 'We deliver to more than 19,000 pin codes. Enter yours on any product page to see the exact delivery date.'],
  ['Can I change my delivery address after ordering?', 'Yes, until the order ships. Contact us with your order ID and the new address and we will update it.'],
];

const blank = { name: '', email: '', phone: '', order: '', topic: '', message: '' };

export default function Contact() {
  const { notify, submitContact } = useStore();
  const { hash } = useLocation();
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const [ticket, setTicket] = useState(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });
  }, [hash]);

  const set = (k) => (e) => {
    const v = k === 'phone' ? toMobile(e.target.value) : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sending) return;
    const er = {};
    if (!form.name.trim()) er.name = 'Enter your name';
    if (!isValidEmail(form.email)) er.email = 'Enter an email address like name@example.com';
    if (form.phone && !isValidPhone(form.phone)) er.phone = 'Enter a 10-digit mobile number or leave it blank';
    if (!form.topic) er.topic = 'Choose what your message is about';
    if (form.message.trim().length < 20) er.message = 'Tell us a little more, at least 20 characters';
    setErrors(er);
    if (Object.keys(er).length) {
      document.getElementById(`ct-${Object.keys(er)[0]}`)?.focus();
      return;
    }
    setSending(true);
    let res;
    try {
      res = await submitContact(form);
    } catch (err) {
      // An unexpected failure must not leave the form stuck on "Sending".
      console.error('[ShopEase] Contact message failed:', err);
      res = { ok: false, error: "We couldn't send your message. Please try again." };
    } finally {
      setSending(false);
    }
    if (!res.ok) {
      notify(res.error, 'error');
      return;
    }
    setTicket({ id: res.ticket });
    setForm(blank);
    notify(`Message sent. Ticket ${res.ticket} created.`);
  };

  // QA-085: Reset clears every field and any messages
  const reset = () => {
    setForm(blank);
    setErrors({});
    setTicket(null);
  };

  const err = (k) => errors[k] && <p className="field__error"><Icon name="alert" size={14} /> {errors[k]}</p>;

  return (
    <div className="container page contact-page">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Contact us' }]} />
      <div className="page-head">
        <div>
          <h1 className="page-title">How can we help?</h1>
          <p className="page-sub">Our support team replies within 4 working hours, Monday to Saturday.</p>
        </div>
      </div>

      <div className="contact-info">
        <div className="contact-tile">
          <Icon name="phone" size={22} />
          <div>
            <h2>Call us</h2>
            <a href="tel:18001234567">1800 123 4567</a>
            <p>Toll-free, 8 AM to 10 PM</p>
          </div>
        </div>
        <div className="contact-tile">
          <Icon name="mail" size={22} />
          <div>
            <h2>Email us</h2>
            <a href="mailto:care@shopease.in">care@shopease.in</a>
            <p>We reply within 4 working hours</p>
          </div>
        </div>
        <div className="contact-tile">
          <Icon name="pin" size={22} />
          <div>
            <h2>Head office</h2>
            <p>ShopEase Retail Pvt. Ltd., 3rd Floor, Indiqube Orion, 24th Main Road, HSR Layout, Bengaluru 560102</p>
          </div>
        </div>
      </div>

      <div className="contact-main">
        <section className="card">
          <h2 className="card__title">Send us a message</h2>
          {ticket && (
            <div className="form-alert form-alert--success contact-ok">
              <Icon name="check" size={18} />
              <span>Thanks! Your ticket <strong>{ticket.id}</strong> is open. Keep this number for your records.</span>
            </div>
          )}
          <form className="form-grid contact-form" onSubmit={submit} noValidate>
            <div className={`field ${errors.name ? 'field--invalid' : ''}`}>
              <label htmlFor="ct-name">Your name<span className="req">*</span></label>
              <input id="ct-name" className="input" autoComplete="name" value={form.name} onChange={set('name')} placeholder="Full name" />
              {err('name')}
            </div>
            <div className={`field ${errors.email ? 'field--invalid' : ''}`}>
              <label htmlFor="ct-email">Email<span className="req">*</span></label>
              <input id="ct-email" className="input" type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="you@example.com" />
              {err('email')}
            </div>
            <div className={`field ${errors.phone ? 'field--invalid' : ''}`}>
              <label htmlFor="ct-phone">Mobile number</label>
              <input id="ct-phone" className="input" inputMode="numeric" maxLength={16} autoComplete="tel-national" value={form.phone} onChange={set('phone')} placeholder="Optional" />
              {err('phone')}
            </div>
            <div className="field">
              <label htmlFor="ct-order">Order ID</label>
              <input id="ct-order" className="input" value={form.order} onChange={set('order')} placeholder="e.g. SE-260418 (optional)" />
            </div>
            <div className={`field span-2 ${errors.topic ? 'field--invalid' : ''}`}>
              <label htmlFor="ct-topic">What is this about?<span className="req">*</span></label>
              <select id="ct-topic" className="input" value={form.topic} onChange={set('topic')}>
                <option value="">Choose a topic</option>
                {topics.map((t) => <option key={t}>{t}</option>)}
              </select>
              {err('topic')}
            </div>
            <div className={`field span-2 ${errors.message ? 'field--invalid' : ''}`}>
              <label htmlFor="ct-message">Message<span className="req">*</span></label>
              <textarea id="ct-message" className="input" rows={6} maxLength={1000} value={form.message} onChange={set('message')} placeholder="Tell us what happened and how we can help" />
              <div className="contact-form__meta">
                {err('message') || <span />}
                <span className="muted">{form.message.length}/1000</span>
              </div>
            </div>
            <div className="form-actions span-2">
              <button type="button" className="btn btn--ghost" onClick={reset}>Reset</button>
              <button type="submit" className="btn btn--primary" disabled={sending}>
                {sending ? <><span className="spinner spinner--light" /> Sending</> : 'Send message'}
              </button>
            </div>
          </form>
        </section>

        <section className="card faq" id="faq">
          <h2 className="card__title">Common questions</h2>
          {faqs.map(([q, a], i) => (
            <details key={q} open={i === 0}>
              <summary>
                {q}
                <Icon name="chevronDown" size={18} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </div>
    </div>
  );
}
