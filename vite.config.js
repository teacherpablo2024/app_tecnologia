import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuración principal de Vite para profepablo_steam
export default defineConfig({
  // Activa el soporte para archivos React (.jsx)
  plugins: [react()],

  // Permite servir la misma compilación en cualquier subcarpeta de GitHub Pages.
  base: './',
});
