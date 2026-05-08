// GDPR対応のためのCookie同意バナーコンポーネント
import { useState, useEffect } from 'react';
import { getCookie, setCookie } from '../utils/cookie';

export const CookieBanner = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const isClosed = getCookie('cookieBannerClosed', false);
    if (!isClosed) {
      setIsVisible(true);
    }
  }, []);

  const handleClose = () => {
    setCookie('cookieBannerClosed', true);
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="cookie-banner glass-panel" style={{ borderRadius: 0, borderTop: 'none', borderLeft: 'none', borderRight: 'none' }}>
      <span className="cookie-text">
        このサイトでは設定の保存等のため、Cookieを利用しています。
      </span>
      <button className="glass-button" onClick={handleClose} style={{ padding: '6px 16px', fontSize: '0.8rem' }}>
        閉じる
      </button>
    </div>
  );
};
