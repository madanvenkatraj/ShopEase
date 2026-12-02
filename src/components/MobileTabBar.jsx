import { NavLink } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import Icon from './Icon';

export default function MobileTabBar() {
  const { totals } = useStore();
  const items = [
    { to: '/', label: 'Home', icon: 'home', end: true },
    { to: '/products', label: 'Shop', icon: 'grid' },
    { to: '/wishlist', label: 'Wishlist', icon: 'heart' },
    { to: '/cart', label: 'Cart', icon: 'cart', badge: totals.count },
    { to: '/profile', label: 'Account', icon: 'user' },
  ];
  return (
    <nav className="tabbar" aria-label="Quick navigation">
      {items.map((it) => (
        <NavLink key={it.to} to={it.to} end={it.end} className="tabbar__item">
          <span className="tabbar__icon">
            <Icon name={it.icon} size={22} />
            {it.badge > 0 && <span className="count">{it.badge}</span>}
          </span>
          {it.label}
        </NavLink>
      ))}
    </nav>
  );
}
