import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import QuestionForm from '../features/questions/QuestionForm.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { toList } from '../utils/list.js';

// Dùng cho cả /questions/new và /questions/:id/edit
const QuestionFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { token } = useAuth();

  const subjects = useFetch('/api/subjects');
  const question = useFetch(isEdit ? `/api/questions/${id}` : null);
  const [submitting, setSubmitting] = useState(false);
  const [saveError, setSaveError] = useState(null);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setSaveError(null);
    try {
      await apiRequest(isEdit ? `/api/questions/${id}` : '/api/questions', {
        method: isEdit ? 'PUT' : 'POST',
        body: payload,
        token,
      });
      navigate('/questions'); // lưu xong quay về danh sách
    } catch (err) {
      setSaveError(err);
      setSubmitting(false);
    }
  };

  const loading = subjects.loading || question.loading;
  const loadError = subjects.error ?? question.error;
  const ready = subjects.data && (!isEdit || question.data);

  return (
    <section className="narrow">
      <h1>{isEdit ? 'Sửa câu hỏi' : 'Thêm câu hỏi'}</h1>
      {loading && <Loading />}
      <ErrorMessage error={loadError} />
      {ready && (
        <>
          <ErrorMessage error={saveError} />
          <QuestionForm
            key={id ?? 'new'}
            initial={isEdit ? question.data : null}
            subjects={toList(subjects.data)}
            onSubmit={handleSubmit}
            submitting={submitting}
            serverErrors={saveError?.details}
          />
        </>
      )}
    </section>
  );
};

export default QuestionFormPage;
