import Icon from './Icon';

export default function Rating({ value, count, size = 'sm' }) {
  return (
    <span className={`rating rating--${size}`}>
      <span className="rating__pill">
        {value.toFixed(1)} <Icon name="star" size={12} fill="currentColor" stroke={0} />
      </span>
      {count != null && <span className="rating__count">({count.toLocaleString('en-IN')})</span>}
    </span>
  );
}
