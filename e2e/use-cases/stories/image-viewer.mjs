export const poster = 6.24

/** Opens a work, goes on to two others, and puts the last one back into its own place. */
export default async function ({ page, wait, move, down, up, click }) {
  async function drag(from, to, ms) {
    await move(from, 400)
    await down()
    await move(to, ms)
  }

  await wait(300)
  await click(page.getByRole('button', { name: 'Wheat Field with Cypresses' }), 600)
  await wait(900)
  await drag({ x: 840, y: 470 }, { x: 130, y: 440 }, 550)
  await up()
  await wait(350)
  await drag({ x: 820, y: 430 }, { x: 110, y: 450 }, 450)
  await up()
  await wait(550)
  await drag({ x: 520, y: 330 }, { x: 526, y: 545 }, 650)
  await wait(250)
  await up()
  await wait(900)
  await move({ x: 794, y: 576 }, 500)
}
