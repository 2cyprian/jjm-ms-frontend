import React from 'react';
import { FiChevronLeft, FiChevronRight, FiEye, FiInbox, FiLoader, FiRefreshCw } from 'react-icons/fi';
import Button from '../Button';

const SalesOrdersTable = ({
  orders,
  total,
  page,
  pageSize,
  loading,
  error,
  onPageChange,
  onPageSizeChange,
  onRetry,
  onSelectOrder,
}) => {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const firstItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, total);

  return (
    <section className="orders-table-card sales-orders-table-card">
      <div className="orders-table-header">
        <h3>Sales orders</h3>
        <span className="sales-orders-count">{total} total</span>
      </div>
      {loading ? (
        <div className="sales-orders-message" role="status">
          <FiLoader className="sales-orders-spinner" size={24} />
          Loading orders…
        </div>
      ) : error ? (
        <div className="sales-orders-message sales-orders-error" role="alert">
          <p>{error}</p>
          <Button variant="secondary" onClick={onRetry}>
            <FiRefreshCw size={15} /> Try again
          </Button>
        </div>
      ) : orders.length === 0 ? (
        <div className="sales-orders-message">
          <FiInbox size={28} />
          No sales orders found.
        </div>
      ) : (
        <div className="table-container">
          <table className="orders-table sales-orders-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Sale date</th>
                <th>Items</th>
                <th>Payment</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const itemCount = (order.items || []).reduce(
                  (count, item) => count + Number(item.quantity || 0),
                  0,
                );
                return (
                  <tr key={order.id}>
                    <td>
                      <button
                        type="button"
                        className="sales-order-open"
                        onClick={() => onSelectOrder(order)}
                        aria-label={`View order ${order.id}`}
                      >
                        #{order.id} <FiEye size={14} />
                      </button>
                    </td>
                    <td>{order.sale_date || '—'}</td>
                    <td>{itemCount}</td>
                    <td>{order.payment_method || '—'}</td>
                    <td className="order-amount">
                      TZS {Number(order.total_amount || 0).toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {!loading && !error && total > 0 && (
        <div className="sales-orders-pagination">
          <span>
            Showing {firstItem}–{lastItem} of {total}
          </span>
          <div className="sales-orders-pagination-controls">
            <label>
              Rows
              <select
                value={pageSize}
                onChange={(event) => onPageSizeChange(Number(event.target.value))}
                aria-label="Rows per page"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </label>
            <span>Page {page} of {totalPages}</span>
            <Button
              variant="secondary"
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
              aria-label="Previous page"
            >
              <FiChevronLeft />
            </Button>
            <Button
              variant="secondary"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages}
              aria-label="Next page"
            >
              <FiChevronRight />
            </Button>
          </div>
        </div>
      )}
    </section>
  );
};

export default SalesOrdersTable;
