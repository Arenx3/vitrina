import { Link } from 'react-router-dom';
import { plots } from '../data/plots';
import styles from './Plots.module.css';

export default function Plots() {
  return (
    <main className={styles.page}>
      <h1>Find a plot</h1>
      <p>Ashby Vale has 3 allotment sites and 212 plots. Free plots can be booked straight away.</p>
      <div className={styles.filters}>
        <button>All sites</button><button>Mill Street</button><button>Church Lane</button><button>Riverside Fields</button>
      </div>
      <ul className={styles.list}>
        {plots.map((p) => (
          <li key={p.id}>
            <Link to={`/plots/${p.id}`}>
              <strong>{p.site} · plot {p.number}</strong>
              <span>{p.size} · {p.sizeM2} m²{p.water ? ' · water' : ''}{p.shed ? ' · shed' : ''}</span>
              <span>{p.status === 'free' ? 'Free now' : p.status === 'waiting' ? 'Waiting list' : 'Taken'}</span>
              <span>£{p.pricePerSeason} a season</span>
            </Link>
          </li>
        ))}
      </ul>
      <nav className={styles.tabbar}><Link to="/">Plots</Link><Link to="/bookings">My bookings</Link><Link to="/account">Account</Link></nav>
    </main>
  );
}
