import { expect, test, type Page } from '@playwright/test'

/**
 * The main demo scenario, end to end, on shared state:
 * beneficiary -> counselor -> beneficiary -> admin -> beneficiary.
 */

const NAME = 'ليان الراشد'
const RECOMMENDATION = 'ابدئي بمشروع تحليلي صغير على بيانات مفتوحة وانشريه.'
const GOAL = 'تطوير المهارات التحليلية'
const EDITED_QUESTION = 'أستمتع بتفكيك المشكلات المعقدة إلى أجزاء أبسط.'

const shots = process.env.SHOTS_DIR
const shot = async (page: Page, name: string) => {
  if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true })
}

async function switchRole(page: Page, role: 'مستفيد' | 'مرشد' | 'مدير') {
  await page.getByRole('radiogroup', { name: 'دور العرض' }).getByRole('radio', { name: role, exact: true }).click()
}

test('the full journey works and survives a reload', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))

  /* ---- landing ---- */
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('من التقييم إلى خطة مهنية')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await shot(page, '01-landing')
  await page.getByRole('link', { name: 'ابدأ رحلتك المهنية' }).first().click()

  /* ---- onboarding ---- */
  await expect(page).toHaveURL(/\/app\/beneficiary\/onboarding$/)
  await page.getByLabel('الاسم').fill(NAME)
  await page.getByText('خريج يبحث عن عمل').click()
  await shot(page, '02-onboarding')
  await page.getByRole('button', { name: 'التالي' }).click()
  // Validation: the stage is required.
  await page.getByRole('button', { name: 'التالي' }).click()
  await expect(page.getByRole('alert')).toContainText('اكتب مرحلتك')
  await page.getByLabel('المرحلة الدراسية أو الوظيفية').fill('خريجة 2026، أبحث عن أول وظيفة')
  await page.getByRole('button', { name: 'التالي' }).click()
  await page.getByRole('button', { name: 'التقنية' }).click()
  await page.getByRole('button', { name: 'الأعمال' }).click()
  await page.getByRole('button', { name: 'التالي' }).click()
  await page.getByLabel('ما هدفك المهني الرئيسي الآن؟').fill('الحصول على أول وظيفة في تحليل البيانات')
  await page.getByRole('button', { name: 'أنشئ ملفي المهني' }).click()

  await expect(page).toHaveURL(/\/app\/beneficiary$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('أهلًا، ليان')
  await shot(page, '03-dashboard-empty')

  /* ---- assessment ---- */
  await page.getByRole('link', { name: 'الاختبارات', exact: true }).click()
  const interests = page.locator('[data-tour="assessment-as-interests"]')
  await shot(page, '04-assessments')
  await interests.getByRole('button', { name: 'ابدأ الاختبار' }).click()
  await expect(page.getByText('السؤال 1 من 12')).toBeVisible()

  // Submitting early is blocked and lists what is missing.
  for (let i = 0; i < 11; i++) await page.getByRole('button', { name: 'التالي' }).click()
  await page.getByRole('button', { name: 'مراجعة وتسليم' }).click()
  await expect(page.getByRole('alert')).toContainText('دون إجابة')
  await page.getByRole('alert').getByRole('button', { name: 'السؤال 1', exact: true }).click()
  await expect(page.getByText('السؤال 1 من 12')).toBeVisible()

  // Strongly agree with the two analytical questions (1 and 7), disagree with the rest.
  for (let i = 0; i < 12; i++) {
    await expect(page.getByText(`السؤال ${i + 1} من 12`)).toBeVisible()
    if (i === 4) await shot(page, '05-take')
    await page.getByText(i === 0 || i === 6 ? 'أوافق تمامًا' : 'لا أوافق إطلاقًا', { exact: true }).click()
  }
  // Answers can be changed: go back one question and pick another option.
  await page.getByRole('button', { name: 'السابق' }).click()
  await expect(page.getByText('السؤال 11 من 12')).toBeVisible()
  await page.getByText('لا أوافق', { exact: true }).click()
  await page.getByRole('button', { name: 'التالي' }).click()

  await page.getByRole('button', { name: 'مراجعة وتسليم' }).click()
  await page.getByRole('button', { name: 'سلّم واعرض النتيجة' }).click()

  /* ---- report ---- */
  await expect(page).toHaveURL(/\/app\/beneficiary\/reports\//)
  const reportUrl = page.url()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(NAME)
  await expect(page.getByText('يميل ملفك أولًا إلى البعد التحليلي')).toBeVisible()
  await expect(page.getByText('الإصدار 1', { exact: false }).first()).toBeVisible()
  await shot(page, '06-report')
  await page.getByRole('button', { name: 'أرسل النتيجة إلى المرشد' }).click()
  await expect(page.locator('[data-tour="share-result"]')).toContainText('أُرسلت إلى')

  /* ---- counselor ---- */
  await switchRole(page, 'مرشد')
  await expect(page).toHaveURL(/\/app\/counselor$/)
  await expect(page.getByRole('heading', { name: 'ينتظر مراجعتك' })).toBeVisible()
  await shot(page, '07-counselor')
  await page.locator('[data-tour="case-u-demo"]').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(NAME)
  // The counselor sees the beneficiary's real profile and result.
  await expect(page.getByText('الحصول على أول وظيفة في تحليل البيانات')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'مقياس الميول المهنية' })).toBeVisible()
  await shot(page, '08-counselor-detail')

  await page.getByRole('button', { name: 'أضف توصية' }).click()
  await page.getByLabel('نص التوصية').fill(RECOMMENDATION)
  await page.getByRole('radio', { name: 'عالية' }).click()
  await page.getByRole('button', { name: 'احفظ التوصية' }).click()

  await page.getByRole('button', { name: 'أضف هدفًا للخطة' }).click()
  await page.getByRole('dialog').getByLabel('الهدف المهني').fill(GOAL)
  await page.getByRole('textbox', { name: 'الخطوة 1' }).fill('إكمال دورة تدريبية')
  await page.getByRole('textbox', { name: 'الخطوة 2' }).fill('ممارسة مشروع تطبيقي')
  await shot(page, '09-goal-dialog')
  await page.getByRole('button', { name: 'احفظ الهدف' }).click()
  await page.getByRole('radio', { name: /^الخطة/ }).click()
  await expect(page.getByRole('heading', { name: GOAL })).toBeVisible()
  await expect(page.getByTestId('counselor-plan-percent')).toContainText('0%')

  /* ---- beneficiary sees both ---- */
  await switchRole(page, 'مستفيد')
  await page.getByRole('link', { name: /توصيات المرشد/ }).click()
  await expect(page.getByTestId('recommendation').first()).toContainText(RECOMMENDATION)
  await shot(page, '10-recommendations')

  await page.getByRole('link', { name: 'الخطة المهنية', exact: true }).click()
  await expect(page.getByTestId('plan-percent')).toContainText('0%')
  await page.getByText('إكمال دورة تدريبية').click()
  await expect(page.getByTestId('plan-percent')).toContainText('50%')
  await shot(page, '11-plan')
  await page.getByRole('link', { name: 'الرئيسية', exact: true }).click()
  await expect(page.getByTestId('plan-percent')).toContainText('50%')
  await shot(page, '12-dashboard-full')

  /* ---- counselor sees the progress ---- */
  await switchRole(page, 'مرشد')
  await page.locator('[data-tour="case-u-demo"]').click()
  await expect(page.getByTestId('counselor-plan-percent')).toContainText('50%')

  /* ---- admin edits a question ---- */
  await switchRole(page, 'مدير')
  await expect(page).toHaveURL(/\/app\/admin$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('نظرة عامة')
  await shot(page, '13-admin-overview')
  await page.getByRole('link', { name: 'إدارة الاختبارات' }).click()
  await page.getByRole('link', { name: 'مقياس الميول المهنية' }).click()
  await shot(page, '14-admin-editor')
  await page.getByRole('button', { name: 'تعديل السؤال 1', exact: true }).click()
  await page.getByLabel('نص السؤال').fill(EDITED_QUESTION)
  await page.getByRole('button', { name: 'احفظ السؤال' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'الإصدار 2' })).toBeVisible()
  await expect(page.getByTestId('admin-question-text').first()).toHaveText(EDITED_QUESTION)

  /* ---- the edit reaches the next attempt, the old report stays ---- */
  await switchRole(page, 'مستفيد')
  await page.getByRole('link', { name: 'الاختبارات', exact: true }).click()
  await page.locator('[data-tour="assessment-as-interests"]').getByRole('button', { name: 'أعد الاختبار' }).click()
  await expect(page.getByText(EDITED_QUESTION)).toBeVisible()

  await page.goto(reportUrl)
  await expect(page.getByText('يميل ملفك أولًا إلى البعد التحليلي')).toBeVisible()
  await expect(page.getByText('عُدّلت أسئلة هذا الاختبار بعد هذه المحاولة')).toBeVisible()

  /* ---- persistence and language ---- */
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(NAME)
  await page.goto('/app/beneficiary/plan')
  await expect(page.getByTestId('plan-percent')).toContainText('50%')

  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Career plan')
  await shot(page, '15-plan-english')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Career plan')

  /* ---- reset ---- */
  await page.getByRole('button', { name: 'Reset demo data' }).click()
  await page.getByRole('button', { name: 'Yes, reset' }).click()
  await expect(page).toHaveURL(/\/app\/beneficiary\/onboarding$/)

  expect(errors, `console errors:\n${errors.join('\n')}`).toEqual([])
})
