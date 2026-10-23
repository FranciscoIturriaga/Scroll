import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

type Props = {
    params: Promise<{ id: string }>;
};

export default async function EditNotePage({ params }: Props) {
    const { id } = await params;
    const user = await getCurrentUser();
    if (!user) redirect("/login");

    const note = await prisma.note.findUnique({
        where: { id, userId: user.id },
        select: { id: true },
    });

    if (!note) notFound();
    //TODO: Remove the following and insert the editor here
    return (
        <div className="flex flex-1 items-center justify-center px-8 py-24">
            <p className="text-lg text-subtle-text">Editor goes here.</p>
        </div>
    );
}