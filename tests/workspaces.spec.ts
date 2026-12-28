import { expect, test } from '@playwright/test'

test('existing snippets migrate into the first exam and stay isolated from new exams', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('practicano.v1', JSON.stringify({
      snippets: [{ id: 'legacy', title: 'Saved example', language: 'python', code: 'print(1)' }],
      selected: 'legacy',
      level: 2,
      dark: true,
      fontSize: 17,
    }))
  })
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.getByRole('heading', { name: 'Saved example' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Level 2/ })).toBeVisible()
  await expect(button('Light mode')).toBeVisible()
  await expect(button('Reset zoom')).toHaveText('17 px')

  await button('Exams, current exam My Exam').click()
  await button('New exam').click()
  await page.getByLabel('Exam name').fill('Cloud certification')
  await button('Create exam').click()
  await expect(page.getByRole('heading', { name: 'No snippets yet' })).toBeVisible()
  await button('Add snippet').click()
  await page.getByLabel('Title').fill('Cloud example')
  await page.getByLabel('Code', { exact: true }).fill('echo hello')
  await button('Save snippet').click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Cloud example' })).toBeVisible()
  await button('Exams, current exam Cloud certification').click()
  await page.getByRole('button', { name: /My Exam/ }).click()
  await button('Snippets').click()
  await expect(page.getByRole('dialog').getByRole('button', { name: /Saved example/ })).toBeVisible()
  await expect(page.getByRole('dialog').getByText('Cloud example')).toHaveCount(0)
})

test('a theory note is a single reader with independent paragraph recall', async ({ page }) => {
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const mode = page.getByLabel('Study mode')
  await mode.selectOption('theory')
  await button('Add theory note').click()
  await page.getByLabel('Title').fill('Container basics')
  await page.getByLabel('Note content').fill('An image is a template.\nA tag can name an image.\n  \nA container is an instance.')
  await button('Save note').click()

  const reader = page.getByRole('region', { name: 'Theory reader' })
  const first = reader.getByText(/An image is a template/)
  const second = reader.getByText('A container is an instance.')
  await expect(page.locator('main .panel')).toHaveCount(1)
  await expect(reader.getByText('0 of 2 hidden')).toBeVisible()
  await first.click()
  await expect(first).not.toBeVisible()
  await expect(second).toBeVisible()
  await second.click()
  await expect(reader.getByText('2 of 2 hidden')).toBeVisible()
  await button('Reveal paragraph 1').press('Enter')
  await expect(first).toBeVisible()
  await expect(second).not.toBeVisible()
  await button('Reveal all').click()
  await expect(second).toBeVisible()
  await expect(button('Reveal all')).toBeDisabled()
  await button('Settings').click()
  await expect(page.getByRole('dialog').getByText('Practice level')).toHaveCount(0)
  await button('Close').click()
  await page.reload()
  await expect(mode).toHaveValue('theory')
  await expect(page.getByRole('heading', { name: 'Container basics' })).toBeVisible()

  await button('Exams, current exam My Exam').click()
  await button('New exam').click()
  await page.getByLabel('Exam name').fill('Second exam')
  await button('Create exam').click()
  await expect(page.getByRole('heading', { name: 'No theory notes yet' })).toBeVisible()
  await button('Exams, current exam Second exam').click()
  await page.getByRole('button', { name: /My Exam/ }).click()
  await expect(page.getByRole('heading', { name: 'Container basics' })).toBeVisible()
})

