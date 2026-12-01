import { boot, closeNotice, expect, navigate, noHorizontalOverflow, simulatorView, test } from './helpers';

test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
test.skip(({ isMobile }) => !isMobile, 'Run at 390px in the two mobile browser projects.');

for (const entry of ['補充', '取出'] as const) {
  test(`${entry} save stays above the mobile navigation while scrolling`, async ({ page }) => {
    await boot(page);
    await navigate(page, entry);

    const save = page.getByRole('button', { name: `1本を${entry}として保存`, exact: true });
    const nav = page.getByRole('navigation', { name: 'モバイルナビゲーション' });
    await expect(save).toBeEnabled();
    await page.locator('.entry-layout').evaluate(async layout => {
      const animations = [...layout.getAnimations(), ...(layout.parentElement?.getAnimations() ?? [])];
      await Promise.all(animations.map(animation => animation.finished));
    });
    const before = await save.boundingBox();
    const navBox = await nav.boundingBox();
    expect(before).not.toBeNull();
    expect(navBox).not.toBeNull();
    expect(before!.y).toBeGreaterThanOrEqual(0);
    expect(before!.y + before!.height).toBeLessThanOrEqual(navBox!.y);
    expect(before!.height).toBeGreaterThanOrEqual(44);

    await page.evaluate(() => window.scrollTo({ top: 300, behavior: 'instant' }));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    const after = await save.boundingBox();
    expect(after?.y).toBeCloseTo(before!.y, 0);
    await noHorizontalOverflow(page);

    await save.tap();
    await expect(page.getByRole('status')).toContainText(`1本を${entry}として登録しました`);
  });
}

test('weekly arrows expose 44px targets and return to the current week after a weekday change', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-06-29T12:00:00+09:00'));
  await boot(page);
  await navigate(page, '補充');
  await page.locator('input[type="date"]').fill('2026-06-22');
  await page.getByRole('button', { name: '対象外', exact: true }).click();
  await page.getByRole('button', { name: '1本を補充として保存', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('1本を補充として登録しました');
  await closeNotice(page);

  await navigate(page, '設定');
  const weekStart = page.locator('select#week-start');
  await expect(weekStart).toHaveValue('1');
  await weekStart.selectOption({ label: '日曜日' });
  await page.getByRole('button', { name: '設定を保存する', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('設定を保存しました');
  await closeNotice(page);
  await navigate(page, 'ホーム');

  const picker = page.locator('.weekly-mini .week-picker');
  const prev = picker.getByRole('button', { name: '前の週', exact: true });
  const next = picker.getByRole('button', { name: '次の週', exact: true });
  for (const arrow of [prev, next]) {
    const size = await arrow.evaluate(button => {
      const { offsetWidth: width, offsetHeight: height } = button as HTMLButtonElement;
      return { width, height };
    });
    expect.soft(size.width).toBeGreaterThanOrEqual(44);
    expect.soft(size.height).toBeGreaterThanOrEqual(44);
  }
  await expect(picker).toContainText('6/28 — 7/4');
  await expect(next).toBeDisabled();
  await prev.tap();
  await expect(picker).toContainText('6/22 — 6/28');
  await expect(next).toBeEnabled();
  await next.tap();
  await expect(picker).toContainText('6/28 — 7/4');
  await expect(next).toBeDisabled();
  await noHorizontalOverflow(page);
});

test('keyboard navigation moves focus to the destination view', async ({ page }) => {
  await boot(page);

  await page.getByRole('button', { name: '日別の報酬を見る', exact: true }).press('Enter');
  const weekly = page.getByRole('group', { name: '週次報酬', exact: true });
  await expect(weekly).toBeFocused();

  await weekly.getByRole('button', { name: 'ホーム', exact: true }).press('Enter');
  await expect(page.getByRole('group', { name: 'ホーム', exact: true })).toBeFocused();
});

test('simulator shows the quantity used in its result after leaving the input', async ({ page }) => {
  await boot(page);
  await simulatorView(page);
  const quantity = page.getByRole('spinbutton', { name: /追加する補充本数/ });
  const result = page.locator('.simulation-result');

  for (const [input, normalized] of [['100001', '100000'], ['2.5', '2'], ['-4', '0'], ['', '0']]) {
    await quantity.fill(input);
    await quantity.blur();
    await expect(quantity).toHaveValue(normalized);
    await expect(result.getByText(`${Number(normalized).toLocaleString('ja-JP')}本`, { exact: true })).toBeVisible();
  }
  await noHorizontalOverflow(page);
});
