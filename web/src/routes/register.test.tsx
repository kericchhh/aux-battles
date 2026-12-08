import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { json, mockFetch, renderRoute } from '@/test/render'
import { Register } from './register'

describe('Register', () => {
  it('explains a taken username or email', async () => {
    mockFetch(() => json({ message: 'user already exists' }, 409))
    renderRoute(<Register />)

    await userEvent.type(screen.getByLabelText('Username'), 'alice')
    await userEvent.type(screen.getByLabelText('Email'), 'alice@example.test')
    await userEvent.type(screen.getByLabelText('Password'), 'correct-horse-battery')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('That username or email is taken.')
  })
})
