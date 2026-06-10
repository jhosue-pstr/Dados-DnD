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
  onSnapshot,
  arrayUnion,
  arrayRemove,
  type Unsubscribe,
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
  participantes: string[];
  participantesUids: string[];
}

export async function crearTablero(
  data: Omit<Tablero, "id" | "codigo" | "creadoEn" | "participantes" | "participantesUids">,
) {
  const ref = await addDoc(collection(db, "tableros"), {
    ...data,
    codigo: generarCodigo(),
    creadoEn: new Date(),
    participantes: [],
    participantesUids: [],
  });
  return ref.id;
}

export async function obtenerTableros() {
  const snapshot = await getDocs(collection(db, "tableros"));
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Tablero);
}

export function suscribirTableros(
  callback: (tableros: Tablero[]) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, "tableros"),
    (snapshot) => {
      const tableros = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Tablero);
      callback(tableros);
    },
    (err) => {
      console.error("Error suscribiendo tableros:", err);
    },
  );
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

export function suscribirTablero(
  id: string,
  callback: (data: Tablero | null) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, "tableros", id),
    (d) => {
      if (!d.exists()) { callback(null); return; }
      callback({ id: d.id, ...d.data() } as Tablero);
    },
    (err) => {
      console.error("Error suscribiendo tablero:", err);
    },
  );
}

export async function unirseATablero(id: string, nombre: string, uid: string) {
  await updateDoc(doc(db, "tableros", id), {
    participantes: arrayUnion(nombre),
    participantesUids: arrayUnion(uid),
  });
}

export async function salirDeTablero(id: string, nombre: string, uid: string) {
  await updateDoc(doc(db, "tableros", id), {
    participantes: arrayRemove(nombre),
    participantesUids: arrayRemove(uid),
  });
}
