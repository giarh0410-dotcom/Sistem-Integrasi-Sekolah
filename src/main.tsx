import {StrictMode, Component, type ErrorInfo, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suppress benign Vite dev-server HMR websocket errors in the preview sandbox
if (typeof window !== 'undefined') {
  const isViteError = (msg: any) => {
    const text = String(msg || '').toLowerCase();
    return (
      text.includes('websocket') ||
      text.includes('web socket') ||
      text.includes('closed without opened') ||
      text.includes('failed to connect to websocket') ||
      text.includes('[vite] connecting') ||
      text.includes('[vite] server connection lost') ||
      text.includes('could not reach cloud firestore') ||
      text.includes('client is offline')
    );
  };

  // Prevent console.error and console.warn from printing these benign errors
  const originalError = console.error;
  console.error = function (...args) {
    const isVite = args.some(arg => 
      isViteError(arg) || 
      (arg && typeof arg === 'object' && isViteError(arg.message)) ||
      (arg && typeof arg === 'string' && isViteError(arg))
    );
    if (isVite) return;
    originalError.apply(console, args);
  };

  const originalWarn = console.warn;
  console.warn = function (...args) {
    const isVite = args.some(arg => 
      isViteError(arg) || 
      (arg && typeof arg === 'object' && isViteError(arg.message)) ||
      (arg && typeof arg === 'string' && isViteError(arg))
    );
    if (isVite) return;
    originalWarn.apply(console, args);
  };

  window.addEventListener('unhandledrejection', (event) => {
    try {
      const reason = event.reason;
      const reasonMsg = reason?.message || (typeof reason === 'string' ? reason : JSON.stringify(reason)) || String(reason);
      if (isViteError(reasonMsg) || isViteError(reason)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        event.stopPropagation();
      }
    } catch (e) {}
  }, true);

  // Hard override for unhandled rejections
  const originalOnUnhandledRejection = window.onunhandledrejection;
  window.onunhandledrejection = function(event) {
    try {
      const reason = event.reason;
      const reasonMsg = reason?.message || (typeof reason === 'string' ? reason : String(reason)) || '';
      if (isViteError(reasonMsg)) {
        event.preventDefault?.();
        return true; 
      }
    } catch (e) {}
    if (originalOnUnhandledRejection) {
      return originalOnUnhandledRejection.call(window, event);
    }
    return false;
  };

  // Hard override for standard errors
  const originalOnError = window.onerror;
  window.onerror = function(msg, url, line, col, error) {
    try {
      if (isViteError(msg) || isViteError(error?.message)) {
        return true;
      }
    } catch (e) {}
    if (originalOnError) {
      return originalOnError.apply(window, [msg, url, line, col, error]);
    }
    return false;
  };

  window.addEventListener('error', (event) => {
    try {
      const errorMsg = event.message || (event.error?.message) || '';
      if (isViteError(errorMsg)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        event.stopPropagation();
      }
    } catch (e) {}
  }, true);

  // PROTEKSI SOURCE CODE & INSPECT DEVTOOLS
  // 1. Menonaktifkan Klik Kanan (Context Menu)
  document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  }, { capture: true });

  // 2. Memblokir shortcut keyboard DevTools & View Source
  document.addEventListener('keydown', (e) => {
    // F12 -> DevTools
    if (e.key === 'F12' || e.keyCode === 123) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }
    // Ctrl + Shift + I / J / C (Windows/Linux) atau Cmd + Option + I / J / C (Mac)
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (['I', 'i', 'J', 'j', 'C', 'c'].includes(e.key) || [73, 74, 67].includes(e.keyCode))) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }
    // Ctrl + U (View Source) atau Cmd + Option + U
    if ((e.ctrlKey || e.metaKey) && (e.key === 'u' || e.key === 'U' || e.keyCode === 85)) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }
    // Ctrl + S (Save page)
    if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S' || e.keyCode === 83)) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }
  }, { capture: true });
}

class AppErrorBoundary extends Component<{children: ReactNode}, {hasError: boolean; message: string}> {
  constructor(props: {children: ReactNode}) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: Error) {
    return {hasError: true, message: error?.message || 'Terjadi kesalahan saat memuat tampilan.'};
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('App render error caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-white/15 bg-slate-900/90 p-6 text-center space-y-4 shadow-2xl">
            <h1 className="text-lg font-bold text-white">Tampilan Perlu Dimuat Ulang</h1>
            <p className="text-sm text-slate-300">{this.state.message}</p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer"
              >
                Muat Ulang Halaman
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem('edu_denahRuangList');
                  } catch {}
                  window.location.reload();
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/15 text-sm font-semibold cursor-pointer"
              >
                Reset Cache Denah &amp; Muat Ulang
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (rootElement) {
  try {
    createRoot(rootElement).render(
      <StrictMode>
        <AppErrorBoundary>
          <App />
        </AppErrorBoundary>
      </StrictMode>,
    );
  } catch (err) {
    console.error('Root mount error:', err);
    rootElement.innerHTML =
      '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0f19;color:#f3f4f6;font-family:sans-serif;padding:24px;text-align:center;"><div><h2 style="margin:0 0 8px;font-size:18px;">Gagal Memuat Aplikasi</h2><p style="margin:0 0 16px;font-size:14px;color:#94a3b8;">Silakan muat ulang halaman.</p><button onclick="window.location.reload()" style="padding:8px 16px;border-radius:8px;border:none;background:#0284c7;color:#fff;font-weight:600;cursor:pointer;">Muat Ulang</button></div></div>';
  }
}

