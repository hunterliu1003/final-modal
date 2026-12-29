export const poster = 8.75

/** Ends as it began: no windows, a wall in chalk, the works and the light as they were. */
export default async function ({ page, wait, move, down, up, click }) {
  const tool = name => page.getByRole('group', { name: 'Windows' }).getByRole('button', { name })
  const handle = async (name, fromLeft = 0.5) => {
    const { x, y, width, height } = await page.getByRole('button', { name, exact: true }).boundingBox()
    return { x: x + width * fromLeft, y: y + height / 2 }
  }

  /** The pointer is drawn once it has moved. */
  const start = { x: 794, y: 576 }
  await page.mouse.move(start.x, start.y)
  await wait(200)
  await click(tool('Light'), 550)
  await wait(250)
  await click(page.getByRole('radio', { name: 'Prussian blue' }), 400)
  await wait(400)

  const { x, y, width, height } = await page.getByRole('slider', { name: 'Brightness' }).boundingBox()
  const lux = value => ({ x: x + 11 + (width - 22) * (value - 50) / 200, y: y + height / 2 })
  await move(lux(150), 350)
  await down()
  await move(lux(55), 450)
  await wait(80)
  await move(lux(150), 550)
  await up()

  await click(tool('Position'), 500)
  await wait(250)
  const bar = await handle('Move Position', 0.6)
  await move(bar, 500)
  await down()
  await move({ x: bar.x + 690, y: bar.y - 10 }, 850)
  await up()
  await wait(250)
  await click(await handle('Move Light', 0.7), 350)
  await wait(250)

  const work = await handle('Cypresses')
  await move(work, 450)
  await down()
  await move({ x: work.x + 34, y: work.y }, 500)
  await wait(250)
  await move(work, 550)
  await up()
  await wait(550)

  await click(page.getByRole('radio', { name: 'Chalk' }), 500)
  await wait(350)
  await click(tool('Light'), 450)
  await click(tool('Position'), 250)
  await move(start, 400)
}
