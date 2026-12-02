import { Link } from 'react-router-dom';

export default function ExamCard({ exam, isAdmin }) {
  const now = new Date();
  const isOpen = now >= new Date(exam.startTime) && now <= new Date(exam.endTime);

  return (
    <div className="flex flex-col justify-between rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="rounded bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
            {exam.subject?.name || 'Môn học'}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
              isOpen ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {isOpen ? 'Đang mở' : 'Đã đóng / Chưa mở'}
          </span>
        </div>

        <h3 className="text-base font-bold text-gray-900">{exam.title}</h3>
        <p className="mt-1 text-xs text-gray-500">
          Mã đề: <span className="font-mono font-semibold text-gray-800">{exam.code}</span>
        </p>

        <div className="mt-3 space-y-1 text-sm text-gray-600">
          <p>Thời lượng: {exam.duration} phút • {exam.totalQuestions} câu hỏi</p>
          <p className="text-xs">Hạn chót: {new Date(exam.endTime).toLocaleString('vi-VN')}</p>
        </div>
      </div>

      <div className="mt-4 flex gap-2 border-t pt-3">
        {isAdmin ? (
          <Link
            to={`/exams/${exam._id}/results`}
            className="w-full rounded bg-indigo-600 py-2 text-center text-sm font-medium text-white hover:bg-indigo-700"
          >
            Bảng điểm & Phổ điểm
          </Link>
        ) : (
          <Link
            to={`/exams/${exam._id}/take`}
            className={`w-full rounded py-2 text-center text-sm font-medium text-white ${
              isOpen ? 'bg-blue-600 hover:bg-blue-700' : 'pointer-events-none bg-gray-400'
            }`}
          >
            Vào thi
          </Link>
        )}
      </div>
    </div>
  );
}