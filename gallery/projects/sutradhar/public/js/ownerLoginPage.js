// The owner's sign-in page, and the bar shown at the top of the owner pages.
import { callApi } from './api.js';
import { makeElement, showInside, messageBox } from './dom.js';

export function ownerLoginPage(container) {
  async function signIn(event) {
    event.preventDefault();
    const password = event.target.elements.password.value;
    try {
      await callApi('POST', '/api/owner/login', { password });
      location.hash = '#/owner/orders';
    } catch (error) {
      showInside(event.target.querySelector('#login-message'), messageBox('error', error.message));
    }
  }

  showInside(container,
    makeElement('h1', {}, 'Owner login'),
    makeElement('form', { class: 'narrow', onsubmit: signIn },
      makeElement('div', { class: 'field' }, makeElement('label', { for: 'password' }, 'Password'),
        makeElement('input', {
          id: 'password', name: 'password', type: 'password', required: true, autocomplete: 'current-password',
        })),
      makeElement('div', { id: 'login-message' }),
      makeElement('button', { class: 'button', type: 'submit' }, 'Sign in')
    )
  );
}

export function ownerBar(currentPage) {
  const pageLink = (page, label) => makeElement('a', {
    class: `chip ${page === currentPage ? 'active' : ''}`, href: `#/owner/${page}`,
  }, label);
  async function signOut() {
    await callApi('POST', '/api/owner/logout');
    location.hash = '#/owner';
  }
  return makeElement('div', { class: 'owner-bar' },
    makeElement('nav', { class: 'chips', 'aria-label': 'Owner' },
      pageLink('orders', 'Orders'),
      pageLink('products', 'Products')
    ),
    makeElement('button', { class: 'button secondary small', onclick: signOut }, 'Sign out')
  );
}
