/**
 * Screenshots (light and dark), walkthrough video and cover images.
 *   BASE_URL=https://quarterline-saas-analytics.vercel.app pnpm shots
 */
import { chromium, type Browser, type Page } from "@playwright/test"
import { mkdir, readdir, rename, rm, copyFile } from "node:fs/promises"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { execFileSync } from "node:child_process"

const BASE = process.env.BASE_URL ?? "http://localhost:3600"
const ROOT = process.cwd()
const OUT = path.join(ROOT, "screenshots")
const UPWORK = path.join(ROOT, "upwork")
const CUSTOMER = "/customers/cus_11f"

async function go(page: Page, url: string) {
  for (let i = 1; ; i++) {
    try {
      await page.goto("about:blank")
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 })
      return
    } catch (e) {
      if (i >= 3) throw e
      await page.waitForTimeout(1500)
    }
  }
}
async function prep(page: Page) {
  await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => {})
  await page.addStyleTag({ content: "nextjs-portal{display:none!important} *{caret-color:transparent!important}" })
  await page.evaluate(() => document.fonts.ready)
  // Charts mount when they near the viewport, so walk the page once before capturing.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 120))
    }
    window.scrollTo(0, 0)
  })
  await page.waitForTimeout(900)
}
const shot = async (page: Page, name: string, full = false) => {
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: full })
  console.log("  ✓", name)
}

async function desktop(browser: Browser, scheme: "light" | "dark") {
  console.log(`desktop ${scheme}`)
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion: "reduce" })
  const page = await ctx.newPage()
  const sfx = scheme === "dark" ? "-dark" : ""
  await go(page, BASE + "/")
  await prep(page)
  await shot(page, `desktop-overview${sfx}`)
  await shot(page, `desktop-overview${sfx}-full`, true)
  if (sfx) {
    await page.getByTestId("kpis").screenshot({ path: path.join(OUT, "detail-kpis-dark.png") })
    await page.getByTestId("trend").screenshot({ path: path.join(OUT, "detail-trend-dark.png") })
    console.log("  ✓ detail-kpis-dark, detail-trend-dark")
  }
  await go(page, BASE + "/cohorts")
  await prep(page)
  await shot(page, `desktop-cohorts${sfx}`)
  if (!sfx) {
    await go(page, BASE + "/cohorts?metric=revenue")
    await prep(page)
    await shot(page, "desktop-cohorts-revenue")
    for (const [name, url] of [["customers", "/customers"], ["customer", CUSTOMER], ["settings", "/settings"]] as const) {
      await go(page, BASE + url)
      await prep(page)
      await shot(page, `desktop-${name}`)
    }
  }
  await ctx.close()
}

async function mobile(browser: Browser) {
  console.log("mobile")
  for (const scheme of ["light", "dark"] as const) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: scheme, reducedMotion: "reduce" })
    const page = await ctx.newPage()
    const sfx = scheme === "dark" ? "-dark" : ""
    await go(page, BASE + "/")
    await prep(page)
    await shot(page, `mobile-overview${sfx}`)
    if (!sfx) {
      await page.evaluate(() => window.scrollTo(0, document.querySelector('[data-testid="trend"]')!.getBoundingClientRect().top + window.scrollY - 110))
      await page.waitForTimeout(500)
      await shot(page, "mobile-overview-charts")
      for (const [name, url] of [["customers", "/customers"], ["customer", CUSTOMER], ["cohorts", "/cohorts"]] as const) {
        await go(page, BASE + url)
        await prep(page)
        await shot(page, `mobile-${name}`)
      }
    }
    await ctx.close()
  }
}

async function video(browser: Browser) {
  console.log("video")
  for (const u of ["/", "/customers", CUSTOMER, "/cohorts"]) await fetch(BASE + u).catch(() => {})
  const dir = path.join(OUT, "_video")
  await rm(dir, { recursive: true, force: true })
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, recordVideo: { dir, size: { width: 780, height: 1688 } } })
  const page = await ctx.newPage()
  const pause = (ms: number) => page.waitForTimeout(ms)
  const smooth = (y: number) => page.evaluate((top) => window.scrollTo({ top, behavior: "smooth" }), y)
  await page.goto(BASE + "/", { waitUntil: "load" })
  await pause(2600)
  await smooth(820)
  await pause(1700)
  await smooth(1600)
  await pause(1600)
  await smooth(0)
  await pause(900)
  await page.getByTestId("range").tap()
  await pause(600)
  await page.getByRole("option", { name: "Last 6 months" }).tap()
  await pause(1800)
  await page.goto(BASE + "/customers", { waitUntil: "load" })
  await pause(1200)
  await page.getByTestId("customer-search").tap()
  await page.getByTestId("customer-search").pressSequentially("Silver", { delay: 90 })
  await pause(1300)
  await page.getByTestId("customer-row").first().tap()
  await page.getByTestId("timeline").waitFor()
  await pause(1500)
  await smooth(520)
  await pause(1700)
  await page.goto(BASE + "/cohorts", { waitUntil: "load" })
  await pause(1600)
  await page.getByTestId("metric-revenue").tap()
  await pause(2000)
  await ctx.close()
  const file = (await readdir(dir)).find((f) => f.endsWith(".webm"))
  if (file) await rename(path.join(dir, file), path.join(OUT, "walkthrough.webm"))
  await rm(dir, { recursive: true, force: true })
  console.log("  ✓ walkthrough.webm")
  fitVideo(path.join(OUT, "walkthrough.webm"), 28)
  try {
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(OUT, "walkthrough.webm"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart", path.join(OUT, "walkthrough.mp4")])
    console.log("  ✓ walkthrough.mp4")
  } catch {
    console.log("  - ffmpeg not found, skipped mp4")
  }
}

