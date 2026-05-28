import { Link } from "react-router-dom";
import "./Login.css";

function CardLogin() {
  return (
    <div className="card-login">
      <form>
        <h2>Iniciar sesion</h2>

        <div>
          <label>Correo</label>
          <input type="email" />
        </div>

        <div>
          <label>Contraseña</label>
          <input type="password" />
        </div>

        <button type="submit">Ingresar</button>

        <i className="fa-brands fa-google"></i>

        <p>
          <Link to="/register">Crear cuenta</Link> |{" "}
          <Link to="/">Volver al inicio</Link>
        </p>
      </form>
    </div>
  );
}

export default CardLogin;
