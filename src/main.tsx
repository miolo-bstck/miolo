import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilo/tokens.css';
import './estilo/base.css';
import './moldura/moldura.css';
import './conta/conta.css';
import './primeira-vez/primeira-vez.css';
import { ProvedorDaConta } from './conta/sessao';
import App from './App';

createRoot(document.getElementById('raiz')!).render(<StrictMode><ProvedorDaConta><App /></ProvedorDaConta></StrictMode>);
