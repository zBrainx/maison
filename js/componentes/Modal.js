import { h } from '../utilidades/dom.js';

let contador = 0;

/**
 * Diálogo modal sobre <dialog>: el navegador inhabilita el fondo, atrapa el foco y cierra con Escape.
 * Aquí se añade el foco inicial dentro del diálogo y la devolución del foco al control que lo abrió.
 */
function abrir({ titulo, cuerpo, botones, alEscape = false }) {
  return new Promise((resolver) => {
    const origen = document.activeElement;
    const id = `modal${++contador}`;
    let resultado = alEscape;
    const dialogo = h('dialog', { class: 'modal', 'aria-labelledby': `${id}-t` },
      h('h2', { id: `${id}-t`, texto: titulo }),
      h('div', { class: 'modal-cuerpo', id: `${id}-c` }, cuerpo),
      h('div', { class: 'modal-acciones' }, botones.map((b) => h('button', {
        type: 'button', class: `btn ${b.secundario ? 'btn-secundario' : ''} ${b.peligro ? 'btn-peligro' : ''}`, datos: { indice: botones.indexOf(b) },
      }, b.etiqueta))));
    dialogo.setAttribute('aria-describedby', `${id}-c`);

    dialogo.addEventListener('click', (e) => {
      const boton = e.target.closest('button[data-indice]');
      if (boton) { resultado = botones[Number(boton.dataset.indice)].valor; dialogo.close(); }
    });
    dialogo.addEventListener('cancel', () => { resultado = alEscape; });          // Escape
    dialogo.addEventListener('close', () => {
      dialogo.remove();
      if (origen?.isConnected) origen.focus();                                 // devuelve el foco
      resolver(resultado);
    });

    document.body.append(dialogo);
    dialogo.showModal();
    // Foco inicial: la opción segura (la primera con foco inicial, o el primer botón).
    const inicial = botones.findIndex((b) => b.focoInicial);
    dialogo.querySelectorAll('.modal-acciones button')[inicial >= 0 ? inicial : 0].focus();
  });
}

/** @returns {Promise<boolean>} true si el usuario confirma. En acciones destructivas el foco inicial es «Cancelar». */
export function confirmar({ titulo, mensaje, textoConfirmar = 'Confirmar', textoCancelar = 'Cancelar', peligroso = false }) {
  return abrir({
    titulo,
    cuerpo: h('p', { texto: mensaje }),
    botones: [
      { etiqueta: textoCancelar, valor: false, secundario: true, focoInicial: peligroso },
      { etiqueta: textoConfirmar, valor: true, peligro: peligroso, focoInicial: !peligroso },
    ],
  }).then((r) => r);
}

/** Muestra información de solo lectura (Consultar). */
export function mostrarContenido({ titulo, contenido, textoCerrar = 'Cerrar' }) {
  return abrir({ titulo, cuerpo: contenido, botones: [{ etiqueta: textoCerrar, valor: false, focoInicial: true }] });
}

/**
 * Diálogo con varias opciones. Devuelve el `valor` de la elegida; Escape devuelve `alEscape`.
 * opciones: [{ etiqueta, valor, secundario?, peligro?, focoInicial? }]
 */
export function elegir({ titulo, mensaje, opciones, alEscape }) {
  return abrir({ titulo, cuerpo: h('p', { texto: mensaje }), botones: opciones, alEscape });
}
