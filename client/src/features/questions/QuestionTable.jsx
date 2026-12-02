import QuestionRow from './QuestionRow.jsx';

const QuestionTable = ({ questions, onDelete }) => {
  if (questions.length === 0) {
    return <p>Không có câu hỏi nào. Hãy thêm câu hỏi mới hoặc nhập từ file CSV.</p>;
  }
  return (
    <div className="table-wrap">
      <table>
        <caption className="sr-only">Danh sách câu hỏi</caption>
        <thead>
          <tr>
            <th scope="col">Nội dung</th>
            <th scope="col">Môn</th>
            <th scope="col">Độ khó</th>
            <th scope="col">Loại</th>
            <th scope="col">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {questions.map((question) => (
            <QuestionRow key={question._id} question={question} onDelete={onDelete} />
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default QuestionTable;