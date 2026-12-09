"use client";
import { useActionState, useState } from "react";
import { createUserAction, userAdminAction, type ActionState } from "@/app/kabinet/actions";
import { cn } from "@/lib/cn";
import { Button } from "@/ui/Button";
import { Input, controlClass } from "@/ui/Field";
import { FormMessage, SubmitButton } from "./FormBits";

interface U {
  id: string;
  name: string;
  email: string;
  role: "owner" | "manager";
  active: boolean;
  isDemo: boolean;
  lastLogin: string | null;
}

export function UserRow({ user, isMe }: { user: U; isMe: boolean }) {
  const [state, action] = useActionState<ActionState, FormData>(userAdminAction, {});
  const [pw, setPw] = useState(false);
  return (
    <li className="flex flex-col gap-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold">
            {user.name} {isMe && <span className="text-[13px] font-normal text-muted">(vy)</span>}
            {!user.active && <span className="ml-2 rounded-[8px] bg-surface-2 px-2 py-0.5 text-[12px] text-muted">deaktivován</span>}
            {user.isDemo && <span className="ml-2 rounded-[8px] bg-warning-soft px-2 py-0.5 text-[12px] text-warning">ukázkový</span>}
          </p>
          <p className="text-[13px] text-muted">{user.email}{user.lastLogin ? `, poslední přihlášení ${user.lastLogin}` : ", zatím bez přihlášení"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form action={action} className="flex items-center gap-2">
            <input type="hidden" name="id" value={user.id} />
            <input type="hidden" name="op" value="role" />
            <label className="sr-only" htmlFor={`role-${user.id}`}>Role</label>
            <select id={`role-${user.id}`} name="role" defaultValue={user.role} className={cn(controlClass, "min-h-11 w-36")} onChange={(e) => e.currentTarget.form?.requestSubmit()} disabled={isMe}>
              <option value="owner">Majitel</option>
              <option value="manager">Dispečer</option>
            </select>
          </form>
          <Button variant="secondary" onClick={() => setPw((v) => !v)}>Nové heslo</Button>
          {!isMe && (
            <form action={action}>
              <input type="hidden" name="id" value={user.id} />
              <input type="hidden" name="op" value={user.active ? "deactivate" : "activate"} />
              <SubmitButton variant={user.active ? "danger" : "secondary"} pendingText="…">{user.active ? "Deaktivovat" : "Aktivovat"}</SubmitButton>
            </form>
          )}
        </div>
      </div>
      {pw && (
        <form action={action} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="id" value={user.id} />
          <input type="hidden" name="op" value="password" />
          <Input label="Nové heslo (alespoň 10 znaků)" name="password" type="password" autoComplete="new-password" wrapClassName="flex-1 min-w-48" />
          <SubmitButton>Nastavit heslo</SubmitButton>
        </form>
      )}
      <FormMessage state={state} />
    </li>
  );
}

export function NewUserForm() {
  const [state, action] = useActionState<ActionState, FormData>(createUserAction, {});
  const f = state.fields ?? {};
  return (
    <form action={action} className="card grid gap-4 p-4 sm:grid-cols-2" key={state.ok ? state.message : "form"}>
      <h2 className="text-[20px] sm:col-span-2">Nový účet</h2>
      <Input label="Jméno" name="name" error={f.name} />
      <Input label="E-mail" name="email" type="email" error={f.email} />
      <div className="flex flex-col gap-2">
        <label htmlFor="new-role" className="text-[13px] font-semibold text-muted">Role</label>
        <select id="new-role" name="role" defaultValue="manager" className={controlClass}>
          <option value="manager">Dispečer</option>
          <option value="owner">Majitel</option>
        </select>
      </div>
      <Input label="Úvodní heslo" name="password" type="password" autoComplete="new-password" error={f.password} hint="Alespoň 10 znaků. Předejte ho osobně." />
      <div className="flex flex-col gap-2 sm:col-span-2">
        <FormMessage state={state} />
        <SubmitButton block>Vytvořit účet</SubmitButton>
      </div>
    </form>
  );
}
