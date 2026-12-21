import { useContext, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import ChatContext from "../ChatContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login } = useContext(ChatContext);
  const [searchParams] = useSearchParams();

  // Surface the result of the email-verification redirect.
  useEffect(() => {
    const verification = searchParams.get("verification");
    if (verification === "success") {
      toast.success("Email verified — you can log in now");
    } else if (verification === "failed") {
      toast.error("That verification link is invalid or has expired");
    }
  }, [searchParams]);

  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await login(email, password);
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
              src="https://mdbcdn.b-cdn.net/img/Photos/new-templates/bootstrap-login-form/draw2.webp"
              className="img-fluid"
              alt="Sign in"
            />
          </div>
          <div className="col-md-8 col-lg-6 col-xl-4 offset-xl-1">
            <form onSubmit={submit}>
              <h3 className="mb-3 me-3" style={{ fontFamily: "sans-serif" }}>
                Let&apos;s do some GupSup !
              </h3>

              <div className="form-outline mb-4">
                <input
                  onChange={(e) => setEmail(e.currentTarget.value)}
                  type="email"
                  id="loginEmail"
                  className="form-control form-control-lg"
                  placeholder="Enter your email address"
                  value={email}
                  required
                  autoComplete="email"
                />
                <label className="form-label" htmlFor="loginEmail">
                  Email address
                </label>
              </div>

              <div className="form-outline mb-3">
                <input
                  onChange={(e) => setPassword(e.currentTarget.value)}
                  type="password"
                  id="loginPassword"
                  className="form-control form-control-lg"
                  placeholder="Enter password"
                  value={password}
                  required
                  autoComplete="current-password"
                />
                <label className="form-label" htmlFor="loginPassword">
                  Password
                </label>
              </div>

              <div className="text-center text-lg-start mt-4 pt-1">
                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  style={{ paddingLeft: "2.5rem", paddingRight: "2.5rem" }}
                  disabled={submitting}
                >
                  {submitting ? "Logging in…" : "Login"}
                </button>
                <p className="small fw-bold mt-2 pt-1 mb-0">
                  Don&apos;t have an account?{" "}
                  <Link to="/register" className="link-danger">
                    Register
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
