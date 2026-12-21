import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import ChatContext from "../ChatContext";

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { signup } = useContext(ChatContext);

  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await signup(email, password, name);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="vh-100 d-flex align-items-center">
      <div className="container-fluid h-custom">
        <div className="row d-flex justify-content-center align-items-center h-100">
          <div className="col-md-9 col-lg-6 col-xl-5">
            <img
              src="https://st.depositphotos.com/18722762/51522/v/450/depositphotos_515228796-stock-illustration-online-registration-sign-login-account.jpg"
              className="img-fluid"
              alt="Create account"
            />
          </div>
          <div className="col-md-8 col-lg-6 col-xl-4 offset-xl-1">
            <form onSubmit={submit}>
              <h3 className="mb-3 me-3" style={{ fontFamily: "sans-serif" }}>
                Join GupSup !
              </h3>

              <div className="form-outline mb-3">
                <input
                  onChange={(e) => setName(e.currentTarget.value)}
                  type="text"
                  id="registerName"
                  className="form-control form-control-lg"
                  placeholder="Enter your Name"
                  value={name}
                  required
                  minLength={2}
                  maxLength={60}
                  autoComplete="name"
                />
                <label className="form-label" htmlFor="registerName">
                  Name
                </label>
              </div>

              <div className="form-outline mb-3">
                <input
                  onChange={(e) => setEmail(e.currentTarget.value)}
                  type="email"
                  id="registerEmail"
                  className="form-control form-control-lg"
                  placeholder="Enter your email address"
                  value={email}
                  required
                  autoComplete="email"
                />
                <label className="form-label" htmlFor="registerEmail">
                  Email address
                </label>
              </div>

              <div className="form-outline mb-3">
                <input
                  onChange={(e) => setPassword(e.currentTarget.value)}
                  type="password"
                  id="registerPassword"
                  className="form-control form-control-lg"
                  placeholder="Enter password (min 8 characters)"
                  value={password}
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
                <label className="form-label" htmlFor="registerPassword">
                  Password
                </label>
              </div>

              <div className="text-center text-lg-start mt-2 pt-2">
                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  style={{ paddingLeft: "2.5rem", paddingRight: "2.5rem" }}
                  disabled={submitting}
                >
                  {submitting ? "Creating…" : "Register"}
                </button>
                <p className="small fw-bold mt-2 pt-1 mb-0">
                  Already have an account?{" "}
                  <Link to="/" className="link-danger">
                    Login
                  </Link>
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
