import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export default function Modal({
  isOpen,
  onClose,
  title,
  maxWidth = 'max-w-md',
  footer,
  children,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-slate-900/60 flex items-center justify-center p-3 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`bg-white rounded-2xl w-full ${maxWidth} max-h-[88dvh] flex flex-col border border-slate-200 overflow-hidden animate-scale-in`}
      >
        {/* Header terkunci di atas */}
        {title && (
          <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 bg-white">
            <div className="font-bold text-slate-900 text-base leading-snug">{title}</div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup jendela"
                className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center transition"
              >
                <X className="w-5 h-5" strokeWidth={2} />
              </button>
            )}
          </div>
        )}

        {/* Isi form yang bisa di-scroll nyaman */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5">
          {children}
        </div>

        {/* Tombol aksi terkunci di bawah */}
        {footer && (
          <div className="shrink-0 px-5 py-3.5 border-t border-slate-200 bg-slate-50">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
