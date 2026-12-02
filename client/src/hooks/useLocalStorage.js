import { useEffect, useState } from 'react';

// State được đồng bộ với localStorage (giữ nguyên sau khi F5)
export const useLocalStorage = (key, initialValue) => {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      if (value === null || value === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // localStorage bị chặn (chế độ riêng tư...) thì bỏ qua
    }
  }, [key, value]);

  return [value, setValue];
};