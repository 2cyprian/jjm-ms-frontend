import React, { useState, useEffect } from 'react';
import { FiEdit2, FiRefreshCw, FiSearch, FiTag, FiTrash2 } from 'react-icons/fi';
import {
  getServices,
  getServiceCategories,
  createServiceCategory,
  updateServiceCategory,
  deleteServiceCategory,
  createService,
  updateService,
  deleteService,
} from '../utils/api';
import { useToast } from '../utils/toast';
import { useConfirmation } from '../utils/useConfirmation';
import Sidebar from '../components/Sidebar';
import Button from '../components/Button';
import ServiceForm from '../components/adminDashboard/ServiceForm';
import ServiceCategoryForm from '../components/adminDashboard/ServiceCategoryForm';
import ServiceTable from '../components/adminDashboard/ServiceTable';
import '../css/components/inventory.css';
import '../css/components/expenseCategories.css';

const AdminServices = () => {
  const [activeTab, setActiveTab] = useState('services');
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [categoriesRefreshing, setCategoriesRefreshing] = useState(false);
  const [categoriesLoadError, setCategoriesLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [categorySaving, setCategorySaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categorySearchTerm, setCategorySearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [currentCategory, setCurrentCategory] = useState(null);
  const [categoryFormData, setCategoryFormData] = useState({
    name: '',
    is_default: false,
  });
  const [currentService, setCurrentService] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    category: 'printing',
    description: '',
    field_schema: {
      fields: []
    },
    pricing_config: {
      model: 'fixed',
      base_price: 0
    }
  });
  const toast = useToast();
  const confirm = useConfirmation();

  useEffect(() => {
    let isActive = true;
    getServices()
      .then((data) => {
        if (isActive) setServices(data || []);
      })
      .catch((err) => {
        if (isActive) {
          console.error('Error fetching services:', err);
          toast.error('Failed to load services');
        }
      })
      .finally(() => {
        if (isActive) setLoading(false);
      });

    getServiceCategories()
      .then((data) => {
        if (isActive) {
          setCategories(data);
          setCategoriesLoadError('');
        }
      })
      .catch((err) => {
        if (isActive) {
          console.error('Error fetching service categories:', err);
          const message = err?.response?.data?.detail || err?.message || 'Failed to load service categories';
          setCategoriesLoadError(message);
          toast.error(message);
        }
      })
      .finally(() => {
        if (isActive) setCategoriesLoaded(true);
      });

    return () => {
      isActive = false;
    };
  }, [toast]);

  const handleAddService = () => {
    setCurrentService(null);
    setFormData({
      name: '',
      category: categories.find(category => category.is_default)?.name || 'printing',
      description: '',
      field_schema: {
        fields: []
      },
      pricing_config: {
        model: 'fixed',
        base_price: 0
      }
    });
    setShowModal(true);
  };

  const handleOpenCategoryModal = () => {
    setCurrentCategory(null);
    setCategoryFormData({ name: '', is_default: false });
    setShowCategoryModal(true);
  };

  const handleEditCategory = (category) => {
    setCurrentCategory(category);
    setCategoryFormData({
      name: category.name,
      is_default: category.is_default,
    });
    setShowCategoryModal(true);
  };

  const handleRefreshCategories = async () => {
    setCategoriesRefreshing(true);
    try {
      const data = await getServiceCategories();
      setCategories(data);
      setCategoriesLoaded(true);
      setCategoriesLoadError('');
    } catch (err) {
      console.error('Error fetching service categories:', err);
      const message = err?.response?.data?.detail || err?.message || 'Failed to load service categories';
      setCategoriesLoadError(message);
      toast.error(message);
    } finally {
      setCategoriesRefreshing(false);
    }
  };

  const handleShowCategories = () => {
    setActiveTab('categories');
    handleRefreshCategories();
  };

  const handleCategoryInputChange = (event) => {
    const { name, value, checked, type } = event.target;
    setCategoryFormData(current => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSaveCategory = async (event) => {
    event.preventDefault();
    const name = categoryFormData.name.trim();
    if (!name) {
      toast.error('Category name is required');
      return;
    }

    setCategorySaving(true);
    try {
      const savedCategory = currentCategory
        ? await updateServiceCategory(currentCategory.id, {
            name,
            is_default: categoryFormData.is_default,
          })
        : await createServiceCategory(name, categoryFormData.is_default);

      setCategories(current => {
        const updated = currentCategory
          ? current.map(category => category.id === savedCategory.id
              ? savedCategory
              : { ...category, is_default: savedCategory.is_default ? false : category.is_default })
          : [
              ...current.map(category => ({
                ...category,
                is_default: categoryFormData.is_default ? false : category.is_default,
              })),
              savedCategory,
            ];
        return updated.sort((a, b) => {
        if (a.is_default !== b.is_default) return a.is_default ? -1 : 1;
        return a.name.localeCompare(b.name);
        });
      });

      if (currentCategory && currentCategory.name !== savedCategory.name) {
        setServices(current => current.map(service =>
          service.branch_id === savedCategory.branch_id &&
          service.category?.toLowerCase() === currentCategory.name.toLowerCase()
            ? { ...service, category: savedCategory.name }
            : service
        ));
        if (categoryFilter.toLowerCase() === currentCategory.name.toLowerCase()) {
          setCategoryFilter(savedCategory.name);
        }
      }

      setShowCategoryModal(false);
      setCurrentCategory(null);
      toast.success(`Service category ${currentCategory ? 'updated' : 'created'}`);
    } catch (err) {
      console.error('Error saving service category:', err);
      toast.error(err?.response?.data?.detail || err?.message || 'Failed to save service category');
    } finally {
      setCategorySaving(false);
    }
  };

  const handleDeleteCategory = async (category) => {
    const confirmed = await confirm({
      title: 'Delete service category?',
      message: `Delete "${category.name}"? Categories assigned to services cannot be deleted.`,
      confirmLabel: 'Delete category',
      tone: 'danger',
    });
    if (!confirmed) return;

    setCategorySaving(true);
    try {
      const result = await deleteServiceCategory(category.id);
      setCategories(current => {
        const remaining = current.filter(item => item.id !== category.id);
        return result.default_category_id
          ? remaining.map(item => ({
              ...item,
              is_default: item.id === result.default_category_id,
            }))
          : remaining;
      });
      if (categoryFilter.toLowerCase() === category.name.toLowerCase()) {
        setCategoryFilter('all');
      }
      toast.success('Service category deleted');
    } catch (err) {
      console.error('Error deleting service category:', err);
      toast.error(err?.response?.data?.detail || err?.message || 'Failed to delete service category');
    } finally {
      setCategorySaving(false);
    }
  };

  const handleEditService = (service) => {
    setCurrentService(service);
    setFormData({
      name: service.name || '',
      category: service.category || 'printing',
      description: service.description || '',
      field_schema: service.field_schema || {
        fields: []
      },
      pricing_config: service.pricing_config || {
        model: 'fixed',
        base_price: 0
      }
    });
    setShowModal(true);
  };

  const handleDeleteService = async (serviceId) => {
    const confirmed = await confirm({
      title: 'Delete service?',
      message: 'This service will be permanently deleted.',
      confirmLabel: 'Delete service',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await deleteService(serviceId);
      setServices(services.filter(s => s.id !== serviceId));
      toast.success('Service deleted successfully');
    } catch (err) {
      console.error("Error deleting service:", err);
      toast.error("Failed to delete service");
    }
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Service name is required');
      return;
    }

    setLoading(true);
    try {
      // Prepare data for API - convert empty price to 0
      const submitData = {
        ...formData,
        pricing_config: {
          model: formData.pricing_config.model,
          base_price: formData.pricing_config.base_price === '' || isNaN(formData.pricing_config.base_price)
            ? 0
            : parseFloat(formData.pricing_config.base_price)
        }
      };

      if (currentService) {
        await updateService(currentService.id, submitData);
        setServices(services.map(s => s.id === currentService.id ? { ...currentService, ...submitData } : s));
        toast.success('Service updated successfully');
      } else {
        const newService = await createService(submitData);
        setServices([...services, newService]);
        toast.success('Service created successfully');
      }
      setShowModal(false);
    } catch (err) {
      console.error("Error saving service:", err);
      toast.error("Failed to save service");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name.startsWith('pricing_')) {
      const pricingField = name.replace('pricing_', '');
      // For price field, allow empty string but don't parse it yet
      const fieldValue = pricingField === 'base_price'
        ? (value === '' ? '' : value)
        : value;
      
      setFormData({
        ...formData,
        pricing_config: {
          ...formData.pricing_config,
          [pricingField]: fieldValue
        }
      });
    } else if (name.startsWith('field_schema_')) {
      // Placeholder for field_schema changes
    } else {
      setFormData({
        ...formData,
        [name]: value
      });
    }
  };

  const filteredServices = services.filter(service => {
    const matchesSearch = service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (service.description && service.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = categoryFilter === 'all' ||
      service.category?.toLowerCase() === categoryFilter.toLowerCase();
    return matchesSearch && matchesCategory;
  });
  const filteredCategories = categories.filter(category =>
    category.name.toLowerCase().includes(categorySearchTerm.toLowerCase())
  );

  if (loading && services.length === 0) {
    return <div className="flex items-center justify-center h-screen">Loading services...</div>;
  }

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="main-content">
        <div
          className="tab-bar"
          style={{ display: 'flex', gap: '12px', borderBottom: '1px solid var(--border)', marginBottom: '24px' }}
        >
          <button
            type="button"
            className={`tab-button ${activeTab === 'services' ? 'active' : ''}`}
            onClick={() => setActiveTab('services')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 16px',
              border: 'none',
              borderBottom: activeTab === 'services' ? '2px solid var(--primary)' : '2px solid transparent',
              backgroundColor: 'transparent',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: activeTab === 'services' ? '600' : '500',
              color: activeTab === 'services' ? 'var(--primary)' : 'var(--text-secondary)',
            }}
          >
            Services
          </button>
          <button
            type="button"
            className={`tab-button ${activeTab === 'categories' ? 'active' : ''}`}
            onClick={handleShowCategories}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 16px',
              border: 'none',
              borderBottom: activeTab === 'categories' ? '2px solid var(--primary)' : '2px solid transparent',
              backgroundColor: 'transparent',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: activeTab === 'categories' ? '600' : '500',
              color: activeTab === 'categories' ? 'var(--primary)' : 'var(--text-secondary)',
            }}
          >
            <FiTag size={16} />
            Categories
          </button>
        </div>

        {activeTab === 'services' && (
          <>
            <div className="dashboard-header">
              <div className="header-left">
                <h2>Services</h2>
                <div className="subtitle">Manage your service offerings</div>
              </div>
              <div className="header-actions">
                <div className="search-box">
                  <span className="material-symbols-outlined search-icon">search</span>
                  <input
                    type="text"
                    placeholder="Search services..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <select
                  aria-label="Filter services by category"
                  className="filter-select"
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                  style={{ padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '14px' }}
                >
                  <option value="all">All categories</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.name}>{category.name}</option>
                  ))}
                </select>
                <Button
                  variant="primary"
                  onClick={handleAddService}
                  icon="add"
                  disabled={!categoriesLoaded}
                >
                  Add Service
                </Button>
              </div>
            </div>

            <ServiceTable
              services={filteredServices}
              onEdit={handleEditService}
              onDelete={handleDeleteService}
            />
          </>
        )}

        {activeTab === 'categories' && (
          <>
            <div className="dashboard-header">
              <div className="header-left">
                <h2>Service Categories</h2>
                <div className="subtitle">Organize services by category</div>
              </div>
              <div className="header-actions">
                <div className="search-box">
                  <FiSearch className="search-icon" />
                  <input
                    type="text"
                    placeholder="Search categories..."
                    value={categorySearchTerm}
                    onChange={(event) => setCategorySearchTerm(event.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={handleRefreshCategories}
                  disabled={categoriesRefreshing}
                  aria-label="Refresh service categories"
                >
                  <FiRefreshCw className={categoriesRefreshing ? 'spin' : ''} />
                  Refresh
                </button>
                <Button
                  variant="primary"
                  onClick={handleOpenCategoryModal}
                  icon="add"
                  disabled={!categoriesLoaded || categoriesRefreshing || categorySaving}
                >
                  New Category
                </Button>
              </div>
            </div>

            <div className="expense-categories-card">
              {categoriesRefreshing ? (
                <div className="categories-empty">Loading service categories...</div>
              ) : categoriesLoadError ? (
                <div className="categories-empty">
                  <h3 className="empty-title">Could not load categories</h3>
                  <p className="empty-message">{categoriesLoadError}</p>
                  <button
                    type="button"
                    className="btn-cancel"
                    onClick={handleRefreshCategories}
                  >
                    Try again
                  </button>
                </div>
              ) : filteredCategories.length > 0 ? (
                <table className="categories-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Services</th>
                      <th>Default</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCategories.map(category => (
                      <tr key={category.id}>
                        <td>
                          <div className="category-name">
                            <div className="category-icon"><FiTag size={18} /></div>
                            <span>{category.name}</span>
                          </div>
                        </td>
                        <td>
                          {services.filter(service =>
                            service.branch_id === category.branch_id &&
                            service.category?.toLowerCase() === category.name.toLowerCase()
                          ).length}
                        </td>
                        <td>
                          <span className={`category-badge ${category.is_default ? 'active' : 'inactive'}`}>
                            {category.is_default ? 'Default' : '—'}
                          </span>
                        </td>
                        <td>
                          <div className="category-actions">
                            <button
                              className="action-button"
                              type="button"
                              onClick={() => handleEditCategory(category)}
                              disabled={categorySaving || categoriesRefreshing}
                              title="Edit category"
                            >
                              <FiEdit2 size={18} />
                            </button>
                            <button
                              className="action-button danger"
                              type="button"
                              onClick={() => handleDeleteCategory(category)}
                              disabled={categorySaving || categoriesRefreshing}
                              title="Delete category"
                            >
                              <FiTrash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : categories.length > 0 ? (
                <div className="categories-empty">
                  <FiTag size={48} className="empty-icon" />
                  <h3 className="empty-title">No matching categories</h3>
                  <p className="empty-message">Try a different search term.</p>
                </div>
              ) : (
                <div className="categories-empty">
                  <FiTag size={48} className="empty-icon" />
                  <h3 className="empty-title">No categories yet</h3>
                  <p className="empty-message">Create a category to organize your services.</p>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {showModal && activeTab === 'services' && (
        <ServiceForm
          currentService={currentService}
          formData={formData}
          categories={categories}
          loading={loading}
          onInputChange={handleInputChange}
          onSubmit={handleSaveService}
          onClose={() => setShowModal(false)}
        />
      )}
      {showCategoryModal && activeTab === 'categories' && (
        <ServiceCategoryForm
          currentCategory={currentCategory}
          formData={categoryFormData}
          loading={categorySaving}
          onInputChange={handleCategoryInputChange}
          onSubmit={handleSaveCategory}
          onClose={() => setShowCategoryModal(false)}
        />
      )}
    </div>
  );
};

export default AdminServices;
