import { Link } from "react-router-dom";
import "./register.css";

function CardRegister() {
  return (
    <div className="card-register">
      <form>
        <h2>Registro</h2>

        <div>
          <label>Usuario</label>
          <input type="text" />
        </div>

        <div>
          <label>Correo</label>
          <input type="email" />
        </div>

        <div>
          <label>Contraseña</label>
          <input type="password" />
        </div>

        <div>
          <label>Repetir contraseña</label>
          <input type="password" />
        </div>

        <button type="submit">Crear cuenta</button>

        <i className="fa-brands fa-google"></i>

        <p>
          <Link to="/login">Ya tengo cuenta</Link> |{" "}
          <Link to="/">Volver al inicio</Link>
        </p>
      </form>
    </div>
  );
}

export default CardRegister;