test('a multi-file snippet exposes each file only after the previous file is recalled', async ({ page }) => {
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Add snippet').click()
  await button('File by file').click()
  await page.getByLabel('Title').fill('Train a model')
  const question = 'Create the training script, tests, configuration, and Docker image.'
  await page.getByLabel('Question (optional)').fill(question)
  const files = [
    { name: 'train.py', language: 'python', code: 'train()' },
    { name: 'test_train.py', language: 'python', code: 'test_train()' },
    { name: 'config.yml', language: 'yaml', code: 'epochs: 3' },
    { name: 'Dockerfile', language: 'docker', code: 'FROM python' },
  ]
  for (const [index, file] of files.entries()) {
    if (index) await button('Add file').click()
    const fields = page.getByRole('group', { name: `File ${index + 1}`, exact: true })
    await fields.getByLabel('File name').fill(file.name)
    await expect(fields.getByLabel('Language')).toHaveValue(file.language)
    await fields.getByLabel('Code', { exact: true }).fill(file.code)
  }
  await button('Move file 4 up').click()
  await expect(page.getByRole('group', { name: 'File 3', exact: true }).getByLabel('File name')).toHaveValue('Dockerfile')
  await button('Move file 3 down').click()
  await button('Save snippet').click()
  await page.reload()

  const reference = page.locator('.reference')
  const steps = page.getByRole('list', { name: 'Practice files' }).getByRole('listitem')
  for (const [index, file] of files.entries()) {
    await expect(steps.nth(index)).toHaveAttribute('aria-current', 'step')
    await expect(reference).toContainText(file.code)
    const next = files[index + 1]
    if (next) {
      await expect(steps.nth(index + 1)).toContainText('Locked')
      await expect(reference).not.toContainText(next.code)
      await expect(button('Next file')).toHaveCount(0)
    }
    await button('Start practice').click()
    await button('Hide line').click()
    await expect(page.getByRole('region', { name: 'Question' })).toContainText(question)
    await page.getByRole('textbox', { name: 'Type from memory' }).fill(file.code)
    if (next) {
      await expect(steps.nth(index + 1)).toContainText('Unlocked')
      await expect(page.getByText('Practice complete! You recalled every file.')).toHaveCount(0)
      await button('Next file').click()
    }
  }
  await expect(page.getByText('Practice complete! You recalled every file.')).toBeVisible()
  await expect(page.getByText('4 / 4 files recalled')).toBeVisible()
  await button('Practice again').click()
  await expect(steps.first()).toHaveAttribute('aria-current', 'step')
  await expect(steps.nth(1)).toContainText('Locked')
})

test('Markdown blocks and LaTeX render in theory and can be hidden independently', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Study mode').selectOption('theory')
  await page.getByRole('button', { name: 'Add theory note' }).click()
  await page.getByLabel('Title').fill('Kinematics')
  await page.getByLabel('Note content').fill([
    '## Constant speed',
    'Use **constant** speed $v$.',
    '$$\nd = \\frac{x}{t}\n$$',
    '- Distance\n- Time',
    '| Symbol | Unit |\n| --- | --- |\n| Time | Seconds |',
    '```text\n$x$\n```',
  ].join('\n\n'))
  await page.getByRole('button', { name: 'Save note' }).click()

  const reader = page.getByRole('region', { name: 'Theory reader' })
  await expect(reader.getByRole('heading', { name: 'Constant speed' })).toBeVisible()
  await expect(reader.locator('strong')).toHaveText('constant')
  await expect(reader.getByRole('listitem')).toHaveCount(2)
  await expect(reader.getByRole('columnheader', { name: 'Unit' })).toBeVisible()
  await expect(reader.locator('pre code')).toHaveText('$x$')
  await expect(reader.locator('.katex')).toHaveCount(2)
  const equation = reader.locator('.katex-display')
  await expect(equation).toBeVisible()
  await equation.click()
  await expect(equation).not.toBeVisible()
  await expect(reader.locator('p .katex')).toBeVisible()
  await expect(reader.getByText('1 of 6 hidden')).toBeVisible()
  await reader.getByRole('button', { name: 'Reveal block 3' }).press('Enter')
  await expect(equation).toBeVisible()
  await expect(reader.locator('.katex-error')).toHaveCount(0)
})

test('an optional question is editable and stays visible while recalling a single snippet', async ({ page }) => {
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const prompt = page.getByRole('region', { name: 'Question' })
  await expect(prompt).toHaveCount(0)
  await button('Edit snippet').click()
  const question = 'Find the target in a sorted array.\nReturn its index if found.'
  await page.getByLabel('Question (optional)').fill(question)
  await button('Save snippet').click()
  await page.reload()
  await button('Start practice').click()
  await button('Hide line').click()
  await page.getByRole('textbox', { name: 'Type from memory' }).fill('function')
  await expect(prompt).toBeVisible()
  await expect(prompt.locator('p')).toHaveText(question)
  await button('Peek at line').click()
  await expect(prompt).toBeVisible()
  await button('Restart').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Restart' }).click()
  await button('Edit snippet').click()
  await expect(page.getByLabel('Question (optional)')).toHaveValue(question)
  await page.getByLabel('Question (optional)').clear()
  await button('Save snippet').click()
  await expect(prompt).toHaveCount(0)
})
