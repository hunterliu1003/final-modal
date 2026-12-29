export const poster = 2.4
export const start = { x: 1010, y: 470 }

/** The address and the buttons of the browser are half of the story, and a recording has neither. */
const stage = `
  <style>
    body { display: grid; grid-template-rows: auto 1fr; height: 100vh; overflow: clip; }
    iframe { width: 100%; height: 100%; border: 0; }
    .bar { display: grid; grid-template-columns: 1fr 640px 1fr; align-items: center; padding: 8px 12px; border-bottom: 1px solid var(--line); background: var(--surface); }
    .bar button:disabled { opacity: .3; }
    .address { padding: 7px 0; border-radius: 999px; background: var(--page); color: var(--muted); font-size: 19px; line-height: 26px; text-align: center; }
    .address span { color: var(--ink); font-weight: 550; }
  </style>
  <div class="bar">
    <div>
      <button class="icon-button" aria-label="Go back"><i class="icon icon--arrow-left"></i></button>
      <button class="icon-button" aria-label="Go forward"><i class="icon icon--arrow-right"></i></button>
    </div>
    <p class="address">atrium.example<span></span></p>
  </div>
  <iframe name="site"></iframe>`

/** Runs in the page: the bar follows the frame. */
function connect() {
  const iframe = document.querySelector('iframe')
  const { history, location, navigation } = iframe.contentWindow
  const [back, forward] = document.querySelectorAll('.bar button')
  back.onclick = () => history.back()
  forward.onclick = () => history.forward()
  const update = () => {
    back.disabled = !navigation.canGoBack
    forward.disabled = !navigation.canGoForward
    document.querySelector('.address span').textContent = location.pathname
  }
  navigation.addEventListener('currententrychange', update)
  update()
}

export async function setUp(page) {
  await page.evaluate((stage) => {
    document.body.innerHTML = stage
    return new Promise((resolve) => {
      const iframe = document.querySelector('iframe')
      iframe.onload = resolve
      iframe.src = location.pathname
    })
  }, stage)
  const site = page.frame('site')
  await site.waitForLoadState('networkidle')

  /** Opened and closed once before, so that Forward looks the same at the start as at the end. */
  await site.getByRole('link', { name: 'Under the Wave' }).click()
  await site.getByRole('dialog').waitFor()
  await site.evaluate(() => history.back())
  await site.getByRole('dialog').waitFor({ state: 'hidden' })
  await site.evaluate(() => scrollTo(0, 262))
  await page.evaluate(connect)
}

export default async function ({ page, wait, move, click }) {
  const site = page.frame('site')
  await wait(350)
  await click(site.getByRole('link', { name: 'Under the Wave' }), 700)
  await wait(1300)
  await click(site.getByRole('link', { name: 'Next' }), 700)
  await wait(1000)
  await click(page.getByRole('button', { name: 'Go back' }), 750)
  await wait(850)
  await click(page.getByRole('button', { name: 'Go forward' }), 350)
  await wait(850)
  /** Outside of the modal. */
  await click({ x: 1244, y: 520 }, 700)
  await wait(150)
  await move(start, 500)
}
