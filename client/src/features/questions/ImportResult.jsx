const ImportResult = ({ result }) => (
  <section aria-live="polite">
    <p>Đã nhập thành công {result.created} câu hỏi.</p>
    {result.failed.length > 0 && (
      <>
        <p>Có {result.failed.length} dòng bị bỏ qua:</p>
        <ul>
          {result.failed.map(({ row, message }) => (
            <li key={row}>
              Dòng {row}: {message}
            </li>
          ))}
        </ul>
      </>
    )}
  </section>
);

export default ImportResult;