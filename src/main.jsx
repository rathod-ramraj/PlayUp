import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/home.css';
import './styles/matches.css';
import './styles/playup.css';
import './styles/willow.css';
import './styles/sports.css';
import './styles/shaka-channel-red.css';
import './styles/shaka-channel-cyan.css';
import './styles/widgets.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
