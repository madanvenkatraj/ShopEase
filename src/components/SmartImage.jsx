import { useEffect, useState } from 'react';
import { placeholderImage } from '../utils/format';

// Shows a branded placeholder tile whenever a photo is missing or fails to
// load (remote or local), so a broken-image icon never appears.
export default function SmartImage({ src, alt = '', tint, label, className = '', ...rest }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [src]);

  const useFallback = failed || !src;

  return (
    <img
      src={useFallback ? placeholderImage(label || alt || 'ShopEase', tint) : src}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={className}
      onError={() => {
        if (!useFallback) setFailed(true);
      }}
      {...rest}
    />
  );
}
