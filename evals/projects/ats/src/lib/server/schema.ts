import { integer, pgTable, text } from 'drizzle-orm/pg-core';

export const vacantes = pgTable('vacantes', {
  id: text('id').primaryKey(),
  titulo: text('titulo').notNull(),
  equipo: text('equipo').notNull(),
  ubicacion: text('ubicacion').notNull(),
  estado: text('estado').notNull(),
  abiertaDesde: text('abierta_desde').notNull(),
});

export const candidatos = pgTable('candidatos', {
  id: text('id').primaryKey(),
  vacante: text('vacante').references(() => vacantes.id),
  nombre: text('nombre').notNull(),
  etapa: text('etapa').notNull(),
  fuente: text('fuente').notNull(),
  calificacion: integer('calificacion').notNull(),
  puestoActual: text('puesto_actual'),
});

export const notas = pgTable('notas', {
  candidato: text('candidato').references(() => candidatos.id),
  autor: text('autor').notNull(),
  fecha: text('fecha').notNull(),
  texto: text('texto').notNull(),
});
