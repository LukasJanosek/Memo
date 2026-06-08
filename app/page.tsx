import Link from "next/link";

export default function Home() {
  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold mb-2">DocVault</h1>
      <p className="mb-4">A personal document manager that saves your notes locally in the browser.</p>
      <Link href="/docs" className="text-blue-600 underline">
        Open workspace
      </Link>
    </main>
  );
}