function fitVideo(file: string, maxSeconds: number) {
  try {
    const d = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString().trim())
    if (!(d > maxSeconds)) return
    const tmp = file.replace(/\.webm$/, ".fit.webm")
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file, "-filter:v", `setpts=PTS*${(maxSeconds / d).toFixed(4)}`, "-an", "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "34", "-row-mt", "1", tmp])
    execFileSync("mv", [tmp, file])
    console.log(`  ✓ walkthrough sped up ${d.toFixed(1)}s → ${maxSeconds}s`)
  } catch {
    console.log("  - ffmpeg/ffprobe not found, video length not adjusted")
  }
}

async function compose(browser: Browser) {
  console.log("compose")
  const html = pathToFileURL(path.join(ROOT, "scripts", "cover.html")).href
  const jobs: { mode: string; out: string; w: number; h: number; q?: Record<string, string> }[] = [
    { mode: "cover", out: path.join(OUT, "cover.png"), w: 1600, h: 1200 },
    { mode: "fiverr", out: path.join(OUT, "fiverr.png"), w: 1280, h: 769 },
    { mode: "og", out: path.join(ROOT, "public", "og.png"), w: 1200, h: 630 },
    { mode: "dribbble", out: path.join(OUT, "dribbble.png"), w: 1600, h: 1200 },
    { mode: "frame", out: path.join(UPWORK, "02-overview-dark.png"), w: 1600, h: 1200, q: { shot: "desktop-overview-dark", n: "02", title: "MRR, ARR, NRR, churn, ARPU", sub: "KPI cards with sparklines, a trend with compare-to-previous, and an MRR movements waterfall. Dark mode shown." } },
    { mode: "frame", out: path.join(UPWORK, "03-cohorts.png"), w: 1600, h: 1200, q: { shot: "desktop-cohorts", n: "03", title: "Cohort retention heatmap", sub: "Logo and revenue retention by sign-up month, 24 cohorts by 24 months." } },
    { mode: "frame", out: path.join(UPWORK, "04-customers.png"), w: 1600, h: 1200, q: { shot: "desktop-customers", n: "04", title: "Customers: search, filter, export", sub: "TanStack Table with sorting, plan, status and country filters, column visibility and CSV export." } },
    { mode: "phones", out: path.join(UPWORK, "05-mobile.png"), w: 1600, h: 1200, q: { shots: "mobile-overview,mobile-overview-charts,mobile-customer", n: "05", title: "Precise on a phone, too", sub: "KPIs, charts and the subscription timeline, readable at 390 px." } },
    { mode: "frame", out: path.join(UPWORK, "06-customer-timeline.png"), w: 1600, h: 1200, q: { shot: "desktop-customer", n: "06", title: "Every number traces to an event", sub: "Customer detail with MRR history and the subscription timeline behind it." } },
  ]
  for (const j of jobs) {
    const ctx = await browser.newContext({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1 })
    const page = await ctx.newPage()
    await page.goto(`${html}?${new URLSearchParams({ mode: j.mode, ...(j.q ?? {}) })}`)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() => [...document.images].every((i) => i.complete))
    await page.waitForTimeout(400)
    await page.screenshot({ path: j.out })
    await ctx.close()
    console.log("  ✓", path.relative(ROOT, j.out))
  }
  await copyFile(path.join(OUT, "cover.png"), path.join(UPWORK, "01-cover.png"))
}

async function main() {
  const only = process.argv[2]
  const browser = await chromium.launch()
  await mkdir(OUT, { recursive: true })
  await mkdir(UPWORK, { recursive: true })
  if (!only || only === "screens") {
    await desktop(browser, "light")
    await desktop(browser, "dark")
    await mobile(browser)
  }
  if (!only || only === "video") await video(browser)
  if (!only || only === "compose") await compose(browser)
  await browser.close()
}
main().catch((e) => {
  console.error(e)
  process.exit(1)
})
