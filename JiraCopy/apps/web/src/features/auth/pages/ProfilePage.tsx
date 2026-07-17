import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { UpdateProfileRequest } from "@flowboard/contracts";
import { Button, Input } from "../../../components/ui";
import { AppTopbar } from "../../../components/shared";
import { getApiErrorMessage } from "../../../lib/apiClient";
import type { UserDTO } from "../../../types";
import { useCurrentUser, useUpdateProfile } from "../hooks/useAuth";

const profileFormSchema = z.object({
  displayName: z.string().trim().min(1, "Display name is required").max(100),
  avatarUrl: z.union([z.literal(""), z.string().trim().url("Must be a valid URL").max(500)]),
});
type ProfileFormValues = z.infer<typeof profileFormSchema>;

function ProfileForm({ user }: { user: UserDTO }) {
  const updateProfileMutation = useUpdateProfile();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, dirtyFields, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { displayName: user.displayName, avatarUrl: user.avatarUrl ?? "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    const input: UpdateProfileRequest = {
      ...(dirtyFields.displayName ? { displayName: values.displayName } : {}),
      ...(dirtyFields.avatarUrl ? { avatarUrl: values.avatarUrl === "" ? null : values.avatarUrl } : {}),
    };
    const updated = await updateProfileMutation.mutateAsync(input).catch(() => null);
    if (updated) {
      reset({ displayName: updated.displayName, avatarUrl: updated.avatarUrl ?? "" });
    }
  });

  return (
    <form className="profile-form" onSubmit={onSubmit} noValidate>
      <div className="profile-form__identity">
        <span className="profile-form__avatar" aria-hidden="true">
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt="" />
          ) : (
            user.displayName.charAt(0).toUpperCase()
          )}
        </span>
        <dl className="profile-form__meta">
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Username</dt>
            <dd>{user.username}</dd>
          </div>
        </dl>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="profile-display-name">
          Display name
        </label>
        <Input id="profile-display-name" {...register("displayName")} />
        {errors.displayName && <p className="field__error">{errors.displayName.message}</p>}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="profile-avatar-url">
          Avatar URL
        </label>
        <Input
          id="profile-avatar-url"
          type="url"
          placeholder="https://…  (leave empty for none)"
          {...register("avatarUrl")}
        />
        {errors.avatarUrl && <p className="field__error">{errors.avatarUrl.message}</p>}
      </div>

      {updateProfileMutation.isError && (
        <p className="form-error" role="alert">
          {getApiErrorMessage(updateProfileMutation.error)}
        </p>
      )}

      <div className="profile-form__actions">
        {updateProfileMutation.isSuccess && !isDirty && (
          <span className="profile-form__saved" role="status">
            Saved
          </span>
        )}
        <Button type="submit" disabled={!isDirty} isLoading={updateProfileMutation.isPending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

export function ProfilePage() {
  const { data: user } = useCurrentUser();

  return (
    <div>
      <AppTopbar />
      <main className="profile-page">
        <div className="profile-card">
          <h1 className="profile-card__title">Profile</h1>
          {user && <ProfileForm key={user.id} user={user} />}
        </div>
      </main>
    </div>
  );
}
