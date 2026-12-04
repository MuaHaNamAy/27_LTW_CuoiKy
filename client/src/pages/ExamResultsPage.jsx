import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage.jsx';
import FormField from '../components/FormField.jsx';
import Loading from '../components/Loading.jsx';
import Pagination from '../components/Pagination.jsx';
import ScoreChart from '../features/exams/ScoreChart.jsx';
import { useFetch } from '../hooks/useFetch.js';

const PAGE_SIZE = 10;
const SORT_OPTIONS = [
  { value: '-score', label: 'Điểm cao → thấp' },
  { value: 'score', label: 'Điểm thấp → cao' },
  { value: '-submittedAt', label: 'Nộp gần nhất' },
  { value: 'name', label: 'Tên thí sinh A → Z' },
];
const formatDate = (value) => new Date(value).toLocaleString('vi-VN');
const formatScore = (value) => (value === null || value === undefined ? '–' : value.toLocaleString('vi-VN'));

// Ô số liệu tổng quan: một con số lớn và nhãn bên dưới
const StatTile = ({ label, value, note }) => (
  <div className="stat-tile">
    <span className="stat-value">{value}</span>
    <span className="stat-label">{label}</span>
    {note && <span className="stat-note">{note}</span>}
  </div>
);

// Giảng viên: bảng điểm và thống kê phổ điểm của một đề
const ExamResultsPage = () => {
  const { id } = useParams();
  const [sort, setSort] = useState('-score');
  const [page, setPage] = useState(1);

  const stats = useFetch(`/api/exams/${id}/stats`);
  const url = useMemo(() => `/api/exams/${id}/attempts?${new URLSearchParams({ page, limit: PAGE_SIZE, sort })}`, [id, page, sort]);
  const list = useFetch(url);

  const s = stats.data;
  const rank = (index) => (page - 1) * PAGE_SIZE + index + 1;

  return (
    <section>
      <p>
        <Link to="/exams">← Đề thi của tôi</Link>
      </p>
      <h1>Kết quả {s ? `đề ${s.exam.code}: ${s.exam.title}` : 'đề thi'}</h1>
      <ErrorMessage error={stats.error} />
      {stats.loading && <Loading />}

      {s && s.students === 0 && (
        <p>
          Chưa có thí sinh nào nộp bài.
          {s.inProgress > 0 && ` Đang có ${s.inProgress} lượt làm dở.`}
        </p>
      )}

      {s && s.students > 0 && (
        <>
          <div className="stat-grid">
            <StatTile label="Thí sinh đã nộp" value={s.students} note={`${s.submitted} bài nộp`} />
            <StatTile label="Điểm trung bình" value={formatScore(s.average)} />
            <StatTile label="Cao nhất / thấp nhất" value={`${formatScore(s.highest)} / ${formatScore(s.lowest)}`} />
            <StatTile
              label="Đạt (từ 5 điểm)"
              value={`${s.passed} / ${s.students}`}
              note={`${Math.round((s.passed / s.students) * 100)}%`}
            />
          </div>
          <p className="muted">
            Thí sinh thi nhiều lần chỉ tính lần có điểm cao nhất.
            {s.inProgress > 0 && ` ${s.inProgress} lượt đang làm dở chưa được tính.`}
          </p>

          <h2>Phổ điểm</h2>
          <ScoreChart distribution={s.distribution} />

          <div className="page-head results-head">
            <h2>Bảng điểm</h2>
            <FormField
              as="select"
              label="Sắp xếp"
              name="sort"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setPage(1);
              }}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </FormField>
          </div>
          <ErrorMessage error={list.error} />
          {list.loading && <Loading />}
          {list.data && (
            <div className="table-wrap">
              <table>
                <caption className="sr-only">Bảng điểm các bài đã nộp</caption>
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">Thí sinh</th>
                    <th scope="col">Email</th>
                    <th scope="col">Điểm</th>
                    <th scope="col">Số câu đúng</th>
                    <th scope="col">Nộp lúc</th>
                  </tr>
                </thead>
                <tbody>
                  {list.data.items.map((item, index) => (
                    <tr key={item._id}>
                      <td>{rank(index)}</td>
                      <td>{item.student.name}</td>
                      <td>{item.student.email}</td>
                      <td>{formatScore(item.score)}</td>
                      <td>
                        {item.correctCount} / {item.totalQuestions}
                      </td>
                      <td>
                        {formatDate(item.submittedAt)}
                        {item.autoSubmitted && ' (hết giờ, tự nộp)'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {list.data && <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={setPage} />}
        </>
      )}
    </section>
  );
};

export default ExamResultsPage;
