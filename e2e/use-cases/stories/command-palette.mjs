export const poster = 1.6

export default async function ({ page, wait, click, press, type }) {
  await wait(300)
  await click(page.getByRole('button', { name: /^Irises at/ }), 700)
  await wait(350)
  await press('ControlOrMeta+k')
  await wait(750)
  for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowUp']) {
    await press(key)
    await wait(60)
  }
  await wait(250)
  await press('Enter')
  await wait(700)
  await type('east')
  await wait(450)
  await press('ArrowDown')
  await wait(350)
  await press('Enter')
  await wait(1500)
  await press('ControlOrMeta+k')
  await wait(400)
  await type('hok')
  await wait(500)
  await press('Enter')
  await wait(1200)
}
