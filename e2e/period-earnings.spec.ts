import { boot, closeNotice, expect, jstDate, navigate, noHorizontalOverflow, seedReferenceThroughUI, simulatorView, test } from './helpers';
import type { Locator } from '@playwright/test';

// Entrance/update motion scales the button's ancestors (view, card, metric),
// so measure the touch target only after every finite animation on the
// element and its ancestors has finished. Re-checks until none are running,
// which also covers animations restarted by a late re-render.
async function waitForFiniteAnimations(locator: Locator) {
  await expect.poll(() => locator.evaluate(async element => {
    const running: Animation[] = [];
    for (let node: Element | null = element; node; node = node.parentElement) {
      for (const animation of node.getAnimations()) {
        const endTime = Number(animation.effect?.getComputedTiming().endTime ?? Number.POSITIVE_INFINITY);
        if (animation.playState === 'running' && Number.isFinite(endTime)) running.push(animation);
      }
    }
    await Promise.all(running.map(animation => animation.finished.catch(() => undefined)));
    return running.length;
  }), { message: 'touch-target animations should settle before measuring' }).toBe(0);
}

test('top dashboard shows weekly, monthly and yearly earnings together', async ({ page }) => {
  await boot(page);

  const overview = page.getByRole('group', { name: '月次と今年の報酬', exact: true });
  const month = overview.locator('[data-period="month"]');
  const year = overview.locator('[data-period="year"]');
  await expect(overview).toBeVisible();
  await expect(page.locator('.hero-amount .kinetic-readable')).toHaveText('0円');
  await expect(month.locator('.kinetic-readable')).toHaveText('0円');
  await expect(year.locator('.kinetic-readable')).toHaveText('0円');
  await expect(month).toContainText('今月');
  await expect(year).toContainText('今年');

  await seedReferenceThroughUI(page);
  await expect(page.locator('.hero-amount .kinetic-readable')).toHaveText('4,050円');
  await expect(month).toHaveAttribute('data-value', '4,050円');
  await expect(year).toHaveAttribute('data-value', '4,050円');
  await expect(month.locator('.kinetic-readable')).toHaveText('4,050円');
  await expect(year.locator('.kinetic-readable')).toHaveText('4,050円');
  await expect(month.locator('.kinetic-readable')).toHaveCount(1);
  await expect(year.locator('.kinetic-readable')).toHaveCount(1);
  await expect(month.locator('.kinetic-glyphs')).toHaveAttribute('aria-hidden', 'true');
  await expect(year.locator('.kinetic-glyphs')).toHaveAttribute('aria-hidden', 'true');
  await expect(month.locator('.kinetic-glyphs')).toHaveAttribute('data-text', '¥4,050');
  await expect(year.locator('.kinetic-glyphs')).toHaveAttribute('data-text', '¥4,050');

  await page.setViewportSize({ width: 320, height: 844 });
  await noHorizontalOverflow(page);
  const box = await overview.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x + box!.width).toBeLessThanOrEqual(321);
});

