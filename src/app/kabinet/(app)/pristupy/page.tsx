import { formatDateTime } from "@/lib/format";
import { requireUser } from "@/server/auth/session";
import { listUsers } from "@/server/services/users";
import { NewUserForm, UserRow } from "@/features/cabinet/UsersAdmin";

export default async function AccessPage() {
  const me = await requireUser("owner");
  const users = await listUsers();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-[28px] lg:text-[32px]">Přístupy</h1>
        <p className="text-[15px] text-muted">Každý člověk má vlastní účet. Majitel smí měnit ceník, firmu, hru a přístupy. Dispečer vidí a vyřizuje poptávky.</p>
      </div>
      <ul className="card divide-y-[0.5px] divide-border">
        {users.map((u) => (
          <UserRow key={u.id} user={{ ...u, lastLogin: u.lastLoginAt ? formatDateTime(u.lastLoginAt) : null }} isMe={u.id === me.id} />
        ))}
      </ul>
      <NewUserForm />
    </div>
  );
}
