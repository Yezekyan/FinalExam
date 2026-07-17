import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { Button, Input } from "../../../components/ui";
import { getApiErrorMessage } from "../../../lib/apiClient";
import { useRegister } from "../hooks/useAuth";
import { registerRequestSchema, type RegisterRequest } from "../schemas/auth.schemas";

export function RegisterForm() {
  const navigate = useNavigate();
  const registerMutation = useRegister();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterRequest>({ resolver: zodResolver(registerRequestSchema) });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await registerMutation.mutateAsync(values);
    } catch {
      return;
    }
    navigate("/workspaces", { replace: true });
  });

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label className="field__label" htmlFor="register-email">
          Email
        </label>
        <Input id="register-email" type="email" autoComplete="email" {...register("email")} />
        {errors.email && <p className="field__error">{errors.email.message}</p>}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="register-username">
          Username
        </label>
        <Input id="register-username" autoComplete="username" {...register("username")} />
        {errors.username && <p className="field__error">{errors.username.message}</p>}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="register-display-name">
          Display name
        </label>
        <Input id="register-display-name" autoComplete="name" {...register("displayName")} />
        {errors.displayName && <p className="field__error">{errors.displayName.message}</p>}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="register-password">
          Password
        </label>
        <Input
          id="register-password"
          type="password"
          autoComplete="new-password"
          {...register("password")}
        />
        {errors.password && <p className="field__error">{errors.password.message}</p>}
      </div>

      {registerMutation.isError && (
        <p className="form-error" role="alert">
          {getApiErrorMessage(registerMutation.error)}
        </p>
      )}

      <Button type="submit" isLoading={registerMutation.isPending}>
        Create account
      </Button>
    </form>
  );
}
