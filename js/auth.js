import { session, local, KEYS, clearSession } from './storage.js';
import { setButtonLoading, toast } from './ui.js';

// Credenciales simuladas, permitidas por el enunciado para el inicio de sesion.
const USERS = [
  { username: 'admin', password: 'skydash2025', displayName: 'Administrador' },
  { username: 'invitado', password: 'invitado', displayName: 'Invitado' },
];

const SESSION_TTL = 1000 * 60 * 60 * 8;
const LATENCY_MS = 1200; // Latencia simulada del servicio de autenticacion.

// Token opaco, no criptografico: representa lo que emitiria el servidor, no
// sustituye a una firma real.
function issueToken(username) {
  const random = crypto.getRandomValues(new Uint8Array(16));
  const entropy = [...random].map((b) => b.toString(16).padStart(2, '0')).join('');
  return btoa(`${username}:${Date.now()}:${entropy}`);
}

export function getCurrentUser() {
  const token = session.get(KEYS.TOKEN);
  const user = session.get(KEYS.USER);
  if (!token || !user) return null;

  if (Date.now() > user.expiresAt) {
    clearSession();
    return null;
  }
  return user;
}

export const isAuthenticated = () => getCurrentUser() !== null;

function authenticate(username, password) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const match = USERS.find(
        (u) => u.username === username.trim().toLowerCase() && u.password === password
      );
      if (match) resolve(match);
      else reject(new Error('Usuario o contraseña incorrectos.'));
    }, LATENCY_MS);
  });
}

function validateForm(username, password) {
  const rules = [
    {
      input: document.getElementById('username'),
      error: document.getElementById('username-error'),
      message: !username.trim()
        ? 'El usuario es obligatorio.'
        : username.trim().length < 3
          ? 'Debe tener al menos 3 caracteres.'
          : '',
    },
    {
      input: document.getElementById('password'),
      error: document.getElementById('password-error'),
      message: !password
        ? 'La contraseña es obligatoria.'
        : password.length < 4
          ? 'Debe tener al menos 4 caracteres.'
          : '',
    },
  ];

  rules.forEach(({ input, error, message }) => {
    error.textContent = message;
    input.classList.toggle('is-invalid', Boolean(message));
    input.setAttribute('aria-invalid', String(Boolean(message)));
  });

  return rules.every((r) => !r.message);
}

export function initAuth(onSuccess) {
  const form = document.getElementById('login-form');
  const submitBtn = document.getElementById('login-submit');
  const alertBox = document.getElementById('login-alert');
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');

  document.getElementById('toggle-password').addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    passwordInput.focus();
  });

  [usernameInput, passwordInput].forEach((input) => {
    input.addEventListener('input', () => {
      input.classList.remove('is-invalid');
      input.removeAttribute('aria-invalid');
      document.getElementById(`${input.id}-error`).textContent = '';
      alertBox.hidden = true;
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    alertBox.hidden = true;

    const username = usernameInput.value;
    const password = passwordInput.value;
    if (!validateForm(username, password)) return;

    setButtonLoading(submitBtn, true);

    try {
      const user = await authenticate(username, password);
      const profile = {
        username: user.username,
        displayName: user.displayName,
        expiresAt: Date.now() + SESSION_TTL,
      };

      session.set(KEYS.TOKEN, issueToken(user.username));
      session.set(KEYS.USER, profile);

      form.reset();
      toast(`Bienvenido, ${profile.displayName}`, 'success');
      onSuccess();
    } catch (error) {
      alertBox.textContent = error.message;
      alertBox.hidden = false;
      passwordInput.value = '';
      passwordInput.focus();
    } finally {
      setButtonLoading(submitBtn, false);
    }
  });
}

export function initLogout(onLogout) {
  document.getElementById('logout-btn').addEventListener('click', () => {
    if (!confirm('¿Desea cerrar la sesión?')) return;
    clearSession();
    toast('Sesión cerrada correctamente', 'info');
    onLogout();
  });
}

export function forceLogout() {
  clearSession();
  local.remove(KEYS.LAST_PLACE);
}
