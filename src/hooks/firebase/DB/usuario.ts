import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "../config";

export interface UsuarioData {
  uid: string;
  email: string;
  nombre: string;
  foto: string;
  apodo: string;
}

export async function recopila(
  uid: string,
  email: string,
  nombre: string,
  foto: string,
) {
  await setDoc(
    doc(db, "usuarios", uid),
    {
      uid,
      email,
      nombre,
      foto,
      apodo: nombre,
      creadoEn: new Date(),
    },
    { merge: true },
  );
}

export async function obtenerUsuario(uid: string): Promise<UsuarioData | null> {
  const snap = await getDoc(doc(db, "usuarios", uid));
  if (!snap.exists()) return null;
  return snap.data() as UsuarioData;
}

export async function actualizarUsuario(
  uid: string,
  datos: Record<string, unknown>,
) {
  await updateDoc(doc(db, "usuarios", uid), datos);
}
