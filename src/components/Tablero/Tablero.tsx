import { useEffect, useState } from "react";
import "./Tablero.css";

function generarCodigo(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let codigo = "";
  for (let i = 0; i < 6; i++) {
    codigo += chars[Math.floor(Math.random() * chars.length)];
  }
  return codigo;
}

interface Props {
  onSubmit: (data: {
    nome: string;
    descripcion: string;
    sistema: string;
    estado: string;
    fechaJuego: string;
    imagen: string;
    codigo: string;
    contrasena: string;
  }) => void;
  onCancel: () => void;
}

function CrearTablero({ onSubmit, onCancel }: Props) {
  const [nome, setNome] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [sistema, setSistema] = useState("D&D 5e");
  const [estado, setEstado] = useState("Activo");
  const [fechaJuego, setFechaJuego] = useState("");
  const [imagen, setImagen] = useState("");
  const [codigo, setCodigo] = useState("");
  const [usarContrasena, setUsarContrasena] = useState(false);
  const [contrasena, setContrasena] = useState("");

  useEffect(() => {
    setCodigo(generarCodigo());
  }, []);

  function handleSubmit() {
    if (!nome.trim()) return;
    onSubmit({
      nome: nome.trim(),
      descripcion,
      sistema,
      estado,
      fechaJuego,
      imagen,
      codigo,
      contrasena: usarContrasena ? contrasena : "",
    });
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-tablero modal-tablero--grande" onClick={(e) => e.stopPropagation()}>
        <h2>Crear tablero</h2>

        <label>Nombre</label>
        <input
          type="text"
          placeholder="Nombre del tablero"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          autoFocus
        />

        <label>Descripción</label>
        <textarea
          placeholder="¿De qué va la campaña?"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
        />

        <label>Sistema</label>
        <select value={sistema} onChange={(e) => setSistema(e.target.value)}>
          <option>D&D 5e</option>
          <option>D&D 2024</option>
          <option>Pathfinder 2e</option>
          <option>Call of Cthulhu</option>
          <option>Vampiro: La Mascarada</option>
          <option>Otro</option>
        </select>

        <label>Estado</label>
        <select value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option>Activo</option>
          <option>Pausado</option>
          <option>Finalizado</option>
        </select>

        <label>Próxima sesión</label>
        <input
          type="datetime-local"
          value={fechaJuego}
          min={new Date().toISOString().slice(0, 16)}
          onChange={(e) => setFechaJuego(e.target.value)}
        />

        <label>Imagen (URL)</label>
        <input
          type="text"
          placeholder="https://..."
          value={imagen}
          onChange={(e) => setImagen(e.target.value)}
        />

        <label>Código de acceso</label>
        <div className="codigo-row">
          <input
            type="text"
            value={codigo}
            readOnly
            className="codigo-input"
          />
          <button
            type="button"
            className="modal-btn small"
            onClick={() => { navigator.clipboard.writeText(codigo); }}
          >
            Copiar
          </button>
        </div>

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={usarContrasena}
            onChange={(e) => setUsarContrasena(e.target.checked)}
          />
          Proteger con contraseña
        </label>

        {usarContrasena && (
          <input
            type="text"
            placeholder="Contraseña del tablero"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
          />
        )}

        <div className="modal-actions">
          <button className="modal-btn cancelar" onClick={onCancel}>Cancelar</button>
          <button className="modal-btn crear" onClick={handleSubmit}>Crear</button>
        </div>
      </div>
    </div>
  );
}

export default CrearTablero;
