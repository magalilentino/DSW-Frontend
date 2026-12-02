import { test, expect } from '@playwright/test';

test('permitir crear un nuevo servicio', async ({ page }) => {
  // El backend no permite dos servicios con el mismo nombre: se usa uno distinto en cada
  // ejecución para que el test se pueda repetir.
  const nombreServicio = `Corte E2E ${Date.now()}`;

  await page.goto('http://localhost:5173/auth');
  await page.getByPlaceholder('Email').fill('email1@gmail.com'); 
  await page.getByPlaceholder('Contraseña').fill('12345');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL('http://localhost:5173/admin'); 
  await page.goto('http://localhost:5173/servicio/crear');
  await page.getByLabel('Nombre del Servicio').fill(nombreServicio);
  await page.getByLabel('Descripción (Opcional)').fill('Un corte clásico con navaja');
  await page.locator('#cantTurnos').fill('2');
  await page.locator('#precio').fill('5000');
  const durationText = page.locator('small.text-muted');
  await expect(durationText).toContainText('1 h 30 min');
  await page.getByLabel('Requiere Tono').check();
  await page.getByRole('button', { name: 'Crear Servicio' }).click();
  await expect(page).toHaveURL('http://localhost:5173/servicios', { timeout:10000});
  await expect(page.getByText(nombreServicio)).toBeVisible();
});


// Para correrlo: levantar el backend y ejecutar `pnpm e2e` (Playwright levanta el frontend solo).

