// API có thể trả về mảng, { data: [...] } hoặc { items: [...] } (khi có phân trang)
export const toList = (payload) =>
  Array.isArray(payload) ? payload : payload?.data ?? payload?.items ?? [];