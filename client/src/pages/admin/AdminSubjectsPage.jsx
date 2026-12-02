import { useState } from 'react';
import { apiRequest } from '../../api/api.js';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import Loading from '../../components/Loading.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import SubjectForm from '../../features/subjects/SubjectForm.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { toList } from '../../utils/list.js';

const AdminSubjectsPage = () => {
  const { token } = useAuth();
  const { data, loading, error, refetch } = useFetch('/api/subjects');
  const subjects = toList(data);
  const [editing, setEditing] = useState(null); // môn đang sửa; null = đang ở chế độ thêm
  const [actionError, setActionError] = useState(null);

  // Lỗi ở đây không bắt, để SubjectForm bắt và hiện dưới form
  const handleSave = async (values) => {
    if (editing) {
      await apiRequest(`/api/subjects/${editing._id}`, { method: 'PUT', body: values, token });
      setEditing(null);
    } else {
      await apiRequest('/api/subjects', { method: 'POST', body: values, token });
    }
    refetch(); // tải lại danh sách
  };

  const handleDelete = async (subject) => {
    if (!window.confirm(`Xóa môn "${subject.name}"?`)) return;
    setActionError(null);
    try {
      await apiRequest(`/api/subjects/${subject._id}`, { method: 'DELETE', token });
      if (editing?._id === subject._id) setEditing(null);
      refetch();
    } catch (err) {
      setActionError(err);
    }
  };

  return (
    <section>
      <h1>Quản lý môn học</h1>

      <h2>{editing ? `Sửa môn ${editing.code}` : 'Thêm môn học'}</h2>
      {/* key đổi thì React tạo form mới, nên form tự điền dữ liệu của môn vừa bấm Sửa */}
      <SubjectForm
        key={editing?._id ?? 'new'}
        initial={editing ? { code: editing.code, name: editing.name } : undefined}
        submitLabel={editing ? 'Lưu thay đổi' : 'Thêm môn'}
        onSubmit={handleSave}
        onCancel={editing ? () => setEditing(null) : undefined}
      />

      <h2>Danh sách môn học ({subjects.length})</h2>
      <ErrorMessage error={error ?? actionError} />
      {loading && <Loading />}
      {!loading && subjects.length === 0 && <p>Chưa có môn học nào.</p>}
      {subjects.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Mã môn</th><th>Tên môn</th><th>Thao tác</th></tr>
            </thead>
            <tbody>
              {subjects.map((subject) => (
                <tr key={subject._id}>
                  <td>{subject.code}</td>
                  <td>{subject.name}</td>
                  <td className="actions">
                    <button type="button" onClick={() => setEditing(subject)}>Sửa</button>
                    <button type="button" onClick={() => handleDelete(subject)}>Xóa</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default AdminSubjectsPage;