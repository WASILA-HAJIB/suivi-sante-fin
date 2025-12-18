import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Configuration Firebase (remplace par tes valeurs)
const firebaseConfig = {
  apiKey: "AIzaSyD0cdHcLvfevkKr3T4x5F1t8pTITPEWces",
  authDomain: "suivi-sante-1cb9f.firebaseapp.com",
  projectId: "suivi-sante-1cb9f",
  storageBucket: "suivi-sante-1cb9f.firebasestorage.app",
  messagingSenderId: "549600970946",
  appId: "1:549600970946:web:9cfe6c3f25ebfac920935b",
  measurementId: "G-6XX56P839E"
};

// Initialise Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
