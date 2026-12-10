import './style.css';
import { formatYear } from './timeline/format';

// M0 placeholder: proves that Vite, TypeScript and our own modules work together.
// The real timeline replaces this in M1.
const app = document.querySelector<HTMLDivElement>('#app');

if (app) {
  app.innerHTML = `
    <h1>History timeline</h1>
    <p>From ${formatYear(-3200)} to ${formatYear(new Date().getFullYear())}. Coming in M1.</p>
  `;
}
