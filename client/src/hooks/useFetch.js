import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/api.js';
import { useAuth } from '../context/AuthContext.jsx';

// GET dữ liệu có kèm token. Truyền url = null để tạm không gọi API.
export const useFetch = (url) => {
  const { token, logout } = useAuth();
  const [state, setState] = useState({ data: null, loading: Boolean(url), error: null });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!url) {
      setState({ data: null, loading: false, error: null });
      return undefined;
    }

    const controller = new AbortController();

    const load = async () => {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const data = await apiRequest(url, { token, signal: controller.signal });
        setState({ data, loading: false, error: null });
      } catch (error) {
        if (error.name === 'AbortError') return;
        if (error.status === 401) logout(); // token hết hạn -> đăng xuất
        setState({ data: null, loading: false, error });
      }
    };
    load();

    return () => controller.abort(); // hủy request cũ khi url đổi hoặc component bị gỡ
  }, [url, token, logout, reloadKey]);

  const refetch = useCallback(() => setReloadKey((key) => key + 1), []);

  return { ...state, refetch };
};