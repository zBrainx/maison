"""Pruebas de extremo a extremo (Playwright + Chromium). Requiere el sitio en http://localhost:8765 (python3 -m http.server 8765).
Uso: python3 herramientas/e2e.py   → imprime una línea por comprobación y el resumen."""
import sys
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8765/index.html'
ok = 0; fallas = []
def chk(cond, nombre):
    global ok
    if cond: ok += 1; print('OK   ', nombre)
    else: fallas.append(nombre); print('FALLA', nombre)
def dia_habil(desde=5):
    d = date.today() + timedelta(days=desde)
    while d.weekday() == 6: d += timedelta(days=1)
    return d.isoformat()
def ir(pg, vista): pg.click(f'#menu-nav button[data-vista="{vista}"]'); pg.wait_for_timeout(150)
def nuevo(b, w=1440, h=900):
    pg = b.new_page(viewport={'width': w, 'height': h}); pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    pg.goto(URL); pg.wait_for_selector('#menu-nav button', state='attached'); return pg

with sync_playwright() as p:
    b = p.chromium.launch()
    # T-SPA: navegación sin recarga, volver conserva filtros
    pg = nuevo(b)
    pg.evaluate('window.__marca = 1')
    ir(pg, 'haute'); pg.wait_for_selector('.tarjeta'); total = pg.locator('.tarjeta').count()
    pg.select_option('[name=color]', 'negro'); filtrado = pg.locator('.tarjeta').count()
    chk(0 < filtrado < total, 'SPA-01 filtro de color reduce el catálogo')
    pg.locator('.tarjeta button[data-accion=ver]').first.click(); pg.wait_for_selector('h1')
    pg.click('text=← Volver'); pg.wait_for_selector('.tarjeta')
    chk(pg.input_value('[name=color]') == 'negro' and pg.locator('.tarjeta').count() == filtrado, 'SPA-02 volver desde ficha conserva filtros')
    chk(pg.evaluate('window.__marca') == 1, 'SPA-03 navegación sin recarga de página')
    pg.select_option('[name=color]', ''); pg.fill('[name=busqueda]', 'zzzz')
    chk(pg.locator('.vacio').count() == 1, 'CAT-01 estado vacío sin coincidencias')
    # Favoritos sin duplicados
    pg.fill('[name=busqueda]', ''); pg.locator('.tarjeta button[data-accion=favorito]').first.click(); pg.locator('.tarjeta button[data-accion=favorito]').first.click()
    chk(pg.inner_text('#contador-favoritos') == '1', 'FAV-01 favorito duplicado no suma')
    pg.reload(); pg.wait_for_selector('#menu-nav button')
    chk(pg.inner_text('#contador-favoritos') == '1', 'PER-01 favoritos sobreviven a la recarga')
    # Atelier desde prenda → cotización
    ir(pg, 'haute'); pg.wait_for_selector('.tarjeta'); pg.locator('.tarjeta button[data-accion=ver]').first.click(); pg.wait_for_selector('h1')
    pg.click('main button:has-text("Personalizar")'); pg.wait_for_selector('.atelier')
    for _ in range(7):
        if pg.locator('button[data-accion=guardar]').count(): break
        if pg.locator('.paso-panel select').count() == 2:   # paso Detalles: escote y mangas obligatorios
            pg.locator('.paso-panel select').nth(0).select_option(index=1); pg.locator('.paso-panel select').nth(1).select_option(index=1)
        pg.click('button[data-accion=siguiente]'); pg.wait_for_timeout(80)
    chk(pg.locator('button[data-accion=guardar]').count() == 1, 'ATL-01 el borrador desde prenda llega al resumen')
    chk('$' in pg.inner_text('.atelier-preview'), 'ATL-02 el resumen muestra total en MXN')
    pg.click('button[data-accion=guardar]'); pg.wait_for_timeout(200)
    chk('guardada' in pg.inner_text('.atelier').lower(), 'ATL-03 guardar cotización')
    # API éxito/fallo: simulación desde Backstage
    pg.click('#btn-backstage'); pg.wait_for_timeout(150); ir(pg, 'bk-datos')
    opciones = [o.get_attribute('value') for o in pg.locator('#sim-modo option').all()]
    chk(len(opciones) >= 3, 'API-01 el simulador ofrece modos de fallo')
    pg.select_option('#sim-modo', [o for o in opciones if o][0])
    pg.click('text=Salir de Backstage') if pg.locator('text=Salir de Backstage').count() else pg.click('#menu-nav button[data-accion=salir-backstage]')
    pg.wait_for_selector('#menu-nav button[data-vista="maison"]')
    chk(not pg.errs, 'CON-01 sin errores de JavaScript en consola durante el recorrido')
    pg.close()

    # Citas, perfiles, encargo, asesor (flujo del Salón y Mi Maison)
    pg = nuevo(b); f = dia_habil()
    ir(pg, 'salon'); pg.wait_for_selector('.form-salon')
    pg.click('button[type=submit]')
    chk(pg.locator('.campo-error:visible').count() >= 3, 'CIT-01 formulario vacío muestra todos los errores')
    pg.fill('#salon-fecha', '2020-01-06'); pg.dispatch_event('#salon-fecha', 'change')
    chk('pasada' in pg.inner_text('#salon-fecha-error'), 'CIT-02 fecha pasada rechazada')
    d = date.today() + timedelta(days=1)
    while d.weekday() != 6: d += timedelta(days=1)
    pg.fill('#salon-fecha', d.isoformat()); pg.dispatch_event('#salon-fecha', 'change')
    chk('domingos' in pg.inner_text('#salon-fecha-error'), 'CIT-03 domingo rechazado')
    pg.select_option('#salon-servicio', 'Asesoría'); pg.select_option('#salon-division', 'Gala')
    pg.fill('#salon-fecha', f); pg.dispatch_event('#salon-fecha', 'change'); pg.select_option('#salon-hora', '10:00')
    pg.click('button[type=submit]'); pg.wait_for_selector('#salon-exito')
    chk('Pendiente' in pg.inner_text('#salon-exito'), 'CIT-04 cita creada en estado Pendiente')
    pg.click('#menu-nav button[data-vista="salon"]'); pg.wait_for_selector('.form-salon')
    pg.fill('#salon-fecha', f); pg.dispatch_event('#salon-fecha', 'change')
    chk(pg.locator('#salon-hora option[value="10:00"]').count() == 0, 'CIT-05 horario ocupado no se ofrece')
    pg.click('#menu-nav button[data-vista="mimaison"]')
    pg.wait_for_selector('dialog[open]') if pg.locator('dialog[open]').count() or True else None
    if pg.locator('dialog[open]').count(): pg.click('dialog >> text=Salir')
    pg.wait_for_selector('.pestanas')
    pg.click('#tab-citas'); chk('CIT-004' in pg.inner_text('#pestana-panel'), 'CIT-06 la cita aparece en Mi Maison del solicitante')
    pg.select_option('#perfil-activo', 'CLI-002'); pg.wait_for_selector('.pestanas'); pg.click('#tab-citas')
    chk('CIT-004' not in pg.inner_text('#pestana-panel'), 'PER-02 un perfil no ve las citas de otro')
    pg.select_option('#perfil-activo', 'CLI-001'); pg.wait_for_selector('.pestanas'); pg.click('#tab-encargos'); chk(pg.locator('.linea-tiempo li').count() == 8, 'ENC-01 línea de tiempo de 8 etapas')
    pg.click('#tab-asesor'); pg.select_option('#asesor-evento', 'Novia'); pg.fill('#asesor-presupuesto', '50000'); pg.click('#form-asesor button[type=submit]')
    pg.wait_for_selector('#lista-recomendaciones'); chk(pg.locator('#lista-recomendaciones .tarjeta').count() >= 1, 'INN-01 asesor: caso normal')
    pg.fill('#asesor-presupuesto', '100'); pg.click('#form-asesor button[type=submit]'); pg.wait_for_selector('.aviso-atelier')
    chk('alternativas' in pg.inner_text('#resultado-asesor'), 'INN-02 asesor: caso límite (presupuesto imposible)')
    pg.fill('#asesor-presupuesto', '-1'); pg.click('#form-asesor button[type=submit]')
    chk(pg.is_visible('#asesor-presupuesto-error'), 'INN-03 asesor: presupuesto inválido')
    # teclado
    pg.focus('#tab-asesor'); pg.keyboard.press('Home'); chk(pg.get_attribute('#tab-favoritos', 'aria-selected') == 'true', 'TEC-01 pestañas con teclado (Home)')
    pg.close()

    # Responsive: sin desborde horizontal en 3 tamaños y todas las vistas públicas
    for w, h in [(1440, 900), (1024, 768), (390, 844)]:
        pg = nuevo(b, w, h); malas = []
        for v in ['maison', 'colecciones', 'haute', 'bridal', 'quince', 'atelier', 'savoir', 'runway', 'journal', 'salon', 'mimaison']:
            if w < 1000: pg.click('#btn-menu')
            pg.click(f'#menu-nav button[data-vista="{v}"]'); pg.wait_for_timeout(120)
            if pg.evaluate('document.documentElement.scrollWidth > window.innerWidth + 1'): malas.append(v)
        chk(not malas and not pg.errs, f'RES-{w} sin desborde horizontal ni errores ({malas or "ok"})')
        pg.close()
    b.close()
print(f'\nRESUMEN: {ok} OK, {len(fallas)} fallas', fallas)
sys.exit(1 if fallas else 0)
