// Vercel Web Analytics
// Only loads in production (https://) and not in Electron app
import { inject } from '@vercel/analytics';

if (location.protocol === 'https:' && !/Electron/.test(navigator.userAgent)) {
  inject();
}
