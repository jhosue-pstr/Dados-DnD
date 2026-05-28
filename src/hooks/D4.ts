import { useState } from "react";

export function useD4() {
  const [cantidadDados, setCantidadDados] = useState(1);
  const [resultados, setResultados] = useState<number[]>([]);

  function tirar() {
    const nuevosResultados = Array.from(
      { length: cantidadDados },
      () => Math.floor(Math.random() * 4) + 1
    );
    setResultados(nuevosResultados);
  }

  function agregarDado() {
    setCantidadDados((prev) => prev + 1);
  }

  function quitarDado() {
    setCantidadDados((prev) => Math.max(1, prev - 1));
  }

  function cambiarCantidad(n: number) {
    if (n >= 1) setCantidadDados(n);
  }

  return { cantidadDados, resultados, tirar, agregarDado, quitarDado, cambiarCantidad };
}
