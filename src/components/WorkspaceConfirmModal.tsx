import React from 'react';
import { AlertTriangle, FileSpreadsheet, X, CheckCircle2, Loader2 } from 'lucide-react';

export interface WorkspaceConfirmAction {
  title: string;
  description: string;
  targetLabel?: string;
  affectedItems?: string[];
  confirmLabel: string;
  variant?: 'primary' | 'warning' | 'danger';
  onConfirm: () => Promise<void> | void;
}

interface WorkspaceConfirmModalProps {
  action: WorkspaceConfirmAction | null;
  busy?: boolean;
  onClose: () => void;
}

export const WorkspaceConfirmModal: React.FC<WorkspaceConfirmModalProps> = ({
  action,
  busy = false,
  onClose,
}) => {
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!action) {
      setSubmitting(false);
    }
  }, [action]);

  if (!action) return null;

  const isBusy = busy || submitting;

  const handleConfirmClick = async () => {
    if (isBusy) return;
    setSubmitting(true);
    try {
      await action.onConfirm();
    } catch (err) {
      console.warn('Workspace confirm action aborted:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const variant = action.variant || 'primary';
  const accentBtn =
    variant === 'danger'
      ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/30'
      : variant === 'warning'
      ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/30'
      : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30';

  return (
    <div className="fixed inset-0 z-[140] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-[#121620] border border-slate-700 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-[#161b28]">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl border ${
              variant === 'danger'
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                : variant === 'warning'
                ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
            }`}>
              {variant === 'primary' ? (
                <FileSpreadsheet className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">{action.title}</h3>
              <p className="text-[11px] text-slate-400">Konfirmasi Operasi Google Sheets</p>
            </div>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => !isBusy && onClose()}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors disabled:opacity-50"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-200 leading-relaxed">{action.description}</p>

          {action.targetLabel && (
            <div className="p-3 bg-slate-900/90 border border-slate-800 rounded-xl space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Target Spreadsheet
              </span>
              <p className="text-xs font-mono font-bold text-emerald-300 break-all">
                {action.targetLabel}
              </p>
            </div>
          )}

          {action.affectedItems && action.affectedItems.length > 0 && (
            <div className="p-3 bg-slate-900/70 border border-slate-800 rounded-xl space-y-2 max-h-48 overflow-y-auto">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Rincian Data yang Diproses
              </span>
              <ul className="space-y-1">
                {action.affectedItems.map((item, idx) => (
                  <li key={idx} className="text-[11px] text-slate-300 flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => !isBusy && onClose()}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs transition-all cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleConfirmClick()}
              className={`px-5 py-2 text-white font-extrabold rounded-xl text-xs transition-all shadow-lg flex items-center gap-2 cursor-pointer disabled:opacity-60 ${accentBtn}`}
            >
              {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {action.confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
