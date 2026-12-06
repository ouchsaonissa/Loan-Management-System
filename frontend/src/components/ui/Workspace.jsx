import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';
export function PageHeader({ eyebrow, title, description, children }) {
  return (
    <header className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}
export function StatCard({
  label,
  value,
  detail,
  icon = 'grid',
  tone = 'blue',
}) {
  return (
    <article className="stat-card card">
      <div className="stat-top">
        <span>{label}</span>
        <span className={'stat-icon tone-' + tone}>
          <Icon name={icon} />
        </span>
      </div>
      <strong className="stat-value">{value}</strong>
      <p>{detail}</p>
    </article>
  );
}
export function StatusBadge({ status }) {
  return (
    <span
      className={'status-badge status-' + (status || 'PENDING').toLowerCase()}
    >
      <span className="status-dot" />
      {status || 'PENDING'}
    </span>
  );
}
export function EmptyState({
  title = 'No matching records',
  description = 'Try a different search or filter.',
  icon = 'file',
  children,
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon name={icon} size={25} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {children}
    </div>
  );
}
export function ErrorNotice({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="alert alert-danger error-notice" role="alert">
      <Icon name="info" />
      <span>{message}</span>
      {onRetry && (
        <button className="btn btn-sm btn-outline-danger" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
export function TableTools({
  table,
  placeholder = 'Search records',
  statuses,
  children,
}) {
  return (
    <div className="table-tools">
      <label className="search-field">
        <Icon name="search" />
        <input
          type="search"
          aria-label={placeholder}
          placeholder={placeholder}
          value={table.query}
          onChange={(e) => table.setQuery(e.target.value)}
        />
      </label>
      <div className="table-tools-right">
        {statuses && (
          <label className="filter-field">
            <span className="visually-hidden">Filter by status</span>
            <select
              aria-label="Filter by status"
              value={table.status}
              onChange={(e) => table.setStatus(e.target.value)}
            >
              <option value="ALL">All statuses</option>
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0) + s.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </label>
        )}
        {children}
        <span className="record-count" aria-live="polite">
          {table.total} {table.total === 1 ? 'record' : 'records'}
        </span>
      </div>
    </div>
  );
}
export function TableFooter({ table }) {
  return (
    <div className="table-footer">
      <span>
        Showing {table.start}-{table.end} of {table.total}
      </span>
      <div className="pagination-controls">
        <button
          className="btn btn-sm btn-outline-secondary"
          aria-label="Previous page"
          disabled={table.page <= 1}
          onClick={() => table.setPage(table.page - 1)}
        >
          Previous
        </button>
        <span aria-live="polite">
          {table.page} / {table.pages}
        </span>
        <button
          className="btn btn-sm btn-outline-secondary"
          aria-label="Next page"
          disabled={table.page >= table.pages}
          onClick={() => table.setPage(table.page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
export function Dialog({
  title,
  children,
  onClose,
  eyebrow = 'Record details',
  footer = true,
}) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const dialog = ref.current;
    dialog?.querySelector('button')?.focus();
    const keys = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const focusable = dialog?.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex="0"]',
      );
      if (!focusable?.length) return;
      const first = focusable[0],
        last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', keys);
    return () => {
      document.removeEventListener('keydown', keys);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  return (
    <div
      className="dialog-scrim"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        ref={ref}
        className="workspace-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-dialog-title"
      >
        <header>
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2 id="record-dialog-title">{title}</h2>
          </div>
          <button
            className="icon-button"
            aria-label="Close details"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </header>
        <div className="dialog-content">{children}</div>
        {footer && (
          <footer>
            <button className="btn btn-outline-secondary" onClick={onClose}>
              Close
            </button>
          </footer>
        )}
      </section>
    </div>
  );
}
