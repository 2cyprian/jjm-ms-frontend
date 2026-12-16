import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FiAlertTriangle } from 'react-icons/fi';
import Button from '../components/Button';
import { ConfirmationContext } from './confirmationContext';
import '../css/components/confirmation.css';

const ConfirmationDialog = ({ request, onResolve }) => {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onResolve(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onResolve]);

  return (
    <div
      className="confirmation-overlay"
      onMouseDown={() => onResolve(false)}
    >
      <section
        className="confirmation-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirmation-dialog-title"
        aria-describedby="confirmation-dialog-message"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className={`confirmation-icon ${request.tone}`}>
          <FiAlertTriangle size={22} />
        </div>
        <h2 id="confirmation-dialog-title">{request.title}</h2>
        <p id="confirmation-dialog-message">{request.message}</p>
        <div className="confirmation-actions">
          <Button variant="secondary" onClick={() => onResolve(false)}>
            {request.cancelLabel}
          </Button>
          <Button
            variant={request.tone === 'danger' ? 'danger' : 'primary'}
            onClick={() => onResolve(true)}
            autoFocus
          >
            {request.confirmLabel}
          </Button>
        </div>
      </section>
    </div>
  );
};

export const ConfirmationProvider = ({ children }) => {
  const [request, setRequest] = useState(null);
  const resolverRef = useRef(null);

  const confirm = useCallback((options) => new Promise((resolve) => {
    resolverRef.current?.(false);
    resolverRef.current = resolve;
    setRequest({
      title: options.title || 'Are you sure?',
      message: options.message || 'Please confirm this action.',
      confirmLabel: options.confirmLabel || 'Confirm',
      cancelLabel: options.cancelLabel || 'Cancel',
      tone: options.tone || 'warning',
    });
  }), []);

  const resolveConfirmation = useCallback((confirmed) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setRequest(null);
    resolve?.(confirmed);
  }, []);

  useEffect(() => () => resolverRef.current?.(false), []);

  return (
    <ConfirmationContext.Provider value={confirm}>
      {children}
      {request && (
        <ConfirmationDialog request={request} onResolve={resolveConfirmation} />
      )}
    </ConfirmationContext.Provider>
  );
};
