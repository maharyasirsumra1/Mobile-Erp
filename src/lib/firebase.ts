// Firebase project: Mobile ERP (mobile-erp-cf6e3)
// Web config is public client config; access is controlled by
// Firebase Auth + Firestore Security Rules (see firestore.rules).
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'AIzaSyBf3Y9HoZvEVpii9qpeW9tenKB0LN6_IHo',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'mobile-erp-cf6e3.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'mobile-erp-cf6e3',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'mobile-erp-cf6e3.firebasestorage.app',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '579264996821',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:579264996821:web:e38d8fc410354a97fe095c',
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || 'G-VS5D6N3G6N',
}

export interface FirebaseAuthResult {
  localId: string
  email: string
  idToken: string
  refreshToken: string
  expiresIn: string
}

async function identityToolkit(endpoint: string, email: string, password: string): Promise<FirebaseAuthResult> {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:${endpoint}?key=${firebaseConfig.apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    },
  )
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const message = data?.error?.message || 'FIREBASE_AUTH_FAILED'
    throw new Error(message)
  }
  return data as FirebaseAuthResult
}

export function firebaseSignIn(email: string, password: string) {
  return identityToolkit('signInWithPassword', email, password)
}

export function firebaseSignUp(email: string, password: string) {
  return identityToolkit('signUp', email, password)
}
