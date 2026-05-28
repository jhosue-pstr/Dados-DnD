import { useD4 } from "../../hooks/D4";

function D4() {
  const { cantidadDados, resultados, tirar, agregarDado, quitarDado, cambiarCantidad } = useD4();

  return (
    <div>
      <h1>D4</h1>
      <button onClick={tirar}>Tirar</button>
      <button onClick={agregarDado}>+</button>
      <input
        type="number"
        min={1}
        value={cantidadDados}
        onChange={(e) => cambiarCantidad(Number(e.target.value))}
      />
      <button onClick={quitarDado}>-</button>
      <p>Resultados: {resultados.join(", ") || "Tira los dados!"}</p>
    </div>
  );
}

export default D4;
