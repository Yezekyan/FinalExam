import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, Input } from "../../../components/ui";
import { getApiErrorMessage } from "../../../lib/apiClient";
import { useLogin } from "../hooks/useAuth";
import { loginRequestSchema, type LoginRequest } from "../schemas/auth.schemas";

export function LoginForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const loginMutation = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginRequest>({ resolver: zodResolver(loginRequestSchema) });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await loginMutation.mutateAsync(values);
    } catch {
      return;
    }
    const from = (location.state as { from?: { pathname: string; search: string; hash: string } } | null)
      ?.from;
    navigate(from ? `${from.pathname}${from.search}${from.hash}` : "/workspaces", { replace: true });
  });

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label className="field__label" htmlFor="login-email">
          Email
        </label>
        <Input id="login-email" type="email" autoComplete="email" {...register("email")} />
        {errors.email && <p className="field__error">{errors.email.message}</p>}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="login-password">
          Password
        </label>
        <Input
          id="login-password"
          type="password"
          autoComplete="current-password"
          {...register("password")}
        />
        {errors.password && <p className="field__error">{errors.password.message}</p>}
      </div>

      {loginMutation.isError && (
        <p className="form-error" role="alert">
          {getApiErrorMessage(loginMutation.error)}
        </p>
      )}

      <Button type="submit" isLoading={loginMutation.isPending}>
        Sign in
      </Button>
    </form>
  );
}
