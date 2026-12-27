'use client';

import React, { useEffect, useState } from 'react';
import { Smartphone, Share, PlusSquare, MoreVertical, Download } from 'lucide-react';
import { Modal, Button } from '@egp/ui';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallAppMenuButton({ onAfterClick }: { onAfterClick?: () => void }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isMac, setIsMac] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent;
    const isIpadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    const iosDevice = (/iPad|iPhone|iPod/.test(ua) || isIpadOs) && !(window as unknown as { MSStream?: unknown }).MSStream;
    const macDesktop = /Macintosh/i.test(ua) && !iosDevice;
    setIsIos(iosDevice);
    setIsMac(macDesktop);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
      setShowGuideModal(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (isStandalone) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      onAfterClick?.();
      return;
    }

    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className="sidebar-install-btn"
        aria-label="Install Mobile App"
      >
        <Download size={16} />
        <span className="sidebar-text-hide">Install App</span>
      </button>

      <Modal
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        title="Install eGP Admin App"
        subtitle={
          isIos
            ? 'Add to your iPhone / iPad Home Screen'
            : isMac
            ? 'Add to your Mac Dock'
            : 'Install on your device'
        }
        maxWidth="440px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.75rem 1rem',
              backgroundColor: '#F0FDF4',
              border: '1px solid #BBF7D0',
              borderRadius: '10px',
              color: '#065F46',
              fontSize: '0.85rem',
            }}
          >
            <Smartphone size={20} style={{ flexShrink: 0 }} />
            <span>Use the portal full-screen from your home screen just like a native mobile app.</span>
          </div>

          {isIos ? (
            <ol style={{ margin: 0, paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.875rem', color: '#334155', lineHeight: 1.5 }}>
              <li>
                Open this page in <strong>Safari</strong> and tap the{' '}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '1px 6px', backgroundColor: '#F1F5F9', borderRadius: '4px', fontWeight: 600 }}>
                  <Share size={13} /> Share
                </span>{' '}
                button at the bottom.
              </li>
              <li>
                Scroll down and tap{' '}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '1px 6px', backgroundColor: '#F1F5F9', borderRadius: '4px', fontWeight: 600 }}>
                  <PlusSquare size={13} /> Add to Home Screen
                </span>
                .
              </li>
              <li>
                Tap <strong>Add</strong> in the top-right corner.
              </li>
            </ol>
          ) : isMac ? (
            <ol style={{ margin: 0, paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.875rem', color: '#334155', lineHeight: 1.5 }}>
              <li>
                In <strong>Safari</strong>, click <strong>File</strong> in the top menu bar (or the{' '}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '1px 6px', backgroundColor: '#F1F5F9', borderRadius: '4px', fontWeight: 600 }}>
                  <Share size={13} /> Share
                </span>{' '}
                button) and select <strong>Add to Dock...</strong>.
              </li>
              <li>
                If you are using <strong>Chrome / Edge</strong> on Mac, click the{' '}
                <strong>Install</strong> icon on the right side of the address bar.
              </li>
            </ol>
          ) : (
            <ol style={{ margin: 0, paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.875rem', color: '#334155', lineHeight: 1.5 }}>
              <li>
                Open this page in <strong>Chrome</strong> and tap the{' '}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '1px 6px', backgroundColor: '#F1F5F9', borderRadius: '4px', fontWeight: 600 }}>
                  <MoreVertical size={13} /> Menu
                </span>{' '}
                icon in the top-right corner.
              </li>
              <li>
                Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
              </li>
              <li>
                Tap <strong>Install</strong> to add <strong>eGP Admin</strong> to your Home Screen.
              </li>
            </ol>
          )}

          <div className="modal-form-actions">
            <Button type="button" variant="primary" onClick={() => setShowGuideModal(false)}>
              Got it
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
