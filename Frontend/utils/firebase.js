// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import {getAuth, GoogleAuthProvider} from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "nexa-ai-b6590.firebaseapp.com",
  projectId: "nexa-ai-b6590",
  storageBucket: "nexa-ai-b6590.firebasestorage.app",
  messagingSenderId: "39341641796",
  appId: "1:39341641796:web:5dcb4270e701c7d2f0ac11"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth=getAuth(app)
export const googleProvider=new GoogleAuthProvider()