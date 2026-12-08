const MXN = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
/** $24,500.00: siempre dos decimales. */
export const formatearMXN = (numero) => MXN.format(numero);

const FECHA_LARGA = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
/** «2027-03-20» → «20 de marzo de 2027». Se construye en hora local: new Date('2027-03-20') (UTC) desfasaría el día. */
export function formatearFecha(iso) {
  const [a, m, d] = String(iso).split('-').map(Number);
  return FECHA_LARGA.format(new Date(a, m - 1, d));
}
