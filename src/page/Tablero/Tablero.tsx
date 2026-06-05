import { useRef, useState, useCallback, useEffect } from "react";
import { useParams } from "react-router-dom";
import DiceArena, { type DiceType, type DiceArenaHandle } from "../../components/Dados/shared/DiceArena";
import { obtenerTablero, actualizarTablero, type Tablero as TableroData } from "../../hooks/firebase/DB/tableros";
import "./tablero.css";

const participantes = ["Maestro", "Aragorn", "Legolas", "Gimli", "Gandalf"];

type TiradaEntry = { dado: string; resultado: number; autor: string };

const diceOptions: { label: string; value: DiceType }[] = [
  { label: "D4", value: "D4" },
  { label: "D6", value: "D6" },
  { label: "D8", value: "D8" },
  { label: "D10", value: "D10" },
  { label: "D12", value: "D12" },
  { label: "D20", value: "D20" },
];

function contarTiempo(fecha: string): string {
  const diff = new Date(fecha).getTime() - Date.now();
  if (diff <= 0) return "Ya comenzó";
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return `${d}d ${h}h ${m}m`;
}

function Tablero() {
  const { id } = useParams();
  const [tablero, setTablero] = useState<TableroData | null>(null);
  const [diceType, setDiceType] = useState<DiceType>("D6");
  const [diceCount, setDiceCount] = useState(1);
  const arenaRef = useRef<DiceArenaHandle>(null);
  const [historial, setHistorial] = useState<TiradaEntry[]>([
    { dado: "D20", resultado: 18, autor: "Maestro" },
    { dado: "D6", resultado: 4, autor: "Aragorn" },
    { dado: "D20", resultado: 1, autor: "Legolas" },
    { dado: "D8", resultado: 7, autor: "Gimli" },
  ]);
  const [tiempo, setTiempo] = useState("");

  useEffect(() => {
    if (!id) return;
    obtenerTablero(id).then(setTablero);
  }, [id]);

  useEffect(() => {
    if (!tablero?.fechaJuego) return;
    setTiempo(contarTiempo(tablero.fechaJuego));
    const interval = setInterval(() => {
      setTiempo(contarTiempo(tablero.fechaJuego));
    }, 60000);
    return () => clearInterval(interval);
  }, [tablero?.fechaJuego]);

  const lanzar = useCallback(() => {
    arenaRef.current?.throwAll();
  }, []);

  const onRollComplete = useCallback(
    (v: number) => {
      setHistorial((prev) => [
        { dado: `${diceCount}${diceType}`, resultado: v, autor: "Tú" },
        ...prev,
      ]);
    },
    [diceType, diceCount],
  );

  async function cambiarEstado(e: React.ChangeEvent<HTMLSelectElement>) {
    if (!id) return;
    const nuevo = e.target.value;
    await actualizarTablero(id, { estado: nuevo });
    setTablero((prev) => prev ? { ...prev, estado: nuevo } : null);
  }

  if (!tablero) return <div className="tablero-page"><p className="loading">Cargando...</p></div>;

  return (
    <div className="tablero-page">
      <nav className="NavBar">
        <h1 className="NavBar-title">{tablero.nome}</h1>
        <button className="NavBar-btn" onClick={() => window.history.back()}>
          Volver
        </button>
      </nav>

      <div className="tablero-content">
        <section className="tablero-main">
          <div className="dice-area">
            <div className="dice-selector">
              {diceOptions.map((opt) => (
                <button
                  key={opt.value}
                  className={`dice-selector-btn${diceType === opt.value ? " active" : ""}`}
                  onClick={() => setDiceType(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <DiceArena ref={arenaRef} diceType={diceType} count={diceCount} onRollComplete={onRollComplete} />

            <div className="dice-controls">
              <div className="dice-counter">
                <button className="dice-counter-btn" onClick={() => setDiceCount((c) => Math.max(1, c - 1))}>-</button>
                <span className="dice-counter-value">{diceCount}</span>
                <button className="dice-counter-btn" onClick={() => setDiceCount((c) => Math.min(20, c + 1))}>+</button>
              </div>
              <button className="dice-roll-btn" onClick={lanzar}>
                Lanzar {diceCount}{diceType}
              </button>
            </div>
          </div>
        </section>

        <aside className="tablero-sidebar">
          <div className="sidebar-card">
            <h3 className="sidebar-title">Información</h3>
            <p className="sidebar-info"><strong>Sistema:</strong> {tablero.sistema}</p>
            <p className="sidebar-info">
              <strong>Estado:</strong>{" "}
              <select className="estado-select" value={tablero.estado} onChange={cambiarEstado}>
                <option>Activo</option>
                <option>Pausado</option>
                <option>Finalizado</option>
              </select>
            </p>
            {tablero.fechaJuego && (
              <p className="sidebar-info">
                <strong>Próxima sesión:</strong>{" "}
                {new Date(tablero.fechaJuego).toLocaleString("es-ES", {
                  dateStyle: "short", timeStyle: "short"
                })}<br />
                <span className={`countdown ${tiempo === "Ya comenzó" ? "countdown--ended" : ""}`}>
                  {tiempo}
                </span>
              </p>
            )}
            <p className="sidebar-info">
              <strong>Código:</strong>{" "}
              <span className="codigo-display">{tablero.codigo}</span>
              <i className="fa-solid fa-copy copy-icon" onClick={() => navigator.clipboard.writeText(tablero.codigo)}></i>
            </p>
            <p className="sidebar-info">
              <strong>Contraseña:</strong>{" "}
              {tablero.contrasena ? (
                <span className="pass-status pass-locked">🔒 Protegido</span>
              ) : (
                <span className="pass-status pass-open">🔓 Sin contraseña</span>
              )}
            </p>
            <p className="sidebar-info"><strong>Descripción:</strong> {tablero.descripcion || "Sin descripción"}</p>
          </div>

          <div className="sidebar-card">
            <h3 className="sidebar-title">Historial de Dados</h3>
            <div className="historial-lista">
              {historial.map((r, i) => (
                <div key={i} className="historial-item">
                  <span className="historial-dado">{r.dado}</span>
                  <span className="historial-resultado">{r.resultado}</span>
                  <span className="historial-autor">{r.autor}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="sidebar-card">
            <h3 className="sidebar-title">Participantes</h3>
            <ul className="participantes-lista">
              {participantes.map((p, i) => (
                <li key={i} className="participante-item">
                  <span className="participante-avatar">{p[0]}</span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default Tablero;
