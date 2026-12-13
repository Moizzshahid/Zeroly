'use client';

export default function Error({ reset }) {
  return (
    <section className="page-head">
      <h1>Something broke on our side</h1>
      <p>The page couldn’t load. This is usually brief. Try again, and if it keeps happening, come back in a few minutes.</p>
      <button className="btn" onClick={() => reset()}>Try again</button>
    </section>
  );
}
