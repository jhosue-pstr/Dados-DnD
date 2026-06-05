import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyA78JAvMGOXgvlEtWGIv2M7XqTJldvlRIY",
  authDomain: "dados-dnd.firebaseapp.com",
  projectId: "dados-dnd",
  storageBucket: "dados-dnd.firebasestorage.app",
  messagingSenderId: "964412601616",
  appId: "1:964412601616:web:25aa888d5feafb71752195",
  measurementId: "G-YB87H23TSK"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
