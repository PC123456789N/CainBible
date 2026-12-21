// Import the functions you need from the SDKs you need
import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { initializeFirestore } from 'firebase/firestore'
//import { getAnalytics } from 'firebase/analytics';
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD2sXftVF92liKpLJf5zuYNd2H5BGGCO5E",
  authDomain: "cainbible.firebaseapp.com",
  projectId: "cainbible",
  storageBucket: "cainbible.firebasestorage.app",
  messagingSenderId: "1031871926478",
  appId: "1:1031871926478:web:042aff9aea089b5057809f",
  measurementId: "G-9JSLBBNZ1J"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
//const analytics = getAnalytics(app);
export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()
export const db = initializeFirestore(app, { ignoreUndefinedProperties: true })