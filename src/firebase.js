// Firebase libraries ni import chestunnam
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth"; 
import { getFirestore } from "firebase/firestore"; // Step 1: Firestore import chesanu

// Nee original VEDAX-AI configuration
const firebaseConfig = {
  apiKey: "AIzaSyDl3g9FWjcE-rJA1V9w2nXI8jf2t1-OTCQ",
  authDomain: "vedax-ai-9aa0e.firebaseapp.com",
  projectId: "vedax-ai-9aa0e",
  storageBucket: "vedax-ai-9aa0e.firebasestorage.app",
  messagingSenderId: "804835294147",
  appId: "1:804835294147:web:d534e6cb977d9922571b76",
  measurementId: "G-E6JD2ETE7J"
};

// 1. Firebase App ni initialize chestunnam
const app = initializeApp(firebaseConfig);

// 2. Auth service ni initialize chesi export chestunnam
export const auth = getAuth(app);

// 3. Firestore (Database) ni initialize chesi export chestunnam
// Deeni valle App.js lo user access levels (Pro/OTO1) check avthayi
export const db = getFirestore(app);