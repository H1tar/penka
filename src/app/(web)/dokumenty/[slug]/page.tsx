import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSettings } from "@/server/repositories/settings";
import { getDocument } from "@/server/templates/documents";

export async function generateMetadata(props: PageProps<"/dokumenty/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const { company } = await getSettings();
  return { title: getDocument(slug, company)?.title ?? "Dokument" };
}

export default async function DocumentPage(props: PageProps<"/dokumenty/[slug]">) {
  const { slug } = await props.params;
  const { company } = await getSettings();
  const doc = getDocument(slug, company);
  if (!doc) notFound();
  return (
    <article className="mx-auto flex max-w-[68ch] flex-col gap-6 px-4 pb-16 pt-8">
      <h1 className="text-[32px]">{doc.title}</h1>
      {doc.sections.map((s) => (
        <section key={s.heading} className="flex flex-col gap-2">
          <h2 className="text-[20px]">{s.heading}</h2>
          {s.body.map((p, i) => (
            <p key={i} className="text-[16px] text-muted">{p}</p>
          ))}
        </section>
      ))}
    </article>
  );
}
