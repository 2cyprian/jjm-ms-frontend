import React, { useCallback, useEffect, useState } from 'react';
import { FiRefreshCw } from 'react-icons/fi';
import Sidebar from '../components/Sidebar';
import Button from '../components/Button';
import SalesOrdersTable from '../components/adminDashboard/SalesOrdersTable';
import SalesOrderDetailsModal from '../components/adminDashboard/SalesOrderDetailsModal';
import { getSalesOrders } from '../utils/api';
import '../css/components/adminDashboard.css';
import '../css/components/inventory.css';
import '../css/components/salesOrders.css';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [dateFilters, setDateFilters] = useState({ start_date: '', end_date: '' });

  useEffect(() => {
    let active = true;

    getSalesOrders({
      skip: (page - 1) * pageSize,
      limit: pageSize,
      start_date: dateFilters.start_date || undefined,
      end_date: dateFilters.end_date || undefined,
    })
      .then((response) => {
        if (!active) return;
        setOrders(Array.isArray(response?.orders) ? response.orders : []);
        setTotal(Number(response?.total) || 0);
        setError('');
      })
      .catch((requestError) => {
        if (!active) return;
        console.error('Error fetching sales orders:', requestError);
        setError(
          requestError?.response?.data?.detail ||
          requestError?.message ||
          'Could not load sales orders.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, pageSize, refreshKey, dateFilters]);

  const refreshOrders = useCallback(() => {
    setLoading(true);
    setRefreshKey((current) => current + 1);
  }, []);

  const handlePageChange = (nextPage) => {
    setLoading(true);
    setPage(nextPage);
  };

  const handlePageSizeChange = (nextPageSize) => {
    setLoading(true);
    setPageSize(nextPageSize);
    setPage(1);
  };

  const handleDateChange = (field, value) => {
    setLoading(true);
    setPage(1);
    setDateFilters((current) => ({ ...current, [field]: value }));
  };

  const clearDateFilters = () => {
    setLoading(true);
    setPage(1);
    setDateFilters({ start_date: '', end_date: '' });
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="main-content sales-orders-page">
        <div className="dashboard-header">
          <div className="header-left">
            <h2>Sales Orders</h2>
            <div className="subtitle">Browse sales recorded for this branch</div>
          </div>
          <div className="header-actions">
            <label className="sales-orders-date-filter">
              <span>From</span>
              <input
                type="date"
                value={dateFilters.start_date}
                onChange={(event) => handleDateChange('start_date', event.target.value)}
                aria-label="Filter sales from date"
              />
            </label>
            <label className="sales-orders-date-filter">
              <span>To</span>
              <input
                type="date"
                value={dateFilters.end_date}
                onChange={(event) => handleDateChange('end_date', event.target.value)}
                aria-label="Filter sales through date"
              />
            </label>
            {(dateFilters.start_date || dateFilters.end_date) && (
              <Button variant="secondary" onClick={clearDateFilters}>
                Clear dates
              </Button>
            )}
            <Button variant="secondary" onClick={refreshOrders} disabled={loading}>
              <FiRefreshCw className={loading ? 'sales-orders-spinner' : ''} />
              Refresh
            </Button>
          </div>
        </div>

        <SalesOrdersTable
          orders={orders}
          total={total}
          page={page}
          pageSize={pageSize}
          loading={loading}
          error={error}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          onRetry={refreshOrders}
          onSelectOrder={setSelectedOrder}
        />
      </main>
      <SalesOrderDetailsModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
      />
    </div>
  );
};

export default Orders;
