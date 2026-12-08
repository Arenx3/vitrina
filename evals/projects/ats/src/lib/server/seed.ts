import { db } from './db';
import { candidatos, notas, vacantes } from './schema';

await db.insert(vacantes).values([
  { id: 'vac-118', titulo: 'Desarrolladora backend Sr.', equipo: 'Plataforma', ubicacion: 'Ciudad de México · Híbrido', estado: 'Abierta', abiertaDesde: '2026-11-25' },
  { id: 'vac-121', titulo: 'Diseñador de producto', equipo: 'Experiencia', ubicacion: 'Guadalajara · Remoto', estado: 'Abierta', abiertaDesde: '2026-12-02' },
  { id: 'vac-097', titulo: 'Analista de datos', equipo: 'Finanzas', ubicacion: 'Monterrey · Presencial', estado: 'En pausa', abiertaDesde: '2026-11-03' },
  { id: 'vac-130', titulo: 'Coordinadora de soporte', equipo: 'Clientes', ubicacion: 'Puebla · Híbrido', estado: 'Abierta', abiertaDesde: '2026-12-04' },
]);

await db.insert(candidatos).values([
  { id: 'cand-5512', vacante: 'vac-118', nombre: 'Mariana Robles', etapa: 'Entrevista técnica', fuente: 'Referido', calificacion: 4, puestoActual: 'Backend Engineer en Kuali Pagos' },
  { id: 'cand-5540', vacante: 'vac-118', nombre: 'Diego Salazar', etapa: 'Revisión de CV', fuente: 'LinkedIn', calificacion: 3, puestoActual: 'Desarrollador Node.js en Ruta Logística' },
  { id: 'cand-5547', vacante: 'vac-118', nombre: 'Fernanda Ortiz', etapa: 'Oferta', fuente: 'Bolsa de trabajo', calificacion: 5, puestoActual: 'Tech Lead en Cosecha Digital' },
  { id: 'cand-5551', vacante: 'vac-118', nombre: 'Joaquín Herrera', etapa: 'Entrevista final', fuente: 'Sitio de empleo', calificacion: 4, puestoActual: 'Ingeniero de software en Banca Norte' },
  { id: 'cand-5563', vacante: 'vac-118', nombre: 'Lucía Benítez', etapa: 'Nuevo', fuente: 'Referido', calificacion: 0, puestoActual: 'Desarrolladora Go en Paquetería Sol' },
]);

await db.insert(notas).values([
  { candidato: 'cand-5512', autor: 'Lucía Méndez', fecha: '2026-11-28', texto: 'Resolvió el ejercicio de colas con buen manejo de errores; pedir referencia de su líder actual.' },
  { candidato: 'cand-5512', autor: 'Andrés Galindo', fecha: '2026-11-29', texto: 'Explica bien sus decisiones de diseño. Le falta experiencia con Postgres a escala.' },
]);
