import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import NoteEditor from "@/app/components/noteEditor";

type Props = {
    params: Promise<{ id: string }>;
};

export default async function EditNotePage({ params }: Props) {
    const { id } = await params;
    const user = await getCurrentUser();
    if (!user) redirect("/login");

    const note = await prisma.note.findUnique({
        where: { id, userId: user.id },
        select: {
            id: true,
            title: true,
            body: true,
            class: { select: { classId: true, name: true } },
            module: { select: { name: true } },
        },
    });

    if (!note) notFound();

    return (
        <NoteEditor
            note={{
                id: note.id,
                title: note.title,
                body: note.body,
                className: note.class ? `${note.class.classId} — ${note.class.name}` : null,
                moduleName: note.module?.name ?? null,
            }}
        />
    );
}
