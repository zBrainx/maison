import {
  TIPOS_PRENDA, SILUETAS, CONFECCIONES, COMPLEMENTOS, COMPLEMENTOS_POR_DIVISION, ESCOTES, SOLAPAS, MANGAS, COLORES, RANGOS_MEDIDAS,
} from '../modelo/catalogo.js';

/** Tarifario académico ficticio (sección 16). No representa precios comerciales reales. */
export const TARIFARIO = Object.freeze({
  base: Object.freeze({ Gala: 18000, Novia: 35000, XV: 18000, 'Cóctel': 12000, Traje: 16000 }),
  tejidos: Object.freeze({ 'Satén': 2500, Organza: 3500, Seda: 4500, 'Tul bordado': 4500, Encaje: 6500 }),
  detalles: Object.freeze({ Bordado: 8500, Cristales: 4500, Capa: 2800, Sobrefalda: 5000, Tiara: 1800, Velo: 2000 }),
  confeccion: Object.freeze({ 'Estándar': 0, 'A medida': 5000 }),
});

export const PASOS_ATELIER = Object.freeze(['tipo', 'silueta', 'tejido', 'color', 'detalles', 'confeccion', 'resumen']);

const minus = (t) => String(t ?? '').trim().toLowerCase();
const etiquetaMedida = { busto: 'El busto/pecho', cintura: 'La cintura', cadera: 'La cadera', estatura: 'La estatura' };

/**
 * Cálculo y reglas del configurador. Servicio PURO: sin DOM ni almacenamiento, por lo que el mismo
 * borrador y la misma prenda siempre producen el mismo desglose (estimaciones reproducibles).
 * Un «borrador» es un objeto plano: { prendaId, tipo, silueta, tejido, color, escote, mangas, detalles[], confeccion, medidas }.
 */
