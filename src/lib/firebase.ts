import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBwVxm9OBRa7gV8UGntKDylyouIoNAvMvA",
  authDomain: "giga-arc-m8t0d.firebaseapp.com",
  projectId: "giga-arc-m8t0d",
  storageBucket: "giga-arc-m8t0d.firebasestorage.app",
  messagingSenderId: "723488492840",
  appId: "1:723488492840:web:3b400938fd916f6ec2941d"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Initialize custom Firestore database
export const db = getFirestore(app, "ai-studio-prioraai-15fcad9b-c19e-45dc-a580-facc0f51c323");
