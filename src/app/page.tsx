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
            <a href="/planning">Planning</a>
          </li>
          <li>
            <a href="/organisation">Organisation</a>
          </li>
        </ul>
      </nav>
    </main>
  );
}
