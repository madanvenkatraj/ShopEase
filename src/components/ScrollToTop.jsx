import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Every new page, product pages included, opens at the top.
export default function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}
