import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
} from "firebase/firestore";
import { db } from "../config";

function generarCodigo(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let codigo = "";
  for (let i = 0; i < 6; i++) {
    codigo += chars[Math.floor(Math.random() * chars.length)];
  }
  return codigo;
}

export interface Tablero {
  id: string;
  nome: string;
  descripcion: string;
  sistema: string;
  estado: string;
  fechaJuego: string;
  imagen: string;
  codigo: string;
  contrasena: string;
  creadoPor: string;
  creadoEn: Date;
}

export async function crearTablero(
  data: Omit<Tablero, "id" | "codigo" | "creadoEn">,
) {
  const ref = await addDoc(collection(db, "tableros"), {
    ...data,
    codigo: generarCodigo(),
    creadoEn: new Date(),
  });
  return ref.id;
}

export async function obtenerTableros() {
  const snapshot = await getDocs(collection(db, "tableros"));
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Tablero);
}

export async function obtenerTableroPorCodigo(codigo: string) {
  const q = query(
    collection(db, "tableros"),
    where("codigo", "==", codigo),
  );
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Tablero;
}

export async function obtenerTablero(id: string) {
  const d = await getDoc(doc(db, "tableros", id));
  if (!d.exists()) return null;
  return { id: d.id, ...d.data() } as Tablero;
}

export async function actualizarTablero(
  id: string,
  datos: Record<string, unknown>,
) {
  await updateDoc(doc(db, "tableros", id), datos);
}

export async function eliminarTablero(id: string) {
  await deleteDoc(doc(db, "tableros", id));
}
