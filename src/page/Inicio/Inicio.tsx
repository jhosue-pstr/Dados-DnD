import { Link } from "react-router-dom";
import "./inicio.css";

const tableros = [
  { id: 1, nome: "Campaña Avernus", players: 4 },
  { id: 2, nome: "Mazmorra del Caos", players: 3 },
  { id: 3, nome: "Bosque Sombrío", players: 5 },
];

function Inicio() {
  return (
    <div className="inicio-page">
      <nav className="NavBar">
        <h1 className="NavBar-title">Tableros</h1>
        <input
          type="text"
          className="NavBar-search"
          placeholder="Buscar tablero..."
        />
        <button className="NavBar-btn">+ Crear nuevo tablero</button>
      </nav>

      <main className="TableroList">
        {tableros.map((t) => (
          <Link key={t.id} to={`/tablero/${t.id}`} className="TableroCard">
            <div className="TableroCard-header">
              <h2>{t.nome}</h2>
              <span className="TableroCard-players">{t.players} jugadores</span>
            </div>
            <p className="TableroCard-desc">
              Haz clic para ver o gestionar este tablero.
            </p>
            <button className="TableroCard-btn">Entrar</button>
          </Link>
        ))}
      </main>
    </div>
  );
}

export default Inicio;
