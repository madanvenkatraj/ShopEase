import { Link } from 'react-router-dom';
import Icon from './Icon';
import { Logo } from './Header';

const payBadges = ['Visa', 'Mastercard', 'RuPay', 'UPI', 'Amex'];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo />
          <p>Thousands of brands, honest prices and delivery to 19,000+ pin codes. Built in Bengaluru for shoppers across India.</p>
          <div className="footer-social">
            <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="ShopEase on Instagram"><Icon name="instagram" size={18} /></a>
            <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="ShopEase on Facebook"><Icon name="facebook" size={18} /></a>
            <a href="https://youtube.com" target="_blank" rel="noreferrer" aria-label="ShopEase on YouTube"><Icon name="youtube" size={18} /></a>
          </div>
        </div>
        <div>
          <h3>Shop</h3>
          <ul>
            <li><Link to="/products?category=electronics">Electronics</Link></li>
            <li><Link to="/products?category=fashion">Fashion</Link></li>
            <li><Link to="/products?category=home">Home &amp; Living</Link></li>
            <li><Link to="/products?category=beauty">Beauty</Link></li>
            <li><Link to="/products?deals=1">Today&apos;s deals</Link></li>
          </ul>
        </div>
        <div>
          <h3>Help</h3>
          <ul>
            <li><Link to="/contact">Contact us</Link></li>
            <li><Link to="/orders">Track your order</Link></li>
            <li><Link to="/contact#faq">Returns and refunds</Link></li>
            <li><Link to="/contact#faq">Shipping information</Link></li>
          </ul>
        </div>
        <div>
          <h3>Your account</h3>
          <ul>
            <li><Link to="/profile">Profile</Link></li>
            <li><Link to="/orders">Order history</Link></li>
            <li><Link to="/wishlist">Wishlist</Link></li>
            <li><Link to="/settings">Settings</Link></li>
            <li><Link to="/admin">Admin dashboard</Link></li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container footer-bottom__inner">
          <p className="footer-copy">© 2026 ShopEase Retail Pvt. Ltd. All rights reserved. CIN U52100KA2021PTC145872</p>
          <ul className="footer-pay" aria-label="Accepted payment methods">
            {payBadges.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
