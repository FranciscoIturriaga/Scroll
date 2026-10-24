import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import NewNoteForm from "@/app/components/newNote";

export default async function NewNotePage() {
    const user = await getCurrentUser();
    if (!user) return null;

    const enrollments = await prisma.enrollment.findMany({
        where: { userId: user.id },
        include: {
            class: {
                include: {
                    modules: { orderBy: { name: "asc" } },
                },
            },
        },
        orderBy: { class: { classId: "asc" } },
    });

    const classes = enrollments.map((e) => ({
        id: e.class.id,
        classId: e.class.classId,
        name: e.class.name,
        /**
         * This sorts by module number in ascending order
         */
        modules: [...e.class.modules]
            .sort((a, b) => {
                const numA = parseInt(a.name.match(/Module (\d+)/)?.[1] ?? "0", 10);
                const numB = parseInt(b.name.match(/Module (\d+)/)?.[1] ?? "0", 10);
                return numA - numB;
            })
            .map((m) => ({ id: m.id, name: m.name })),
    }));

    return (
        <div className="mx-auto max-w-2xl">
            <h1 className="mb-6 text-2xl font-semibold text-page-text">
                Create a new note
            </h1>
            <NewNoteForm classes={classes} />
        </div>
    );
}