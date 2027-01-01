import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import GroupLoginPage from './GroupLoginPage'

vi.stubGlobal(
  'fetch',
  vi.fn(async () => ({
    ok: true,
    text: async () => JSON.stringify({ code: 'G-7K2M', name: 'مرتفعة · مجسمات' }),
  })),
)

describe('GroupLoginPage', () => {
  it('shows the group code and hides capacity labels', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/g/G-7K2M']}>
          <Routes>
            <Route path="/g/:groupCode" element={<GroupLoginPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('المجموعة G-7K2M')).toBeInTheDocument()
    expect(screen.getByText('صوّر رمز QR في البطاقة')).toBeInTheDocument()
    expect(screen.getByLabelText('صوّر رمز QR في البطاقة')).toHaveAttribute('type', 'file')
    expect(screen.getByText(/الكود المكتوب لا يُقرأ من الصورة/)).toBeInTheDocument()
    expect(screen.queryByText(/مرتفعة/)).not.toBeInTheDocument()
    expect(screen.queryByText(/مجسمات/)).not.toBeInTheDocument()
  })
})
