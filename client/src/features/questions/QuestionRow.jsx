import { Link } from 'react-router-dom';
import { DIFFICULTY_LABELS, TYPE_LABELS } from '../../utils/labels.js';

const QuestionRow = ({ question, onDelete }) => {
  const { _id, content, subject, difficulty, type } = question;
  return (
    <tr>
      <td>{content}</td>
      <td>{subject?.code}</td>
      <td>{DIFFICULTY_LABELS[difficulty]}</td>
      <td>{TYPE_LABELS[type]}</td>
      <td className="actions">
        <Link to={`/questions/${_id}/edit`}>Sửa</Link>
        <button type="button" onClick={() => onDelete(question)}>
          Xóa
        </button>
      </td>
    </tr>
  );
};

export default QuestionRow;