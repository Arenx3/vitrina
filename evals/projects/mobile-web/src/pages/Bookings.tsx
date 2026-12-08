import { bookings, plots } from '../data/plots';

export default function Bookings() {
  return (
    <main style={{ padding: 16 }}>
      <h1>My bookings</h1>
      {bookings.map((b) => {
        const p = plots.find((x) => x.id === b.plot)!;
        return (
          <section key={b.id}>
            <h2>{p.site} · plot {p.number}</h2>
            <p>{b.season} · {b.status}</p>
            <p>Paid £{b.paid}</p>
            <p>Keys: {b.keyCollection}</p>
          </section>
        );
      })}
      <p>Leaving your plot? Tell us by 30 November so the next person on the list can have it.</p>
    </main>
  );
}
