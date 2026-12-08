import { useParams } from 'react-router-dom';
import { plots } from '../data/plots';

export default function Plot() {
  const { id } = useParams();
  const plot = plots.find((p) => p.id === id)!;
  return (
    <main style={{ padding: 16 }}>
      <p>{plot.site}</p>
      <h1>Plot {plot.number}</h1>
      <p>{plot.size} · {plot.sizeM2} m²</p>
      <p>{plot.notes}</p>
      <ul>
        <li>Water: {plot.water ? 'tap on the plot' : 'shared water butt'}</li>
        <li>Shed: {plot.shed ? 'yes' : 'no'}</li>
        <li>Season: 1 March to 31 October</li>
      </ul>
      <p>£{plot.pricePerSeason} for the 2027 season. Concessions pay half.</p>
      {plot.status === 'free' ? <button>Book this plot</button> : <button>Join the waiting list</button>}
    </main>
  );
}
