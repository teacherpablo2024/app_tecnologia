import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Importa el componente principal de tu aplicación
import App from './App.jsx';
// Importa los estilos globales (Tailwind CSS)
import './index.css';

// Busca el elemento <div id="root"> en index.html y dibuja la app dentro
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);