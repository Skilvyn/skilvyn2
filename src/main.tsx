import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { OnlineAuthProvider } from './contexts/OnlineAuthContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <OnlineAuthProvider>
      <App />
    </OnlineAuthProvider>
  </StrictMode>,
);
