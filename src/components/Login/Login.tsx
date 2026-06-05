import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginWithEmail, loginWithGoogle } from "../../hooks/firebase/Auth";
import { recopila } from "../../hooks/firebase/DB/usuario";
import "./Login.css";

function CardLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await loginWithEmail(email, password);
      navigate("/inicio");
    } catch (err: unknown) {
      if (err instanceof Error) setError(err.message);
    }
  }

  async function handleGoogle() {
    setError("");
    try {
      const cred = await loginWithGoogle();
      await recopila(
        cred.user.uid,
        cred.user.email ?? "",
        cred.user.displayName ?? "Sin nombre",
        cred.user.photoURL ?? "",
      );
      navigate("/inicio");
    } catch (err: unknown) {
      if (err instanceof Error) setError(err.message);
    }
  }

  return (
    <div className="card-login">
      <form onSubmit={handleSubmit}>
        <h2>Iniciar sesion</h2>

        {error && <p className="error">{error}</p>}

        <div>
          <label>Correo</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
          <label>Contraseña</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button type="submit">Ingresar</button>

        <i className="fa-brands fa-google" onClick={handleGoogle}></i>

        <p>
          <Link to="/register">Crear cuenta</Link> |{" "}
          <Link to="/">Volver al inicio</Link>
        </p>
      </form>
    </div>
  );
}

export default CardLogin;
