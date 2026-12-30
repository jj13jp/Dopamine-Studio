// @vitest-environment jsdom
import { render, fireEvent, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { createLayer } from '@dopamine-studio/schema'
import { Inspector } from '@/editor/Inspector'
test('rejects invalid keyframes, applies valid values', () => {
  const change = vi.fn()
  render(<Inspector layer={createLayer('motion')} change={change} />)
  const input = screen.getByLabelText('Keyframes')
  fireEvent.change(input, { target: { value: '1,9,1' } })
  fireEvent.blur(input)
  expect(change).not.toHaveBeenCalled()
  expect(screen.getByRole('alert')).toBeTruthy()
  fireEvent.change(input, { target: { value: '1,2,1' } })
  fireEvent.blur(input)
  expect(change.mock.calls[0][0].config.keyframes).toEqual([1, 2, 1])
})
