import Link from "next/link";

export default function PageAccueil() {
  return (
    <main
      style={{
        fontFamily: "sans-serif",
        margin: "4rem auto",
        maxWidth: "40rem",
        padding: "0 1rem",
      }}
    >
      <h1>TPlan</h1>
      <p>Planning d’équipe.</p>
      <nav>
        <ul>
          <li>
            <Link href="/planning">Planning</Link>
          </li>
          <li>
            <Link href="/categories">Catégories</Link>
          </li>
          <li>
            <Link href="/organisation">Organisation</Link>
          </li>
        </ul>
      </nav>
    </main>
  );
}
