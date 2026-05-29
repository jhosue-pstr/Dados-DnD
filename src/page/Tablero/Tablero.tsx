import { useRef, useState, useCallback } from "react";
import DiceArena, { type DiceType, type DiceArenaHandle } from "../../components/Dados/shared/DiceArena";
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
  // { label: "D100", value: "D100" },
];

function Tablero() {
  const [diceType, setDiceType] = useState<DiceType>("D6");
  const [diceCount, setDiceCount] = useState(1);
  const arenaRef = useRef<DiceArenaHandle>(null);
  const [historial, setHistorial] = useState<TiradaEntry[]>([
    { dado: "D20", resultado: 18, autor: "Maestro" },
    { dado: "D6", resultado: 4, autor: "Aragorn" },
    { dado: "D20", resultado: 1, autor: "Legolas" },
    { dado: "D8", resultado: 7, autor: "Gimli" },
  ]);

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

  return (
    <div className="tablero-page">
      <nav className="NavBar">
        <h1 className="NavBar-title">Campaña Avernus</h1>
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
