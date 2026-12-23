import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { STORAGE_KEY } from './lib/storage'
import { AppStateProvider } from './state/AppStateContext'

describe('aplikacija', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('prolazi kroz postavljanje i evidentira današnju tabletu', async () => {
    const user = userEvent.setup()
    render(
      <AppStateProvider>
        <App />
      </AppStateProvider>,
    )

    expect(screen.getByText('Dobrodošli u Moj blister')).toBeInTheDocument()
    for (let i = 0; i < 6; i += 1) {
      await user.click(screen.getByRole('button', { name: 'Nastavi' }))
    }
    await user.click(screen.getByRole('button', { name: 'Započni praćenje' }))

    expect(screen.getByRole('button', { name: 'Označi kao popijenu' })).toBeEnabled()
    await user.click(screen.getByRole('button', { name: 'Označi kao popijenu' }))
    expect(screen.getByRole('button', { name: 'Današnja tableta je evidentirana' })).toBeDisabled()
    expect(localStorage.getItem(STORAGE_KEY)).toContain('"status":"taken"')
  })
})
