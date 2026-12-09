"use client";

import Link from "next/link";
import { useActionState } from "react";
import { forgotPasswordAction, loginAction, registerAction, resetPasswordAction } from "@/app/actions/auth";
import { Field, PrimaryButton } from "./ui";

type AuthState = { error?: string } | null;

export function LoginForm({
  next,
  inviteToken,
}: {
  next?: string;
  inviteToken?: string;
}) {
  const [state, action] = useActionState(loginAction, null as AuthState);
  return (
    <form action={action} className="space-y-4">
      <Field label="Email" name="email" type="email" required />
      <Field label="Password" name="password" type="password" required />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {inviteToken ? <input type="hidden" name="inviteToken" value={inviteToken} /> : null}
      {state?.error ? <p className="text-sm text-blood">{state.error}</p> : null}
      <PrimaryButton>Enter the pit</PrimaryButton>
      <p className="text-sm text-mist">
        <Link className="text-amber" href="/forgot-password">
          Forgot password?
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, null as { message?: string } | null);
  return (
    <form action={action} className="space-y-4">
      <Field label="Email" name="email" type="email" required />
      {state?.message ? <p className="text-sm text-paper">{state.message}</p> : null}
      <PrimaryButton disabled={pending}>{pending ? "Sending…" : "Send reset link"}</PrimaryButton>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, null as AuthState);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <Field label="New password" name="newPassword" type="password" required placeholder="At least 8 characters" />
      <Field label="Confirm password" name="confirmPassword" type="password" required />
      {state?.error ? <p className="text-sm text-blood">{state.error}</p> : null}
      <PrimaryButton disabled={pending}>{pending ? "Saving…" : "Update password"}</PrimaryButton>
    </form>
  );
}

export function RegisterForm({
  next,
  inviteToken,
  showTeamName,
}: {
  next?: string;
  inviteToken?: string;
  showTeamName?: boolean;
}) {
  const [state, action] = useActionState(registerAction, null as AuthState);
  return (
    <form action={action} className="space-y-4">
      <Field label="Display name" name="displayName" required placeholder="How you show up on the board" />
      <Field label="Email" name="email" type="email" required />
      <Field label="Password" name="password" type="password" required placeholder="At least 8 characters" />
      {showTeamName ? <Field label="Team name" name="teamName" placeholder="Your squad" /> : null}
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {inviteToken ? <input type="hidden" name="inviteToken" value={inviteToken} /> : null}
      {state?.error ? <p className="text-sm text-blood">{state.error}</p> : null}
      <PrimaryButton>Create account</PrimaryButton>
    </form>
  );
}
