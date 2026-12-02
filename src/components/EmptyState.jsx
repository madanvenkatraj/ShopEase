import { Link } from 'react-router-dom';
import Icon from './Icon';

export default function EmptyState({ icon = 'bag', title, text, actionLabel, actionTo }) {
  return (
    <div className="empty">
      <span className="empty__icon"><Icon name={icon} size={32} /></span>
      <h2 className="empty__title">{title}</h2>
      {text && <p className="empty__text">{text}</p>}
      {actionLabel && <Link to={actionTo} className="btn btn--primary">{actionLabel}</Link>}
    </div>
  );
}
