import { test, expect } from '@playwright/test';

test.describe('Checkout E2E (real stack)', () => {
  test('5-screen checkout flow: product -> payment -> summary -> result -> product', async ({
    page,
  }) => {
    await page.goto('/');

    // Step 1: Product page
    const payBtn = page.getByRole('button', { name: /Pay with credit card/i });
    await expect(payBtn).toBeVisible({ timeout: 30_000 });
    await expect(payBtn).toBeEnabled();

    await payBtn.click();

    // Step 2: Payment & delivery modal
    await expect(page.getByText('Payment and delivery')).toBeVisible();
    await page.getByPlaceholder('Jane Doe').fill('Jane Doe');
    await page.getByPlaceholder('jane@mail.com').fill('jane@mail.com');
    await page.getByPlaceholder('+573001234567').fill('3001234567');
    await page.getByPlaceholder('Bogota').fill('Bogota');
    await page.getByPlaceholder('123 Main St').fill('Calle 123 #45-67');

    await page
      .getByPlaceholder('4242 4242 4242 4242')
      .fill('4242 4242 4242 4242');
    await page.getByPlaceholder('JANE DOE').fill('JANE DOE');
    await page.getByPlaceholder('12/29').fill('12/29');
    await page.getByPlaceholder('123').fill('123');

    await page.getByRole('button', { name: /Continue to summary/i }).click();

    // Step 3: Summary / backdrop
    await expect(page.getByText('Confirm your purchase')).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/Total/i)).toBeVisible();
    await expect(page.getByText(/VISA/i)).toBeVisible();
    await expect(page.getByText(/Jane Doe/i)).toBeVisible();

    await page.getByRole('button', { name: /Pay now/i }).click();

    // Step 4: Result (real Wompi sandbox may approve or decline depending on config/card)
    const resultHeading = page.getByRole('heading', {
      name: /Payment (approved|declined|error)/i,
    });
    await expect(resultHeading).toBeVisible({ timeout: 45_000 });

    // Step 5: Back to product
    await page.getByRole('button', { name: /Back to product/i }).click();
    await expect(
      page.getByRole('button', { name: /Pay with credit card/i }),
    ).toBeVisible({ timeout: 15_000 });
  });
});
