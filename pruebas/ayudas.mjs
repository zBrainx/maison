import { readFileSync } from 'node:fs';
import { SemillaService } from '../js/servicios/SemillaService.js';

export const leerSemillas = () => Object.fromEntries(
  SemillaService.ENTIDADES.map((n) => [n, JSON.parse(readFileSync(new URL(`../datos/${n}.json`, import.meta.url), 'utf8'))]),
);

/** Almacenamiento falso con la API de localStorage. */
export class AlmacenFalso {
  datos = new Map();
  fallaAlGuardar = null;
  getItem(k) { return this.datos.has(k) ? this.datos.get(k) : null; }
  setItem(k, v) { if (this.fallaAlGuardar) throw this.fallaAlGuardar; this.datos.set(k, String(v)); }
  removeItem(k) { this.datos.delete(k); }
}
