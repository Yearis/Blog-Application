import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
    return (
        <section className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center px-4 py-20 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <FileQuestion className="h-7 w-7" />
            </div>

            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                404 · Not found
            </p>

            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
                Page not found
            </h1>

            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                The page you&apos;re looking for doesn&apos;t exist or may have
                been moved.
            </p>

            <Link
                href="/"
                className="mt-6 inline-flex h-9 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
                Back to Home
            </Link>
        </section>
    );
}
