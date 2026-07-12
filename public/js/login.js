/**
 * login.js
 * Submits to POST /api/auth/login, stores the returned JWT (and role, if
 * present) in localStorage under the same key api.js reads from, then
 * sends the user to the dashboard.
 */

const form = document.getElementById('login-form');
const formMsg = document.getElementById('form-msg');

// If already logged in, skip the form entirely.
if (localStorage.getItem('transitops_token')) {
  window.location.href = 'dashboard.html';
}

// DEV-ONLY BYPASS: drops a fake token so the frontend can be clicked
// through with no backend running. Every API call will still fail and
// fall back to demo data — this does not simulate a real account.
// Remove this block once real auth is wired up.
document.getElementById('dev-skip-link').addEventListener('click', (e) => {
  e.preventDefault();
  localStorage.setItem('transitops_token', 'dev-mode-fake-token');
  localStorage.setItem('transitops_role', 'Fleet Manager');
  window.location.href = 'dashboard.html';
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formMsg.classList.remove('show', 'error', 'success');
  document.querySelectorAll('.field-error').forEach(el => el.classList.remove('show'));

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  let valid = true;
  if (!email) { document.getElementById('err-email').classList.add('show'); valid = false; }
  if (!password) { document.getElementById('err-password').classList.add('show'); valid = false; }
  if (!valid) return;

  const btn = document.getElementById('login-btn');
  btn.disabled = true;
  btn.textContent = 'Signing in…';

  try {
    // Not using api.post() here on purpose — that helper redirects to
    // login.html on 401, which would loop on this exact page.
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const body = await res.json().catch(() => null);

    if (!res.ok) {
      throw new Error((body && body.message) || 'Invalid email or password.');
    }

    localStorage.setItem('transitops_token', body.token);
    if (body.role) localStorage.setItem('transitops_role', body.role);

    window.location.href = 'dashboard.html';
  } catch (err) {
    formMsg.textContent = err.message || 'Could not sign in. Is the backend running?';
    formMsg.classList.add('show', 'error');
    btn.disabled = false;
    btn.textContent = 'Sign In';
  }
});
