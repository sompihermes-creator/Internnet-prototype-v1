import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../src/App';

let root: Root | undefined;
let container: HTMLDivElement | undefined;

function renderApp() {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);

  act(() => {
    root?.render(<App />);
  });

  return container;
}

function setTextareaValue(textarea: HTMLTextAreaElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
  setter?.call(textarea, value);
  textarea.dispatchEvent(new Event('input', { bubbles: true }));
}

function pressEnter(textarea: HTMLTextAreaElement, shiftKey = false) {
  textarea.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter', shiftKey }));
}

afterEach(() => {
  act(() => {
    root?.unmount();
  });
  container?.remove();
  root = undefined;
  container = undefined;
});

describe('App chat flow', () => {
  it('renders workspace and sends the first guided answer with Enter', () => {
    const view = renderApp();
    const startButton = Array.from(view.querySelectorAll('button')).find((button) => button.textContent?.includes('Jeg utdanner'));
    expect(startButton).toBeTruthy();

    act(() => {
      startButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    const textarea = view.querySelector('textarea') as HTMLTextAreaElement | null;
    expect(textarea?.placeholder).toBe('F.eks. bachelor i HR, 3. år, 24 år');

    act(() => {
      setTextareaValue(textarea!, 'Bachelor i HR, 3. år, 24 år');
      pressEnter(textarea!);
    });

    expect(view.textContent).toContain('Bachelor i HR, 3. år, 24 år');
    expect(view.textContent).toContain('Steg 2 av 4');
    expect(view.textContent).toContain('Hvor vil du jobbe');
  });

  it('keeps Shift+Enter as a line break instead of sending', () => {
    const view = renderApp();
    const startButton = Array.from(view.querySelectorAll('button')).find((button) => button.textContent?.includes('Jeg utdanner'));

    act(() => {
      startButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    const textarea = view.querySelector('textarea') as HTMLTextAreaElement;

    act(() => {
      setTextareaValue(textarea, 'Bachelor i HR');
      pressEnter(textarea, true);
      setTextareaValue(textarea, 'Bachelor i HR\n3. år i Oslo');
    });

    expect(textarea.value).toBe('Bachelor i HR\n3. år i Oslo');
    expect(view.textContent).toContain('Steg 1 av 4');
    expect(view.textContent).not.toContain('Steg 2 av 4');
  });
});
