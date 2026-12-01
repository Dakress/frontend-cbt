import { useState, useRef, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';
import Modal from './Modal';
import { DialogContext } from './useDialog';

const TYPE_STYLES = {
  success: {
    Icon: CheckCircle2,
    bg: 'bg-[#ECFDF5]',
    color: 'text-[#059669]',
    defaultTitle: 'Berhasil',
  },
  warning: {
    Icon: AlertTriangle,
    bg: 'bg-[#FFFBEB]',
    color: 'text-[#D97706]',
    defaultTitle: 'Perhatian',
  },
  error: {
    Icon: XCircle,
    bg: 'bg-[#FEF2F2]',
    color: 'text-[#DC2626]',
    defaultTitle: 'Terjadi Kesalahan',
  },
  info: {
    Icon: Info,
    bg: 'bg-[#EDE7F6]',
    color: 'text-[#5E35B1]',
    defaultTitle: 'Informasi',
  },
};

export default function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const resolverRef = useRef(null);

  const closeWith = useCallback((result) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setDialog(null);
    if (resolve) resolve(result);
  }, []);

  const showAlert = useCallback((options) => {
    const opts = typeof options === 'string' ? { message: options } : options;
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        mode: 'alert',
        type: opts.type || 'info',
        title: opts.title || TYPE_STYLES[opts.type || 'info'].defaultTitle,
        message: opts.message || '',
        confirmText: opts.confirmText || 'Mengerti',
      });
    });
  }, []);

  const showConfirm = useCallback((options) => {
    const opts = typeof options === 'string' ? { message: options } : options;
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        mode: 'confirm',
        type: opts.danger ? 'error' : 'warning',
        title: opts.title || 'Konfirmasi',
        message: opts.message || '',
        confirmText: opts.confirmText || 'Ya, Lanjutkan',
        cancelText: opts.cancelText || 'Batal',
        danger: Boolean(opts.danger),
      });
    });
  }, []);

  const activeStyle = dialog ? (TYPE_STYLES[dialog.type] || TYPE_STYLES.info) : TYPE_STYLES.info;
  const IconComponent = activeStyle.Icon;

  return (
    <DialogContext.Provider value={{ showAlert, showConfirm }}>
      {children}
      <Modal
        isOpen={Boolean(dialog)}
        onClose={() => closeWith(dialog?.mode === 'confirm' ? false : undefined)}
        maxWidth="max-w-sm"
        title={dialog?.title || ''}
        footer={
          dialog?.mode === 'confirm' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => closeWith(false)}
                className="min-h-[48px] py-2.5 px-4 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-sm font-semibold transition"
              >
                {dialog.cancelText}
              </button>
              <button
                type="button"
                onClick={() => closeWith(true)}
                className={`min-h-[48px] py-2.5 px-4 text-white rounded-xl text-sm font-semibold transition ${
                  dialog.danger ? 'bg-[#DC2626] hover:bg-red-700' : 'bg-[#5E35B1] hover:bg-[#4527A0]'
                }`}
              >
                {dialog.confirmText}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => closeWith(undefined)}
              className="w-full min-h-[48px] py-2.5 px-4 bg-[#5E35B1] hover:bg-[#4527A0] text-white rounded-xl text-sm font-semibold transition"
            >
              {dialog?.confirmText || 'Mengerti'}
            </button>
          )
        }
      >
        <div className="text-center space-y-3 py-1">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${activeStyle.bg} ${activeStyle.color}`}>
            <IconComponent className="w-6 h-6" strokeWidth={1.75} />
          </div>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {dialog?.message}
          </p>
        </div>
      </Modal>
    </DialogContext.Provider>
  );
}
