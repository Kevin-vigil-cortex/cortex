/* ============================================================
   Cortex — optional accounts + cross-device progress sync (Supabase)
   Accounts are OPTIONAL. Study progress is stored locally;
   each account has separate saved work. Guest work can be explicitly copied into
   an account. Conflicting device edits pause for a choice instead of overwriting.

   SETUP (one time):
   1. Create a free project at supabase.com
   2. Settings -> API: copy the Project URL + the "anon public" key into the two
      constants below.
   3. SQL editor: run supabase/schema.sql (see supabase/README.md).
   4. Authentication -> URL Configuration: set Site URL to https://cortexmedical.academy
      (add http://127.0.0.1:8765 to "Redirect URLs" for local testing).
   5. Sign-in methods (supabase/README.md): email with a password and the emailed link are
      part of the Email provider. "Continue with Google" appears by itself once the Google
      provider is switched on in the dashboard, and disappears when it is switched off.
   Until the two constants are filled in, the account button stays hidden and the
   app behaves exactly as before.
   ============================================================ */

const SUPABASE_URL = 'https://fpsqsntbhilrdtlemoos.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_wDu3ys37LZE7SPXz32SsQQ_wbRel6K8'; // publishable key — safe to expose; RLS protects data

const AUTH_ENABLED =
  /^https:\/\/.+\.supabase\.co/.test(SUPABASE_URL) &&
  SUPABASE_ANON_KEY.length > 30 &&
  typeof window.supabase !== 'undefined';

let sb = null;
let currentUser = null;
let syncState = 'idle';
let progress = null;
let authFailure = false;
// Reviewer preview access (supabase/README.md): the grant cache app.js reads at load, whether
// this page has heard back from the table, and whether a workspace reload is already under way.
const PREVIEW_KEY = 'cortex-preview-access-v1';
let previewChecked = false;
let reloading = false;
// Marks an arrival through a "Forgot password?" email. It lives in sessionStorage so the dialog
// for a new password still opens if the page reloads while the workspace is being switched.
const RECOVERY_KEY = 'cortex-password-recovery';
function recoveryPending(next) {
  try {
    if (next === true) sessionStorage.setItem(RECOVERY_KEY, '1');
    else if (next === false) sessionStorage.removeItem(RECOVERY_KEY);
    return sessionStorage.getItem(RECOVERY_KEY) === '1';
  } catch {
    return false;
  }
}

function downloadProgress() {
  let copies;
  try {
    copies = progress?.recovery() || { recoveryError: 'Account storage is unavailable.' };
  } catch {
    copies = { recoveryError: 'Account copies could not be read. Keep this tab open.' };
  }
  if (typeof StudyStorage !== 'undefined') copies.studyDrafts = StudyStorage.recovery();
  const blob = new Blob([JSON.stringify(copies, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob),
    link = document.createElement('a');
  link.href = url;
  link.download = 'cortex-progress-recovery.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function accountBlocked(message, kind) {
  if (kind === 'workspace' && typeof StudyStorage !== 'undefined') {
    StudyStorage.workspaceChanged();
    return;
  }
  if (document.getElementById('account-work-paused')) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'account-work-paused';
  dialog.setAttribute('aria-labelledby', 'account-paused-title');
  dialog.style.cssText =
    'max-width:480px;width:calc(100% - 32px);box-sizing:border-box;padding:24px;border-radius:16px;line-height:1.6';
  dialog.innerHTML =
    '<h2 id="account-paused-title">Saving is paused</h2><p></p><div class="fbmodal-btns"><button class="btn" data-download>Download recovery copy</button><button class="btn btn-solid" data-reload>Reload</button></div><p role="status"></p>';
  dialog.querySelector('p').textContent = message;
  dialog.querySelector('[data-reload]').onclick = () => location.reload();
  dialog.querySelector('[data-download]').onclick = () => {
    try {
      downloadProgress();
    } catch {
      dialog.querySelector('[role="status"]').textContent = 'Could not prepare a download. Keep this tab open.';
    }
  };
  dialog.addEventListener('cancel', e => e.preventDefault());
  document.body.appendChild(dialog);
  dialog.showModal();
}

/* ---------- auth actions ---------- */
// Every action resolves to the SDK's { data, error } shape and never throws.
async function authCall(run) {
  try {
    return (await run()) || {};
  } catch (error) {
    return { error };
  }
}
const MIN_PASSWORD = 8;
const authReturn = () => location.origin + '/';
const sendMagicLink = email =>
  authCall(() => sb.auth.signInWithOtp({ email, options: { emailRedirectTo: authReturn() } }));
const signInPassword = (email, password) => authCall(() => sb.auth.signInWithPassword({ email, password }));
const createAccount = (email, password) =>
  authCall(() => sb.auth.signUp({ email, password, options: { emailRedirectTo: authReturn() } }));
const sendPasswordReset = email => authCall(() => sb.auth.resetPasswordForEmail(email, { redirectTo: authReturn() }));
const savePassword = password => authCall(() => sb.auth.updateUser({ password }));
const signInGoogle = () =>
  authCall(() => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: authReturn() } }));
