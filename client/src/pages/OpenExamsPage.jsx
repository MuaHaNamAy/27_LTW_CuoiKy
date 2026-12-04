import { Link } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { toList } from '../utils/list.js';

const formatDate = (value) => new Date(value).toLocaleString('vi-VN');

// Thí sinh: các kỳ thi đang mở, bấm "Vào thi" để làm bài
const OpenExamsPage = () => {
  const { data, loading, error } = useFetch('/api/exams/open');
  const exams = toList(data);

  return (
    <section>
      <h1>Kỳ thi đang mở</h1>
      <ErrorMessage error={error} />
      {loading && <Loading />}
      {data && exams.length === 0 && <p>Hiện chưa có kỳ thi nào đang mở.</p>}

      {exams.length > 0 && (
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Danh sách kỳ thi đang mở</caption>
            <thead>
              <tr>
                <th scope="col">Mã đề</th>
                <th scope="col">Tên đề</th>
                <th scope="col">Môn</th>
                <th scope="col">Số câu</th>
                <th scope="col">Thời gian</th>
                <th scope="col">Đóng lúc</th>
                <th scope="col">Đã thi</th>
                <th scope="col">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {exams.map((exam) => (
                <tr key={exam._id}>
                  <td>{exam.code}</td>
                  <td>{exam.title}</td>
                  <td>{exam.subject?.name}</td>
                  <td>{exam.questionCount}</td>
                  <td>{exam.durationMinutes} phút</td>
                  <td>{formatDate(exam.closeAt)}</td>
                  <td>
                    {exam.attemptsUsed} / {exam.maxAttempts} lần
                  </td>
                  <td>
                    {exam.inProgressAttemptId ? (
                      <Link className="btn" to={`/attempts/${exam.inProgressAttemptId}/take`}>
                        Làm tiếp
                      </Link>
                    ) : exam.canStart ? (
                      <Link className="btn" to={`/exams/${exam._id}/take`}>
                        Vào thi
                      </Link>
                    ) : (
                      <span>Hết lượt thi</span>
                    )}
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

export default OpenExamsPage;
