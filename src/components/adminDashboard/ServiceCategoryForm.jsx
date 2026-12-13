import React from 'react';
import { FiCheckCircle, FiLoader, FiTag, FiX } from 'react-icons/fi';
import '../../css/components/form.css';

const ServiceCategoryForm = ({
  currentCategory,
  formData,
  loading,
  onInputChange,
  onSubmit,
  onClose,
}) => (
  <div className="modal-overlay" onClick={onClose}>
    <div className="form-modal" onClick={(event) => event.stopPropagation()}>
      <div className="form-modal-header">
        <div>
          <h2 className="form-modal-title">
            {currentCategory ? 'Edit Service Category' : 'New Service Category'}
          </h2>
          <p className="form-modal-subtitle">
            {currentCategory
              ? `Update ${currentCategory.name} and its default setting.`
              : "Create a category for this branch's services."}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="form-modal-close"
          aria-label="Close form"
        >
          <FiX size={24} />
        </button>
      </div>

      <form onSubmit={onSubmit} className="form-content">
        <div className="form-section">
          <div className="form-section-header">
            <h3>Category details</h3>
          </div>
          <div className="form-field">
            <label htmlFor="service-category-name" className="form-label">
              Category name <span className="required">*</span>
            </label>
            <input
              id="service-category-name"
              name="name"
              type="text"
              value={formData.name}
              onChange={onInputChange}
              placeholder="e.g., Signage"
              className="form-input"
              maxLength={100}
              disabled={loading}
              required
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              name="is_default"
              type="checkbox"
              checked={formData.is_default}
              onChange={onInputChange}
              disabled={loading}
            />
            Make this the default category for new services
          </label>
        </div>

        <div className="form-actions">
          <button type="button" className="btn-cancel" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? (
              <>
                <FiLoader size={16} className="spin" />
                Saving...
              </>
            ) : (
              <>
                <FiCheckCircle size={16} />
                {currentCategory ? 'Update Category' : 'Create Category'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  </div>
);

export default ServiceCategoryForm;
