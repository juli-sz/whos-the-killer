import React, { useEffect, useState } from 'react';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  icon: string;
  children: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({ open, onClose, title, icon, children }) => {
  const [isVisible, setIsVisible] = useState(false);

  // Transición (no keyframes) disparada tras el montaje: inmune a los
  // re-renders frecuentes del cronómetro de turno, que congelaban la
  // animación por keyframes a mitad de camino.
  useEffect(() => {
    if (!open) {
      setIsVisible(false);
      return;
    }
    const id = setTimeout(() => setIsVisible(true), 10);
    return () => clearTimeout(id);
  }, [open]);

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/60 z-40" onClick={onClose} />
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-sm z-50 flex flex-col shadow-2xl transition-transform duration-300 ease-out ${isVisible ? 'translate-x-0' : 'translate-x-full'}`}
        style={{ background: 'var(--color-mahogany)', borderLeft: '2px solid rgba(201,168,76,0.3)' }}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'rgba(201,168,76,0.25)' }}>
          <h3
            className="font-display text-sm uppercase tracking-widest flex items-center gap-2 m-0"
            style={{ color: 'var(--color-gold-light)' }}
          >
            <span>{icon}</span> {title}
          </h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
            style={{ background: 'rgba(201,168,76,0.1)', color: 'var(--color-gold-light)' }}
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto flex flex-col min-h-0">{children}</div>
      </div>
    </>
  );
};
