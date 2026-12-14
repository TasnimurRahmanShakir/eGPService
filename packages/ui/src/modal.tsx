'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
  className?: string;
  closeOnBackdropClick?: boolean;
}

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = '540px',
  className = '',
  closeOnBackdropClick = true
}: ModalProps) {
  const overlayRef = React.useRef<HTMLDivElement>(null);
  const cardRef = React.useRef<HTMLDivElement>(null);
  const isMouseDownOnOverlayRef = React.useRef(false);
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = React.useId();

  useEffect(() => {
    if (!isOpen) return;
    const previousActive = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';

    // Move focus inside modal on open
    requestAnimationFrame(() => {
      cardRef.current?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && cardRef.current) {
        const focusables = cardRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
      previousActive?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    isMouseDownOnOverlayRef.current = (e.target === overlayRef.current);
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (closeOnBackdropClick && isMouseDownOnOverlayRef.current && e.target === overlayRef.current) {
      onClose();
    }
    isMouseDownOnOverlayRef.current = false;
  };

  return createPortal(
    <div
      ref={overlayRef}
      className="ui-modal-overlay"
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        background: 'rgba(7, 11, 22, 0.8)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '1rem',
        boxSizing: 'border-box'
      }}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={`ui-modal-card ${className}`}
        style={{
          maxWidth: `min(${maxWidth}, 100%)`,
          width: '100%',
          margin: '0 auto',
          maxHeight: '92dvh',
          overflowY: 'auto',
          background: 'var(--surface, #FFFFFF)',
          borderRadius: 'var(--radius-dialog, 14px)',
          boxShadow: 'var(--shadow-md)',
          border: '1px solid var(--border, #E2E8F0)',
          padding: '1.75rem',
          position: 'relative',
          boxSizing: 'border-box',
          color: 'var(--foreground, #1F2937)',
          outline: 'none',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '1.25rem',
            right: '1.25rem',
            width: '32px',
            height: '32px',
            borderRadius: 'var(--radius-control, 8px)',
            background: 'var(--surface-subtle, #F1F5F9)',
            border: '1px solid var(--border, #E2E8F0)',
            color: 'var(--muted-foreground, #64748B)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.9rem',
            fontWeight: 600,
            lineHeight: 1,
            zIndex: 10,
            transition: 'all 0.15s ease'
          }}
          aria-label="Close modal"
        >
          ✕
        </button>

        {title && (
          <div style={{ marginBottom: '1.25rem', paddingRight: '2.5rem' }}>
            <h3 id={titleId} style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--foreground, #1F2937)' }}>{title}</h3>
            {subtitle && (
              <p style={{ fontSize: '0.825rem', color: 'var(--muted-foreground, #64748B)', marginTop: '0.2rem' }}>
                {subtitle}
              </p>
            )}
          </div>
        )}

        <div>{children}</div>
      </div>
    </div>,
    document.body
  );
}
