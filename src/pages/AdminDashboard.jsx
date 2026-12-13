import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { getDashboardStats, getRevenueData, getTopSellingProducts, getRecentOrders, getProducts, updateProduct, checkout, getRentalIncome } from '../utils/api';
// Removed: fetchQueue
import { formatDayLabel } from '../utils/adminHelpers';
import '../css/components/adminDashboard.css';
import { useToast } from '../utils/toast';
import DashboardHeader from '../components/adminDashboard/DashboardHeader';
import KpiGrid from '../components/adminDashboard/KpiGrid';
import RevenueChart from '../components/adminDashboard/RevenueChart';
import TopSellingList from '../components/adminDashboard/TopSellingList';
import RecentOrdersTable from '../components/adminDashboard/RecentOrdersTable';
import QuickActions from '../components/adminDashboard/QuickActions';
import SystemStatusCard from '../components/adminDashboard/SystemStatusCard';
import NewOrderModal from '../components/adminDashboard/NewOrderModal';
import AddStockModal from '../components/adminDashboard/AddStockModal';

const AdminDashboard = () => {
  const [rentalIncome, setRentalIncome] = useState(0);
  const navigate = useNavigate();
  const toast = useToast();
  
  // KPI Data - Separate state for KPIs
  const [stats, setStats] = useState({
    totalRevenue: 0,
    revenueChange: 0,
    totalOrders: 0,
    ordersChange: 0,
    lowStockItems: 0,
    dailyFootfall: 0,
    footfallChange: 0
  });
  
  // Chart/Graph Data - Separate state for charts
  const [revenueData, setRevenueData] = useState([]);
  const [topSelling, setTopSelling] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  
  // Loading states - Separate for KPIs and charts
  const [kpiLoading, setKpiLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  
  // Quick Actions state
  const [showNewOrder, setShowNewOrder] = useState(false);
  const [showAddStock, setShowAddStock] = useState(false);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [orderProductId, setOrderProductId] = useState('');
  const [orderQty, setOrderQty] = useState(1);
  const [orderPayment, setOrderPayment] = useState('CASH');
  const [stockProductId, setStockProductId] = useState('');
  const [stockAmount, setStockAmount] = useState(1);
  const [actionBusy, setActionBusy] = useState(false);
  
  // Date filter state
  const [dateFilter, setDateFilter] = useState('today');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const ordersLimit = 10;
  
  const operationalDataLoaded = useRef(false);

  // Helper function to convert values to numbers
  const toNumber = (v) => {
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    if (typeof v === 'string') {
      const num = parseFloat(v.replace(/[^0-9.-]/g, ''));
      return Number.isFinite(num) ? num : 0;
    }
    return 0;
  };

  // Build date params for API calls
  const getDateParams = useCallback(() => {
    return dateFilter === 'custom' && startDate && endDate
      ? { date_range: 'custom', start_date: startDate, end_date: endDate }
      : { date_range: dateFilter };
  }, [dateFilter, startDate, endDate]);

  // Load KPIs filtered by the selected date.
  const loadKpiData = useCallback(async () => {
    try {
      setKpiLoading(true);
      const dateParams = getDateParams();
      const [statsRes, rentalIncomeRes] = await Promise.allSettled([
        getDashboardStats(dateParams),
        getRentalIncome(dateParams),
      ]);

      if (statsRes.status === 'fulfilled') {
        const data = statsRes.value;
        setStats({
          totalRevenue: toNumber(data.totalRevenue ?? data.total_revenue ?? data.total_sales ?? data.revenue),
          revenueChange: toNumber(data.revenueChange ?? data.revenue_change ?? data.change),
          totalOrders: toNumber(data.totalOrders ?? data.total_orders ?? data.orders),
          ordersChange: toNumber(data.ordersChange ?? data.orders_change),
          totalExpenses: toNumber(data.totalExpenses ?? data.total_expenses),
          expensesChange: toNumber(data.expensesChange ?? data.expenses_change),
          lowStockItems: toNumber(data.lowStockItems ?? data.low_stock_items ?? data.low_stock),
          dailyFootfall: toNumber(data.dailyFootfall ?? data.daily_footfall ?? data.footfall),
          footfallChange: toNumber(data.footfallChange ?? data.footfall_change),
          start_date: data.start_date,
          end_date: data.end_date,
          period: data.period,
        });
      } else {
        console.error('Error loading KPI stats:', statsRes.reason);
      }

      if (rentalIncomeRes.status === 'fulfilled') {
        const income = rentalIncomeRes.value;
        setRentalIncome(toNumber(
          income?.total_rental_income ?? income?.rental_income ?? income?.total ?? income?.amount ?? income,
        ));
      } else {
        console.error('Error loading KPI rental income:', rentalIncomeRes.reason);
      }
    } catch (error) {
      console.error('Error loading KPI data:', error);
    } finally {
      setKpiLoading(false);
    }
  }, [getDateParams]);

  // Load chart data filtered by the selected date.
  const loadChartData = useCallback(async () => {
    try {
      setChartLoading(true);
      const dateParams = getDateParams();
      const [revenueRes, topProductsRes] = await Promise.allSettled([
        getRevenueData(dateParams),
        getTopSellingProducts(dateParams),
      ]);
      
      // Set revenue data
      if (revenueRes.status === 'fulfilled') {
        const revenuePayload = revenueRes.value;
        const revenueArray = Array.isArray(revenuePayload)
          ? revenuePayload
          : Array.isArray(revenuePayload?.data)
            ? revenuePayload.data
            : Array.isArray(revenuePayload?.results)
              ? revenuePayload.results
              : Array.isArray(revenuePayload?.chart)
                ? revenuePayload.chart
                : Array.isArray(revenuePayload?.points)
                  ? revenuePayload.points
                  : [];

        const data = revenueArray.map(d => ({
          day: formatDayLabel(d.date || d.day || d.label || d.period || null),
          value: toNumber(d.value ?? d.revenue ?? d.amount ?? d.total)
        }));
        setRevenueData(data);
      } else {
        console.warn('Revenue endpoint failed:', revenueRes.reason);
        setRevenueData([]);
      }

      // Set top products
      if (topProductsRes.status === 'fulfilled') {
        const productsArray = topProductsRes.value?.products || (Array.isArray(topProductsRes.value) ? topProductsRes.value : []);
        const data = Array.isArray(productsArray)
          ? productsArray.map((p, idx) => ({
              name: p.productName || p.name || p.product_name || p.title || `Product ${idx + 1}`,
              sold: p.quantitySold ?? p.sold ?? p.quantity_sold ?? p.units ?? p.count ?? 0,
              revenue: p.revenue ?? p.total_revenue ?? 0,
              percentage: p.percentage ?? p.share ?? p.percent ?? 0,
            }))
          : [];
        setTopSelling(data);
      } else {
        console.warn('Top products endpoint failed:', topProductsRes.reason);
        setTopSelling([]);
      }

    } catch (error) {
      console.error('Error loading chart data:', error);
    } finally {
      setChartLoading(false);
    }
  }, [getDateParams]);

  const loadOperationalData = useCallback(async () => {
    const [ordersRes] = await Promise.allSettled([
      getRecentOrders(ordersLimit),
    ]);

    if (ordersRes.status === 'fulfilled') {
      const orderArray = Array.isArray(ordersRes.value)
        ? ordersRes.value
        : Array.isArray(ordersRes.value?.orders)
          ? ordersRes.value.orders
          : Array.isArray(ordersRes.value?.data)
            ? ordersRes.value.data
            : [];
      setRecentOrders(orderArray.map((order, index) => {
        const status = order.status ?? order.state ?? 'unknown';
        const statusLower = String(status).toLowerCase();
        const statusColor = statusLower.includes('completed') || statusLower.includes('done')
          ? 'status-completed'
          : statusLower.includes('production') || statusLower.includes('processing')
            ? 'status-pending'
            : 'status-info';

        return {
          id: order.id ?? order.order_id ?? order.code ?? `#${index + 1}`,
          service: order.service ?? order.service_name ?? order.product_name ?? '—',
          client: order.client ?? order.client_name ?? order.customer ?? order.customer_name ?? 'N/A',
          status,
          statusColor: order.statusColor ?? order.status_color ?? statusColor,
          amount: toNumber(order.amount ?? order.total_amount ?? order.total),
        };
      }));
    } else {
      console.warn('Recent orders endpoint failed:', ordersRes.reason);
      setRecentOrders([]);
    }

  }, [ordersLimit]);

  // Load operational data once; date changes refresh only the filtered metrics.
  const loadDashboardData = useCallback(async (refreshOperational = false) => {
    setRefreshing(true);
    try {
      const requests = [loadKpiData(), loadChartData()];
      if (refreshOperational || !operationalDataLoaded.current) {
        operationalDataLoaded.current = true;
        requests.push(loadOperationalData());
      }
      await Promise.all(requests);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setRefreshing(false);
    }
  }, [loadKpiData, loadChartData, loadOperationalData]);

  // Load once on mount and again only when a dashboard query dependency changes.
  useEffect(() => {
    const checkRole = () => {
      try {
        const raw = localStorage.getItem('user');
        const user = raw ? JSON.parse(raw) : null;
        const roleRaw = user?.role || user?.role_name || user?.user_type;
        const role = typeof roleRaw === 'string' ? roleRaw.toLowerCase() : roleRaw;
        if (!role || (role !== 'admin' && role !== 'owner' && role !== 'manager')) {
          navigate('/staff');
          return false;
        }
        return true;
      } catch {
        return true;
      }
    };

    if (!checkRole()) return undefined;

    let isMounted = true;
    const fetchDashboard = async () => {
      await loadDashboardData();
      if (isMounted) setHasLoaded(true);
    };
    fetchDashboard();

    return () => {
      isMounted = false;
    };
  }, [loadDashboardData, navigate]);

  const handleDateFilterChange = (newFilter) => {
    setDateFilter(newFilter);
    setStartDate('');
    setEndDate('');
  };

  const handleCustomRangeApply = (customStartDate, customEndDate) => {
    setDateFilter('custom');
    setStartDate(customStartDate);
    setEndDate(customEndDate);
  };

  const handleManualRefresh = async () => {
    await loadDashboardData(true);
  };

  // Calculate display value
  const totalRevenueDisplay = Number(stats.totalRevenue) || 0;

  // Quick actions handlers
  const openNewOrderModal = async () => {
    setShowNewOrder(true);
    if (products.length === 0) {
      setProductsLoading(true);
      try {
        const list = await getProducts();
        setProducts(Array.isArray(list) ? list : []);
      } catch (error) {
        console.error('Failed to load products for order', error);
        toast.error('Failed to load products');
      } finally {
        setProductsLoading(false);
      }
    }
  };

  const submitNewOrder = async (e) => {
    e.preventDefault();
    if (!orderProductId || Number(orderQty) <= 0) {
      toast.error('Select a product and quantity');
      return;
    }
    const product = products.find(p => String(p.id) === String(orderProductId));
    if (!product) {
      toast.error('Invalid product');
      return;
    }
    setActionBusy(true);
    try {
      const itemId = product.barcode || product.id;
      const payload = {
        payment_method: orderPayment,
        items: [ { type: 'PRODUCT', id: itemId, quantity: Number(orderQty) } ],
      };
      const orderResult = await checkout(payload);
      
      let orderNumber = null;
      let totalPrice = orderResult.totalAmount || 0;
      let itemsList = [];
      
      if (orderResult.products && orderResult.products.length > 0) {
        const firstProduct = orderResult.products[0];
        orderNumber = firstProduct.order_number;
        totalPrice = firstProduct.total_price || firstProduct.total || orderResult.totalAmount || 0;
        itemsList = orderResult.products.map(p => `${p.name || p.service_name} (x${p.quantity})`);
      }
      
      if (!orderNumber && orderResult.services && orderResult.services.length > 0) {
        const firstService = orderResult.services[0];
        orderNumber = firstService.order_number;
        totalPrice = firstService.total_price || orderResult.totalAmount || 0;
        itemsList = orderResult.services.map(s => {
          const items = s.items_json || {};
          return `${items.service_name || s.service_name || 'Service'} (x${items.quantity || 1})`;
        });
      }
      
      const itemsDisplay = itemsList.join(' + ') || 'Order';
      toast.success(`Order #${orderNumber} - ${itemsDisplay} - Tzs ${totalPrice.toLocaleString()}`);
      setShowNewOrder(false);
      setOrderProductId('');
      setOrderQty(1);
      await loadDashboardData(true);
    } catch (error) {
      console.error('Create order failed', error);
      toast.error('Failed to create order');
    } finally {
      setActionBusy(false);
    }
  };

  const openAddStockModal = async () => {
    setShowAddStock(true);
    if (products.length === 0) {
      setProductsLoading(true);
      try {
        const list = await getProducts();
        setProducts(Array.isArray(list) ? list : []);
      } catch (error) {
        console.error('Failed to load products for stock', error);
        toast.error('Failed to load products');
      } finally {
        setProductsLoading(false);
      }
    }
  };

  const submitAddStock = async (e) => {
    e.preventDefault();
    if (!stockProductId || Number(stockAmount) <= 0) {
      toast.error('Select a product and amount > 0');
      return;
    }
    const product = products.find(p => String(p.id) === String(stockProductId));
    if (!product) {
      toast.error('Invalid product');
      return;
    }
    const newQty = Number(product.stock_quantity || 0) + Number(stockAmount);
    setActionBusy(true);
    try {
      await updateProduct(product.id, { ...product, stock_quantity: newQty });
      toast.success('Stock updated');
      setShowAddStock(false);
      setStockProductId('');
      setStockAmount(1);
      await loadDashboardData(true);
    } catch (error) {
      console.error('Update stock failed', error);
      toast.error('Failed to update stock');
    } finally {
      setActionBusy(false);
    }
  };

  // Loading state - only show if both are loading
  if ((kpiLoading && !hasLoaded) || (chartLoading && !hasLoaded)) {
    return (
      <div className="dashboard-container">
        <Sidebar />
        <div className="main-content">
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
            <div>Loading dashboard...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <Sidebar />
      <div className="main-content">
        <DashboardHeader onRefresh={handleManualRefresh} />

        {refreshing && (
          <div style={{ padding: '0.5rem 1.5rem', color: '#666', fontSize: '0.9rem' }}>
            Refreshing data...
          </div>
        )}

        <div className="dashboard-scroll-content">
          {/* KPI Grid - Now uses kpiLoading state */}
         <KpiGrid 
            stats={stats} 
            totalRevenueDisplay={totalRevenueDisplay} 
            rentalIncome={rentalIncome}
            dateRange={dateFilter}
            onDateFilterChange={handleDateFilterChange}
            startDate={startDate}
            endDate={endDate}
            onCustomRangeApply={handleCustomRangeApply}
            loading={kpiLoading}
           />

          {/* Charts Section - Now uses chartLoading state */}
          <div className="charts-grid">
            <RevenueChart 
              revenueData={revenueData} 
              dateFilter={dateFilter}
              startDate={startDate}
              endDate={endDate}
              loading={chartLoading}
            />

            <TopSellingList 
              topSelling={topSelling} 
              dateFilter={dateFilter}
              startDate={startDate}
              endDate={endDate}
              loading={chartLoading}
            />
          </div>

          {/* Bottom Section */}
          <div className="bottom-grid">
            <RecentOrdersTable 
              recentOrders={recentOrders} 
              ordersLimit={ordersLimit}
            />

            <div className="side-panels">
              <QuickActions onNewOrder={openNewOrderModal} onAddStock={openAddStockModal} />
              <SystemStatusCard />
            </div>
          </div>
        </div>

        <NewOrderModal
          show={showNewOrder}
          onClose={() => setShowNewOrder(false)}
          products={products}
          productsLoading={productsLoading}
          actionBusy={actionBusy}
          orderProductId={orderProductId}
          setOrderProductId={setOrderProductId}
          orderQty={orderQty}
          setOrderQty={setOrderQty}
          orderPayment={orderPayment}
          setOrderPayment={setOrderPayment}
          onSubmit={submitNewOrder}
        />

        <AddStockModal
          show={showAddStock}
          onClose={() => setShowAddStock(false)}
          products={products}
          productsLoading={productsLoading}
          actionBusy={actionBusy}
          stockProductId={stockProductId}
          setStockProductId={setStockProductId}
          stockAmount={stockAmount}
          setStockAmount={setStockAmount}
          onSubmit={submitAddStock}
        />
      </div>
    </div>
  );
};

export default AdminDashboard;