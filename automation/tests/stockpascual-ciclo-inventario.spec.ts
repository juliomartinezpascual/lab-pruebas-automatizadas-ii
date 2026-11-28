import { test, expect, Page } from '@playwright/test';

// Credenciales demo (visibles en index.html)
const ADMIN = { user: 'admin', pass: 'Admin123!' };

// SKU único por ejecución (timestamp + random para evitar colisión entre workers)
const uniqueSku = () => `QA-${Date.now()}-${Math.floor(Math.random() * 999)}`;

// Parámetros del flujo base: stock final = IN_QTY - OUT_QTY = 3, mínimo = 5 => debe alertar
const IN_QTY = 10;
const OUT_QTY = 7;
const MIN_STOCK = 5;

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

/**
 * Login como admin y espera a que el chip de usuario confirme sesión.
 * `#user-chip` se setea en showApp() con `${name} · ${role}`.
 */
async function login(page: Page) {
  await page.goto('/');
  await page.getByLabel('Usuario').fill(ADMIN.user);
  await page.getByLabel('Contraseña').fill(ADMIN.pass);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.locator('#user-chip')).toContainText(ADMIN.user);
}

/**
 * Navega entre vistas usando los botones del sidebar.
 */
async function irA(
  page: Page,
  vista: 'Dashboard' | 'Productos' | 'Movimientos' | 'Alertas stock'
) {
  await page.getByRole('button', { name: vista, exact: true }).click();
}

/**
 * Crea un producto desde el modal y espera a que aparezca en la tabla.
 * Los labels del modal tienen el input anidado, getByLabel resuelve bien.
 */
async function crearProducto(
  page: Page,
  sku: string,
  nombre: string,
  minStock: number
) {
  await irA(page, 'Productos');
  await page.getByRole('button', { name: '+ Producto' }).click();

  const dialog = page.locator('#product-dialog');
  await expect(dialog).toBeVisible();

  await page.getByLabel('SKU').fill(sku);
  await page.getByLabel('Nombre').fill(nombre);
  await page.getByLabel('Categoría').fill('General');
  await page.getByLabel('Precio (COP)').fill('1000');
  // Stock inicial 0: el stock real se mueve solo por IN/OUT
  await page.getByLabel('Stock inicial').fill('0');
  await page.getByLabel('Stock mínimo').fill(String(minStock));
  await page.getByLabel('Unidad').fill('und');
  await page.getByLabel('Ubicación').fill('QA-LAB');

  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialog).toBeHidden();

  // El producto debe aparecer en la tabla
  await expect(page.locator('#products-table')).toContainText(sku);
}

/**
 * Registra un movimiento resolviendo el <option> por texto visible
 * (el value es el id interno del producto, no lo conocemos de antemano).
 * No usamos selectOption({ label: RegExp }) porque Playwright solo acepta string.
 */
async function registrarMovimiento(
  page: Page,
  sku: string,
  tipo: 'IN' | 'OUT' | 'ADJUST',
  cantidad: number,
  motivo: string
) {
  await page.getByRole('button', { name: '+ Movimiento' }).click();
  const dialog = page.locator('#movement-dialog');
  await expect(dialog).toBeVisible();

  // Resolver value de la opción cuyo texto contiene el SKU
  const select = page.locator('#m-product');
  const opciones = await select.locator('option').evaluateAll((opts) =>
    opts.map((o) => ({
      value: (o as HTMLOptionElement).value,
      label: o.textContent ?? '',
    }))
  );
  const match = opciones.find((o) => o.label.includes(sku));
  if (!match) {
    throw new Error(`No se encontró opción para SKU ${sku} en #m-product`);
  }
  await select.selectOption(match.value);

  await page.locator('#m-type').selectOption(tipo);
  await page.getByLabel('Cantidad').fill(String(cantidad));
  await page.getByLabel('Motivo').fill(motivo);

  await dialog.getByRole('button', { name: 'Registrar' }).click();
  await expect(dialog).toBeHidden();
}

/**
 * Lee el stock actual de la fila del producto en la tabla de Productos.
 * Columnas: SKU | Producto | Categoría | Precio | Stock | Mín. | Estado
 */
async function obtenerStockEnTabla(page: Page, sku: string): Promise<number> {
  const fila = page.locator('#products-table tbody tr', { hasText: sku });
  await expect(fila).toHaveCount(1);
  const stockTexto = await fila.locator('td').nth(4).innerText();
  return Number(stockTexto.trim());
}

/**
 * Espera a que la tabla de productos tenga al menos una fila y devuelve el conteo.
 * Se usa para verificar refresh tras operaciones.
 */
