const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type Health = { status: string; database: string };

async function getHealth(): Promise<Health | null> {
  try {
    const res = await fetch(`${API_URL}/health`, { cache: "no-store" });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export default async function Home() {
  const health = await getHealth();

  return (
    <main>
      <h1>memour</h1>
      <ul>
        <li>API: {health ? health.status : "unreachable"}</li>
        <li>Database: {health ? health.database : "unknown"}</li>
      </ul>
    </main>
  );
}