export class CotizadorService {
  #t;
  constructor(tarifario = TARIFARIO) { this.#t = tarifario; }

  get tejidos() { return Object.keys(this.#t.tejidos); }
  precioDetalle(nombre) { return this.#t.detalles[nombre] ?? 0; }
  suplementoTejido(nombre) { return this.#t.tejidos[nombre] ?? 0; }
  precioBase(tipo) { return this.#t.base[tipo] ?? 0; }
  precioConfeccion(c) { return this.#t.confeccion[c] ?? 0; }

  /** Tipo de configuración equivalente a una prenda del catálogo (Gala se divide en vestido, cóctel y traje). */
  tipoDePrenda(prenda) {
    if (prenda.division === 'Gala') return prenda.categoria === 'Traje' ? 'Traje' : prenda.categoria === 'Cóctel' ? 'Cóctel' : 'Gala';
    return prenda.division;
  }

  // ---------- Opciones según el tipo ----------
  siluetasPara(tipo) { return tipo === 'Traje' ? ['Recta', 'Entallada'] : SILUETAS.filter((s) => s !== 'Recta' && s !== 'Entallada'); }
  escotesPara(tipo) { return tipo === 'Traje' ? [...SOLAPAS] : [...ESCOTES]; }

  /** Tiara y sobrefalda solo XV; velo solo Novia; capa y cristales solo vestidos; bordado en todos. Una prenda puede limitar más. */
  detallesPermitidos(tipo, prenda = null) {
    const base = tipo === 'Traje' ? ['Bordado']
      : tipo === 'Novia' ? COMPLEMENTOS_POR_DIVISION.Novia
      : tipo === 'XV' ? COMPLEMENTOS_POR_DIVISION.XV
      : tipo ? COMPLEMENTOS_POR_DIVISION.Gala : [];
    const limitada = prenda ? base.filter((d) => prenda.complementosPermitidos().includes(d)) : base;
    return COMPLEMENTOS.filter((d) => limitada.includes(d));
  }

  // ---------- Borradores ----------
  borradorVacio() {
    return { prendaId: null, tipo: '', silueta: '', tejido: '', color: '', escote: '', mangas: '', detalles: [], confeccion: 'Estándar', medidas: { busto: '', cintura: '', cadera: '', estatura: '' } };
  }

  borradorDesdePrenda(prenda) {
    const b = this.borradorVacio();
    b.prendaId = prenda.id;
    b.tipo = this.tipoDePrenda(prenda);
    b.silueta = prenda.silueta;
    b.tejido = this.tejidos.find((t) => minus(t) === minus(prenda.material)) ?? '';
    b.color = Object.keys(COLORES).find((c) => minus(c) === minus(prenda.color)) ?? '';
    b.escote = ESCOTES.includes(prenda.escote) ? prenda.escote : '';
    return this.normalizar(b, prenda).borrador;
  }

  /** Reconstruye un borrador editable a partir de una configuración guardada («duplicar como borrador»). */
  borradorDesdeConfiguracion(cfg) {
    const b = this.borradorVacio();
    Object.assign(b, { prendaId: cfg.prendaId ?? null, tipo: cfg.tipo, silueta: cfg.silueta ?? '', tejido: cfg.tejido, color: cfg.color,
      escote: cfg.escote, mangas: cfg.mangas, detalles: [...cfg.detalles], confeccion: cfg.confeccion });
    if (cfg.medidas) b.medidas = Object.fromEntries(Object.entries(cfg.medidas).map(([k, v]) => [k, String(v)]));
    return b;
  }

  /**
   * Retira lo incompatible con el tipo (y con la prenda) y devuelve avisos legibles.
   * No muta el borrador recibido.
   */
  normalizar(borrador, prenda = null) {
    const b = structuredClone(borrador);
    const avisos = [];
    if (b.silueta && !this.siluetasPara(b.tipo).includes(b.silueta)) {
      avisos.push(`La silueta «${b.silueta}» no está disponible para ${b.tipo}; se retiró.`);
      b.silueta = '';
    }
    if (b.escote && !this.escotesPara(b.tipo).includes(b.escote)) {
      avisos.push(`«${b.escote}» no corresponde a ${b.tipo}; se retiró.`);
      b.escote = '';
    }
    const permitidos = this.detallesPermitidos(b.tipo, prenda);
    const retirados = b.detalles.filter((d) => !permitidos.includes(d));
    if (retirados.length) avisos.push(`Se retiraron detalles no compatibles${b.tipo ? ` con ${b.tipo}` : ''}: ${retirados.join(', ')}.`);
    b.detalles = permitidos.filter((d) => b.detalles.includes(d));
    return { borrador: b, avisos };
  }

  // ---------- Validación por paso ----------
  validarPaso(paso, b, prenda = null) {
    const e = {};
    switch (paso) {
      case 'tipo': if (!TIPOS_PRENDA.includes(b.tipo)) e.tipo = 'Elige un tipo de prenda.'; break;
      case 'silueta': if (!this.siluetasPara(b.tipo).includes(b.silueta)) e.silueta = 'Elige una silueta disponible para este tipo.'; break;
      case 'tejido': if (!this.tejidos.includes(b.tejido)) e.tejido = 'Elige un tejido.'; break;
      case 'color': if (!Object.keys(COLORES).includes(b.color)) e.color = 'Elige un color.'; break;
      case 'detalles': {
        if (!this.escotesPara(b.tipo).includes(b.escote)) e.escote = `Elige ${b.tipo === 'Traje' ? 'una solapa' : 'un escote'}.`;
        if (!MANGAS.includes(b.mangas)) e.mangas = 'Elige el tipo de mangas.';
        const permitidos = this.detallesPermitidos(b.tipo, prenda);
        if (b.detalles.some((d) => !permitidos.includes(d))) e.detalles = 'Hay detalles que no son compatibles con esta prenda.';
        break;
      }
      case 'confeccion': {
        if (!CONFECCIONES.includes(b.confeccion)) { e.confeccion = 'Elige el tipo de confección.'; break; }
        if (b.confeccion === 'A medida') {
          for (const [campo, [min, max]] of Object.entries(RANGOS_MEDIDAS)) {
            const texto = String(b.medidas?.[campo] ?? '').trim();
            const n = Number(texto);
            if (texto === '' || !Number.isFinite(n) || n < min || n > max) e[campo] = `${etiquetaMedida[campo]} debe ser un número entre ${min} y ${max} cm.`;
          }
        }
        break;
      }
      default: break;
    }
    return e;
  }

  /** @returns {{indice: number, errores: object}|null} el primer paso inválido, o null si todo es válido. */
  validarTodo(b, prenda = null) {
    for (const [indice, paso] of PASOS_ATELIER.entries()) {
      const errores = this.validarPaso(paso, b, prenda);
      if (Object.keys(errores).length) return { indice, errores };
    }
    return null;
  }

  // ---------- Cálculo ----------
  /**
   * Total = base + suplemento de tejido + suma de extras únicos + suplemento de confección.
   * Con una prenda del catálogo la base es su precio y su tejido original va incluido (sin cargo);
   * un tejido distinto cobra su suplemento completo. Sin impuestos, descuentos ni envío.
   */
  calcular(b, prenda = null) {
    const desglose = [];
    if (prenda) desglose.push({ concepto: `Base: ${prenda.nombre} (${prenda.id})`, importe: prenda.precioBase });
    else if (this.#t.base[b.tipo] !== undefined) desglose.push({ concepto: `Base ${b.tipo}`, importe: this.#t.base[b.tipo] });
    else return { desglose, total: 0 };

    if (b.tejido && this.#t.tejidos[b.tejido] !== undefined) {
      const incluido = prenda && minus(prenda.material) === minus(b.tejido);
      desglose.push(incluido ? { concepto: `Tejido: ${b.tejido} (incluido)`, importe: 0 } : { concepto: `Tejido: ${b.tejido}`, importe: this.#t.tejidos[b.tejido] });
    }
    for (const d of COMPLEMENTOS.filter((x) => b.detalles.includes(x))) desglose.push({ concepto: d, importe: this.#t.detalles[d] });
    desglose.push({ concepto: b.confeccion === 'A medida' ? 'Confección a medida' : 'Confección estándar', importe: this.#t.confeccion[b.confeccion] ?? 0 });
    return { desglose, total: desglose.reduce((suma, l) => suma + l.importe, 0) };
  }

  /** Configuración lista para guardar (sin id): las medidas solo se conservan si la confección es a medida. */
  aConfiguracion(b) {
    return {
      prendaId: b.prendaId ?? null, tipo: b.tipo, silueta: b.silueta || null, tejido: b.tejido, color: b.color, escote: b.escote,
      mangas: b.mangas, detalles: [...b.detalles], confeccion: b.confeccion,
      medidas: b.confeccion === 'A medida' ? Object.fromEntries(Object.keys(RANGOS_MEDIDAS).map((k) => [k, Number(b.medidas[k])])) : null,
    };
  }
}
