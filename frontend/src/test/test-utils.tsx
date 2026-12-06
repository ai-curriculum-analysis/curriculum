import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'

;(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

export interface RenderedView {
  container: HTMLDivElement
  unmount: () => void
}

const activeRoots: Array<{ root: Root; container: HTMLDivElement }> = []

export async function renderView(ui: ReactElement): Promise<RenderedView> {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  activeRoots.push({ root, container })

  await act(async () => {
    root.render(ui)
  })

  return {
    container,
    unmount: () => {
      act(() => {
        root.unmount()
      })
      container.remove()
    },
  }
}

export function cleanupViews(): void {
  while (activeRoots.length > 0) {
    const entry = activeRoots.pop()
    if (entry) {
      act(() => {
        entry.root.unmount()
      })
      entry.container.remove()
    }
  }
}

export async function setNativeValue(
  element: HTMLInputElement | HTMLTextAreaElement,
  value: string,
): Promise<void> {
  const prototype =
    element instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype
  const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value')

  await act(async () => {
    descriptor?.set?.call(element, value)
    element.dispatchEvent(new Event('input', { bubbles: true }))
    element.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

export async function clickButton(element: HTMLElement): Promise<void> {
  await act(async () => {
    element.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, cancelable: true }),
    )
    element.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true, cancelable: true }),
    )
    element.dispatchEvent(
      new PointerEvent('pointerup', { bubbles: true, cancelable: true }),
    )
    element.dispatchEvent(
      new MouseEvent('mouseup', { bubbles: true, cancelable: true }),
    )
    element.click()
  })
}

export async function submitForm(form: HTMLFormElement): Promise<void> {
  await act(async () => {
    form.dispatchEvent(
      new SubmitEvent('submit', { bubbles: true, cancelable: true }),
    )
  })
}

export async function flushAsync(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}