// Which extra sign-in methods the project has switched on. The settings endpoint is public (the
// publishable key is its only credential) and is asked once per page, when the dialog first
// opens. Anything but a clear yes reads as off, so a method that is not set up is never offered.
let providers = null;
function enabledProviders() {
  if (!providers)
    providers = fetch(SUPABASE_URL + '/auth/v1/settings', { headers: { apikey: SUPABASE_ANON_KEY } })
      .then(response => (response.ok ? response.json() : null))
      .then(settings => ({ google: settings?.external?.google === true }))
      .catch(() => {
        providers = null; // a failed lookup is asked again the next time the dialog opens
        return { google: false };
      });
  return providers;
}
// The SDK names its failures with `code`; older responses only carry a message.
function authProblem(error) {
  const text = `${error?.code || ''} ${error?.message || ''}`.toLowerCase();
  if (/email_not_confirmed|not confirmed/.test(text)) return 'unconfirmed';
  if (/invalid_credentials|invalid login/.test(text)) return 'mismatch';
  if (/same_password|different from the old/.test(text)) return 'same';
  if (/weak_password|password should/.test(text)) return 'weak';
  if (/reauthentication/.test(text)) return 'reauth';
  if (/rate_limit|rate limit|too many/.test(text) || error?.status === 429) return 'rate';
  return 'other';
}
async function signOut() {
  try {
    // A failed SDK sign-out must not be reported as success.
    const { error } = await sb.auth.signOut({ scope: 'local' });
    if (error) return { error };
    currentUser = null;
    await progress.setUser(null);
    refreshAuthUI();
    return {};
  } catch (error) {
    return { error };
  }
}

/* ---------- reviewer preview access ---------- */
function cachedPreview() {
  try {
    return JSON.parse(localStorage.getItem(PREVIEW_KEY) || 'null');
  } catch {
    return null;
  }
}
// Courses a grant actually opens on this page (app.js derives the gates at load). Localhost
// already previews everything, so a grant changes nothing there and must never reload.
function effectivePreview(courses) {
  if (typeof IS_LOCAL_PREVIEW === 'undefined' || typeof CLOSED_COURSES === 'undefined' || IS_LOCAL_PREVIEW) return '';
  return courses
    .filter(id => CLOSED_COURSES.includes(id))
    .sort()
    .join(',');
}
// Reads this account's grant (row-level security returns only its own email's row) and caches
// it for app.js. Returns true only when the courses open on this page would differ after a
// reload, so a reload always settles: the next load derives exactly what was cached.
async function refreshPreviewAccess(user) {
  const before = localStorage.getItem(PREVIEW_KEY);
  const open = typeof PREVIEW_COURSES !== 'undefined' ? [...PREVIEW_COURSES].sort().join(',') : '';
  let next = null;
  previewChecked = false;
  if (user) {
    let result;
    try {
      result = await sb.from('preview_access').select('courses').maybeSingle();
    } catch (error) {
      result = { error };
    }
    if (result?.error) {
      // An outage keeps this account's cached grant and drops anyone else's; the gate-page
      // line stays hidden because nothing was learned.
      if (cachedPreview()?.user === user.id) return false;
    } else {
      previewChecked = true;
      const courses = Array.isArray(result?.data?.courses)
        ? result.data.courses.filter(id => typeof id === 'string')
        : [];
      if (courses.length)
        next = JSON.stringify({ v: 1, user: user.id, email: String(user.email || '').toLowerCase(), courses });
    }
  }
  if (next !== before) {
    try {
      if (next) localStorage.setItem(PREVIEW_KEY, next);
      else localStorage.removeItem(PREVIEW_KEY);
    } catch {
      return false;
    }
  }
  return effectivePreview(next ? JSON.parse(next).courses : []) !== open;
}
function previewNames() {
  const grant = cachedPreview();
  if (!currentUser || grant?.user !== currentUser.id || !Array.isArray(grant.courses)) return [];
  const tracks = window.CortexAcademy?.tracks || [];
  return grant.courses.map(id => tracks.find(track => track.id === id)?.name).filter(Boolean);
}
// The line under a closed course's Under construction page (app.js renderComingSoon).
function refreshPreviewNotes() {
  document.querySelectorAll('[data-preview-note]').forEach(note => {
    const name =
      window.CortexAcademy?.tracks?.find(track => track.id === note.dataset.previewNote)?.name || 'this course';
    if (!AUTH_ENABLED || authFailure || (currentUser && !previewChecked)) {
      note.hidden = true;
      return;
    }
    note.hidden = false;
    if (currentUser) {
      note.textContent = `This account (${currentUser.email}) does not have preview access to ${name}.`;
      return;
    }
    note.innerHTML = '';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `Reviewing ${name}? Sign in with your invited email.`;
    button.addEventListener('click', openAuth);
    note.appendChild(button);
  });
}

