import type { CapacitorConfig } from '@capacitor/cli';

// Prototype only: use a deployed HTTPS web app, not a static export.
// Set UA_MOBILE_URL to the exact trusted staging origin before native sync.
const url = process.env.UA_MOBILE_URL;
if (!url) throw new Error('UA_MOBILE_URL must be set to a trusted HTTPS staging URL');
const parsed = new URL(url);
if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) {
  throw new Error('UA_MOBILE_URL must be an HTTPS origin without path, credentials, query or fragment');
}

const config: CapacitorConfig = {
  appId: 'com.undefinedathletics.coaching',
  appName: 'Undefined Athletics',
  webDir: 'www',
  server: { url: parsed.origin, cleartext: false },
};
export default config;
