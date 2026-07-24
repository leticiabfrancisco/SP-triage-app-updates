import '@testing-library/jest-dom/vitest';
import { expect } from 'vitest';
import * as matchers from 'vitest-axe/matchers';

expect.extend(matchers);

// jsdom does not implement matchMedia; default to "no match" so components
// depending on it (e.g. prefers-reduced-motion checks) don't throw in tests.
if (typeof window.matchMedia !== 'function') {
	Object.defineProperty(window, 'matchMedia', {
		configurable: true,
		writable: true,
		value: (query: string) => ({
			matches: false,
			media: query,
			addEventListener: () => {},
			removeEventListener: () => {}
		})
	});
}

// Polyfill HTMLDialogElement methods for jsdom
if (typeof HTMLDialogElement !== 'undefined') {
	HTMLDialogElement.prototype.showModal = HTMLDialogElement.prototype.showModal || function () {
		this.setAttribute('open', '');
	};
	HTMLDialogElement.prototype.close = HTMLDialogElement.prototype.close || function () {
		this.removeAttribute('open');
	};
} else {
	// jsdom may not define HTMLDialogElement at all
	Object.defineProperty(window, 'HTMLDialogElement', { value: class HTMLDialogElement extends HTMLElement {} });
}

// Ensure dialog elements have showModal/close
const origCreateElement = document.createElement.bind(document);
const _patchedCreateElement = document.createElement;
// Monkey-patch after creation
const observer = new MutationObserver((mutations) => {
	for (const mutation of mutations) {
		for (const node of mutation.addedNodes) {
			if (node instanceof HTMLElement && node.tagName === 'DIALOG') {
				if (!node.showModal) {
					(node as any).showModal = function () { this.setAttribute('open', ''); };
				}
				if (!node.close) {
					(node as any).close = function () { this.removeAttribute('open'); };
				}
			}
		}
	}
});
observer.observe(document.body, { childList: true, subtree: true });
