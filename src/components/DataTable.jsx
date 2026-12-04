import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, SearchX } from 'lucide-react';
import EmptyState from './EmptyState';

export default function DataTable({
  columns = [],
  data = [],
  pageSize = 8,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filters.',
  rowKey = 'id',
  onRowClick,
  className = '',
  tableClassName = '',
  footerNote,
}) {
  const [page, setPage] = useState(1);
  const total = data.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    setPage((current) => Math.min(current, pages));
  }, [pages]);

  useEffect(() => {
    setPage(1);
  }, [total]);

  const visible = useMemo(() => data.slice((page - 1) * pageSize, page * pageSize), [data, page, pageSize]);

  const pageButtons = useMemo(() => {
    const list = [];
    const start = Math.max(1, Math.min(page - 2, pages - 4));
    const end = Math.min(pages, start + 4);
    for (let i = start; i <= end; i += 1) list.push(i);
    return list;
  }, [page, pages]);

  const getKey = (row, index) =>
    typeof rowKey === 'function' ? rowKey(row) : row?.[rowKey] ?? `${page}-${index}`;

  if (!total) {
    return <EmptyState icon={SearchX} title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className={className}>
      <div className="table-wrap">
        <table className={`data-table ${tableClassName}`}>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key} className={column.headerClassName || ''}>
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, rowIndex) => (
              <tr
                key={getKey(row, rowIndex)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={onRowClick ? 'cursor-pointer' : ''}
              >
                {columns.map((column) => (
                  <td key={column.key} className={column.className || ''}>
                    {column.render ? column.render(row, rowIndex) : row[column.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11.5px] text-slate-500">
          Showing <span className="font-semibold text-slate-700">{(page - 1) * pageSize + 1}</span>–
          <span className="font-semibold text-slate-700">{Math.min(page * pageSize, total)}</span> of{' '}
          <span className="font-semibold text-slate-700">{total}</span> records
          {footerNote && <span className="hidden sm:inline"> · {footerNote}</span>}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page === 1}
            className="btn-icon h-8 w-8 disabled:opacity-40"
            aria-label="Previous page"
          >
            <ChevronLeft size={15} />
          </button>
          {pageButtons.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setPage(item)}
              className={`h-8 min-w-[32px] rounded-lg px-2 text-xs font-semibold transition ${
                item === page
                  ? 'bg-navy-950 text-white shadow-sm'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
            >
              {item}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPage((current) => Math.min(pages, current + 1))}
            disabled={page === pages}
            className="btn-icon h-8 w-8 disabled:opacity-40"
            aria-label="Next page"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
