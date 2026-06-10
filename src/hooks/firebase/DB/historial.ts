import {
  collection,
  addDoc,
  getDocs,
  onSnapshot,
  Timestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../config";

export interface HistorialEntry {
  id: string;
  tableroId: string;
  dado: string;
  cantidad: number;
  resultado: number;
  autor: string;
  autorUid: string;
  creadoEn: Timestamp;
}

export async function guardarTirada(
  data: Omit<HistorialEntry, "id" | "creadoEn">,
) {
  const ref = await addDoc(collection(db, "historial"), {
    ...data,
    creadoEn: Timestamp.now(),
  });
  return ref.id;
}

export async function obtenerTiradas(tableroId: string) {
  const snapshot = await getDocs(collection(db, "historial"));
  const tiradas = snapshot.docs
    .map((d) => ({ id: d.id, ...d.data() }) as HistorialEntry)
    .filter((t) => t.tableroId === tableroId);
  tiradas.sort((a, b) => b.creadoEn.toMillis() - a.creadoEn.toMillis());
  return tiradas;
}

export function suscribirTiradas(
  tableroId: string,
  callback: (tiradas: HistorialEntry[]) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, "historial"),
    (snapshot) => {
      const tiradas = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() }) as HistorialEntry)
        .filter((t) => t.tableroId === tableroId);
      tiradas.sort((a, b) => b.creadoEn.toMillis() - a.creadoEn.toMillis());
      callback(tiradas);
    },
    (err) => {
      console.error("Error suscribiendo historial:", err);
    },
  );
}
