import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilo/tokens.css';
import './estilo/base.css';
import './moldura/moldura.css';
import App from './App';

createRoot(document.getElementById('raiz')!).render(<StrictMode><App /></StrictMode>);
