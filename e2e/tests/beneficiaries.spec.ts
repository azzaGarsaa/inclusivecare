import { expect, test } from '@playwright/test';

// Seeded by `npm run db:seed -w api`.
const JAMES = {
  email: 'james@inclusivecare.local',
  password: 'InclusiveCare-dev-2026',
};

test('a caregiver adds, edits and deletes the profile of a person they care for', async ({
  page,
}) => {
  const firstName = `Lucy${Date.now()}`;

  await page.goto('/auth/login');
  await page.getByLabel('Email address').fill(JAMES.email);
  await page.getByLabel('Password', { exact: true }).fill(JAMES.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.getByRole('main').getByRole('link', { name: 'People I care for' }).click();
  await expect(page).toHaveTitle('People I care for | InclusiveCare');
  await page.getByRole('link', { name: 'Add a person' }).click();

  // A date of birth in the future is refused before anything is sent.
  await page.getByLabel('First name').fill(firstName);
  await page.getByLabel('Last name').fill('Walker');
  await page.getByLabel('Date of birth (optional)').fill('2999-01-01');
  await page.getByRole('button', { name: 'Add this person' }).click();
  const birthDate = page.getByLabel('Date of birth (optional)');
  await expect(birthDate).toBeFocused();
  await expect(birthDate).toHaveAccessibleDescription(/between 1 January 1900 and today/);

  await birthDate.fill('2015-09-03');
  await page.getByRole('button', { name: 'Add this person' }).click();

  await expect(page).toHaveURL(/\/beneficiaries$/);
  await expect(page.getByRole('status')).toHaveText('The person has been added.');
  const card = page.getByRole('listitem').filter({ hasText: firstName });
  await expect(card).toContainText('Born on Sep 3, 2015');

  await card.getByRole('link', { name: `${firstName} Walker` }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${firstName} Walker`);
  await page.getByLabel('Last name').fill('Walker-Smith');
  await page.getByLabel('Date of birth (optional)').fill('');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status')).toHaveText('The changes have been saved.');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${firstName} Walker-Smith`);

  await page.getByRole('button', { name: 'Delete the profile' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete this profile?' });
  await expect(dialog).toContainText(`${firstName} Walker-Smith`);
  await dialog.getByRole('button', { name: 'Delete the profile' }).click();

  await expect(page).toHaveURL(/\/beneficiaries$/);
  await expect(page.getByRole('status')).toHaveText('The profile has been deleted.');
  await expect(page.getByText(firstName)).toHaveCount(0);
});

test("another user's profile cannot be opened", async ({ page }) => {
  await page.goto('/auth/login');
  await page.getByLabel('Email address').fill(JAMES.email);
  await page.getByLabel('Password', { exact: true }).fill(JAMES.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto('/beneficiaries/00000000-0000-4000-8000-000000000000');
  await expect(page.getByRole('alert')).toHaveText('We could not find what you were looking for.');
  await expect(page.getByRole('button', { name: 'Delete the profile' })).toHaveCount(0);
});
