import { DIVISIONES, COLORES } from '../modelo/catalogo.js';

/**
 * Asesor virtual (innovación, V4.0 §9): recomienda diseños por evento (división), presupuesto, color y silueta,
 * y afina el resultado con el «gusto» inferido de los favoritos del perfil. Es puro (sin DOM) y determinista.
 *
 * Puntaje (0–100):
 *   evento coincide .......... 35   (además es filtro duro si existen diseños de esa división)
 *   presupuesto .............. 30   dentro del tope: 20 + hasta 10 por aprovecharlo; fuera: se excluye salvo modo alternativas
 *   color preferido .......... 15
 *   silueta preferida ........ 10
 *   afinidad con favoritos ... hasta 10 (color 5 + silueta 3 + división 2)
 * Caso límite: si ninguna prenda cabe en el presupuesto, se devuelven las más cercanas marcadas `fueraDePresupuesto`.
 */
export class AsesorEstilo {
  static PESOS = Object.freeze({ evento: 35, presupuestoBase: 20, presupuestoAprovechado: 10, color: 15, silueta: 10, afinidad: 10 });

  /** Valida y normaliza las preferencias. Devuelve { preferencias, errores }. */
  validar(entrada = {}) {
    const errores = {};
    const p = { evento: '', presupuesto: null, color: '', silueta: '' };
    if (entrada.evento) {
      if (DIVISIONES.includes(entrada.evento)) p.evento = entrada.evento; else errores.evento = 'Elige un evento válido.';
    }
    if (entrada.presupuesto !== undefined && entrada.presupuesto !== null && String(entrada.presupuesto).trim() !== '') {
      const n = Number(entrada.presupuesto);
      if (!Number.isFinite(n) || n <= 0) errores.presupuesto = 'El presupuesto debe ser un número mayor que cero.';
      else if (n > 10_000_000) errores.presupuesto = 'El presupuesto es demasiado alto (máximo 10,000,000).';
      else p.presupuesto = n;
    }
    if (entrada.color) {
      if (Object.hasOwn(COLORES, entrada.color)) p.color = entrada.color; else errores.color = 'Elige un color de la lista.';
    }
    p.silueta = String(entrada.silueta ?? '').trim();
    return { preferencias: p, errores };
  }

  /** Gusto inferido: frecuencia de colores, siluetas y divisiones en los favoritos. */
  perfilDeGusto(favoritas) {
    const gusto = { colores: new Map(), siluetas: new Map(), divisiones: new Map() };
    for (const f of favoritas) {
      gusto.colores.set(f.color, (gusto.colores.get(f.color) ?? 0) + 1);
      gusto.siluetas.set(f.silueta, (gusto.siluetas.get(f.silueta) ?? 0) + 1);
      gusto.divisiones.set(f.division, (gusto.divisiones.get(f.division) ?? 0) + 1);
    }
    return gusto;
  }

  /**
   * @param {Prenda[]} prendas candidatas (el llamador pasa solo activas)
   * @param {object} preferencias ya normalizadas por validar()
   * @param {Prenda[]} favoritas
   * @returns {{ resultados: object[], sinCoincidencias: boolean, mensaje: string }}
   */
  recomendar(prendas, preferencias, favoritas = [], { limite = 6 } = {}) {
    const W = AsesorEstilo.PESOS;
    let activas = prendas.filter((p) => p.activo);
    // El evento es un filtro duro cuando existen diseños de esa división (quien busca novia no quiere gala).
    if (preferencias.evento && activas.some((p) => p.division === preferencias.evento)) activas = activas.filter((p) => p.division === preferencias.evento);
    if (!activas.length) return { resultados: [], sinCoincidencias: true, mensaje: 'No hay diseños disponibles por ahora.' };
    const gusto = this.perfilDeGusto([...favoritas]);
    const nFav = [...favoritas].length;
    const favIds = new Set([...favoritas].map((f) => f.id));
    const tope = preferencias.presupuesto;
    const maxPrecio = tope ?? 0;

    const puntuar = (p) => {
      let puntaje = 0; const razones = [];
      if (preferencias.evento && p.division === preferencias.evento) { puntaje += W.evento; razones.push(`Ideal para ${preferencias.evento === 'XV' ? 'XV años' : preferencias.evento}`); }
      if (tope !== null && p.precioBase <= tope) {
        puntaje += W.presupuestoBase + W.presupuestoAprovechado * (p.precioBase / maxPrecio);
        razones.push('Dentro de tu presupuesto');
      }
      if (preferencias.color && p.color === preferencias.color) { puntaje += W.color; razones.push(`Color ${p.color}`); }
      if (preferencias.silueta && p.silueta.toLowerCase() === preferencias.silueta.toLowerCase()) { puntaje += W.silueta; razones.push(`Silueta ${p.silueta}`); }
      if (nFav) {
        const afin = 5 * ((gusto.colores.get(p.color) ?? 0) / nFav) + 3 * ((gusto.siluetas.get(p.silueta) ?? 0) / nFav) + 2 * ((gusto.divisiones.get(p.division) ?? 0) / nFav);
        if (afin > 0) { puntaje += afin; razones.push('Afín a tus favoritos'); }
      }
      return { prenda: p, puntaje: Math.round(puntaje * 10) / 10, razones, fueraDePresupuesto: tope !== null && p.precioBase > tope, esFavorita: favIds.has(p.id) };
    };

    const orden = (a, b) => b.puntaje - a.puntaje || a.prenda.precioBase - b.prenda.precioBase || a.prenda.id.localeCompare(b.prenda.id);
    let puntuadas = activas.map(puntuar);
    let mensaje = '';
    const cabe = puntuadas.filter((r) => !r.fueraDePresupuesto);
    if (tope !== null) {
      if (cabe.length) puntuadas = cabe;
      else {
        // Caso límite: nada cabe. Se ofrecen las más cercanas al tope, no una lista vacía.
        puntuadas = puntuadas.sort((a, b) => a.prenda.precioBase - b.prenda.precioBase || a.prenda.id.localeCompare(b.prenda.id)).slice(0, limite)
          .map((r) => ({ ...r, razones: [`Desde ${r.prenda.precioBase.toLocaleString('es-MX')} MXN: supera tu presupuesto`] }));
        return { resultados: puntuadas, sinCoincidencias: true, mensaje: 'Ningún diseño cabe en ese presupuesto; estas son las alternativas más cercanas.' };
      }
    }
    let resultados = puntuadas.sort(orden);
    // Con filtros de evento/color/silueta ninguno puede coincidir: se avisa en lugar de fingir coincidencia.
    const pidio = preferencias.evento || preferencias.color || preferencias.silueta;
    const coinciden = resultados.filter((r) => r.razones.some((x) => !x.startsWith('Dentro') && !x.startsWith('Afín')));
    if (pidio && !coinciden.length) mensaje = 'No hay diseños que coincidan con tus preferencias; mostramos los más afines.';
    resultados = resultados.slice(0, limite);
    return { resultados, sinCoincidencias: Boolean(pidio && !coinciden.length), mensaje };
  }
}
