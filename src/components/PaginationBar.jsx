export default function PaginationBar({
  page,
  totalPages,
  totalItems,
  currentCount,
  pageSize,
  onPageChange,
}) {
  const safeTotalPages = Math.max(1, totalPages || 1);
  const startItem = totalItems ? (page - 1) * pageSize + 1 : 0;
  const endItem = Math.min((page - 1) * pageSize + currentCount, totalItems);

  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] px-4 py-3 text-sm text-[#475569]">
      <span>
        Menampilkan{" "}
        <strong className="text-[#0F172A]">
          {startItem}–{endItem}
        </strong>{" "}
        dari <strong className="text-[#0F172A]">{totalItems}</strong> pemesanan
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#C8102E] hover:text-[#C8102E] disabled:opacity-40"
        >
          ← Sebelumnya
        </button>
        <span className="text-xs font-semibold text-[#0F172A]">
          Halaman {page} / {safeTotalPages}
        </span>
        <button
          type="button"
          disabled={page >= safeTotalPages}
          onClick={() => onPageChange(Math.min(safeTotalPages, page + 1))}
          className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#C8102E] hover:text-[#C8102E] disabled:opacity-40"
        >
          Berikutnya →
        </button>
      </div>
    </footer>
  );
}
