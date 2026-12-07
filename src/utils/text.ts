/** Chuẩn hóa chuỗi để tìm kiếm tiếng Việt không dấu, không phân biệt hoa thường. */
export function normalizeSearch(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();
}

/** `true` nếu `haystack` chứa `query` (bỏ dấu); query rỗng luôn khớp. */
export function matchesSearch(haystack: string, query: string) {
  const q = normalizeSearch(query.trim());
  return !q || normalizeSearch(haystack).includes(q);
}
