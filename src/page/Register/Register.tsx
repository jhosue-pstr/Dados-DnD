import "./Register.css";
import CardRegister from "../../components/Register/Register";

function Registro() {
  return (
    <div className="register-page">
      <div className="register-texto">
        <h1>Crea tu cuenta</h1>
        <p>
          Forja tu leyenda, elegido.<br />
          El destino de los dados te espera.
        </p>
      </div>
      <div className="register-form-side">
        <CardRegister />
      </div>
    </div>
  );
}

export default Registro;
