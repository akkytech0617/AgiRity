import '@testing-library/jest-dom/vitest';

// Unit tests always use mock data
process.env.VITE_USE_MOCK_DATA = 'true';

// jsdom lacks the native dialog methods. Electron tests exercise browser modality.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
}
