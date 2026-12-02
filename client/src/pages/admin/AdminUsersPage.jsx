import { useMemo, useState } from 'react';
import { apiRequest } from '../../api/api.js';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import FormField from '../../components/FormField.jsx';
import Loading from '../../components/Loading.jsx';
import Pagination from '../../components/Pagination.jsx';
import SearchBox from '../../components/SearchBox.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import UserForm from '../../features/users/UserForm.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useFetch } from '../../hooks/useFetch.js';
import { ROLE_LABELS } from '../../utils/labels.js';

const PAGE_SIZE = 10;
const ROLE_OPTIONS = Object.entries(ROLE_LABELS);

const AdminUsersPage = () => {
  const { token, user: me } = useAuth();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState(null);
  const debouncedSearch = useDebounce(search, 400);

  const url = useMemo(() => {
    const params = new URLSearchParams({ page, limit: PAGE_SIZE });
    if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim());
    if (role) params.set('role', role);
    return `/api/users?${params}`;
  }, [page, debouncedSearch, role]);

  const { data, loading, error, refetch } = useFetch(url);

  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleRoleFilter = (event) => {
    setRole(event.target.value);
    setPage(1);
  };

  // Tạo tài khoản: lỗi để UserForm tự hiện dưới từng ô
  const handleCreate = async (form) => {
    await apiRequest('/api/users', { method: 'POST', body: form, token });
    refetch();
  };

  // Gửi PATCH chỉ với phần muốn đổi, ví dụ { isActive: false } hoặc { role: 'lecturer' }
  const updateUser = async (target, changes) => {
    setActionError(null);
    try {
      await apiRequest(`/api/users/${target._id}`, { method: 'PATCH', body: changes, token });
      refetch();
    } catch (err) {
      setActionError(err);
    }
  };

  const handleToggleActive = (target) => {
    const action = target.isActive ? 'Khóa' : 'Mở khóa';
    if (!window.confirm(`${action} tài khoản ${target.email}?`)) return;
    updateUser(target, { isActive: !target.isActive });
  };

  const handleChangeRole = (target, newRole) => {
    if (!window.confirm(`Đổi vai trò của ${target.email} thành "${ROLE_LABELS[newRole]}"?`)) return;
    updateUser(target, { role: newRole });
  };

  const handleDelete = async (target) => {
    if (!window.confirm(`Xóa tài khoản ${target.email}? Không thể hoàn tác.`)) return;
    setActionError(null);
    try {
      await apiRequest(`/api/users/${target._id}`, { method: 'DELETE', token });
      if (data.items.length === 1 && page > 1) setPage(page - 1);
      else refetch();
    } catch (err) {
      setActionError(err); // ví dụ 409: tài khoản đã có dữ liệu thì chỉ được khóa
    }
  };

  return (
    <section>
      <h1>Quản lý tài khoản</h1>

      <h2>Tạo tài khoản</h2>
      <UserForm onSubmit={handleCreate} />

      <h2>Danh sách tài khoản {data && `(${data.total})`}</h2>
      <div className="filters">
        <SearchBox value={search} onChange={handleSearch} placeholder="Tìm theo tên hoặc email" />
        <FormField as="select" label="Vai trò" name="roleFilter" value={role} onChange={handleRoleFilter}>
          <option value="">Tất cả</option>
          {ROLE_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FormField>
      </div>

      <ErrorMessage error={error ?? actionError} />
      {loading && <Loading />}
      {data && data.items.length === 0 && <p>Không có tài khoản nào phù hợp.</p>}

      {data && data.items.length > 0 && (
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Danh sách tài khoản</caption>
            <thead>
              <tr>
                <th scope="col">Họ tên</th>
                <th scope="col">Email</th>
                <th scope="col">Vai trò</th>
                <th scope="col">Trạng thái</th>
                <th scope="col">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => {
                const isMe = item._id === me?.id; // không cho tự khóa, tự đổi vai trò, tự xóa
                return (
                  <tr key={item._id}>
                    <td>
                      {item.name}
                      {isMe && ' (bạn)'}
                    </td>
                    <td>{item.email}</td>
                    <td>
                      <select
                        aria-label={`Vai trò của ${item.email}`}
                        value={item.role}
                        disabled={isMe}
                        onChange={(event) => handleChangeRole(item, event.target.value)}
                      >
                        {ROLE_OPTIONS.map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>{item.isActive ? 'Đang hoạt động' : 'Đã khóa'}</td>
                    <td>
                      <div className="actions">
                        <button type="button" disabled={isMe} onClick={() => handleToggleActive(item)}>
                          {item.isActive ? 'Khóa' : 'Mở khóa'}
                        </button>
                        <button type="button" disabled={isMe} onClick={() => handleDelete(item)}>
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </section>
  );
};

export default AdminUsersPage;
