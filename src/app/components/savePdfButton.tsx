"use client";

import { useEffect } from "react";
import { endsWithEquals, loadCalculator } from "@/app/components/editor/mathAnswers";

function savePdf(title: string) {
    const pageTitle = document.title;
    document.title = title;
    window.addEventListener(
        "afterprint",
        () => {
            document.title = pageTitle;
        },
        { once: true }
    );
    window.print();
}

function wait(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function SavePdfButton({ title, autoPrint = false }: { title: string; autoPrint?: boolean }) {
    useEffect(() => {
        if (!autoPrint) return;
        let cancelled = false;

        async function printWhenReady() {
            for (let tries = 0; !document.querySelector(".editor-content") && tries < 50; tries++) {
                await wait(100);
            }
            const equations = Array.from(document.querySelectorAll("[data-latex]"));
            if (equations.some((el) => endsWithEquals(el.getAttribute("data-latex") ?? ""))) {
                await loadCalculator().catch(() => {});
            }
            await wait(200);
            if (cancelled) return;

            window.history.replaceState(null, "", window.location.pathname);
            savePdf(title);
        }

        void printWhenReady();
        return () => {
            cancelled = true;
        };
    }, [autoPrint, title]);

    return (
        <button type="button" onClick={() => savePdf(title)} className="btn-outline">
            Save as PDF
        </button>
    );
}
