import { VistaListaEditorial } from './VistaListaEditorial.js';
import { crearTarjetaContenido } from '../componentes/TarjetaContenido.js';
import { filtrarTecnicas, disenosActivos } from '../servicios/ConsultaEditorial.js';
import { opcionesDistintas } from '../servicios/ConsultaCatalogo.js';

export const configSavoirFaire = {
  clave: 'savoir', menuId: 'savoir', titulo: 'Savoir-Faire', detalle: 'tecnica',
  intro: 'El saber hacer de la casa: técnicas y materiales que dan forma a cada prenda.',
  vacio: 'Aún no hay técnicas publicadas.',
  cargar: (casa) => casa.tecnicas(),
  campos: (items) => [
    { clave: 'busqueda', tipo: 'texto', etiqueta: 'Buscar por título' },
    { clave: 'categoria', tipo: 'select', etiqueta: 'Categoría', opciones: opcionesDistintas(items, 'categoria') },
  ],
  filtrar: (items, v) => filtrarTecnicas(items, v),
  tarjeta: (t, casa) => {
    const n = disenosActivos(casa, t.disenoIds).length;
    return crearTarjetaContenido({
      imagen: t.imagen, alt: `Ilustración de la técnica ${t.titulo}`, kicker: t.categoria, titulo: t.titulo,
      metas: [`${t.etapas.length} etapas · ${n} ${n === 1 ? 'diseño relacionado' : 'diseños relacionados'}`],
      texto: t.descripcion, boton: { etiqueta: 'Ver técnica', datos: { accion: 'abrir', id: t.id }, aria: `Ver técnica: ${t.titulo}` },
    });
  },
};

export class VistaSavoirFaire extends VistaListaEditorial {
  constructor(ctx) { super(ctx, configSavoirFaire); }
}
