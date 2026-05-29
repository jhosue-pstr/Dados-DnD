import { Link, Routes, Route } from "react-router-dom";
import Login from "./page/Login/Login";
import Registro from "./page/Register/Register";
import Inicio from "./page/Inicio/Inicio";
import Tablero from "./page/Tablero/Tablero";
import "./App.css";

function App() {
  return (
    <div>
      <Routes>
        <Route
          path="/"
          element={
            <div className="home-page">
              <h1 className="Titulo">Dados para D&D</h1>
              <div className="Botones">
                <Link to="/login">
                  <button className="Boton">Iniciar sesion</button>
                </Link>
                <Link to="inicio">
                  <button className="Boton">Invitado</button>
                </Link>
              </div>
              <div className="bubbles">
                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Registro />} />
        <Route path="/inicio" element={<Inicio />} />
        <Route path="/tablero/:id" element={<Tablero />} />
      </Routes>
    </div>
  );
}

export default App;
