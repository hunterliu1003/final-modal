export const poster = 2.73

export default async function ({ page, wait, move, click, press }) {
  const dialog = page.getByRole('dialog', { name: 'Book tickets' })
  const go = name => dialog.getByRole('button', { name })
  async function type(text) {
    for (const letter of text) {
      await page.keyboard.type(letter)
      await wait(40)
    }
  }

  await wait(350)
  await click(page.getByRole('button', { name: 'Book tickets' }), 500)
  await wait(350)
  await click(dialog.getByText('Sat').first(), 350)
  await wait(400)
  await click(dialog.getByText('11:00'), 300)
  await click(go('Continue'), 350)
  await wait(250)
  await click(go('More Adults'), 350)
  await click(go('More Under 18'), 250)
  await click(go('Continue'), 300)
  await wait(250)
  await press('Tab')
  await type('Ada Lind')
  await press('Tab')
  await type('ada@example.com')
  await wait(150)
  await press('Escape')
  await wait(900)
  await click(page.getByRole('button', { name: 'Go on booking' }), 400)
  await wait(250)
  await press('Enter')
  await wait(650)
  await click(go('Book 3 tickets'), 400)
  await move({ x: 1010, y: 640 }, 450)
  await wait(1100)
  await click(go('Done'), 350)
  await wait(250)
}
