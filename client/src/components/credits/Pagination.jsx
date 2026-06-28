export default function Pagination({ page, totalPages, totalItems, onPageChange, limit, onLimitChange }) {
  if (limit === "All") return null;

  return (
    <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-4 border-t border-gray-150 dark:border-gray-800">
      <span className="text-xs text-gray-500 dark:text-gray-400 select-none">
        Showing page {page} of {totalPages} (Total {totalItems} payments)
      </span>

      <div className="flex items-center space-x-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="px-3.5 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed select-none"
        >
          ◄ Previous
        </button>

        {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pNum) => {
          if (totalPages > 6 && Math.abs(pNum - page) > 1 && pNum !== 1 && pNum !== totalPages) {
            if (pNum === 2 || pNum === totalPages - 1) {
              return <span key={pNum} className="text-gray-400 text-xs select-none px-1">...</span>;
            }
            return null;
          }
          return (
            <button
              key={pNum}
              type="button"
              onClick={() => onPageChange(pNum)}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all select-none ${
                page === pNum
                  ? "bg-blue-600 text-white shadow-md"
                  : "border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              {pNum}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          className="px-3.5 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed select-none"
        >
          Next ►
        </button>
      </div>
    </div>
  );
}
