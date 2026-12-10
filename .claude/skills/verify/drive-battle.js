async (page) => {
  const web = 'http://127.0.0.1:5180'
  const browser = page.context().browser()
  const open = async (name) => {
    const player = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage()
    await player.goto(`${web}/sign-in`)
    await player.getByLabel(/username|email/i).first().fill(name)
    await player.getByLabel('Password').fill('verify-password-1')
    await player.getByRole('button', { name: /sign in/i }).click()
    await player.waitForURL(`${web}/`)
    return player
  }
  const guess = async (player, title) => {
    await player.getByRole('textbox', { name: 'Song title' }).fill(title)
    await Promise.all([
      player.waitForResponse((r) => r.url().endsWith('/guess') && r.request().method() === 'POST'),
      player.getByRole('button', { name: 'Guess' }).click(),
    ])
  }

  const host = await open('verify_host')
  const guest = await open('verify_guest')
  for (let i = 0; i < 3; i++) await host.getByRole('button', { name: 'Fewer rounds' }).click()
  await host.getByRole('button', { name: 'Create battle' }).click()
  await host.waitForURL(/\/battles\//)
  const code = (await host.getByLabel('Invite code').textContent()).trim()
  await guest.getByRole('tab', { name: 'Join' }).click()
  await guest.getByLabel('Invite code').fill(code)
  await guest.getByRole('button', { name: 'Join battle' }).click()

  for (const title of ['Northern Wire', 'Amber Static']) await host.getByRole('button', { name: `Add ${title}` }).click()
  await host.getByRole('button', { name: 'Lock lineup' }).click()
  for (const title of ['Paper Lanterns', 'Concrete Bloom']) await guest.getByRole('button', { name: `Add ${title}` }).click()
  await guest.getByRole('button', { name: 'Lock lineup' }).click()

  await guess(host, 'Wrong Song')
  await guess(host, 'paper lanterns')
  await guess(guest, 'Northern Wire')
  for (const player of [host, guest]) await player.getByRole('heading', { name: 'Round 1 reveal' }).waitFor()
  await guess(host, 'Concrete Bloom')
  await guess(guest, 'Amber Static')
  await host.getByRole('heading', { name: 'Rounds', exact: true }).waitFor()
  return host.url()
}
