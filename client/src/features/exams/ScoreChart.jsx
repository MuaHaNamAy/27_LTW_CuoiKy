// Biểu đồ cột phổ điểm: mỗi cột là một khoảng điểm, chiều cao = số thí sinh.
// Vẽ bằng SVG thuần, không cần thư viện. Màu lấy từ biến CSS nên tự đổi theo chế độ sáng/tối.
const WIDTH = 640;
const HEIGHT = 220;
const PAD = { top: 16, right: 12, bottom: 40, left: 36 };

const ScoreChart = ({ distribution }) => {
  const maxCount = Math.max(1, ...distribution.map((d) => d.count));
  // Vạch trục dọc là số nguyên, tối đa khoảng 5 vạch; chừa khoảng trống phía trên cột cao nhất
  const step = Math.max(1, Math.ceil(maxCount / 5));
  const top = (Math.floor(maxCount / step) + 1) * step;
  const ticks = [];
  for (let value = 0; value <= top; value += step) ticks.push(value);

  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const slot = plotW / distribution.length;
  const barW = slot * 0.5;
  const y = (count) => PAD.top + plotH - (count / top) * plotH;

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="Phổ điểm: số thí sinh theo khoảng điểm">
        {ticks.map((value) => (
          <g key={value}>
            <line className="chart-grid" x1={PAD.left} x2={WIDTH - PAD.right} y1={y(value)} y2={y(value)} />
            <text className="chart-axis" x={PAD.left - 8} y={y(value) + 4} textAnchor="end">
              {value}
            </text>
          </g>
        ))}

        {distribution.map((d, i) => {
          const x = PAD.left + i * slot + (slot - barW) / 2;
          const h = y(0) - y(d.count);
          const label = `${d.from}–${d.to}`;
          return (
            <g key={d.from} className="chart-bar">
              {/* Vùng rê chuột cao hết biểu đồ để dễ trỏ vào cả cột thấp */}
              <rect className="chart-hit" x={PAD.left + i * slot} y={PAD.top} width={slot} height={plotH} />
              {d.count > 0 && (
                // Cột bo góc trên 4px, đáy phẳng nằm trên trục
                <path
                  className="chart-fill"
                  d={`M${x} ${y(0)} V${y(d.count) + Math.min(4, h)} q0 -${Math.min(4, h)} ${Math.min(4, h)} -${Math.min(4, h)}
                      H${x + barW - Math.min(4, h)} q${Math.min(4, h)} 0 ${Math.min(4, h)} ${Math.min(4, h)} V${y(0)} Z`}
                />
              )}
              <text className="chart-axis" x={x + barW / 2} y={HEIGHT - PAD.bottom + 18} textAnchor="middle">
                {label}
              </text>
              <title>{`${label} điểm: ${d.count} thí sinh`}</title>
            </g>
          );
        })}

        <line className="chart-baseline" x1={PAD.left} x2={WIDTH - PAD.right} y1={y(0)} y2={y(0)} />
        <text className="chart-axis" x={PAD.left + plotW / 2} y={HEIGHT - 4} textAnchor="middle">
          Khoảng điểm
        </text>
      </svg>

      {/* Bảng số liệu cho trình đọc màn hình */}
      <table className="sr-only">
        <caption>Số thí sinh theo khoảng điểm</caption>
        <thead>
          <tr>
            <th scope="col">Khoảng điểm</th>
            <th scope="col">Số thí sinh</th>
          </tr>
        </thead>
        <tbody>
          {distribution.map((d) => (
            <tr key={d.from}>
              <td>{`${d.from}–${d.to}`}</td>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
};

export default ScoreChart;
