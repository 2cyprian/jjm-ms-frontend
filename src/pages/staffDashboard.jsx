import React, { useState, useEffect, useRef } from 'react';
import { 
  FiSearch, 
  FiShoppingCart, 
  FiPackage, 
  FiTool, 
  FiPlus,
  FiMinus,
  FiTrash2,
  FiCheckCircle,
  FiDollarSign,
  FiBox,
  FiRefreshCw,
  FiGrid,
  FiTag,
  FiUser,
  FiMail,
  FiPhone,
  FiClock,
  FiSave,
  FiFileText,
  FiEdit2,
} from 'react-icons/fi';
import Sidebar from '../components/Sidebar';
import StaffSalesDraftsModal from '../components/staffDashboard/StaffSalesDraftsModal';
import {
  getProducts,
  getServices,
  checkout,
  scanProduct,
  getDailySalesTotal,
  getStaffSaleDrafts,
  saveStaffSaleDraft,
  finalizeStaffSaleDraft,
} from '../utils/api';
import { useToast } from '../utils/toast';
import '../css/components/staffDashboard.css';

const getTodayDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const MANUAL_TOTAL_ITEM_ID = 'manual-sale-total';
const PAYMENT_METHODS = ['CASH', 'MOBILE', 'BANK'];

const normalizePaymentMethod = (method) => {
  const normalized = String(method || 'CASH').trim().toUpperCase();
  if (normalized === 'MPESA' || normalized === 'M-PESA') return 'MOBILE';
  return PAYMENT_METHODS.includes(normalized) ? normalized : 'CASH';
};

