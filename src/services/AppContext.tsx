import { createContext, ReactNode, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { State, ToastMessage } from '../types';

interface Context extends State {
  call: (action: string, body?: object, message?: string) => Promise<State | null>;
  busy: boolean;
  toasts: ToastMessage[];
  removeToast: (id: string) => void;
  addToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
}
const AppContext = createContext<Context | null>(null);
export const useApp = () => useContext(AppContext)!;
export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const sequence = useRef(0),
    posting = useRef(false);
  const removeToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));
  const addToast = useCallback<Context['addToast']>((title, description, variant = 'success') => {
    const id = String(Math.random());
    setToasts((prev) => [...prev.slice(-2), { id, title, description, variant }]);
    setTimeout(() => removeToast(id), 4200);
  }, []);
  const call = useCallback<Context['call']>(
    async (action, body = {}, message) => {
      if (posting.current) return null;
      const write = action !== 'state';
      if (write) {
        posting.current = true;
        setBusy(true);
      }
      const version = ++sequence.current;
      try {
        const res = await fetch(
          '/api/' + action,
          write
            ? {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
              }
            : {},
        );
        const next = await res.json();
        if (!res.ok) throw new Error(next.error || 'Please try again.');
        if (version === sequence.current) {
          setFailed(false);
          setData((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
          if (message) addToast(message);
        }
        return next as State;
      } catch (error) {
        if (!write) setFailed(true);
        addToast(
          'Request failed',
          error instanceof Error ? error.message : 'Check your connection.',
          'warning',
        );
        return null;
      } finally {
        if (write) {
          posting.current = false;
          setBusy(false);
        }
      }
    },
    [addToast],
  );
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) void call('state');
    };
    void call('state');
    const timer = setInterval(refresh, 45000);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [call]);
  if (!data)
    return (
      <div className="blank">
        {failed ? (
          <button className="btn" onClick={() => call('state')}>
            Connection failed · Retry
          </button>
        ) : (
          'Loading CampusSync…'
        )}
      </div>
    );
  return (
    <AppContext.Provider value={{ ...data, busy, call, toasts, addToast, removeToast }}>
      {children}
    </AppContext.Provider>
  );
}
