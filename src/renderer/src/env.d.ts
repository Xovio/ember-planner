/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** OAuth client id (type Android) built into the Android app; set in .env.local, see docs/ANDROID.md */
  readonly VITE_ANDROID_CLIENT_ID?: string
}
