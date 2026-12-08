/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{html,svelte,ts}'],
  theme: {
    extend: {
      colors: {
        marca: '#4f46e5',
        'marca-oscuro': '#3730a3',
        exito: '#16a34a',
        alerta: '#dc2626',
      },
    },
  },
};
