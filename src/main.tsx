import { createRoot } from 'react-dom/client';
import '@fontsource-variable/syne/wght.css';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/gemunu-libre/sinhala-500.css';
import './style.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(<App />);