test('past monthly earnings can be browsed without changing the weekly dashboard', async ({ page }) => {
  await boot(page);
  const today = jstDate();
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  const previousYear = month === 1 ? year - 1 : year;
  const previousMonth = month === 1 ? 12 : month - 1;
  const previousDate = `${previousYear}-${String(previousMonth).padStart(2, '0')}-15`;
  const currentCaption = `${year}年${month}月`;
  const previousCaption = `${previousYear}年${previousMonth}月`;

  await navigate(page, '取出');
  await page.locator('input[type="date"]').fill(previousDate);
  await page.getByRole('textbox', { name: '本数', exact: true }).fill('20');
  await page.getByRole('button', { name: '20本を取出として保存', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('20本を取出として登録しました');
  await closeNotice(page);

  await navigate(page, '補充');
  await page.locator('input[type="date"]').fill(previousDate);
  await page.getByRole('textbox', { name: '本数', exact: true }).fill('20');
  await page.locator('.area-options').getByRole('button', { name: /^A\s*55円$/ }).click();
  await page.getByRole('button', { name: '対象外', exact: true }).click();
  await page.getByRole('button', { name: '20本を補充として保存', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('20本を補充として登録しました');
  await closeNotice(page);
  await seedReferenceThroughUI(page);

  const overview = page.getByRole('group', { name: '月次と今年の報酬', exact: true });
  const monthValue = overview.locator('[data-period="month"] .kinetic-readable');
  const yearValue = overview.locator('[data-period="year"] .kinetic-readable');
  const weeklyValue = page.locator('.hero-amount .kinetic-readable');
  const yearBefore = await yearValue.textContent();
  await expect(monthValue).toHaveText('4,050円');
  await expect(weeklyValue).toHaveText('4,050円');
  await expect(overview.getByRole('button', { name: new RegExp(`^${currentCaption}、今月を表示中$`) })).toBeDisabled();
  await expect(overview.getByRole('button', { name: /^次の月、/ })).toBeDisabled();

  const previousButton = overview.getByRole('button', { name: `前の月、${previousCaption}を表示`, exact: true });
  await waitForFiniteAnimations(previousButton);
  const touchTarget = await previousButton.boundingBox();
  expect(touchTarget).not.toBeNull();
  expect(touchTarget!.width).toBeGreaterThanOrEqual(44);
  expect(touchTarget!.height).toBeGreaterThanOrEqual(44);
  await previousButton.click();
  await expect(overview.locator('.period-month-label strong')).toHaveText(previousCaption);
  await expect(monthValue).toHaveText('1,200円');
  await expect(overview.getByRole('status')).toContainText(`${previousCaption}の月次報酬は1,200円、補充20本`);
  await expect(weeklyValue).toHaveText('4,050円');
  await expect(yearValue).toHaveText(yearBefore ?? '');
  await expect(overview.getByRole('button', { name: /^次の月、/ })).toBeEnabled();

  await page.setViewportSize({ width: 320, height: 844 });
  await noHorizontalOverflow(page);
  await overview.getByRole('button', { name: '今月へ戻る', exact: true }).click();
  await expect(overview.locator('.period-month-label strong')).toHaveText(currentCaption);
  await expect(monthValue).toHaveText('4,050円');
  await expect(overview.getByRole('button', { name: /^次の月、/ })).toBeDisabled();
});

test('reduced motion keeps monthly and yearly earnings complete and static', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await boot(page);
  await seedReferenceThroughUI(page);

  const overview = page.locator('.period-earnings');
  await expect(overview.locator('[data-period="month"] .kinetic-readable')).toHaveText('4,050円');
  await expect(overview.locator('[data-period="year"] .kinetic-readable')).toHaveText('4,050円');
  const glyphStyles = await overview.locator('.kinetic-glyph').evaluateAll(elements => elements.map(element => {
    const style = getComputedStyle(element);
    return { animationName: style.animationName, transform: style.transform, opacity: style.opacity };
  }));
  expect(glyphStyles.length).toBeGreaterThan(0);
  expect(glyphStyles.every(style => style.animationName === 'none')).toBe(true);
  expect(glyphStyles.every(style => style.transform === 'none')).toBe(true);
  expect(glyphStyles.every(style => style.opacity === '1')).toBe(true);
  await page.setViewportSize({ width: 320, height: 844 });
  await noHorizontalOverflow(page);
});

test('week navigation returns from a frozen Monday week to the current Sunday week', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-09-17T12:00:00+09:00'));
  await boot(page);

  await navigate(page, '補充');
  await page.locator('input[type="date"]').fill('2026-09-10');
  await page.getByRole('textbox', { name: '本数', exact: true }).fill('3');
  await page.getByRole('button', { name: '対象外', exact: true }).click();
  await page.getByRole('button', { name: '3本を補充として保存', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('3本を補充として登録しました');
  await closeNotice(page);

  await navigate(page, '設定');
  await page.getByLabel('週の開始曜日').selectOption('0');
  await page.getByRole('button', { name: '設定を保存する', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('設定を保存しました');
  await navigate(page, 'ホーム');

  const picker = page.locator('.week-picker');
  const nextWeek = picker.getByRole('button', { name: '次の週', exact: true });
  await expect(picker.locator('.week-label')).toContainText('9/13 — 9/19');
  await expect(nextWeek).toBeDisabled();

  await picker.getByRole('button', { name: '前の週', exact: true }).click();
  await expect(picker.locator('.week-label')).toContainText('9/7 — 9/13');
  await expect(page.locator('.hero-amount .kinetic-readable')).toHaveText('165円');
  await nextWeek.click();
  await expect(picker.locator('.week-label')).toContainText('9/13 — 9/19');
  await expect(page.locator('.hero-amount .kinetic-readable')).toHaveText('0円');
  await expect(nextWeek).toBeDisabled();
});

test('undoing a week-start setting restores the viewed historical week', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-09-29T12:00:00+09:00'));
  await boot(page);
  const picker = page.locator('.week-picker');
  const label = picker.locator('.week-label');
  await picker.getByRole('button', { name: '前の週', exact: true }).click();
  await expect(label).toContainText('9/21 — 9/27');

  await navigate(page, '設定');
  await page.getByLabel('週の開始曜日').selectOption('0');
  await page.getByRole('button', { name: '設定を保存する', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('設定を保存しました');
  await navigate(page, 'ホーム');
  await expect(label).toContainText('9/20 — 9/26');
  await page.getByRole('button', { name: '元に戻す', exact: true }).click();
  await expect(label).toContainText('9/21 — 9/27');
});

test('simulator displays the actual projected quantity within its bounds on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await boot(page);
  await simulatorView(page);

  const additional = page.getByRole('spinbutton', { name: '追加する補充本数', exact: true });
  const result = page.locator('.simulation-result');
  await expect(result).toContainText('試算対象');
  await additional.fill('100001');
  await expect(additional).toHaveValue('100000');
  await expect(result).toContainText('100,000本');
  await expect(result.locator('.result-amount')).toHaveText('¥8,500,000');
  await expect(page.getByRole('button', { name: '+1', exact: true })).toBeDisabled();
  await noHorizontalOverflow(page);

  await additional.fill('-1');
  await expect(additional).toHaveValue('0');
  await expect(result.locator('.result-amount')).toHaveText('¥0');
  await page.getByRole('button', { name: '+1', exact: true }).click();
  await expect(additional).toHaveValue('1');
  await expect(result.locator('.result-amount')).toHaveText('¥65');
});
