import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { migrateLegacyData } from '@/migrations/legacyStorage';
import { seedFirstVisitDemoData } from '@/services/onboarding';
import App from './App.vue';
import './styles/tokens.css';
import './styles/base.css';
import './styles/glass.css';

// Run one-time non-destructive migration of legacy localStorage keys before initializing stores
migrateLegacyData();
seedFirstVisitDemoData();

const app = createApp(App);
app.use(createPinia());
app.mount('#app');

if ('serviceWorker' in navigator && ['http:', 'https:'].includes(window.location.protocol)) {
  window.addEventListener('load', () => {
    const serviceWorkerUrl = new URL(`${import.meta.env.BASE_URL}sw.js`, window.location.href);
    navigator.serviceWorker.register(serviceWorkerUrl).catch((error: unknown) => {
      console.error('Unable to register the Onboard service worker.', error);
    });
  });
}
