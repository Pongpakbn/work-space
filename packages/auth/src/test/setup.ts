import '@testing-library/jest-dom/vitest';

// jsdom does not implement scrollIntoView; focusField calls it.
Element.prototype.scrollIntoView = function scrollIntoView() {};

// Radix radio groups observe size changes; jsdom has no ResizeObserver.
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
