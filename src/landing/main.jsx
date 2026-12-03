import '@fontsource-variable/vazirmatn/wght.css';
import { createRoot } from 'react-dom/client';
import { applyDocumentTheme, readThemePreference } from '../features/appearance/theme.js';
import Landing from './Landing.jsx';
import './design.css';
import './integration.css';

// The marketing entry shares appearance with the app, without mounting auth/API code.
applyDocumentTheme(readThemePreference());
document.documentElement.classList.toggle('motion', !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
createRoot(document.getElementById('landing-root')).render(<Landing />);
