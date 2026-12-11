import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock window.print for proposal print tests
Object.defineProperty(window, 'print', {
  value: vi.fn(),
  writable: true,
});

// Mock matchMedia for reduced-motion / responsive checks in jsdom
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
