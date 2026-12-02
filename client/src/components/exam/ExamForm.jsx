import { useState } from 'react';

export default function ExamForm({ subjects = [], onSubmit, submitting }) {
  const [form, setForm] = useState({
    title: '',
    code: '',
    subject: '',
    duration: 45,
    totalQuestions: 20,
    startTime: '',
    endTime: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-gray-800">Tạo đề thi mới (Bốc câu hỏi ngẫu nhiên)</h2>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">Tên đề thi</label>
          <input
            name="title"
            required
            value={form.title}
            onChange={handleChange}
            placeholder="VD: Kiểm tra giữa kỳ Lập trình Web"
            className="w-full rounded border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Mã đề thi</label>
          <input
            name="code"
            required
            value={form.code}
            onChange={handleChange}
            placeholder="VD: LTW2026"
            className="w-full rounded border px-3 py-2 text-sm uppercase"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Môn học</label>
          <select
            name="subject"
            required
            value={form.subject}
            onChange={handleChange}
            className="w-full rounded border px-3 py-2 text-sm"
          >
            <option value="">-- Chọn môn học --</option>
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium">Thời gian (phút)</label>
            <input
              type="number"
              name="duration"
              min={1}
              required
              value={form.duration}
              onChange={handleChange}
              className="w-full rounded border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Số câu hỏi</label>
            <input
              type="number"
              name="totalQuestions"
              min={1}
              required
              value={form.totalQuestions}
              onChange={handleChange}
              className="w-full rounded border px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Thời gian mở đề</label>
          <input
            type="datetime-local"
            name="startTime"
            required
            value={form.startTime}
            onChange={handleChange}
            className="w-full rounded border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Thời gian đóng đề</label>
          <input
            type="datetime-local"
            name="endTime"
            required
            value={form.endTime}
            onChange={handleChange}
            className="w-full rounded border px-3 py-2 text-sm"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="rounded bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {submitting ? 'Đang tạo đề...' : 'Tạo đề thi'}
      </button>
    </form>
  );
}