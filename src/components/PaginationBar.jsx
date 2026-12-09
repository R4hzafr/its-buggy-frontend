// Komponen kontrol pagination untuk Daftar Pemesanan (Orang 2 - Issue #5)
export default function PaginationBar({
  page,
  totalPages,
  totalItems,
  limit,
  onPageChange,
  disabled = false,
}) {
  if (totalPages <= 0 && totalItems <= 0) return null;

  const safeTotalPages = Math.max(totalPages || 1, 1);
  const startItem = totalItems === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, totalItems);

  const getPageNumbers = () => {
    const pages = [];
    if (safeTotalPages <= 7) {
      for (let i = 1; i <= safeTotalPages; i++) pages.push(i);
      return pages;
    }

    pages.push(1);
    if (page > 3) pages.push('...');

    const start = Math.max(2, page - 1);
    const end = Math.min(safeTotalPages - 1, page + 1);
    for (let i = start; i <= end; i++) pages.push(i);

    if (page < safeTotalPages - 2) pages.push('...');
    pages.push(safeTotalPages);
    return pages;
  };

  const btnBase =
    'px-3 py-1.5 rounded-md text-sm font-medium border transition-colors disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200">
      <p className="text-sm text-slate-600">
        Menampilkan <span className="font-semibold text-slate-800">{startItem}</span>–
        <span className="font-semibold text-slate-800">{endItem}</span> dari{' '}
        <span className="font-semibold text-slate-800">{totalItems}</span> pemesanan
      </p>

      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
          className={`${btnBase} border-slate-300 bg-white text-slate-700 hover:bg-slate-100`}
        >
          ← Sebelumnya
        </button>

        {getPageNumbers().map((num, idx) =>
          num === '...' ? (
            <span key={`dots-${idx}`} className="px-2 text-sm text-slate-400">
              ...
            </span>
          ) : (
            <button
              key={num}
              type="button"
              disabled={disabled}
              onClick={() => onPageChange(num)}
              className={`${btnBase} ${
                num === page
                  ? 'border-blue-900 bg-blue-900 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {num}
            </button>
          ),
        )}

        <button
          type="button"
          disabled={disabled || page >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
          className={`${btnBase} border-slate-300 bg-white text-slate-700 hover:bg-slate-100`}
        >
          Berikutnya →
        </button>
      </div>
    </div>
  );
}
