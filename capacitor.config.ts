import type { CapacitorConfig } from '@capacitor/cli'

/** Android app (docs/SYNC.md, step 4c): the same UI as the desktop, built with `npm run web:build`. */
const config: CapacitorConfig = {
  appId: 'de.ember.planner',
  appName: 'Ember Planner',
  webDir: 'dist-web',
  plugins: {
    // native HTTP: Google's endpoints without browser CORS rules
    CapacitorHttp: { enabled: true }
  }
}

export default config
