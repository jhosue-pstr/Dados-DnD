import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { onAuthStateChanged, updateProfile } from "firebase/auth";
import { auth } from "../../hooks/firebase/config";
import { loginAnonimo } from "../../hooks/firebase/Auth";
import { esInvitado } from "../../hooks/firebase/DB/invitado";
import {
  crearTablero,
  obtenerTableros,
  type Tablero,
} from "../../hooks/firebase/DB/tableros";
import {
  obtenerUsuario,
  actualizarUsuario,
} from "../../hooks/firebase/DB/usuario";
import CrearTablero from "../../components/Tablero/Tablero";
import "./inicio.css";

function Inicio() {
  const [nombre, setNombre] = useState("");
  const [uid, setUid] = useState<string | null>(null);
  const [anonimo, setAnonimo] = useState(false);
  const [tableros, setTableros] = useState<Tablero[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showApodo, setShowApodo] = useState(false);
  const [newApodo, setNewApodo] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        await loginAnonimo();
        return;
      }

      if (esInvitado(user)) {
        setAnonimo(true);
        setUid(user.uid);
        setNombre(user.displayName || "Invitado");
        obtenerTableros().then(setTableros);
      } else {
        setAnonimo(false);
        setUid(user.uid);
        const data = await obtenerUsuario(user.uid);
        const apodo = data?.apodo ?? user.displayName ?? "Usuario";
        setNombre(apodo);
        obtenerTableros().then(setTableros);
      }
    });
    return () => unsub();
  }, []);

  async function handleCrearTablero(data: {
    nome: string;
    descripcion: string;
    sistema: string;
    estado: string;
    fechaJuego: string;
    imagen: string;
    codigo: string;
    contrasena: string;
  }) {
    if (!uid) return;
    const id = await crearTablero({ ...data, creadoPor: uid });
    setTableros((prev) => [
      ...prev,
      { id, ...data, creadoPor: uid, creadoEn: new Date() },
    ]);
    setShowCreate(false);
  }

  function handleOpenApodo() {
    setNewApodo(nombre);
    setShowApodo(true);
  }

  async function handleSaveApodo() {
    if (!uid || !newApodo.trim()) return;
    const user = auth.currentUser;
    if (!user) return;

    if (anonimo) {
      await updateProfile(user, { displayName: newApodo });
    } else {
      await actualizarUsuario(uid, { apodo: newApodo });
    }
    setNombre(newApodo);
    setShowApodo(false);
  }

  return (
    <div className="inicio-page">
      <nav className="NavBar">
        <h1 className="NavBar-title">
          Hola, {nombre || "Cargando..."}{" "}
          <i
            className="fa-solid fa-pen NavBar-icon"
            onClick={handleOpenApodo}
          ></i>
        </h1>{" "}
        <div className="NavBar-search-wrap">
          <input
            ref={searchRef}
            type="text"
            className="NavBar-search"
            placeholder="Buscar tablero..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button
            className="NavBar-search-btn"
            onClick={() => searchRef.current?.focus()}
          >
            <i className="fa-solid fa-search"></i>
          </button>
        </div>
        {!anonimo && (
          <button className="NavBar-btn" onClick={() => setShowCreate(true)}>
            + Crear tablero
          </button>
        )}
      </nav>

      <main className="TableroList">
        {tableros.length === 0 && (
          <p className="sin-tableros">No hay tableros disponibles.</p>
        )}
        {tableros.length > 0 && searchTerm && tableros.filter((t) => {
          const term = searchTerm.toLowerCase();
          return t.nome.toLowerCase().includes(term) ||
            t.codigo.toLowerCase().includes(term) ||
            t.sistema.toLowerCase().includes(term) ||
            t.estado.toLowerCase().includes(term) ||
            (t.descripcion && t.descripcion.toLowerCase().includes(term));
        }).length === 0 && (
          <p className="sin-tableros">Ningún tablero coincide con "{searchTerm}"</p>
        )}
        {tableros
          .filter((t) => {
            const term = searchTerm.toLowerCase();
            return (
              t.nome.toLowerCase().includes(term) ||
              t.codigo.toLowerCase().includes(term) ||
              t.sistema.toLowerCase().includes(term) ||
              t.estado.toLowerCase().includes(term) ||
              (t.descripcion && t.descripcion.toLowerCase().includes(term))
            );
          })
          .map((t) => (
          <Link key={t.id} to={`/tablero/${t.id}`} className="TableroCard">
            <div className="TableroCard-header">
              <h2>{t.nome}</h2>
              <span className="TableroCard-players">{t.sistema}</span>
            </div>
            <p className="TableroCard-desc">
              {t.descripcion || "Sin descripción"}
            </p>
            <button className="TableroCard-btn">Entrar</button>
          </Link>
        ))}
      </main>

      {showCreate && (
        <CrearTablero
          onSubmit={handleCrearTablero}
          onCancel={() => setShowCreate(false)}
        />
      )}

      {showApodo && (
        <div className="modal-overlay" onClick={() => setShowApodo(false)}>
          <div className="modal-tablero" onClick={(e) => e.stopPropagation()}>
            <h2>Cambiar apodo</h2>
            <input
              type="text"
              placeholder="Nuevo apodo"
              value={newApodo}
              onChange={(e) => setNewApodo(e.target.value)}
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && handleSaveApodo()}
            />
            <div className="modal-actions">
              <button
                className="modal-btn cancelar"
                onClick={() => setShowApodo(false)}
              >
                Cancelar
              </button>
              <button className="modal-btn crear" onClick={handleSaveApodo}>
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Inicio;
