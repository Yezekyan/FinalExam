import { Link } from "react-router-dom";
import { LoginForm, RegisterForm } from "../components";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  return (
    <main className="auth-page">
      <div className="auth-card">
        <header className="auth-card__header">
          <h1 className="auth-card__brand">FlowBoard</h1>
          <p className="auth-card__subtitle">
            {mode === "login" ? "Sign in to your workspace" : "Create your account"}
          </p>
        </header>

        {mode === "login" ? <LoginForm /> : <RegisterForm />}

        <p className="auth-card__switch">
          {mode === "login" ? (
            <>
              No account yet? <Link to="/register">Create one</Link>
            </>
          ) : (
            <>
              Already have an account? <Link to="/login">Sign in</Link>
            </>
          )}
        </p>
      </div>
    </main>
  );
}
