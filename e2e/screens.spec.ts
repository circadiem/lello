import fs from 'node:fs';
import { expect, test } from '@playwright/test';

const schemes = ['light', 'dark'] as const;

test.beforeAll(() => {
  fs.mkdirSync('screenshots', { recursive: true });
});

for (const scheme of schemes) {
  test.describe(scheme, () => {
    test.use({ colorScheme: scheme });

    test('walks the main screens against demo data', async ({ page }) => {
      await page.addInitScript(() => localStorage.removeItem('lello-theme'));
      const shot = (name: string) => page.screenshot({ path: `screenshots/${name}-${scheme}.png` });

      await page.goto('/');
      await expect(page.getByRole('button', { name: 'Welcome Back' })).toBeVisible();
      await shot('landing');

      await page.goto('/?demo=1');
      await expect(page.getByRole('heading', { name: 'Tonight' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Read The Wild Robot' })).toBeVisible();
      await expect(page.getByText(/lifetime reads/i)).toBeVisible();
      await shot('home');

      await page.getByRole('button', { name: 'Add a book' }).click();
      await expect(page.getByRole('button', { name: 'Type it in a sentence' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Help me choose' })).toBeVisible();
      await shot('add-sheet');
      await page.getByRole('button', { name: 'Close', exact: true }).click();

      await page.getByRole('button', { name: 'Library' }).click();
      await expect(page.getByRole('button', { name: /Charlotte's Web/ })).toBeVisible();
      await shot('library');

      await page.getByRole('button', { name: 'Home' }).click();
      await page.getByRole('button', { name: "Charlotte's Web", exact: true }).click();
      await expect(page.getByText('Read Then Watch', { exact: true })).toBeVisible();
      await shot('book');

      await page.getByRole('button', { name: /^Quiz/ }).click();
      await expect(page.getByRole('button', { name: /Start Quiz/ })).toBeVisible();
      await shot('quiz');
      await page.getByRole('button', { name: 'Close', exact: true }).click();
      await page.getByRole('button', { name: 'Close book' }).click();

      await page.getByRole('button', { name: 'Activity' }).click();
      await expect(page.getByRole('heading', { name: 'Activity' })).toBeVisible();
      await shot('history');

      await page.goto('/?demo=1&as=parent');
      await expect(page.getByRole('heading', { name: /Parent/ })).toBeVisible();
      const next = scheme === 'dark' ? 'Light' : 'Dark';
      await page.getByRole('radio', { name: next }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', next.toLowerCase());
      await shot('settings');
    });

    test('shows the morning-after line before the evening cutoff', async ({ page }) => {
      await page.clock.install({ time: new Date(2026, 11, 15, 10, 0, 0) });
      await page.addInitScript(() => localStorage.removeItem('lello-theme'));
      const shot = (name: string) => page.screenshot({ path: `screenshots/${name}-${scheme}.png` });

      await page.goto('/?demo=1');
      await expect(page.getByText('You finished Matilda. The movie can wait.')).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Tonight' })).toBeVisible();
      await shot('morning-after');
    });

    test('shows re-auth, export, and a signed memory photo', async ({ page }) => {
      await page.addInitScript(() => {
        localStorage.removeItem('lello-theme');
        localStorage.setItem(
          'lello:pin:demo-household',
          JSON.stringify({ hash: 'unused', salt: 'unused' }),
        );
      });
      const shot = (name: string) => page.screenshot({ path: `screenshots/${name}-${scheme}.png` });

      await page.goto('/?demo=1');
      await page.getByRole('button', { name: 'Activity' }).click();
      await page.getByRole('button', { name: 'Memories' }).click();
      const memory = page.getByRole('img', { name: 'Memory from Moss and the Midnight Train' });
      await expect(memory).toBeVisible();
      await expect(memory).toHaveAttribute('src', /token=/);
      await shot('memory');

      await page.goto('/?demo=1&as=parent');
      await page.getByRole('button', { name: 'Delete account data' }).click();
      await expect(page.getByRole('heading', { name: 'Delete account data' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Export JSON' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Export CSV' })).toBeVisible();
      await shot('delete-account');

      await page.goto('/?demo=1');
      await page.getByRole('button', { name: 'Reader menu' }).click();
      await page.getByRole('button', { name: 'Grown-ups' }).click();
      await page.getByRole('button', { name: 'Forgot PIN?' }).click();
      await expect(page.getByRole('heading', { name: "Confirm it's you" })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Send me a reset email' })).toBeVisible();
      await shot('reauth');
    });
  });
}
