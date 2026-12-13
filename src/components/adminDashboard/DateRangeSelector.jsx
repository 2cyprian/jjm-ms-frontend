import React, { useState } from 'react';

const DateRangeSelector = ({
  dateFilter,
  onDateFilterChange,
  startDate,
  endDate,
  onCustomRangeApply,
}) => {
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const [tempStartDate, setTempStartDate] = useState(startDate || '');
  const [tempEndDate, setTempEndDate] = useState(endDate || '');
  const [error, setError] = useState('');

  const dateOptions = [
    { value: 'today', label: 'Today' },
    { value: 'last_7_days', label: 'Last 7 Days' },
    { value: 'last_30_days', label: 'Last 30 Days' },
    { value: 'last_90_days', label: 'Last 90 Days' },
    { value: 'custom', label: 'Custom Range' },
  ];

  const openCustomPicker = () => {
    setTempStartDate(startDate || tempStartDate);
    setTempEndDate(endDate || startDate || tempEndDate);
    setShowCustomPicker(true);
    setError('');
  };

  const handleSelectChange = (value) => {
    if (value === 'custom') {
      openCustomPicker();
      return;
    }

    setShowCustomPicker(false);
    onDateFilterChange(value);
  };

  const handleApplyCustomRange = () => {
    if (!tempStartDate || !tempEndDate) {
      setError('Both start and end dates are required.');
      return;
    }

    if (tempStartDate > tempEndDate) {
      setError('Start date must be before or equal to end date.');
      return;
    }

    const start = Date.parse(`${tempStartDate}T00:00:00Z`);
    const end = Date.parse(`${tempEndDate}T00:00:00Z`);
    if ((end - start) / (1000 * 60 * 60 * 24) > 365) {
      setError('Date range cannot exceed 365 days.');
      return;
    }

    setShowCustomPicker(false);
    onCustomRangeApply(tempStartDate, tempEndDate);
  };

  const handleCancel = () => {
    setShowCustomPicker(false);
    setError('');
    setTempStartDate(startDate || '');
    setTempEndDate(endDate || '');
  };

  return (
    <div className="date-range-selector">
      <select
        value={showCustomPicker ? 'custom' : dateFilter}
        onChange={(event) => handleSelectChange(event.target.value)}
        className="date-filter-select"
      >
        {dateOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {dateFilter === 'custom' && !showCustomPicker && (
        <button
          type="button"
          className="date-filter-edit"
          onClick={openCustomPicker}
        >
          Change range
        </button>
      )}

      {showCustomPicker && (
        <div
          className="custom-date-picker"
          style={{
            position: 'absolute',
            top: '100%',
            right: 0,
            marginTop: '0.5rem',
            padding: '1rem',
            background: 'white',
            border: '1px solid #ddd',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 1000,
            minWidth: '280px',
          }}
        >
          {[
            ['dashboard-custom-start-date', 'Start Date', tempStartDate, setTempStartDate],
            ['dashboard-custom-end-date', 'End Date', tempEndDate, setTempEndDate],
          ].map(([id, label, value, setValue]) => (
            <div key={id} style={{ marginBottom: '0.75rem' }}>
              <label
                htmlFor={id}
                style={{
                  display: 'block',
                  fontSize: '0.85rem',
                  marginBottom: '0.25rem',
                  color: '#555',
                }}
              >
                {label}
              </label>
              <input
                id={id}
                type="date"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '0.9rem',
                }}
              />
            </div>
          ))}
          {error && (
            <div
              style={{
                padding: '0.5rem',
                marginBottom: '0.75rem',
                background: '#fee',
                color: '#c33',
                fontSize: '0.85rem',
                borderRadius: '4px',
              }}
            >
              {error}
            </div>
          )}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={handleApplyCustomRange}
              style={{
                flex: 1,
                padding: '0.5rem',
                background: '#4f46e5',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.9rem',
                fontWeight: '600',
              }}
            >
              Apply
            </button>
            <button
              type="button"
              onClick={handleCancel}
              style={{
                flex: 1,
                padding: '0.5rem',
                background: '#f3f4f6',
                color: '#555',
                border: '1px solid #ddd',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.9rem',
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DateRangeSelector;
