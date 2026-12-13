import React, { useState } from 'react';
import { FiChevronLeft, FiChevronRight, FiFileText, FiX } from 'react-icons/fi';
import '../../css/components/staffSalesDraftsModal.css';

const PAGE_SIZE = 10;

const StaffSalesDraftsModal = ({
  open,
  drafts,
  formatCurrency,
  canStartNewSale,
  onClose,
  onOpenDraft,
  onStartNewSale,
}) => {
  const [page, setPage] = useState(1);

  if (!open) return null;

  const pageCount = Math.max(1, Math.ceil(drafts.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleDrafts = drafts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  return (
    <div
      className="staff-drafts-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="staff-drafts-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="staff-drafts-title"
      >
        <header className="staff-drafts-modal-header">
          <div className="staff-drafts-modal-title">
            <FiFileText size={20} />
            <h2 id="staff-drafts-title">Saved drafts</h2>
            <span className="staff-drafts-total">{drafts.length}</span>
          </div>
          <button
            type="button"
            className="staff-drafts-close"
            onClick={onClose}
            aria-label="Close saved drafts"
          >
            <FiX size={20} />
          </button>
        </header>

        {canStartNewSale && (
          <button
            type="button"
            className="staff-drafts-new-sale"
            onClick={onStartNewSale}
          >
            Start a new sale
          </button>
        )}

        {visibleDrafts.length === 0 ? (
          <p className="staff-drafts-empty">No saved drafts yet.</p>
        ) : (
          <ul className="staff-drafts-list">
            {visibleDrafts.map((draft) => (
              <li className="staff-drafts-row" key={draft.id}>
                <div>
                  <strong>Tzs {formatCurrency(draft.total_amount)}</strong>
                  <span>{draft.sale_date}</span>
                </div>
                <button
                  type="button"
                  className="staff-drafts-open"
                  onClick={() => onOpenDraft(draft)}
                >
                  Open
                </button>
              </li>
            ))}
          </ul>
        )}

        <footer className="staff-drafts-pagination">
          <button
            type="button"
            onClick={() => setPage(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label="Previous drafts page"
          >
            <FiChevronLeft />
          </button>
          <span>
            Page {currentPage} of {pageCount}
          </span>
          <button
            type="button"
            onClick={() => setPage(currentPage + 1)}
            disabled={currentPage >= pageCount}
            aria-label="Next drafts page"
          >
            <FiChevronRight />
          </button>
        </footer>
      </section>
    </div>
  );
};

export default StaffSalesDraftsModal;
