import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { updateProfile } from "firebase/auth";
import { registerWithEmail, loginWithGoogle } from "../../hooks/firebase/Auth";
import { recopila } from "../../hooks/firebase/DB/usuario";
import "./register.css";

function CardRegister() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function validarPassword(pw: string): string | null {
    if (pw.length < 8) return "Mínimo 8 caracteres";
    if (!/[A-Z]/.test(pw)) return "Debe tener al menos una mayúscula";
    if (!/[a-z]/.test(pw)) return "Debe tener al menos una minúscula";
    return null;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!email.includes("@")) {
      setError("Correo inválido, debe contener @");
      return;
    }

    const pwError = validarPassword(password);
    if (pwError) {
      setError(pwError);
      return;
    }

    if (password !== confirm) {
      setError("Las contraseñas no coinciden");
      return;
    }

    try {
      const cred = await registerWithEmail(email, password);
      await updateProfile(cred.user, { displayName: username });
      await recopila(
        cred.user.uid,
        cred.user.email ?? "",
        username,
        cred.user.photoURL ?? "",
      );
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
    <div className="card-register">
      <form onSubmit={handleSubmit}>
        <h2>Registro</h2>

        {error && <p className="error">{error}</p>}

        <div>
          <label>Usuario</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>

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

        <div>
          <label>Repetir contraseña</label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
        </div>

        <button type="submit">Crear cuenta</button>

        <i className="fa-brands fa-google" onClick={handleGoogle}></i>

        <p>
          <Link to="/login">Ya tengo cuenta</Link> |{" "}
          <Link to="/">Volver al inicio</Link>
        </p>
      </form>
    </div>
  );
}

export default CardRegister;
