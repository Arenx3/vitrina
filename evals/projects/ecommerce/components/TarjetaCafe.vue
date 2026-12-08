<script setup lang="ts">
defineProps<{ cafe: { slug: string; nombre: string; origen: string; notas: string[]; precio250: number; tueste: string; imagen: string } }>();
const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
</script>

<template>
  <NuxtLink :to="`/cafes/${cafe.slug}`" class="tarjeta">
    <img :src="cafe.imagen" :alt="`Bolsa de café ${cafe.nombre}`" width="320" height="320" />
    <h3>{{ cafe.nombre }}</h3>
    <p>{{ cafe.origen }} · tueste {{ cafe.tueste }}</p>
    <p>{{ cafe.notas.join(', ') }}</p>
    <p>{{ euros.format(cafe.precio250) }} / 250 g</p>
  </NuxtLink>
</template>
