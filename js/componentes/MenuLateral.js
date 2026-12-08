/** Menú lateral reutilizable para el modo público y el Backstage. Sin innerHTML. */
export class MenuLateral {
  #nav;
  #alSeleccionar;
  #alSalir;

  constructor(nav, { alSeleccionar, alSalir }) {
    this.#nav = nav;
    this.#alSeleccionar = alSeleccionar;
    this.#alSalir = alSalir;
    // Un único listener delegado: no se acumulan al cambiar de menú.
    this.#nav.addEventListener('click', (evento) => {
      const boton = evento.target.closest('button');
      if (!boton || !this.#nav.contains(boton)) return;
      if (boton.dataset.vista) this.#alSeleccionar(boton.dataset.vista);
      else if (boton.dataset.accion === 'salir-backstage') this.#alSalir();
    });
  }

  mostrar(grupos, { backstage = false } = {}) {
    const fragmento = document.createDocumentFragment();

    if (backstage) {
      const volver = document.createElement('button');
      volver.type = 'button';
      volver.className = 'btn';
      volver.dataset.accion = 'salir-backstage';
      volver.textContent = 'Volver a la Maison';
      volver.style.margin = '0 0 1rem .5rem';
      fragmento.append(volver);

      const nota = document.createElement('p');
      nota.className = 'menu-nota';
      nota.textContent = 'Entorno académico sin autenticación.';
      fragmento.append(nota);
    }

    for (const { grupo, opciones } of grupos) {
      const seccion = document.createElement('section');
      seccion.className = 'menu-grupo';

      const titulo = document.createElement('h2');
      titulo.textContent = grupo;

      const lista = document.createElement('ul');
      lista.className = 'menu-lista';
      for (const opcion of opciones) {
        const item = document.createElement('li');
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'menu-item';
        boton.dataset.vista = opcion.id;
        boton.textContent = opcion.etiqueta;
        item.append(boton);
        lista.append(item);
      }
      seccion.append(titulo, lista);
      fragmento.append(seccion);
    }
    this.#nav.replaceChildren(fragmento);
  }

  marcarActivo(id) {
    this.#nav.querySelectorAll('.menu-item').forEach((boton) => {
      if (boton.dataset.vista === id) boton.setAttribute('aria-current', 'page');
      else boton.removeAttribute('aria-current');
    });
  }
}