const StaffDashboard = () => {
  const [dailySales, setDailySales] = useState(0);
  const [dailySalesError, setDailySalesError] = useState('');
  const [selectedSaleDate, setSelectedSaleDate] = useState(getTodayDate);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [manualPriceEdit, setManualPriceEdit] = useState(null);
  const [manualPriceValue, setManualPriceValue] = useState('');
  const [drafts, setDrafts] = useState([]);
  const [showDraftsModal, setShowDraftsModal] = useState(false);
  const [activeDraftId, setActiveDraftId] = useState(null);
  const [cart, setCart] = useState([]);
  const [products, setProducts] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [itemType, setItemType] = useState('products');
  const scanInputRef = useRef(null);
  const toast = useToast();
  const toastError = toast.error;

  // Format currency with commas
  const formatCurrency = (amount) => {
    return Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  useEffect(() => {
    let active = true;
    getDailySalesTotal(selectedSaleDate)
      .then((data) => {
        if (active) {
          setDailySales(Number(data.total) || 0);
          setDailySalesError('');
        }
      })
      .catch((err) => {
        console.error('Error fetching daily sales total:', err);
        if (active) {
          setDailySalesError('Could not load sales for this date.');
        }
      });

    return () => {
      active = false;
    };
  }, [selectedSaleDate]);

  useEffect(() => {
    let active = true;
    getStaffSaleDrafts()
      .then((savedDrafts) => {
        if (active) setDrafts(Array.isArray(savedDrafts) ? savedDrafts : []);
      })
      .catch((err) => {
        console.error('Error loading sales drafts:', err);
        if (active) toastError('Could not load saved drafts.');
      });

    return () => {
      active = false;
    };
  }, [toastError]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const productsData = await getProducts();
        setProducts(Array.isArray(productsData) ? productsData : []);
      } catch (err) {
        console.error('Error fetching products:', err);
        setProducts([]);
      }
      
      try {
        const servicesData = await getServices();
        console.log('Loaded services in staff dashboard:', servicesData);
        setServices(Array.isArray(servicesData) ? servicesData : []);
      } catch (err) {
        console.error('Error fetching services:', err);
        setServices([]);
      }
    };
    loadData();
  }, []);

  const getPrice = (item) => {
    if (item.price !== undefined && item.price !== null) return Number(item.price);
    if (item.pricing_config?.base_price) return item.pricing_config.base_price;
    return 0;
  };

  const calculateTotal = () => {
    return cart.reduce((acc, item) => acc + (getPrice(item) * item.qty), 0);
  };

  const getDraftPayload = () => ({
    total_amount: calculateTotal(),
    sale_date: selectedSaleDate,
    payment_method: paymentMethod,
    items: cart.map((item) => ({
      id: String(item.id),
      name: item.name,
      type: item.type,
      qty: item.qty,
      price: getPrice(item),
      cart_key: item.cartKey,
      custom_price: Boolean(item.customPrice),
      base_price: item.basePrice ?? getPrice(item),
    })),
  });

  const refreshSalesTotal = async () => {
    try {
      const data = await getDailySalesTotal(selectedSaleDate);
      setDailySales(Number(data.total) || 0);
      setDailySalesError('');
    } catch (err) {
      console.error('Error refreshing daily sales total:', err);
      setDailySalesError('Could not load sales for this date.');
    }
  };

  const refreshDrafts = async () => {
    try {
      const savedDrafts = await getStaffSaleDrafts();
      setDrafts(Array.isArray(savedDrafts) ? savedDrafts : []);
    } catch (err) {
      console.error('Error refreshing sales drafts:', err);
      toast.error('Could not refresh saved drafts.');
    }
  };

  const currentItems = itemType === 'products' ? products : services;
  
  const filteredItems = currentItems.filter(item => {
    const matchesCategory = filterCategory === 'all' || item.category === filterCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const addToCart = (item, customPrice, selectedType, quantity = 1) => {
    const type = selectedType || (itemType === 'products' ? 'PRODUCT' : 'SERVICE');
    const price = customPrice ?? getPrice(item);
    const cartKey = `${type}_${item.id}_${price}`;
    setCart((currentCart) => {
      const existing = currentCart.find((cartItem) => cartItem.cartKey === cartKey);
      if (existing) {
        return currentCart.map((cartItem) => (
          cartItem.cartKey === cartKey
            ? { ...cartItem, qty: cartItem.qty + quantity }
            : cartItem
        ));
      }
      return [...currentCart, {
        ...item,
        price,
        qty: quantity,
        type,
        cartKey,
        customPrice: customPrice !== undefined && customPrice !== getPrice(item),
        basePrice: getPrice(item),
      }];
    });
    toast.success(`${item.name} added to cart`);
  };

  const openManualPriceInput = (item, cartKey = null) => {
    const type = cartKey ? item.type : (itemType === 'products' ? 'PRODUCT' : 'SERVICE');
    const targetKey = cartKey ? `cart_${cartKey}` : `catalog_${type}_${item.id}`;
    setManualPriceEdit({
      item,
      cartKey,
      type,
      targetKey,
      aggregateManualQuantity: false,
    });
    setManualPriceValue(String(cartKey ? item.price : getPrice(item)));
  };

  const closeManualPriceInput = () => {
    setManualPriceEdit(null);
    setManualPriceValue('');
  };

  const handleManualPriceModeChange = (aggregateManualQuantity) => {
    setManualPriceEdit((current) => ({ ...current, aggregateManualQuantity }));
    if (!manualPriceEdit) return;

    if (manualPriceEdit.cartKey) {
      const item = cart.find((cartItem) => cartItem.cartKey === manualPriceEdit.cartKey);
      if (item) {
        setManualPriceValue(String(
          aggregateManualQuantity ? item.price * item.qty : item.price
        ));
      }
    } else {
      setManualPriceValue(String(getPrice(manualPriceEdit.item)));
    }
  };

  const applyManualPrice = () => {
    const enteredPrice = Number(manualPriceValue);
    if (!Number.isFinite(enteredPrice) || enteredPrice <= 0) {
      toast.warning('Enter an amount greater than zero.');
      return;
    }

    const currentItem = manualPriceEdit.cartKey
      ? cart.find((item) => item.cartKey === manualPriceEdit.cartKey)
      : manualPriceEdit.item;
    const basePrice = Number(currentItem?.basePrice ?? getPrice(currentItem || {}));
    if (manualPriceEdit.aggregateManualQuantity && (!Number.isFinite(basePrice) || basePrice <= 0)) {
      toast.warning('A valid item unit price is required to calculate quantity.');
      return;
    }
    const quantity = manualPriceEdit.aggregateManualQuantity
      ? Math.max(1, Math.round(enteredPrice / basePrice))
      : 1;
    const unitPrice = manualPriceEdit.aggregateManualQuantity
      ? enteredPrice / quantity
      : enteredPrice;

    if (manualPriceEdit.cartKey) {
      setCart((currentCart) => {
        const editedItem = currentCart.find((item) => item.cartKey === manualPriceEdit.cartKey);
        if (!editedItem) return currentCart;

        const updatedItem = {
          ...editedItem,
          price: unitPrice,
          qty: manualPriceEdit.aggregateManualQuantity ? quantity : editedItem.qty,
          cartKey: `${editedItem.type}_${editedItem.id}_${unitPrice}`,
          customPrice: unitPrice !== editedItem.basePrice,
        };
        const matchingItem = currentCart.find((item) => (
          item.cartKey !== manualPriceEdit.cartKey && item.cartKey === updatedItem.cartKey
        ));

        if (matchingItem) {
          return currentCart
            .filter((item) => item.cartKey !== manualPriceEdit.cartKey)
            .map((item) => (
              item.cartKey === updatedItem.cartKey
                ? { ...item, qty: item.qty + updatedItem.qty }
                : item
            ));
        }

        return currentCart.map((item) => (
          item.cartKey === manualPriceEdit.cartKey ? updatedItem : item
        ));
      });
      toast.success(manualPriceEdit.aggregateManualQuantity
        ? `Manual total applied; quantity set to ${quantity}.`
        : 'Unit price updated.');
    } else {
      addToCart(manualPriceEdit.item, unitPrice, manualPriceEdit.type, quantity);
    }

    closeManualPriceInput();
  };

  const removeFromCart = (cartKey) => {
    setCart((currentCart) => currentCart.filter((item) => item.cartKey !== cartKey));
    if (manualPriceEdit?.cartKey === cartKey) closeManualPriceInput();
  };

  const updateQuantity = (cartKey, qty) => {
    if (qty <= 0) {
      removeFromCart(cartKey);
    } else {
      setCart((currentCart) => currentCart.map((item) => (
        item.cartKey === cartKey ? { ...item, qty } : item
      )));
    }
  };

  const handleScan = async (e) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;

    try {
      const data = await scanProduct(barcodeInput);
      addToCart(data);
      setBarcodeInput('');
      if (scanInputRef.current) scanInputRef.current.focus();
    } catch (err) {
      toast.error('Product not found!');
      setBarcodeInput('');
    }
  };

  const handleSaveDraft = async () => {
    const payload = getDraftPayload();
    if (!selectedSaleDate || selectedSaleDate > getTodayDate()) {
      toast.warning('Choose today or an earlier sale date.');
      return;
    }
    if (cart.length === 0) {
      toast.warning('Add an item before saving a draft.');
      return;
    }
    if (!Number.isFinite(payload.total_amount) || payload.total_amount <= 0) {
      toast.warning('Enter a total greater than zero.');
      return;
    }

    setLoading(true);
    try {
      const savedDraft = await saveStaffSaleDraft(payload, activeDraftId);
      setActiveDraftId(savedDraft.id);
      toast.success('Draft saved.');
      await refreshDrafts();
    } catch (err) {
      const msg = err?.response?.data?.detail || err?.message || 'Could not save draft.';
      toast.error(msg);
      console.error('Save draft error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDraft = (draft) => {
    const savedItems = Array.isArray(draft.items) ? draft.items : [];
    const items = savedItems.length > 0
      ? savedItems
      : [{
          id: MANUAL_TOTAL_ITEM_ID,
          name: 'Manual sale total',
          type: 'SERVICE',
          qty: 1,
          price: Number(draft.total_amount),
          cart_key: `SERVICE_${MANUAL_TOTAL_ITEM_ID}`,
        }];
    setActiveDraftId(draft.id);
    setSelectedSaleDate(draft.sale_date);
    setPaymentMethod(normalizePaymentMethod(draft.payment_method));
    closeManualPriceInput();
    setCart(items.map((item) => ({
      id: item.id,
      name: item.name,
      type: item.type,
      qty: Number(item.qty),
      price: Number(item.price),
      cartKey: item.cart_key || `${item.type}_${item.id}`,
      customPrice: Boolean(item.custom_price),
      basePrice: Number(item.base_price ?? item.price),
    })));
    setShowDraftsModal(false);
    toast.info('Draft opened. Save changes or complete the draft when ready.');
  };

  const handleStartNewSale = () => {
    setActiveDraftId(null);
    setCart([]);
    setPaymentMethod('CASH');
    closeManualPriceInput();
    setShowDraftsModal(false);
    toast.info('Started a new sale. Saved drafts remain available below.');
  };

  const handleCheckout = async () => {
    if (!selectedSaleDate || selectedSaleDate > getTodayDate()) {
      toast.warning('Choose today or an earlier sale date.');
      return;
    }
    if (cart.length === 0) {
      toast.warning('Cart is empty!');
      return;
    }

    setLoading(true);
    try {
      if (activeDraftId !== null) {
        const savedDraft = await saveStaffSaleDraft(getDraftPayload(), activeDraftId);
        await finalizeStaffSaleDraft(savedDraft.id);
        toast.success('Draft completed and recorded as a sale.');
      } else {
        const items = cart.map(i => ({
          type: i.type,
          id: String(i.id),
          quantity: i.qty,
          price: i.price,
          name: i.name,
          ...(i.type === 'PRODUCT' ? { product_id: String(i.id) } : { service_id: String(i.id) })
        }));

        const payload = {
          payment_method: paymentMethod,
          sale_date: selectedSaleDate,
          items,
        };
        await checkout(payload);
        toast.success('Order created successfully!');
      }

      setActiveDraftId(null);
      setCart([]);
      setPaymentMethod('CASH');
      closeManualPriceInput();
      await refreshSalesTotal();
      await refreshDrafts();
      if (scanInputRef.current) scanInputRef.current.focus();
    } catch (err) {
      const msg = err?.response?.data?.detail || err?.message || 'Could not record sale.';
      toast.error(msg);
      console.error('Sales entry error:', err);
    } finally {
      setLoading(false);
    }
  };

  const getCategories = () => {
    const cats = new Set(currentItems.map(item => item.category || 'Other').filter(Boolean));
    return ['All', ...Array.from(cats)];
  };
  
  const categories = getCategories();

  return (
    <div className="pos-dashboard">
      <Sidebar />
      
      <main className="pos-main">
        {/* Header */}
        <header className="pos-header">
          <div className="pos-header-left">
            <h2 className="pos-header-title">New Order</h2>
            <div className="pos-header-status">
              <span className="pos-header-status-dot"></span>
              <span className="pos-header-status-text">
                {cart.length > 0 ? `${cart.length} items in cart` : 'Ready to start'}
              </span>
            </div>
          </div>
        
          <div className="pos-header-actions">
            <button
              type="button"
              className="pos-drafts-trigger"
              onClick={() => setShowDraftsModal(true)}
              aria-label={`Open saved drafts, ${drafts.length} saved`}
              title="Saved drafts"
            >
              <FiFileText size={20} />
              <span className="pos-drafts-count">{drafts.length}</span>
            </button>
            <div className="pos-header-sales">
              <span>
                {dailySalesError
                  ? dailySalesError
                  : `Sales ${selectedSaleDate}: Tzs ${formatCurrency(dailySales)}`}
              </span>
            </div>
            <button className="pos-header-btn">
            </button>
            <div className="pos-header-avatar">
              <img src="https://ui-avatars.com/api/?name=Staff&background=4f46e5&color=fff" alt="Staff" />
            </div>
          </div>
        </header>

        {/* Content Grid */}
        <div className="pos-content-grid">
          {/* Left: Services/Products */}
          <section className="pos-left-section">
            {/* Type Toggle */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <button
                onClick={() => { setItemType('products'); setFilterCategory('all'); }}
                className={`pos-filter-btn ${itemType === 'products' ? 'active' : ''}`}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <FiPackage size={16} />
                Products ({products.length})
              </button>
              <button
                onClick={() => { setItemType('services'); setFilterCategory('all'); }}
                className={`pos-filter-btn ${itemType === 'services' ? 'active' : ''}`}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <FiTool size={16} />
                Services ({services.length})
              </button>
            </div>

            {/* Filters */}
            <div className="pos-filters">
              <div className="pos-filter-buttons">
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setFilterCategory(cat.toLowerCase())}
                    className={`pos-filter-btn ${filterCategory === cat.toLowerCase() || (cat === 'All' && filterCategory === 'all') ? 'active' : ''}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="pos-search-field">
                <FiSearch className="pos-search-icon" />
                <input
                  placeholder={itemType === 'products' ? 'Search products...' : 'Search services...'}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {/* Items Grid */}
            <div className="pos-grid">
              {filteredItems.length === 0 ? (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                  <FiBox size={48} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
                  <p>No {itemType} found</p>
                </div>
              ) : (
                filteredItems.map(item => (
                  <div
                    key={item.id}
                    onClick={() => addToCart(item)}
                    className="pos-card"
                  >
                    <div className="pos-card-header">
                      <div className="pos-card-icon">
                        {itemType === 'products' ? <FiPackage size={20} /> : <FiTool size={20} />}
                      </div>
                      <span className="pos-card-badge">
                        {item.category || (itemType === 'products' ? 'Product' : 'Service')}
                      </span>
                    </div>
                    <h3 className="pos-card-title">{item.name}</h3>
                    <p className="pos-card-description">{item.description || 'Premium quality item'}</p>
                    <div className="pos-card-footer">
                      <div>
                        <p className="pos-card-price-label">Price</p>
                        <p className="pos-card-price">Tzs {formatCurrency(getPrice(item))}</p>
                      </div>
                      <button
                        type="button"
                        className="pos-card-custom-price"
                        onClick={(event) => {
                          event.stopPropagation();
                          openManualPriceInput(item);
                        }}
                      >
                        Manual price
                      </button>
                    </div>
                    {manualPriceEdit?.targetKey === `catalog_${itemType === 'products' ? 'PRODUCT' : 'SERVICE'}_${item.id}` && (
                      <form
                        className="pos-inline-price-form"
                        onClick={(event) => event.stopPropagation()}
                        onSubmit={(event) => {
                          event.preventDefault();
                          applyManualPrice();
                        }}
                      >
                        <label htmlFor={`catalog-price-${item.id}`}>
                          {manualPriceEdit.aggregateManualQuantity
                            ? 'Manual total (TZS)'
                            : 'Manual unit price (TZS)'}
                        </label>
                        <input
                          id={`catalog-price-${item.id}`}
                          type="number"
                          min="0.01"
                          step="0.01"
                          autoFocus
                          value={manualPriceValue}
                          onChange={(event) => setManualPriceValue(event.target.value)}
                        />
                        <label className="pos-manual-price-mode">
                          <input
                            type="checkbox"
                            checked={manualPriceEdit.aggregateManualQuantity}
                            onChange={(event) => handleManualPriceModeChange(event.target.checked)}
                          />
                          Use total to calculate quantity
                        </label>
                        {manualPriceEdit.aggregateManualQuantity && (
                          <small className="pos-manual-price-help">
                            Quantity is rounded from total ÷ Tzs {formatCurrency(getPrice(item))};
                            the entered total stays unchanged.
                          </small>
                        )}
                        <div className="pos-inline-price-actions">
                          <button type="submit" disabled={!manualPriceValue || Number(manualPriceValue) <= 0}>
                            Add to cart
                          </button>
                          <button type="button" onClick={closeManualPriceInput}>
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Right: Cart */}
          <aside className="pos-right-section">
            <div className="pos-right-inner">
              {/* Cart Items */}
              <div className="pos-section">
                <div className="pos-section-header">
                  <FiShoppingCart className="pos-section-icon" />
                  <h4 className="pos-section-title">Selected Items</h4>
                  <span className="pos-section-badge">{cart.length} Items</span>
                </div>
                <div className="pos-cart-items">
                  {cart.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                      <FiShoppingCart size={48} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
                      <p>Your cart is empty</p>
                      <span style={{ fontSize: '0.85rem' }}>Add items from the left panel</span>
                    </div>
                  ) : (
                    cart.map(item => (
                      <div key={item.cartKey || item.id} className="pos-cart-item">
                        <div className="pos-cart-item-info">
                          <h5 className="pos-cart-item-name">{item.name}</h5>
                          <div className="pos-cart-item-details">
                            <span>Qty:</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              {item.id === MANUAL_TOTAL_ITEM_ID ? (
                                <span>1</span>
                              ) : (
                                <>
                                  <button 
                                    onClick={() => updateQuantity(item.cartKey, item.qty - 1)}
                                    style={{ 
                                      width: '24px', height: '24px', 
                                      border: '1px solid var(--border-regular)', 
                                      borderRadius: '4px',
                                      background: 'transparent',
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center'
                                    }}
                                  >
                                    <FiMinus size={12} />
                                  </button>
                                  <input 
                                    type='number' 
                                    min='1' 
                                    value={item.qty} 
                                    onChange={(e) => updateQuantity(item.cartKey, parseInt(e.target.value) || 1)} 
                                    className="pos-cart-item-qty-input" 
                                  />
                                  <button 
                                    onClick={() => updateQuantity(item.cartKey, item.qty + 1)}
                                    style={{ 
                                      width: '24px', height: '24px', 
                                      border: '1px solid var(--border-regular)', 
                                      borderRadius: '4px',
                                      background: 'transparent',
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center'
                                    }}
                                  >
                                    <FiPlus size={12} />
                                  </button>
                                </>
                              )}
                            </div>
                            <span>•</span>
                            <span>Tzs {formatCurrency(item.price)} each</span>
                            {item.customPrice && <span className="pos-custom-price-label">Custom</span>}
                          </div>
                          {manualPriceEdit?.targetKey === `cart_${item.cartKey}` && (
                            <form
                              className="pos-inline-price-form"
                              onSubmit={(event) => {
                                event.preventDefault();
                                applyManualPrice();
                              }}
                            >
                              <label htmlFor={`cart-price-${item.cartKey}`}>
                                {manualPriceEdit.aggregateManualQuantity
                                  ? 'Manual total (TZS)'
                                  : 'Manual unit price (TZS)'}
                              </label>
                              <input
                                id={`cart-price-${item.cartKey}`}
                                type="number"
                                min="0.01"
                                step="0.01"
                                autoFocus
                                value={manualPriceValue}
                                onChange={(event) => setManualPriceValue(event.target.value)}
                              />
                              <label className="pos-manual-price-mode">
                                <input
                                  type="checkbox"
                                  checked={manualPriceEdit.aggregateManualQuantity}
                                  onChange={(event) => handleManualPriceModeChange(event.target.checked)}
                                />
                                Use total to calculate quantity
                              </label>
                              {manualPriceEdit.aggregateManualQuantity && (
                                <small className="pos-manual-price-help">
                                  Quantity is rounded from total ÷ Tzs {formatCurrency(item.basePrice ?? getPrice(item))};
                                  the entered total stays unchanged.
                                </small>
                              )}
                              <div className="pos-inline-price-actions">
                                <button type="submit" disabled={!manualPriceValue || Number(manualPriceValue) <= 0}>
                                  Apply price
                                </button>
                                <button type="button" onClick={closeManualPriceInput}>
                                  Cancel
                                </button>
                              </div>
                            </form>
                          )}
                        </div>
                        <div className="pos-cart-item-actions">
                          <p className="pos-cart-item-total">Tzs {formatCurrency(item.price * item.qty)}</p>
                          <div className="pos-cart-item-buttons">
                            <button
                              type="button"
                              className="pos-cart-item-edit-price"
                              onClick={() => openManualPriceInput(item, item.cartKey)}
                            >
                              <FiEdit2 size={13} />
                              Manual price
                            </button>
                            <button onClick={() => removeFromCart(item.cartKey)} className="pos-cart-item-remove">
                              <FiTrash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Summary & Checkout */}
            <div className="pos-summary">
              <label className="pos-sale-date">
                Sale date
                <input
                  type="date"
                  value={selectedSaleDate}
                  max={getTodayDate()}
                  onChange={(e) => setSelectedSaleDate(e.target.value)}
                />
              </label>

              <label className="pos-payment-method">
                Payment method
                <select
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                  disabled={loading}
                >
                  <option value="CASH">Cash</option>
                  <option value="MOBILE">Mobile</option>
                  <option value="BANK">Bank</option>
                </select>
              </label>

              <div className="pos-summary-row">
                <span>Subtotal</span>
                <span className="pos-summary-row-value">
                  Tzs {formatCurrency(calculateTotal())}
                </span>
              </div>
              <div className="pos-summary-total">
                <span className="pos-summary-total-label">Total Amount</span>
                <span className="pos-summary-total-amount">
                  Tzs {formatCurrency(calculateTotal())}
                </span>
              </div>
              <div className="pos-checkout-actions">
                <button 
                  onClick={handleSaveDraft}
                  disabled={loading || cart.length === 0} 
                  className="pos-btn pos-btn-draft"
                >
                  <FiSave size={16} />
                  {activeDraftId === null ? 'Save as Draft' : 'Update Draft'}
                </button>
                <button 
                  onClick={handleCheckout} 
                  disabled={
                    loading ||
                    cart.length === 0
                  } 
                  className="pos-btn pos-btn-checkout"
                >
                  {loading ? (
                    <>
                      <FiRefreshCw className="spin" size={16} />
                      Processing...
                    </>
                  ) : (
                    <>
                      <FiCheckCircle size={16} />
                      {activeDraftId !== null
                        ? 'Complete Sale'
                        : 'Checkout'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>
      <StaffSalesDraftsModal
        open={showDraftsModal}
        drafts={drafts}
        formatCurrency={formatCurrency}
        canStartNewSale={activeDraftId !== null}
        onClose={() => setShowDraftsModal(false)}
        onOpenDraft={handleOpenDraft}
        onStartNewSale={handleStartNewSale}
      />
    </div>
  );
};

export default StaffDashboard;