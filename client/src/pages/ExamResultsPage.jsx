import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import DataTable from '../components/common/DataTable';
import Pagination from '../components/common/Pagination';
import ScoreChart from '../components/exam/ScoreChart';

export default function ExamResultsPage() {
  const { id } = useParams();
  const [stats, setStats] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [sortBy, setSortBy] = useState('score');
  const [order, setOrder] = useState('desc');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/exams/${id}/stats`)
      .then((res) => res.json())
      .then((data) => setStats(data));
  }, [id]);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/exams/${id}/attempts?page=${pagination.page}&limit=10&sortBy=${sortBy}&order=${order}`)
      .then((res) => res.json())
      .then((res) => {
        setAttempts(res.data || []);
        setPagination(res.pagination || { page: 1, totalPages: 1 });
      })
      .finally(() => setLoading(false));
  }, [id, pagination.page, sortBy, order]);

  const handleSort = (key) => {
    if (sortBy === key) {
      setOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setOrder('desc');
    }
  };

  const columns = [
    { key: 'index', label: '#', render: (_, idx) => (pagination.page - 1) * 10 + idx + 1 },
    { key: 'user', label: 'Thí sinh', render: (row) => row.user?.fullName || 'N/A' },
    { key: 'email', label: 'Email', render: (row) => row.user?.email || 'N/A' },
    {
      key: 'score',
      label: 'Điểm số',
      sortable: true,
      render: (row) => <span className="font-bold text-blue-600">{row.score}</span>,
    },
    {
      key: 'submittedAt',
      label: 'Thời gian nộp',
      sortable: true,
      render: (row) => new Date(row.submittedAt).toLocaleString('vi-VN'),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      {stats && (
        <>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Thống kê: {stats.exam?.title}</h1>
            <p className="text-sm text-gray-500">Mã đề: {stats.exam?.code}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="rounded-lg border bg-white p-4 shadow-sm">
              <p className="text-xs text-gray-500">Lượt nộp bài</p>
              <p className="mt-1 text-2xl font-bold">{stats.overview.totalAttempts}</p>
            </div>
            <div className="rounded-lg border bg-white p-4 shadow-sm">
              <p className="text-xs text-gray-500">Điểm trung bình</p>
              <p className="mt-1 text-2xl font-bold text-blue-600">{stats.overview.avgScore}</p>
            </div>
            <div className="rounded-lg border bg-white p-4 shadow-sm">
              <p className="text-xs text-gray-500">Điểm cao nhất / thấp nhất</p>
              <p className="mt-1 text-2xl font-bold">
                {stats.overview.maxScore} / {stats.overview.minScore}
              </p>
            </div>
            <div className="rounded-lg border bg-white p-4 shadow-sm">
              <p className="text-xs text-gray-500">Tỷ lệ đạt (≥ 5)</p>
              <p className="mt-1 text-2xl font-bold text-green-600">{stats.overview.passRate}%</p>
            </div>
          </div>

          <ScoreChart distribution={stats.distribution} />
        </>
      )}

      <div>
        <h2 className="mb-3 text-lg font-bold text-gray-800">Bảng điểm chi tiết</h2>
        <DataTable
          columns={columns}
          data={attempts}
          loading={loading}
          sortBy={sortBy}
          order={order}
          onSort={handleSort}
        />
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={(newPage) => setPagination((prev) => ({ ...prev, page: newPage }))}
        />
      </div>
    </div>
  );
}