const { test, expect } = require('@playwright/test');

test('главная страница открывается и показывает экран входа', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  const response = await page.goto('/');
  expect(response && response.ok()).toBeTruthy();
  await expect(page).toHaveTitle(/YZITK MESENG/i);
  await expect(page.locator('#authScreen')).toBeVisible();
  await expect(page.locator('#authEmail')).toBeVisible();
  await expect(page.locator('#authPass')).toBeVisible();
  await expect(page.locator('#authSubmit')).toBeVisible();

  expect(pageErrors, 'Ошибки JavaScript при запуске').toEqual([]);
});

test('экран приветствия открывает регистрацию и вход', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#authScreen')).toBeVisible();
  await expect(page.locator('#welcome')).toBeVisible();

  await page.locator('#wReg').click();
  await expect(page.locator('#authSubmit')).toHaveText(/создать аккаунт/i);
  await expect(page.locator('#authUsername')).toBeVisible();

  await page.locator('#aBack').click();
  await expect(page.locator('#welcome')).toBeVisible();
  await page.locator('#wLogin').click();
  await expect(page.locator('#authSubmit')).toHaveText(/продолжить/i);
  await expect(page.locator('#authUsername')).toBeHidden();
});
test('основные элементы мессенджера присутствуют в DOM', async ({ page }) => {
  await page.goto('/');
  for (const selector of [
    '#app', '#chatList', '#searchInput', '#btnNewChat',
    '#btnNewGroup', '#btnSettings', '#btnLogout', '#chatView',
    '#sendBtn', '#attachBtn', '#micBtn'
  ]) {
    await expect(page.locator(selector)).toHaveCount(1);
  }
});

test('мобильная ширина не создаёт горизонтальную прокрутку экрана входа', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('#authScreen')).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 2);
});

test('файл нового редизайна подключён', async ({ page }) => {
  await page.goto('/');
  const stylesheets = page.locator('link[rel="stylesheet"][href*="yzitk-final.css"], link[rel="stylesheet"][href*="yzitk-premium-pass.css"]');
  await expect(stylesheets).toHaveCount(2);
  const loaded = await stylesheets.evaluateAll(els => els.every(el => el.sheet !== null));
  expect(loaded).toBeTruthy();
});
