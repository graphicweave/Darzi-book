import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { I18nProvider } from './i18n/context';
import { AuthProvider } from './auth/context';
import { ToastProvider } from './components/Toast';
import ErrorBoundary from './components/ErrorBoundary';
import { db } from './db';
import './index.css';
import App from './App';

// One-time cleanup: clear old IndexedDB data (data now lives on the server)
if (!localStorage.getItem('darzibook-idb-cleared')) {
  db.customers.clear()
    .then(() => db.familyMembers.clear())
    .then(() => db.measurements.clear())
    .then(() => db.orders.clear())
    .then(() => db.payments.clear())
    .then(() => localStorage.setItem('darzibook-idb-cleared', '1'))
    .catch(() => {});
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <AuthProvider>
        <ToastProvider>
          <ErrorBoundary>
            <App />
          </ErrorBoundary>
        </ToastProvider>
      </AuthProvider>
    </I18nProvider>
  </StrictMode>,
);
