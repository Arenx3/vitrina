import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import Plots from './pages/Plots';
import Plot from './pages/Plot';
import Bookings from './pages/Bookings';

const router = createBrowserRouter([
  { path: '/', element: <Plots /> },
  { path: '/plots/:id', element: <Plot /> },
  { path: '/bookings', element: <Bookings /> },
]);

ReactDOM.createRoot(document.getElementById('root')!).render(<RouterProvider router={router} />);
