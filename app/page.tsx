import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-8">
      <div className="max-w-sm text-center">
        <span className="material-symbols-outlined text-blue-600 mb-3 block" style={{ fontSize: 40 }} aria-hidden="true">book_4</span>
        <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100 mb-3">Memo</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-8 leading-relaxed">
          A personal document manager that saves your notes locally in the
          browser — no account, no server, no sync.
        </p>
        <Link
          href="/docs"
          className="inline-flex items-center justify-center rounded-md bg-blue-600 px-6 py-3 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          Open workspace →
        </Link>
      </div>
    </main>
  );
}
