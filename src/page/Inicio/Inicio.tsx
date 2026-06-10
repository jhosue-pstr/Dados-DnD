import { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { onAuthStateChanged, updateProfile } from "firebase/auth";
import { auth } from "../../hooks/firebase/config";
import { loginAnonimo, logout } from "../../hooks/firebase/Auth";
import { esInvitado } from "../../hooks/firebase/DB/invitado";
import {
  crearTablero,
  suscribirTableros,
  unirseATablero,
  eliminarTablero,
  type Tablero,
} from "../../hooks/firebase/DB/tableros";
import {
  obtenerUsuario,
  actualizarUsuario,
} from "../../hooks/firebase/DB/usuario";
import CrearTablero from "../../components/Tablero/Tablero";
import "./inicio.css";

function contarTiempo(fecha: string): string {
  const diff = new Date(fecha).getTime() - Date.now();
  if (diff <= 0) return "Ya comenzó";
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return `${d}d ${h}h ${m}m`;
}

function Inicio() {
  const navigate = useNavigate();
  const [nombre, setNombre] = useState("");
  const [uid, setUid] = useState<string | null>(null);
  const [foto, setFoto] = useState("");
  const [anonimo, setAnonimo] = useState(false);
  const [tableros, setTableros] = useState<Tablero[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showApodo, setShowApodo] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; nome: string } | null>(null);
  const [newApodo, setNewApodo] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [tick, setTick] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = suscribirTableros(setTableros);
    return () => unsub();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(interval);
  }, []);

  void tick;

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
        setFoto(user.photoURL || "");
      } else {
        setAnonimo(false);
        setUid(user.uid);
        const data = await obtenerUsuario(user.uid);
        setNombre(data?.apodo ?? user.displayName ?? "Usuario");
        setFoto(data?.foto || user.photoURL || "");
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!showDropdown) return;
    function handleClick(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [showDropdown]);

  async function handleLogout() {
    await logout();
    navigate("/");
  }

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
    await unirseATablero(id, nombre, uid);
    setTableros((prev) => [
      ...prev,
      {
        id,
        ...data,
        creadoPor: uid,
        creadoEn: new Date(),
        participantes: [nombre],
        participantesUids: [uid],
      },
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

  function openDeleteModal(id: string, nome: string) {
    setDeleteTarget({ id, nome });
    setShowDeleteModal(true);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await eliminarTablero(deleteTarget.id);
      setShowDeleteModal(false);
      setDeleteTarget(null);
    } catch (e) {
      console.error("Error al eliminar tablero:", e);
    }
  }

  return (
    <div className="inicio-page">
      <nav className="NavBar">
        <div className="NavBar-left">
          <h1 className="NavBar-title">
            Hola, {nombre || "Cargando..."}{" "}
            <i
              className="fa-solid fa-pen NavBar-icon"
              onClick={handleOpenApodo}
            ></i>
          </h1>
        </div>{" "}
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
        <div className="user-menu" ref={dropdownRef}>
          <div
            className="user-avatar"
            onClick={() => setShowDropdown((p) => !p)}
          >
            {foto ? (
              <img src={foto} alt="avatar" className="user-avatar-img" />
            ) : (
              <span className="user-avatar-letter">
                {nombre[0]?.toUpperCase() || "?"}
              </span>
            )}
          </div>
          {showDropdown && (
            <div className="user-dropdown">
              <button
                className="user-dropdown-item"
                onClick={() => {
                  setShowProfile(true);
                  setShowDropdown(false);
                }}
              >
                <i className="fa-solid fa-user"></i> Perfil
              </button>
              <button
                className="user-dropdown-item user-dropdown-item--salir"
                onClick={handleLogout}
              >
                <i className="fa-solid fa-right-from-bracket"></i> Salir
              </button>
            </div>
          )}
        </div>
      </nav>

      <main className="TableroList">
        {tableros.length === 0 && (
          <p className="sin-tableros">No hay tableros disponibles.</p>
        )}
        {tableros.length > 0 &&
          searchTerm &&
          tableros.filter((t) => {
            const term = searchTerm.toLowerCase();
            return (
              t.nome.toLowerCase().includes(term) ||
              t.codigo.toLowerCase().includes(term) ||
              t.sistema.toLowerCase().includes(term) ||
              t.estado.toLowerCase().includes(term) ||
              (t.descripcion && t.descripcion.toLowerCase().includes(term))
            );
          }).length === 0 && (
            <p className="sin-tableros">
              Ningún tablero coincide con "{searchTerm}"
            </p>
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
          .map((t) => {
            const activo = t.estado === "Activo";
            const tiempo = t.fechaJuego ? contarTiempo(t.fechaJuego) : null;
            const cantP = t.participantes?.length ?? 0;
            return activo ? (
              <Link key={t.id} to={`/tablero/${t.id}`} className="TableroCard">
                <div className="TableroCard-header">
                  <h2>{t.nome}</h2>
                  <span className="TableroCard-badge TableroCard-badge--sistema">
                    {t.sistema}
                  </span>
                  {t.creadoPor === uid && (
                    <button
                      className="TableroCard-delete"
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); openDeleteModal(t.id, t.nome); }}
                      title="Eliminar tablero"
                    >
                      <i className="fa-solid fa-trash-can"></i>
                    </button>
                  )}
                </div>
                <div className="TableroCard-meta">
                  {tiempo && (
                    <span
                      className={`TableroCard-countdown${tiempo === "Ya comenzó" ? " TableroCard-countdown--ended" : ""}`}
                    >
                      {tiempo === "Ya comenzó"
                        ? "Ya comenzó"
                        : `Falta: ${tiempo}`}
                    </span>
                  )}
                  <span className="TableroCard-players">
                    <i className="fa-solid fa-users"></i> {cantP}
                  </span>
                </div>
                <p className="TableroCard-desc">
                  {t.descripcion || "Sin descripción"}
                </p>
                <button className="TableroCard-btn">Entrar</button>
              </Link>
            ) : (
              <div key={t.id} className="TableroCard TableroCard--blocked">
                <div className="TableroCard-header">
                  <h2>{t.nome}</h2>
                  <span
                    className={`TableroCard-badge TableroCard-badge--${t.estado.toLowerCase()}`}
                  >
                    {t.estado}
                  </span>
                  {t.creadoPor === uid && (
                    <button
                      className="TableroCard-delete"
                      onClick={() => openDeleteModal(t.id, t.nome)}
                      title="Eliminar tablero"
                    >
                      <i className="fa-solid fa-trash-can"></i>
                    </button>
                  )}
                </div>
                <div className="TableroCard-meta">
                  {tiempo && (
                    <span
                      className={`TableroCard-countdown${tiempo === "Ya comenzó" ? " TableroCard-countdown--ended" : ""}`}
                    >
                      {tiempo === "Ya comenzó"
                        ? "Ya comenzó"
                        : `Falta: ${tiempo}`}
                    </span>
                  )}
                  <span className="TableroCard-players">
                    <i className="fa-solid fa-users"></i> {cantP}
                  </span>
                </div>
                <p className="TableroCard-desc">
                  {t.descripcion || "Sin descripción"}
                </p>
                <button
                  className="TableroCard-btn TableroCard-btn--disabled"
                  disabled
                >
                  {t.estado === "Pausado" ? "Pausado" : "Finalizado"}
                </button>
              </div>
            );
          })}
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

      {showProfile && (
        <div className="modal-overlay" onClick={() => setShowProfile(false)}>
          <div className="modal-tablero" onClick={(e) => e.stopPropagation()}>
            <div className="profile-header">
              <div className="profile-avatar-big">
                {foto ? (
                  <img src={foto} alt="avatar" className="profile-avatar-img" />
                ) : (
                  <span className="profile-avatar-letter">
                    {nombre[0]?.toUpperCase() || "?"}
                  </span>
                )}
              </div>
              <h2>{nombre}</h2>
            </div>
            <div className="profile-body">
              <p>
                <strong>UID:</strong> <span className="profile-uid">{uid}</span>
              </p>
              <p>
                <strong>Apodo:</strong> {nombre}
              </p>
              <p>
                <strong>Invitado:</strong> {anonimo ? "Sí" : "No"}
              </p>
            </div>
            <div className="modal-actions">
              <button
                className="modal-btn crear"
                onClick={() => setShowProfile(false)}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && deleteTarget && (
        <div className="modal-overlay" onClick={() => { setShowDeleteModal(false); setDeleteTarget(null); }}>
          <div className="modal-tablero delete-modal" onClick={(e) => e.stopPropagation()}>
            <div className="delete-modal-icon">
              <i className="fa-solid fa-triangle-exclamation"></i>
            </div>
            <h2>Eliminar tablero</h2>
            <p className="delete-modal-text">
              ¿Estás seguro de eliminar <strong>"{deleteTarget.nome}"</strong>?
            </p>
            <p className="delete-modal-warn">Esta acción no se puede deshacer.</p>
            <div className="modal-actions">
              <button
                className="modal-btn cancelar"
                onClick={() => { setShowDeleteModal(false); setDeleteTarget(null); }}
              >
                Cancelar
              </button>
              <button className="modal-btn delete-btn" onClick={confirmDelete}>
                <i className="fa-solid fa-trash-can"></i> Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Inicio;
