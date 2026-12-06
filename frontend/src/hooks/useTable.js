import { useState } from 'react';
export default function useTable(items, searchText, pageSize = 8) {
  const [query, setQuery] = useState('');
  const [status, setStatusValue] = useState('ALL');
  const [page, setPage] = useState(1);
  const filtered = items.filter(
    (item) =>
      (status === 'ALL' || item.status === status) &&
      searchText(item).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  return {
    query,
    status,
    page: currentPage,
    pages,
    total: filtered.length,
    rows: filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    start: filtered.length ? (currentPage - 1) * pageSize + 1 : 0,
    end: Math.min(currentPage * pageSize, filtered.length),
    setPage,
    setQuery: (value) => {
      setQuery(value);
      setPage(1);
    },
    setStatus: (value) => {
      setStatusValue(value);
      setPage(1);
    },
  };
}
