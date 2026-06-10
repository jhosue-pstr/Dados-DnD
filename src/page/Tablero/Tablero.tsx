import { useRef, useState, useCallback, useEffect } from "react";
import { useParams } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../hooks/firebase/config";
import { esInvitado } from "../../hooks/firebase/DB/invitado";
import { obtenerUsuario } from "../../hooks/firebase/DB/usuario";
import DiceArena, { type DiceType, type DiceArenaHandle } from "../../components/Dados/shared/DiceArena";
import { suscribirTablero, actualizarTablero, unirseATablero, salirDeTablero, type Tablero as TableroData } from "../../hooks/firebase/DB/tableros";
import { suscribirTiradas, guardarTirada, type HistorialEntry } from "../../hooks/firebase/DB/historial";
import "./tablero.css";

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
  const [historial, setHistorial] = useState<TiradaEntry[]>([]);
  const [tiempo, setTiempo] = useState("");
  const [uid, setUid] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");
  const [showInfo, setShowInfo] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      setUid(user.uid);
      try {
        if (esInvitado(user)) {
          setNombre(user.displayName || "Invitado");
        } else {
          const data = await obtenerUsuario(user.uid);
          setNombre(data?.apodo ?? user.displayName ?? "Usuario");
        }
      } catch (e) {
        console.error("Error al obtener usuario:", e);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!id) return;
    const unsub = suscribirTablero(id, (data) => {
      setTablero(data);
    });
    return () => unsub();
  }, [id]);

  useEffect(() => {
    if (!id) return;
    const unsub = suscribirTiradas(id, (tiradas) => {
      setHistorial(tiradas.map((t: HistorialEntry) => ({
        dado: `${t.cantidad}${t.dado}`,
        resultado: t.resultado,
        autor: t.autor,
      })));
    });
    return () => unsub();
  }, [id]);

  useEffect(() => {
    if (!tablero?.fechaJuego) return;
    setTiempo(contarTiempo(tablero.fechaJuego));
    const interval = setInterval(() => {
      setTiempo(contarTiempo(tablero.fechaJuego));
    }, 60000);
    return () => clearInterval(interval);
  }, [tablero?.fechaJuego]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const lanzar = useCallback(() => {
    arenaRef.current?.throwAll();
  }, []);

  const onRollComplete = useCallback(
    async (v: number) => {
      if (!id || !uid) return;
      try {
        await guardarTirada({
          tableroId: id,
          dado: diceType,
          cantidad: diceCount,
          resultado: v,
          autor: nombre,
          autorUid: uid,
        });
      } catch (e) {
        console.error("Error al guardar tirada:", e);
        setError("Error al guardar la tirada. Verifica permisos de Firestore.");
      }
    },
    [diceType, diceCount, id, uid, nombre],
  );

  async function cambiarEstado(e: React.ChangeEvent<HTMLSelectElement>) {
    if (!id) return;
    try {
      await actualizarTablero(id, { estado: e.target.value });
    } catch (e) {
      console.error("Error al cambiar estado:", e);
      setError("No se pudo cambiar el estado.");
    }
  }

  async function handleUnirse() {
    if (!id || !uid || !nombre) return;
    try {
      await unirseATablero(id, nombre, uid);
    } catch (e) {
      console.error("Error al unirse:", e);
      setError("No se pudo unir. Verifica los permisos de Firestore.");
    }
  }

  async function handleSalir() {
    if (!id || !uid || !nombre) return;
    try {
      await salirDeTablero(id, nombre, uid);
    } catch (e) {
      console.error("Error al salir:", e);
      setError("No se pudo salir del tablero.");
    }
  }

  if (!tablero) return <div className="tablero-page"><p className="loading">Cargando...</p></div>;

  const activo = tablero.estado === "Activo";
  const yaUnido = uid && (tablero.participantesUids || []).includes(uid);
  const cantP = tablero.participantes?.length ?? 0;

  return (
    <div className="tablero-page">
      <nav className="NavBar">
        <h1 className="NavBar-title">{tablero.nome}</h1>
        <button className="NavBar-btn" onClick={() => window.history.back()}>
          Volver
        </button>
      </nav>

      {error && (
        <div className="error-banner" onClick={() => setError("")}>
          {error} <i className="fa-solid fa-xmark"></i>
        </div>
      )}

      {toast && (
        <div className="dice-toast">{toast}</div>
      )}

      {!activo && (
        <div className="tablero-blocked">
          <div className="tablero-blocked-card">
            <h2>Tablero {tablero.estado.toLowerCase()}</h2>
            <p>Este tablero no está activo actualmente.</p>
            <p className="sidebar-info"><strong>Estado:</strong> {tablero.estado}</p>
            {tablero.fechaJuego && (
              <p className="sidebar-info">
                <strong>Próxima sesión:</strong>{" "}
                {new Date(tablero.fechaJuego).toLocaleString("es-ES", {
                  dateStyle: "short", timeStyle: "short"
                })}
              </p>
            )}
          </div>
        </div>
      )}

      {activo && (
        <div className="tablero-content">
          <section className="tablero-main">
            <div className="dice-area">
              <div className="dice-selector">
                {diceOptions.map((opt) => (
                  <button
                    key={opt.value}
                    className={`dice-selector-btn${diceType === opt.value ? " active" : ""}`}
                    onClick={() => {
                      setDiceType(opt.value);
                      if (opt.value !== "D6") setToast(`⚠️ ${opt.value}: los números no se ven, pero funciona`);
                    }}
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
                {historial.length === 0 && (
                  <p className="historial-vacio">Aún no hay tiradas</p>
                )}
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
              <h3 className="sidebar-title">Participantes ({cantP})</h3>
              <ul className="participantes-lista">
                {(tablero.participantes || []).map((p, i) => (
                  <li key={i} className="participante-item">
                    <span className="participante-avatar">{p[0]}</span>
                    <span>{p}</span>
                  </li>
                ))}
                {cantP === 0 && (
                  <p className="historial-vacio">Sin participantes</p>
                )}
              </ul>
              <div className="participantes-actions">
                {!yaUnido ? (
                  <button className="participantes-btn unirse" onClick={handleUnirse}>
                    <i className="fa-solid fa-plus"></i> Unirse
                  </button>
                ) : (
                  <button className="participantes-btn salir" onClick={handleSalir}>
                    <i className="fa-solid fa-minus"></i> Salir
                  </button>
                )}
              </div>
            </div>
          </aside>

          <button className="info-fab" onClick={() => setShowInfo(true)} title="Información del tablero">
            <i className="fa-solid fa-circle-info"></i>
          </button>
        </div>
      )}

      {showInfo && (
        <div className="info-modal-overlay" onClick={() => setShowInfo(false)}>
          <div className="info-modal" onClick={(e) => e.stopPropagation()}>
            <div className="info-modal-header">
              <h3>{tablero.nome}</h3>
              <button className="info-modal-close" onClick={() => setShowInfo(false)}>
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            <div className="info-modal-body">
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
          </div>
        </div>
      )}
    </div>
  );
}

export default Tablero;
