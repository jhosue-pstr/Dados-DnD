import "./Login.css";
import CardLogin from "../../components/Login/Login";
function Login() {
  return (
    <div className="login-page">
      <div className="login-texto">
        <h1>Bienvenido de vuelta</h1>
        <p>
          Reúne a tu grupo, lanza los dados y deja que el destino decida.<br />
          Cada aventura comienza con un click.
        </p>
      </div>
      <div className="login-form-side">
        <CardLogin />
      </div>
    </div>
  );
}

export default Login;
