import { useState } from 'react';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import Pagination from '../components/Pagination.jsx';
import AttemptTable from '../features/attempts/AttemptTable.jsx';
import { useFetch } from '../hooks/useFetch.js';

const AttemptHistoryPage = () => {
  const [page, setPage] = useState(1);
  const { data, loading, error } = useFetch(`/api/attempts?page=${page}&limit=10`);

  return (
    <section>
      <h1>Lịch sử các lần thi</h1>
      <ErrorMessage error={error} />
      {loading && <Loading />}
      {data && <AttemptTable attempts={data.items} />}
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </section>
  );
};

export default AttemptHistoryPage;