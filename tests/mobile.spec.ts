import { expect, test } from "@playwright/test"

const pages = ["/", "/customers", "/customers/cus_11f", "/cohorts", "/settings"]
for (const width of [360, 390]) {
  test(`no horizontal scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const p of pages) {
      await page.goto(p)
      await page.waitForLoadState("networkidle")
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow, `${p} overflows by ${overflow}px`).toBeLessThanOrEqual(0)
    }
  })
}

test("mobile overview: KPIs and tabs", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByTestId("kpi-mrr")).toBeVisible()
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Customers" }).click()
  await expect(page).toHaveURL(/\/customers$/)
})

test("tap targets in the header are at least 44px tall", async ({ page }) => {
  await page.goto("/")
  const small = await page.evaluate(() => [...document.querySelectorAll("header a, header button")].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0 && r.height < 44).length)
  expect(small).toBe(0)
})