/* ---------- UI ---------- */
function setSyncState(s) {
  syncState = s;
  refreshAuthUI();
}

function refreshAuthUI() {
  refreshPreviewNotes();
  document.querySelectorAll('[data-acct]').forEach(btn => {
    if (!AUTH_ENABLED) {
      btn.hidden = true;
      return;
    }
    btn.hidden = false;
    if (currentUser) {
      const tip =
        {
          syncing: 'Saving…',
          synced: 'Saved ✓',
          error: 'Sync error',
          conflict: 'Choose a saved copy',
          paused: 'Saving paused',
          idle: '',
        }[syncState] || '';
      btn.innerHTML = `<i class="acct-dot ${syncState}"></i>Account`;
      btn.title = `${currentUser.email}${tip ? ' · ' + tip : ''}`;
    } else {
      btn.innerHTML = 'Sign in';
      btn.title = 'Optional — sign in to save your progress';
    }
    if (!btn.dataset.wired) {
      btn.dataset.wired = '1';
      btn.addEventListener('click', openAuth);
    }
  });
}

// Shared plumbing for the account dialogs: backdrop and Escape close it, the buttons wrap on a
// narrow screen, and focus stays inside. Returns the function that closes it.
function mountAccountDialog(back) {
  const close = () => {
    back.remove();
    document.removeEventListener('keydown', onKey);
  };
  const modal = back.querySelector('.fbmodal');
  modal.style.maxHeight = 'calc(100dvh - 32px)';
  modal.style.overflowY = 'auto';
  modal.setAttribute('aria-labelledby', 'auth-dialog-title');
  modal.querySelector('h3').id = 'auth-dialog-title';
  back.querySelectorAll('.fbmodal-btns').forEach(row => {
    row.style.flexWrap = 'wrap';
    row.querySelectorAll('button').forEach(button => {
      button.style.flex = '1 1 110px';
    });
  });
  const onKey = e => {
    if (e.key === 'Escape') close();
  };
  back.addEventListener('click', e => {
    if (e.target === back) close();
  });
  back.querySelector('[data-x]').addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  document.querySelectorAll('.fbmodal-back[data-account]').forEach(open => open.remove());
  back.dataset.account = '1';
  document.body.appendChild(back);
  if (window.trapModal) window.trapModal(back);
  return close;
}

