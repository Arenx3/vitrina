export type Plot = { id: string; site: string; number: string; size: string; sizeM2: number; status: 'free' | 'waiting' | 'taken'; water: boolean; shed: boolean; pricePerSeason: number; notes: string };

export const plots: Plot[] = [
  { id: 'ms-14', site: 'Mill Street', number: '14', size: 'Half plot', sizeM2: 125, status: 'free', water: true, shed: false, pricePerSeason: 48, notes: 'South-facing, two raised beds left by the previous tenant.' },
  { id: 'ms-22', site: 'Mill Street', number: '22', size: 'Full plot', sizeM2: 250, status: 'waiting', water: true, shed: true, pricePerSeason: 86, notes: 'Shed has a new felt roof (March 2026). Three people ahead of you on the list.' },
  { id: 'ch-03', site: 'Church Lane', number: '3', size: 'Starter bed', sizeM2: 30, status: 'free', water: false, shed: false, pricePerSeason: 18, notes: 'Water butt shared with plots 2 and 4. Good for a first season.' },
  { id: 'ch-09', site: 'Church Lane', number: '9', size: 'Half plot', sizeM2: 125, status: 'taken', water: true, shed: false, pricePerSeason: 48, notes: 'Taken until October 2027.' },
  { id: 'rf-31', site: 'Riverside Fields', number: '31', size: 'Full plot', sizeM2: 250, status: 'free', water: true, shed: true, pricePerSeason: 86, notes: 'Floods at the bottom edge after heavy rain; the top half drains well.' },
];

export const bookings = [
  { id: 'bk-5521', plot: 'ms-14', season: '2027 season (1 Mar – 31 Oct)', status: 'Confirmed', paid: 48, keyCollection: 'Sat 27 Feb, 10:00–12:00, Mill Street gate' },
  { id: 'bk-5498', plot: 'ch-03', season: '2026 season', status: 'Ended', paid: 18, keyCollection: 'Returned 2 Nov 2026' },
];
