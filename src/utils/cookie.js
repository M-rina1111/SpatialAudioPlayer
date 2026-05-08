// Cookieの読み書きを行うユーティリティ

/**
 * Cookieに値を保存します
 * @param {string} name - キー名
 * @param {any} value - 保存する値（JSONとしてシリアライズされます）
 * @param {number} days - 有効期限（日数）
 */
export const setCookie = (name, value, days = 365) => {
  const date = new Date();
  date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
  const expires = `expires=${date.toUTCString()}`;
  document.cookie = `${name}=${JSON.stringify(value)};${expires};path=/`;
};

/**
 * Cookieから値を読み込みます
 * @param {string} name - キー名
 * @param {any} defaultValue - 値が存在しない場合のデフォルト値
 * @returns {any} 保存されていた値、またはデフォルト値
 */
export const getCookie = (name, defaultValue = null) => {
  const nameEQ = `${name}=`;
  const ca = document.cookie.split(';');
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) {
      try {
        return JSON.parse(c.substring(nameEQ.length, c.length));
      } catch (e) {
        return c.substring(nameEQ.length, c.length);
      }
    }
  }
  return defaultValue;
};