function openAuth() {
  if (authFailure) {
    accountBlocked('Account storage is unavailable. Saving cannot be confirmed. Free browser storage and reload.');
    return;
  }
  const signedIn = !!currentUser;
  const back = document.createElement('div');
  back.className = 'fbmodal-back';
  back.innerHTML = signedIn
    ? `
    <div class="fbmodal" role="dialog" aria-modal="true">
      <span class="label">Your account</span>
      <h3>Signed in</h3>
      <p class="fbmodal-sub">${escapeHTML(currentUser.email)}</p>
      ${previewNames().length ? `<p class="acct-preview">Preview access: ${escapeHTML(previewNames().join(', '))}</p>` : ''}
      <p class="acct-state acct-${syncState}">${{ syncing: 'Checking and saving your progress…', synced: 'Your latest saved copy is synced. This device checks for changes when you return or save.', error: 'Sync could not finish. Your local changes remain on this device. Retry before relying on another device.', conflict: 'This device and the cloud have different saved work. Sync is paused. Download both copies before choosing which one to continue with.', paused: 'Saving is paused. Reload to continue with the active account.', idle: 'Connected.' }[syncState] || ''}</p>
      ${syncState === 'conflict' ? '<p>Loading cloud work replaces the active device copy. Keeping device work replaces the cloud copy if it has not changed again. A recovery copy stays in this browser.</p><div class="fbmodal-btns"><button class="btn" data-cloud>Load cloud work</button><button class="btn" data-device>Keep device work</button></div>' : ''}
      ${progress?.hasGuest ? '<details><summary>Guest work saved in this browser</summary><p>Guest progress stays separate from this account. Copying it here replaces this account’s active progress and syncs that copy. Download your recovery copies first.</p><button class="btn" data-guest>Use guest work in this account</button></details>' : ''}
      <div class="fbmodal-btns">
        <button class="btn" data-download>Download recovery copies</button>
        <button class="btn" data-password>Set a password</button>
        ${syncState === 'error' ? '<button class="btn" data-retry>Retry sync</button>' : ''}
        <button class="btn" data-x>Close</button>
        <button class="btn btn-solid" data-signout>Sign out</button>
      </div>
      <p class="fbmodal-status" role="status"></p>
    </div>`
    : `
    <div class="fbmodal" role="dialog" aria-modal="true">
      <span class="label">Optional account</span>
      <h3>Sign in to Cortex</h3>
      <p class="fbmodal-sub">Your progress saves on this device. An account opens your saved work on any device. Guest work stays separate; you can choose to copy it into your account afterward.</p>
      <div class="acct-provider" data-google-row hidden>
        <button type="button" class="btn" data-google>Continue with Google</button>
        <p class="acct-or">or</p>
      </div>
      <form class="acct-form" data-form novalidate>
        <label for="auth-email">Email</label>
        <input id="auth-email" type="email" placeholder="you@email.com" autocomplete="email">
        <label for="auth-password">Password</label>
        <input id="auth-password" type="password" placeholder="At least ${MIN_PASSWORD} characters" autocomplete="current-password">
        <div class="fbmodal-btns">
          <button type="button" class="btn" data-x>Cancel</button>
          <button type="button" class="btn" data-create>Create account</button>
          <button type="submit" class="btn btn-solid" data-signin>Sign in</button>
        </div>
      </form>
      <div class="acct-alt">
        <button type="button" data-send>Email me a sign-in link instead</button>
        <button type="button" data-forgot>Forgot password?</button>
      </div>
      <div class="fbmodal-status" id="auth-status" role="status"></div>
      <p class="fbmodal-mail">100% optional. We only use your email to save your progress &mdash; nothing else.</p>
    </div>`;
  const close = mountAccountDialog(back);

  if (signedIn) {
    const status = back.querySelector('[role="status"]');
    back.querySelector('[data-signout]').addEventListener('click', async e => {
      e.currentTarget.disabled = true;
      const { error } = await signOut();
      if (error) {
        status.textContent = 'Sign-out could not finish. Try again; this account is still active.';
        back.querySelector('[data-signout]').disabled = false;
      } else close();
    });
    back.querySelector('[data-download]').onclick = () => {
      try {
        downloadProgress();
        status.textContent = 'Recovery download prepared.';
      } catch {
        status.textContent = 'Could not prepare the download. Keep this tab open.';
      }
    };
    back.querySelector('[data-password]').addEventListener('click', () => {
      close();
      openPassword();
    });
    back.querySelector('[data-retry]')?.addEventListener('click', async () => {
      await progress.sync();
      close();
      openAuth();
    });
    for (const choice of ['cloud', 'device'])
      back.querySelector('[data-' + choice + ']')?.addEventListener('click', () => {
        try {
          progress.resolve(choice);
          close();
        } catch {
          status.textContent = 'Could not save a recovery copy. Your active progress has not been replaced.';
        }
      });
    back.querySelector('[data-guest]')?.addEventListener('click', () => {
      try {
        if (!progress.useGuest()) status.textContent = 'Finish syncing or resolve the saved-copy conflict first.';
      } catch {
        status.textContent = 'Could not save a recovery copy. Your active progress has not been replaced.';
      }
    });
    return;
  }

  const status = back.querySelector('#auth-status');
  const emailInput = back.querySelector('#auth-email');
  const passwordInput = back.querySelector('#auth-password');
  const actions = [...back.querySelectorAll('[data-signin],[data-create],[data-send],[data-forgot],[data-google]')];
  const say = (text, kind = '') => {
    status.textContent = text;
    status.className = 'fbmodal-status' + (kind ? ' ' + kind : '');
  };
  const validEmail = () => {
    const email = emailInput.value.trim();
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return email;
    say('Enter a valid email.', 'err');
    emailInput.focus();
    return null;
  };
  // One request at a time. `run` resolves to the button that sent an email, which stays off so
  // a second tap cannot send a second message; everything else comes back on.
  const working = async (label, run) => {
    actions.forEach(button => (button.disabled = true));
    say(label);
    let sent = null;
    try {
      sent = await run();
    } finally {
      actions.forEach(button => (button.disabled = button === sent));
    }
  };
  const mailProblem = error =>
    authProblem(error) === 'rate'
      ? 'Too many emails were requested. Wait a minute, then try again.'
      : 'Couldn’t send right now — try again in a moment.';

  back.querySelector('[data-form]').addEventListener('submit', async e => {
    e.preventDefault();
    const email = validEmail();
    if (!email) return;
    const password = passwordInput.value;
    if (!password) {
      say('Enter your password, or use the email link instead.', 'err');
      passwordInput.focus();
      return;
    }
    await working('Signing in…', async () => {
      const { error } = await signInPassword(email, password);
      if (!error) return close();
      const problem = authProblem(error);
      say(
        problem === 'unconfirmed'
          ? 'Confirm your email first: open the link we sent when you created the account.'
          : problem === 'mismatch'
            ? 'That email and password do not match. If you have only used the email link before, choose “Forgot password?” to set a password.'
            : problem === 'rate'
              ? 'Too many attempts. Wait a minute, then try again.'
              : 'Couldn’t sign in right now. Try again in a moment.',
        'err'
      );
    });
  });
  back.querySelector('[data-create]').addEventListener('click', async e => {
    const button = e.currentTarget;
    const email = validEmail();
    if (!email) return;
    const password = passwordInput.value;
    if (password.length < MIN_PASSWORD) {
      say(`Choose a password of at least ${MIN_PASSWORD} characters.`, 'err');
      passwordInput.focus();
      return;
    }
    await working('Creating your account…', async () => {
      const { data, error } = await createAccount(email, password);
      if (error) {
        const problem = authProblem(error);
        say(
          problem === 'weak'
            ? 'That password is too easy to guess. Choose a longer or less common one.'
            : problem === 'rate'
              ? 'Too many emails were requested. Wait a minute, then try again.'
              : 'Couldn’t create the account right now. Try again in a moment.',
          'err'
        );
        return null;
      }
      if (data?.session) return close();
      // The same line whether or not the address already has an account, so the form does not
      // reveal who is registered.
      say(
        'Check your email for a link to confirm your account. Already have an account with this email? Choose “Forgot password?” to set a password for it.',
        'ok'
      );
      return button;
    });
  });
  back.querySelector('[data-send]').addEventListener('click', async e => {
    const button = e.currentTarget;
    const email = validEmail();
    if (!email) return;
    await working('Sending…', async () => {
      const { error } = await sendMagicLink(email);
      if (error) {
        say(mailProblem(error), 'err');
        return null;
      }
      say('Check your email for a one-tap sign-in link. 📧', 'ok');
      return button;
    });
  });
  back.querySelector('[data-forgot]').addEventListener('click', async e => {
    const button = e.currentTarget;
    const email = validEmail();
    if (!email) return;
    await working('Sending…', async () => {
      const { error } = await sendPasswordReset(email);
      if (error) {
        say(mailProblem(error), 'err');
        return null;
      }
      say('If that email has an account, a link to set a new password is on its way.', 'ok');
      return button;
    });
  });
  back.querySelector('[data-google]').addEventListener('click', () =>
    working('Opening Google…', async () => {
      // On success the browser leaves for Google and comes back signed in.
      const { error } = await signInGoogle();
      if (error) say('Google sign-in couldn’t start. Try again, or use your email.', 'err');
      return null;
    })
  );
  enabledProviders().then(on => {
    if (on.google) back.querySelector('[data-google-row]').hidden = false;
  });
  setTimeout(() => emailInput.focus(), 30);
}

