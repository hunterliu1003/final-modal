export const poster = 9.4

export default async function ({ page, wait, move, click }) {
  const button = name => page.getByRole('button', { name })
  await wait(250)
  await click(button('Add to bag The Great Wave'), 650)
  await wait(300)
  await click(button('Add to bag William'), 450)
  await wait(400)
  await click(button('Bag, 2 items'), 650)
  await wait(750)
  await click(button('Check out'), 600)
  await wait(800)
  await click(button('Pay €96.00'), 300)
  await wait(150)
  /** Outside: the panel says no. */
  await click({ x: 640, y: 420 }, 500)
  await wait(1900)
  await move(button('Back to the shop'), 700)
  await wait(500)
  await click(button('Back to the shop'), 50)
  await wait(450)
  await move({ x: 794, y: 576 }, 600)
}
