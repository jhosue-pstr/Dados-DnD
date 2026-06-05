import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  signOut,
  type UserCredential
} from "firebase/auth";
import { auth } from "./config";

const googleProvider = new GoogleAuthProvider();

export async function loginWithGoogle(): Promise<UserCredential> {
  const result = await signInWithPopup(auth, googleProvider);
  return result;
}

export async function loginWithEmail(email: string, password: string): Promise<UserCredential> {
  const result = await signInWithEmailAndPassword(auth, email, password);
  return result;
}

export async function registerWithEmail(email: string, password: string): Promise<UserCredential> {
  const result = await createUserWithEmailAndPassword(auth, email, password);
  return result;
}

export async function loginAnonimo(): Promise<UserCredential> {
  return await signInAnonymously(auth);
}

export async function logout(): Promise<void> {
  await signOut(auth);
}
