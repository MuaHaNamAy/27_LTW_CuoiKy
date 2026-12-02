const formatDate = (value) => (value ? new Date(value).toLocaleString('vi-VN') : '-');

const AttemptTable = ({ attempts }) => {
  if (attempts.length === 0) return <p>Bạn chưa có lần thi nào.</p>;
  return (
    <div className="table-wrap">
      <table>
        <caption className="sr-only">Lịch sử các lần thi</caption>
        <thead>
          <tr>
            <th scope="col">Kỳ thi</th>
            <th scope="col">Nộp lúc</th>
            <th scope="col">Số câu đúng</th>
            <th scope="col">Điểm</th>
          </tr>
        </thead>
        <tbody>
          {attempts.map(({ _id, examTitle, submittedAt, correctCount, totalQuestions, score }) => (
            <tr key={_id}>
              <td>{examTitle}</td>
              <td>{formatDate(submittedAt)}</td>
              <td>
                {correctCount}/{totalQuestions}
              </td>
              <td>{score}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AttemptTable;