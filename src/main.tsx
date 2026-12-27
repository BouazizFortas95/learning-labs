import './fonts';
import './index.css';
import { StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from './ui/App';

// Hot reload runs this file again, so the root is kept on the element.
const el = document.getElementById('root') as HTMLElement & { root?: Root };
(el.root ??= createRoot(el)).render(<StrictMode><App /></StrictMode>);