async function contarFilasProductos(page: Page): Promise<number> {
  return page.locator('#products-table tbody tr').count();
}

/**
 * Descarga el CSV usando el botón del topbar y devuelve el contenido como texto.
 * Lee el stream en memoria para evitar dependencias de Node (como fs).
 */
async function descargarCsv(page: Page): Promise<string> {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 5000 }),
    page.getByRole('link', { name: 'Exportar CSV' }).click(),
  ]);
  
  const stream = await download.createReadStream();
  if (!stream) throw new Error('La descarga CSV no generó archivo');

  let csv = '';
  for await (const chunk of stream) {
    csv += chunk.toString();
  }
  return csv;
}

// ─────────────────────────────────────────────────────────────
// Tests
// ─────────────────────────────────────────────────────────────

test.describe('StockPascual — flujo E2E de inventario', () => {
  // ─────────────────────────────────────────────────────────────
  // TEST BASE: login → producto → IN → OUT → verificación de stock y alerta
  // ─────────────────────────────────────────────────────────────
  test('login → producto → IN → OUT → verificación de stock y alerta', async ({
    page,
  }) => {
    const sku = uniqueSku();
    const nombre = `Producto QA ${sku}`;
    const stockEsperado = IN_QTY - OUT_QTY; // 3

    // 1) Login
    await login(page);
    await expect(page.locator('#user-chip')).toContainText('admin');

    // 2) Crear producto con SKU único y stock mínimo alto (para forzar alerta)
    await crearProducto(page, sku, nombre, MIN_STOCK);

    // 3) Movimiento IN de N unidades
    await registrarMovimiento(page, sku, 'IN', IN_QTY, 'Entrada QA automatizada');
    await irA(page, 'Productos');
    await expect
      .poll(async () => obtenerStockEnTabla(page, sku), { timeout: 5000 })
      .toBe(IN_QTY);

    // 4) Movimiento OUT de M unidades (M < stock resultante)
    await registrarMovimiento(page, sku, 'OUT', OUT_QTY, 'Salida QA automatizada');

    // 5) Verificar stock mostrado en Productos
    await irA(page, 'Productos');
    await expect
      .poll(async () => obtenerStockEnTabla(page, sku), { timeout: 5000 })
      .toBe(stockEsperado);

    // 6) Si stock <= mínimo, debe aparecer en Alertas
    expect(stockEsperado).toBeLessThanOrEqual(MIN_STOCK); // 3 <= 5
    await irA(page, 'Alertas stock');
    await expect(page.locator('#alerts-table')).toContainText(sku);

    // Bonus: el badge de estado en Productos debe ser "Bajo" (stock <= minStock)
    await irA(page, 'Productos');
    const fila = page.locator('#products-table tbody tr', { hasText: sku });
    await expect(fila.locator('.badge')).toHaveText('Bajo');
  });

  // ─────────────────────────────────────────────────────────────
  // TC-08: búsqueda de productos por nombre y por SKU
  // ─────────────────────────────────────────────────────────────
  test('TC-08 búsqueda por SKU y por nombre filtra la tabla', async ({ page }) => {
    const sku = uniqueSku();
    const nombre = `Busqueda QA ${sku}`;

    await login(page);
    await crearProducto(page, sku, nombre, 1);

    await irA(page, 'Productos');
    const totalAntes = await contarFilasProductos(page);

    // Buscar por SKU exacto
    await page.locator('#search-q').fill(sku);
    await page.getByRole('button', { name: 'Buscar' }).click();
    await expect(page.locator('#products-table tbody tr')).toHaveCount(1);
    await expect(page.locator('#products-table')).toContainText(sku);

    // Buscar por nombre parcial
    await page.locator('#search-q').fill('Busqueda QA');
    await page.locator('#search-q').press('Enter'); // Enter también dispara búsqueda
    await expect(page.locator('#products-table')).toContainText(sku);

    // Limpiar búsqueda y verificar que vuelven a aparecer más filas
    await page.locator('#search-q').fill('');
    await page.getByRole('button', { name: 'Buscar' }).click();
    await expect
      .poll(async () => contarFilasProductos(page), { timeout: 5000 })
      .toBeGreaterThanOrEqual(totalAntes);
  });

  // ─────────────────────────────────────────────────────────────
  // TC-07: SKU duplicado debe ser rechazado
  // Requiere backend: el front no valida unicidad.
  // ─────────────────────────────────────────────────────────────
  test('TC-07 SKU duplicado muestra error del backend', async ({ page }) => {
    const sku = uniqueSku();
    const nombre = `Duplicado QA ${sku}`;

    await login(page);
    await crearProducto(page, sku, nombre, 1);

    // Intento crear otro producto con el MISMO SKU
    await irA(page, 'Productos');
    await page.getByRole('button', { name: '+ Producto' }).click();
    const dialog = page.locator('#product-dialog');
    await expect(dialog).toBeVisible();

    await page.getByLabel('SKU').fill(sku);
    await page.getByLabel('Nombre').fill(`${nombre} bis`);
    await page.getByLabel('Stock mínimo').fill('1');
    await dialog.getByRole('button', { name: 'Guardar' }).click();

    // Si el backend valida unicidad, #product-error se muestra y el dialog sigue abierto
    // (app.js: catch => product-error.hidden = false; dialog NO se cierra)
    await expect(page.locator('#product-error')).toBeVisible();
    await expect(page.locator('#product-error')).not.toBeEmpty();
    await expect(dialog).toBeVisible();

    // Cerrar dialog
    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialog).toBeHidden();
  });

  // ─────────────────────────────────────────────────────────────
  // TC-17: exportación CSV descarga archivo con el SKU creado
  // ─────────────────────────────────────────────────────────────
  test('TC-17 exportar CSV descarga archivo y contiene el SKU', async ({ page }) => {
    const sku = uniqueSku();
    const nombre = `Export QA ${sku}`;

    await login(page);
    await crearProducto(page, sku, nombre, 1);

    const csv = await descargarCsv(page);

    // Verificaciones mínimas sin inventar formato:
    expect(csv.length).toBeGreaterThan(0);
    expect(csv).toContain(sku); // el SKU recién creado debe estar en el CSV

    // No aseveramos columnas exactas ni separador: depende del contrato del backend
  });

  // ─────────────────────────────────────────────────────────────
  // TC-14: detección de stock bajo (renombrado, no "activar/desactivar")
  // ─────────────────────────────────────────────────────────────
  test('TC-14 producto con stock <= mínimo aparece en Alertas y badge Bajo', async ({
    page,
  }) => {
    const sku = uniqueSku();
    const nombre = `Alerta QA ${sku}`;
    const MIN = 3;

    await login(page);
    await crearProducto(page, sku, nombre, MIN);

    // Con stock 0 y minStock 3, ya debería estar en alertas
    await irA(page, 'Alertas stock');
    await expect(page.locator('#alerts-table')).toContainText(sku);

    // Badge en Productos debe ser "Agotado" (stock 0)
    await irA(page, 'Productos');
    let fila = page.locator('#products-table tbody tr', { hasText: sku });
    await expect(fila.locator('.badge')).toHaveText('Agotado');

    // Subir a stock exactamente igual al mínimo: sigue en alertas (umbral es <=)
    await registrarMovimiento(page, sku, 'IN', MIN, 'Reposición hasta el mínimo');
    await irA(page, 'Productos');
    await expect
      .poll(async () => obtenerStockEnTabla(page, sku), { timeout: 5000 })
      .toBe(MIN);
    await expect(fila.locator('.badge')).toHaveText('Bajo');

    // Subir 1 más: sale de alertas
    await registrarMovimiento(page, sku, 'IN', 1, 'Reposición por encima del mínimo');
    await irA(page, 'Productos');
    await expect
      .poll(async () => obtenerStockEnTabla(page, sku), { timeout: 5000 })
      .toBe(MIN + 1);
    await expect(fila.locator('.badge')).toHaveText('OK');

    await irA(page, 'Alertas stock');
    await expect(page.locator('#alerts-table')).not.toContainText(sku);
  });

  // ─────────────────────────────────────────────────────────────
  // Trazabilidad: el movimiento aparece con tipo, cantidad, motivo y usuario
  // (no cubierto por la matriz original, riesgo #1 del análisis)
  // ─────────────────────────────────────────────────────────────
  test('trazabilidad: movimiento IN aparece en Movimientos con motivo y usuario', async ({
    page,
  }) => {
    const sku = uniqueSku();
    const nombre = `Traza QA ${sku}`;
    const motivo = `Motivo QA ${Date.now()}`;

    await login(page);
    await crearProducto(page, sku, nombre, 1);
    await registrarMovimiento(page, sku, 'IN', 4, motivo);

    await irA(page, 'Movimientos');
    const tabla = page.locator('#movements-table');

    // La fila del movimiento debe contener SKU, tipo IN, cantidad, motivo y usuario admin
    const fila = tabla.locator('tbody tr', { hasText: sku }).first();
    await expect(fila).toBeVisible();
    await expect(fila).toContainText('IN');
    await expect(fila).toContainText('4');
    await expect(fila).toContainText(motivo);
    await expect(fila).toContainText('admin');
  });
})