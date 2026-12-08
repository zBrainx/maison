/**
 * Crea un elemento sin innerHTML. Props: `class`, `texto` (textContent), `datos` (dataset);
 * cualquier otra clave se escribe como atributo. Los hijos string se insertan como texto.
 */
export function h(etiqueta, props = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(props ?? {})) {
    if (valor === undefined || valor === null || valor === false) continue;
    if (clave === 'class') nodo.className = valor;
    else if (clave === 'texto') nodo.textContent = valor;
    else if (clave === 'datos') Object.assign(nodo.dataset, valor);
    else nodo.setAttribute(clave, valor === true ? '' : String(valor));
  }
  for (const hijo of hijos.flat()) {
    if (hijo !== null && hijo !== undefined && hijo !== false) nodo.append(hijo);
  }
  return nodo;
}

/** Encabezado h2 solo para lectores de pantalla: evita saltos de nivel (h1 → h3) en listados. */
export const encabezadoOculto = (texto = 'Resultados') => h('h2', { class: 'solo-lectores', texto });
