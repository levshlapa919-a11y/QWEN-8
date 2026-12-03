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

test('кастомный профиль реально открывается и редактор запускается', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');

  // Use an isolated in-page account fixture; no real credentials or Supabase writes.
  await page.evaluate(() => {
    ME = {
      id: 'playwright-profile-fixture',
      username: 'profile_test',
      display_name: 'Profile Test',
      avatar_url: '',
      about: 'Тестовое описание',
      email: 'profile-test@example.invalid'
    };
  });
  await page.evaluate(() => window.YZITKGlassProfile.paintOwn());
  await page.locator('#profileOverlay').evaluate(el => el.classList.add('open'));

  await expect(page.locator('#profileOverlay')).toHaveClass(/open/);
  await expect(page.locator('#yzgpOwnWrap .yzitk-profile-card')).toBeVisible();
  await expect(page.locator('#yzgpOwnWrap .yzitk-profile-cover')).toBeVisible();
  await expect(page.locator('#yzgpOwnWrap .yzitk-profile-info')).toBeVisible();
  await expect(page.locator('#pfAvaBtn')).toBeVisible();
  await expect(page.locator('#yzitkProfileData')).toHaveCount(1);
  await expect(page.locator('#yzitkProfileData #pfName')).toHaveCount(1);
  await expect(page.locator('#yzitkProfileData #pfUname')).toHaveCount(1);

  await page.locator('#yzgpOpenEditor').click();
  await expect(page.locator('#yzgpEditorRoot')).toBeVisible();
  await expect(page.locator('#yzgpEditorRoot #yzgpLivePreview')).toBeVisible();
  await page.screenshot({ path: `test-results/${test.info().project.name}-profile-editor.png`, fullPage: true });
  expect(pageErrors, 'Ошибки JavaScript при открытии профиля').toEqual([]);
});

test('кастомный профиль помещается на мобильном экране', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate(() => {
    ME = {
      id: 'playwright-mobile-profile-fixture',
      username: 'mobile_test',
      display_name: 'Mobile Test',
      avatar_url: '',
      about: '',
      email: 'mobile-test@example.invalid'
    };
  });
  await page.evaluate(() => window.YZITKGlassProfile.paintOwn());
  await page.locator('#profileOverlay').evaluate(el => el.classList.add('open'));
  await expect(page.locator('#yzgpOwnWrap .yzitk-profile-card')).toBeVisible();
  await page.screenshot({ path: `test-results/${test.info().project.name}-profile-mobile.png`, fullPage: true });
  const dimensions = await page.locator('#profileOverlay .modal').evaluate(el => ({
    client: el.clientWidth,
    scroll: el.scrollWidth,
    viewport: document.documentElement.clientWidth
  }));
  expect(dimensions.client).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client + 2);
});

test('новые инструменты чата подключены без ошибок синтаксиса', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => typeof window.YZITKCollabTools)).toBe('object');
  await expect(page.locator('#cbShare')).toHaveCount(1);
  expect(pageErrors, 'Ошибки JavaScript при подключении новых инструментов').toEqual([]);
});
