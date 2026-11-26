import { expect, test, type Page } from '@playwright/test'

const SIZES = [
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'desktop-1440', width: 1440, height: 900 },
]

const ROUTES = [
  '/',
  '/demo',
  '/app/beneficiary',
  '/app/beneficiary/assessments',
  '/app/beneficiary/plan',
  '/app/beneficiary/profile',
  '/app/beneficiary/sessions',
  '/app/beneficiary/opportunities',
  '/app/counselor',
  '/app/counselor/beneficiaries/u-yousef',
  '/app/admin',
  '/app/admin/assessments',
  '/app/admin/assessments/as-interests',
  '/app/admin/users',
  '/app/admin/content',
  '/app/admin/design-system',
]

const shots = process.env.SHOTS_DIR

/** Finish onboarding through the UI so beneficiary pages are reachable. */
async function onboard(page: Page) {
  await page.goto('/app/beneficiary/onboarding')
  await page.getByRole('button', { name: 'التالي' }).click()
  await page.getByLabel('المرحلة الدراسية أو الوظيفية').fill('السنة الثالثة')
  await page.getByRole('button', { name: 'التالي' }).click()
  await page.getByRole('button', { name: 'التقنية' }).click()
  await page.getByRole('button', { name: 'التالي' }).click()
  await page.getByLabel('ما هدفك المهني الرئيسي الآن؟').fill('الحصول على تدريب صيفي')
  await page.getByRole('button', { name: 'أنشئ ملفي المهني' }).click()
  await expect(page).toHaveURL(/\/app\/beneficiary$/)
}

for (const size of SIZES) {
  test(`no horizontal overflow at ${size.name}, in both languages`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height })
    await onboard(page)

    for (const lang of ['ar', 'en'] as const) {
      await page.evaluate((value) => {
        const key = 'wijha.demo.settings'
        const stored = JSON.parse(localStorage.getItem(key) ?? '{"state":{},"version":0}')
        stored.state.lang = value
        localStorage.setItem(key, JSON.stringify(stored))
      }, lang)

      for (const route of ROUTES) {
        await page.goto(route)
        await expect(page.locator('h1').first()).toBeVisible()
        await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        expect(overflow, `${route} overflows by ${overflow}px at ${size.name} (${lang})`).toBeLessThanOrEqual(1)
        if (shots && lang === 'ar' && (size.width === 390 || size.width === 1440)) {
          const file = route === '/' ? 'landing' : route.slice(1).replace(/\//g, '_')
          await page.screenshot({ path: `${shots}/${size.name}-${file}.png`, fullPage: true })
        }
      }
    }
  })
}

test('the phone layout folds the sidebar into a menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await onboard(page)
  await expect(page.getByRole('radiogroup', { name: 'دور العرض' })).toBeHidden()
  await page.getByRole('button', { name: 'فتح القائمة' }).click()
  await page.getByRole('radiogroup', { name: 'دور العرض' }).getByRole('radio', { name: 'مرشد', exact: true }).click()
  await expect(page).toHaveURL(/\/app\/counselor$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('المستفيدون')
})
