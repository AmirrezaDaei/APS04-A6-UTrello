import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider } from './AppContext';
import { CalendarProvider } from './CalendarContext';
import { LanguageProvider } from './i18n';
import App from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <CalendarProvider>
        <AppProvider>
          <App />
        </AppProvider>
      </CalendarProvider>
    </LanguageProvider>
  </StrictMode>
);
