import React from 'react'

import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const {
  getUserMock,
  redirectMock,
  selectMock,
  fromMock,
  whereMock,
  limitMock
} = vi.hoisted(() => ({
  getUserMock: vi.fn(),
  redirectMock: vi.fn((path: string) => {
    throw new Error(`REDIRECT:${path}`)
  }),
  selectMock: vi.fn(),
  fromMock: vi.fn(),
  whereMock: vi.fn(),
  limitMock: vi.fn()
}))

vi.mock('next/navigation', () => ({
  redirect: redirectMock
}))

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: getUserMock
    }
  }))
}))

vi.mock('@/lib/db', () => ({
  db: {
    select: selectMock
  }
}))

import AdminLayout from '../layout'

describe('AdminLayout', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    whereMock.mockReturnValue({ limit: limitMock })
    fromMock.mockReturnValue({ where: whereMock })
    selectMock.mockReturnValue({ from: fromMock })
  })

  it('redirects unauthenticated users to /auth/login', async () => {
    getUserMock.mockResolvedValue({
      data: { user: null }
    })

    await expect(
      AdminLayout({ children: <div>Admin Content</div> })
    ).rejects.toThrow('REDIRECT:/auth/login')

    expect(redirectMock).toHaveBeenCalledWith('/auth/login')
    expect(selectMock).not.toHaveBeenCalled()
  })

  it('redirects authenticated non-admin users to /', async () => {
    getUserMock.mockResolvedValue({
      data: {
        user: { id: 'user-1' }
      }
    })
    limitMock.mockResolvedValue([{ id: 'user-1', role: 'user' }])

    await expect(
      AdminLayout({ children: <div>Admin Content</div> })
    ).rejects.toThrow('REDIRECT:/')

    expect(redirectMock).toHaveBeenCalledWith('/')
  })

  it('renders admin content for admin users', async () => {
    getUserMock.mockResolvedValue({
      data: {
        user: { id: 'admin-1' }
      }
    })
    limitMock.mockResolvedValue([{ id: 'admin-1', role: 'admin' }])

    const result = await AdminLayout({
      children: <div>Admin Content</div>
    })

    render(result)

    expect(screen.getByText('Admin Content')).toBeInTheDocument()
    expect(redirectMock).not.toHaveBeenCalled()
  })
})
