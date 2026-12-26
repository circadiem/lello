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

      await expect(page.getByRole('heading', { name: 'Assistant Bridge' })).toBeVisible();
      await expect(page.getByText('This preview cannot mint a live token or read a real household.')).toBeVisible();
      await page.getByRole('heading', { name: 'Assistant Bridge' }).scrollIntoViewIfNeeded();
      await shot('assistant-bridge');
    });

    test('walks a first run that logs one book', async ({ page }) => {
      await page.addInitScript(() => localStorage.removeItem('lello-theme'));
      const shot = (name: string) => page.screenshot({ path: `screenshots/${name}-${scheme}.png` });

      await page.goto('/?demo=1&first=1');
      await expect(page.getByRole('heading', { name: 'Who are we reading with?' })).toBeVisible();
      await shot('first-name');

      await page.getByRole('button', { name: 'Joining a family? Enter a code' }).click();
      await expect(page.getByRole('heading', { name: 'Join a family' })).toBeVisible();
      await shot('first-join');
      await page.getByRole('button', { name: 'Back' }).click();

      await page.getByLabel("Child's first name").fill('Pip');
      await page.getByRole('button', { name: 'Continue' }).click();
      await expect(page.getByRole('button', { name: 'Sample: The Gruffalo' })).toBeVisible();
      await expect(page.getByRole('button', { name: "I'll type it" })).toBeVisible();
      await expect(page.getByLabel('Search a title')).toBeVisible();
      await shot('first-book');

      await page.getByRole('button', { name: "I'll type it" }).click();
      await expect(page.getByLabel('Book title')).toBeVisible();
      await shot('first-type');

      await page.getByRole('button', { name: 'Sample: The Gruffalo' }).click();
      await page.getByRole('button', { name: 'We read it tonight' }).click();
      await expect(page.getByRole('heading', { name: 'Tonight' })).toBeVisible();
      await expect(page.getByText("Pip read The Gruffalo. That's one.")).toBeVisible();
      await expect(page.getByText("1 Pip's lifetime reads")).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Finish setting up' })).toBeVisible();
      await shot('first-home');
    });

    test('shows the kid finish beat after a chapter book', async ({ page }) => {
      await page.addInitScript(() => localStorage.removeItem('lello-theme'));
      const shot = (name: string) => page.screenshot({ path: `screenshots/${name}-${scheme}.png` });

      await page.goto('/?demo=1');
      await page.getByRole('button', { name: 'The Wild Robot', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Finish' })).toBeVisible();
      await page.getByRole('button', { name: 'Finish' }).click();
      await expect(page.getByRole('dialog', { name: 'Rowan finished The Wild Robot.' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'I heard it' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Ask a question' })).toBeVisible();
      await expect(page.getByRole('dialog').getByText('Save for another night')).toHaveCount(0);
      await shot('finish-beat');
      await page.getByRole('button', { name: 'Ask a question' }).click();
      await expect(page.getByRole('heading', { name: 'Story Quiz' })).toBeVisible();
      await page.getByRole('button', { name: 'Close', exact: true }).click();

      await page.goto('/?demo=1');
      await page.getByRole('button', { name: 'The Wild Robot', exact: true }).click();
      await page.getByRole('button', { name: 'Finish' }).click();
      await page.getByRole('button', { name: 'I heard it' }).click();
      await expect(page.getByRole('heading', { name: 'Tonight' })).toBeVisible();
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
