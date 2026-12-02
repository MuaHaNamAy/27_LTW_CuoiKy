export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 6;

let nextKey = 0;

// `key` chỉ dùng cho React (key ổn định khi thêm/xóa đáp án), không gửi lên server
export const createOption = (text = '', isCorrect = false) => ({
  key: `option-${nextKey++}`,
  text,
  isCorrect,
});