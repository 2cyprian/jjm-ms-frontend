import React, { useEffect } from 'react';
import { FiX } from 'react-icons/fi';

const formatCurrency = (amount) => Number(amount || 0).toLocaleString('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
};

const SalesOrderDetailsModal = ({ order, onClose }) => {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!order) return null;

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <section
        className="modal-content sales-order-details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sales-order-details-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="sales-order-details-title">Order #{order.id}</h2>
            <p>Sales order details</p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close order details">
            <FiX />
          </button>
        </div>

        <div className="sales-order-detail-grid">
          <div><span>Sale date</span><strong>{order.sale_date || '—'}</strong></div>
          <div><span>Recorded</span><strong>{formatDateTime(order.created_at)}</strong></div>
          <div><span>Payment method</span><strong>{order.payment_method || '—'}</strong></div>
          <div><span>Payment status</span><strong>{order.payment_status || '—'}</strong></div>
          <div className="sales-order-detail-total">
            <span>Order total</span>
            <strong>TZS {formatCurrency(order.total_amount)}</strong>
          </div>
        </div>

        <h3 className="sales-order-items-title">Items</h3>
        {order.items?.length ? (
          <div className="table-container">
            <table className="orders-table sales-order-items-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Type</th>
                  <th>Qty</th>
                  <th>Unit price</th>
                  <th>Line total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name || 'Unnamed item'}</td>
                    <td>{item.type || '—'}</td>
                    <td>{item.quantity}</td>
                    <td>TZS {formatCurrency(item.unit_price)}</td>
                    <td>TZS {formatCurrency(item.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="sales-orders-no-items">No line items were recorded for this order.</p>
        )}
      </section>
    </div>
  );
};

export default SalesOrderDetailsModal;
