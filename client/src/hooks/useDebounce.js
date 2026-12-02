import { useEffect, useState } from 'react';

// Trả về giá trị sau khi người dùng ngừng thay đổi `delay` ms (dùng cho ô tìm kiếm)
export const useDebounce = (value, delay = 400) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timerId = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timerId); // cleanup khi value đổi hoặc component bị gỡ
  }, [value, delay]);

  return debounced;
};
