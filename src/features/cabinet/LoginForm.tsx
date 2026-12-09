"use client";
import { useActionState } from "react";
import { loginAction, type ActionState } from "@/app/kabinet/actions";
import { Input } from "@/ui/Field";
import { FormMessage, SubmitButton } from "./FormBits";

export function LoginForm() {
  const [state, action] = useActionState<ActionState, FormData>(loginAction, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <Input label="E-mail" name="email" type="email" autoComplete="username" required />
      <Input label="Heslo" name="password" type="password" autoComplete="current-password" required />
      <FormMessage state={state} />
      <SubmitButton size="lg" block pendingText="Přihlašuji…">
        Přihlásit se
      </SubmitButton>
    </form>
  );
}
