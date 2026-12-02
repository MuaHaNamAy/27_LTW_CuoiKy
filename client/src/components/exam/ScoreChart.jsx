export default function ScoreChart({ distribution = [] }) {
  const maxCount = Math.max(...distribution.map((d) => d.count), 1);

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-base font-bold text-gray-800">Biểu đồ phổ điểm</h3>

      <div className="flex h-56 items-end justify-around gap-3 border-b border-gray-300 px-2 pt-6">
        {distribution.map((item) => {
          const heightPercent = Math.round((item.count / maxCount) * 100);
          return (
            <div key={item.range} className="flex h-full flex-1 flex-col items-center justify-end">
              <span className="mb-1 text-xs font-semibold text-gray-700">{item.count}</span>
              <div
                style={{ height: `${heightPercent}%` }}
                className="w-full max-w-[44px] rounded-t bg-blue-500 transition-all duration-300 hover:bg-blue-600"
              />
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex justify-around gap-3 px-2 text-center">
        {distribution.map((item) => (
          <div key={item.range} className="flex-1 text-[11px] font-medium text-gray-600">
            {item.range}
          </div>
        ))}
      </div>
    </div>
  );
}