// Sets or replaces the password of the signed-in account. It opens from the account dialog and
// by itself when someone arrives through a "Forgot password?" email.
function openPassword({ recovery = false } = {}) {
  if (!currentUser || authFailure) return;
  const back = document.createElement('div');
  back.className = 'fbmodal-back';
  back.innerHTML = `
    <div class="fbmodal" role="dialog" aria-modal="true">
      <span class="label">Your account</span>
      <h3>${recovery ? 'Choose a new password' : 'Set a password'}</h3>
      <p class="fbmodal-sub">${escapeHTML(currentUser.email)}. This password signs you in from now on, and replaces any earlier one. The emailed sign-in link keeps working.</p>
      <form class="acct-form" data-form novalidate>
        <label for="auth-new-password">New password</label>
        <input id="auth-new-password" type="password" placeholder="At least ${MIN_PASSWORD} characters" autocomplete="new-password">
        <div class="fbmodal-btns">
          <button type="button" class="btn" data-x>Not now</button>
          <button type="submit" class="btn btn-solid" data-save>Save password</button>
        </div>
      </form>
      <p class="fbmodal-status" id="auth-password-status" role="status"></p>
    </div>`;
  mountAccountDialog(back);
  const status = back.querySelector('#auth-password-status');
  const input = back.querySelector('#auth-new-password');
  const save = back.querySelector('[data-save]');
  const say = (text, kind = '') => {
    status.textContent = text;
    status.className = 'fbmodal-status' + (kind ? ' ' + kind : '');
  };
  back.querySelector('[data-form]').addEventListener('submit', async e => {
    e.preventDefault();
    if (input.value.length < MIN_PASSWORD) {
      say(`Choose a password of at least ${MIN_PASSWORD} characters.`, 'err');
      input.focus();
      return;
    }
    save.disabled = true;
    say('Saving…');
    const { error } = await savePassword(input.value);
    if (!error) {
      input.value = '';
      input.disabled = true;
      back.querySelector('[data-x]').textContent = 'Close';
      say('Password saved. Use it with your email the next time you sign in.', 'ok');
      return;
    }
    const problem = authProblem(error);
    say(
      problem === 'weak'
        ? 'That password is too easy to guess. Choose a longer or less common one.'
        : problem === 'same'
          ? 'That is already your password. Choose a different one.'
          : problem === 'reauth'
            ? 'For your security, sign out, choose “Forgot password?” and use the link we email you.'
            : 'Couldn’t save the password right now. Try again in a moment.',
      'err'
    );
    save.disabled = false;
  });
  setTimeout(() => input.focus(), 30);
}

