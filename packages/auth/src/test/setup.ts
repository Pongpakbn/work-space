import '@testing-library/jest-dom/vitest';

// jsdom does not implement scrollIntoView; focusField calls it.
Element.prototype.scrollIntoView = function scrollIntoView() {};