function escapeHTML(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}
window.refreshAuthUI = refreshAuthUI;
window.openAuth = openAuth;
window.openPassword = openPassword;
window.CortexAccount = Object.freeze({
  get available() {
    return !!progress && !authFailure;
  },
  get label() {
    return progress?.owner === 'guest'
      ? 'Guest workspace on this device'
      : currentUser?.email || 'Saved account workspace';
  },
  get state() {
    return progress?.state || 'unavailable';
  },
  snapshot() {
    if (!progress) throw Error('Saved-work storage is unavailable. Reload to retry.');
    return progress.portableSnapshot();
  },
  prepareRestore(data) {
    if (!progress) throw Error('Saved-work storage is unavailable.');
    return progress.prepareRestore(data);
  },
  restore(preview) {
    return progress.restore(preview);
  },
  downloadRecovery: downloadProgress,
});

/* ---------- init ---------- */
function initAuth() {
  try {
    const rawSet = Storage.prototype.setItem,
      rawRemove = Storage.prototype.removeItem,
      rawClear = Storage.prototype.clear;
    const raw = {
      get length() {
        return localStorage.length;
      },
      key: i => localStorage.key(i),
      getItem: k => localStorage.getItem(k),
      setItem: (k, v) => rawSet.call(localStorage, k, v),
      removeItem: k => rawRemove.call(localStorage, k),
    };
    // Patch the prototype: assigning methods on a Storage instance can create
    // named storage entries instead of observing writes in some browsers.
    Storage.prototype.setItem = function (key, value) {
      key = String(key);
      if (this === localStorage && CortexProgress.syncKey(key)) {
        if (!progress || authFailure) throw Error('Saved-work storage is unavailable');
        progress.beforeWrite(key);
      }
      rawSet.call(this, key, value);
      if (this === localStorage) progress?.afterWrite(key);
    };
    Storage.prototype.removeItem = function (key) {
      key = String(key);
      const existed = this.getItem(key) !== null;
      if (this === localStorage && CortexProgress.syncKey(key)) {
        if (!progress || authFailure) throw Error('Saved-work storage is unavailable');
        progress.beforeWrite(key);
      }
      rawRemove.call(this, key);
      if (this === localStorage && existed) progress?.afterWrite(key);
    };
    Storage.prototype.clear = function () {
      if (this !== localStorage) return rawClear.call(this);
      // App resets clear study keys, preserving account ownership and recovery copies.
      const keys = Object.keys(progress.gather());
      for (const key of keys) this.removeItem(key);
    };
    if (AUTH_ENABLED)
      sb = window.__cortexSB || (window.__cortexSB = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY));
    progress = CortexProgress.create({
      storage: raw,
      client: sb,
      onState: setSyncState,
      onReload: () => {
        reloading = true;
        location.reload();
      },
      onBlocked: accountBlocked,
    });
    window.addEventListener('storage', e => {
      if (e.storageArea === localStorage && (e.key === null || e.key === CortexProgress.OWNER)) progress.checkOwner();
    });
  } catch {
    authFailure = true;
    syncState = 'error';
    refreshAuthUI();
    accountBlocked(
      'Browser storage could not be opened safely. Keep this tab open and free some browser storage before reloading.'
    );
    return;
  }
  if (!AUTH_ENABLED) {
    // Guest backups and transaction recovery do not require an account SDK.
    // A missing SDK is not evidence that a saved account became a guest.
    if (progress.owner !== 'guest') {
      progress.stop();
      accountBlocked(
        'Sign-in support could not load. Your saved account workspace is retained. Reload with a connection before changing it.'
      );
    }
    refreshAuthUI();
    return;
  }
  // Keep SDK callbacks synchronous; start database requests after the auth event returns.
  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') recoveryPending(true);
    else if (!['SIGNED_IN', 'INITIAL_SESSION', 'TOKEN_REFRESHED', 'SIGNED_OUT', 'USER_UPDATED'].includes(event)) return;
    setTimeout(async () => {
      currentUser = session?.user || null;
      // The reviewer grant is asked alongside the workspace switch (hourly token refreshes do
      // not re-ask). The page reloads only when the courses open on it would change.
      const preview = event === 'TOKEN_REFRESHED' ? Promise.resolve(false) : refreshPreviewAccess(currentUser);
      await progress.setUser(currentUser);
      refreshAuthUI();
      if ((await preview) && !reloading) location.reload();
      else refreshAuthUI(); // fills the gate-page line now that the grant has been checked
      if (!reloading && recoveryPending()) {
        recoveryPending(false);
        if (currentUser) openPassword({ recovery: true });
      }
    }, 0);
  });
  refreshAuthUI();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') progress.sync();
  });
  window.addEventListener('online', () => progress.sync());
}
// This script runs before app.js so interrupted storage transactions recover first.
initAuth();
