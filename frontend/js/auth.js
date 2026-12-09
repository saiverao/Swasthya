/* SWASTHYA LOGIN AND REGISTRATION SYSTEM */

const USER_KEY = "swasthya-users";
const SESSION_KEY = "swasthya-session";

/* ===== EDIT ADMIN, DOCTOR AND PHARMACY ACCOUNTS HERE =====
   Add the email and password (6 to 128 characters) for each staff role below.
   Note: Because this is a static frontend site, avoid using personal passwords.
   Increase revision whenever changing a password to invalidate old sessions.
*/
const STAFF_ACCOUNTS = {
  admin: {
    enabled: true,
    id: "staff-admin",
    name: "Swasthya Administrator",
    email: "admin@swasthya.demo",
    salt: "8914aba240938e99d1b62607279e7afe",
    passwordHash: "ac218d15dc6bda3195a1dda899471b7770854f74a7aa608c6a2891b57075918b",
    revision: 2,
  },
  doctor: {
    enabled: true,
    id: "staff-doctor",
    name: "Swasthya Doctor",
    email: "doctor@swasthya.demo",
    salt: "6b82d5ed8d19804606bebfa8e3bcd531",
    passwordHash: "95fe4b1d977546d149dfe7c8ea308bd1bb59366c0d0e00c519d9112d1a1300f4",
    revision: 2,
    doctorId: 1, // Doctor directory entry: 1 to 6.
  },
  pharmacy: {
    enabled: true,
    id: "staff-pharmacy",
    name: "Swasthya Pharmacy",
    email: "pharmacy@swasthya.demo",
    salt: "ceefa4b212e46bef85a77a21769587d2",
    passwordHash: "465d4e6f2756824d6ea1aeab9786a906b186e1fe6ed110a93c1521cde43296b9",
    revision: 2,
  },
};
/* ===== END OF EDITABLE STAFF ACCOUNTS ===== */

function hasDirectStaffPassword(account) {
  return typeof account.password === "string" &&
    account.password.length >= 6 && account.password.length <= 128 &&
    Number.isSafeInteger(account.revision) && account.revision > 0;
}

function getConfiguredStaff() {
  return Object.entries(STAFF_ACCOUNTS)
    .filter(
      ([role, account]) =>
        account.enabled === true &&
        typeof account.id === "string" &&
        account.id.length > 0 &&
        typeof account.name === "string" &&
        account.name.trim().length > 1 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email) &&
        (hasDirectStaffPassword(account) ||
          (/^[a-f0-9]{32}$/.test(account.salt) &&
           /^[a-f0-9]{64}$/.test(account.passwordHash))) &&
        (role !== "doctor" ||
          (Number.isInteger(account.doctorId) &&
            account.doctorId >= 1 &&
            account.doctorId <= 6)),
    )
    .map(([role, account]) => ({
      ...account,
      role,
      email: account.email.trim().toLowerCase(),
      credentialVersion:
        account.email.trim().toLowerCase() +
        ":" +
        (hasDirectStaffPassword(account)
          ? "revision-" + account.revision
          : account.salt + ":" + account.passwordHash),
    }));
}

/* READ REGISTERED USERS */

function getUsers() {
  let storedUsers = [];
  try {
    const users = JSON.parse(localStorage.getItem(USER_KEY));

    storedUsers = Array.isArray(users)
      ? users.filter(
          (user) =>
            user &&
            typeof user.id === "string" &&
            ["patient", "doctor", "pharmacy", "admin"].includes(user.role) &&
            typeof user.name === "string" &&
            typeof user.email === "string" &&
            typeof user.passwordHash === "string" &&
            typeof user.salt === "string",
        )
      : [];
  } catch {
    /* Keep invalid records intact; configured accounts remain available. */
  }
  const configured = getConfiguredStaff();
  // An enabled file entry replaces only the same account ID or email at sign-in.
  // The original saved records are not rewritten or deleted.
  const enabledEntries = Object.values(STAFF_ACCOUNTS).filter(
    (account) => account.enabled === true,
  );
  return [
    ...storedUsers.filter(
      (user) =>
        !enabledEntries.some(
          (account) =>
            account.id === user.id ||
            String(account.email).trim().toLowerCase() ===
              user.email.toLowerCase(),
        ),
    ),
    ...configured,
  ];
}

/* PASSWORD HASHING */

function createSalt() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));

  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function hashPassword(password, salt) {
  const encoder = new TextEncoder();

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: 600000,
      hash: "SHA-256",
    },
    key,
    256,
  );

  return Array.from(new Uint8Array(bits))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function makeStaffPassword(password) {
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128
  ) {
    throw new Error("Choose a password of 12 to 128 characters.");
  }
  const salt = createSalt();
  return { salt, passwordHash: await hashPassword(password, salt) };
}

/* CUSTOM MESSAGE */

function showMessage(id, message, type) {
  const element = document.getElementById(id);

  if (!element) return;

  element.textContent = message;
  element.className = "message " + type;
}

function accountEnvironmentIssue(requirePasswordHashing = false) {
  if (location.protocol === "file:") return "Open the website using its web address, rather than opening the downloaded file.";
  if (!window.isSecureContext) return "Open the HTTPS version of this website before using account features.";
  if (requirePasswordHashing && !window.crypto?.subtle) {
    return "Open the secure HTTPS version of this website to sign in or create an account on this device.";
  }
  try {
    const key = "swasthya-account-check-" + Date.now();
    sessionStorage.setItem(key, "1");
    sessionStorage.removeItem(key);
    localStorage.setItem(key, "1");
    localStorage.removeItem(key);
  } catch {
    return "Your privacy settings prevent sign-in. Allow this website to save account information, then try again.";
  }
  return "";
}

function showAccountAvailability() {
  const form = document.getElementById("loginForm") || document.getElementById("registerForm");
  if (!form) return;
  const notice = document.getElementById("accountAvailability");
  const role = document.getElementById("loginRole")?.value || "patient";
  const issue = accountEnvironmentIssue(true);
  if (notice) { notice.textContent = issue; notice.hidden = !issue; }
}

/* SHOW AND HIDE PASSWORD */

function togglePassword(id, button) {
  const input = document.getElementById(id);

  if (!input) return;

  if (input.type === "password") {
    input.type = "text";
    button.textContent = "Hide";
  } else {
    input.type = "password";
    button.textContent = "Show";
  }
}

/* CORRECT PAGE PATH */

function getPageURL(page) {
  const currentPath = window.location.pathname;

  if (currentPath.includes("/frontend/pages/")) {
    return page;
  }

  return "frontend/pages/" + page;
}

function getSafeReturnURL() {
  const returnTo = new URLSearchParams(window.location.search).get("next");
  if (!returnTo) {
    return null;
  }

  try {
    const destination = new URL(returnTo, window.location.href);
    const pagesDirectory = new URL("./", window.location.href);
    const relativePath = destination.pathname.slice(
      pagesDirectory.pathname.length,
    );
    const allowedPages = [
      "appointment.html",
      "checkout.html",
      "patient-dashboard.html",
      "prescription.html",
    ];

    if (
      destination.origin !== pagesDirectory.origin ||
      !destination.pathname.startsWith(pagesDirectory.pathname) ||
      !allowedPages.includes(relativePath)
    ) {
      return null;
    }

    return destination.href;
  } catch (error) {
    console.warn("Ignoring invalid sign-in return URL.", error);
    return null;
  }
}

function redirectToLoginWithReturn() {
  const loginURL = new URL(getPageURL("login.html"), window.location.href);
  loginURL.searchParams.set(
    "next",
    window.location.pathname + window.location.search,
  );
  window.location.replace(loginURL.href);
}

/* REGISTRATION SYSTEM */

const registerForm = document.getElementById("registerForm");

if (registerForm) {
  const registerRoleSelect = document.getElementById("registerRole");
  const doctorProfileField = document.getElementById("doctorProfileField");
  const requestedRole = new URLSearchParams(window.location.search).get("role");
  if (
    registerRoleSelect &&
    ["patient", "doctor", "pharmacy", "admin"].includes(requestedRole)
  ) {
    registerRoleSelect.value = requestedRole;
  }
  if (registerRoleSelect && doctorProfileField) {
    const syncDoctorField = () => {
      doctorProfileField.hidden = registerRoleSelect.value !== "doctor";
    };
    registerRoleSelect.addEventListener("change", syncDoctorField);
    syncDoctorField();
  }
  registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (event.currentTarget.querySelector('button[type="submit"]').disabled)
      return;

    const selectedRole = registerRoleSelect ? registerRoleSelect.value : "patient";
    const role = ["patient", "doctor", "pharmacy", "admin"].includes(selectedRole)
      ? selectedRole
      : "patient";
    const doctorIdValue = Number(document.getElementById("registerDoctorId")?.value || 1);
    const doctorId =
      role === "doctor" && Number.isInteger(doctorIdValue) && doctorIdValue >= 1 && doctorIdValue <= 6
        ? doctorIdValue
        : undefined;

    const name = document.getElementById("registerName").value.trim();

    const email = document
      .getElementById("registerEmail")
      .value.trim()
      .toLowerCase();

    const phone = document.getElementById("registerPhone").value.trim();

    const password = document.getElementById("registerPassword").value;

    const confirmPassword = document.getElementById("confirmPassword").value;

    const button = registerForm.querySelector('button[type="submit"]');

    const environmentIssue = accountEnvironmentIssue(true);
    if (environmentIssue) { showMessage("registerMessage", environmentIssue, "error"); return; }
    if (!navigator.locks || !crypto.randomUUID) {
      showMessage("registerMessage", "Please update your browser to create an account securely.", "error"); return;
    }

    if (
      name.length < 2 ||
      name.length > 100 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 254
    ) {
      showMessage("registerMessage", "Please enter your full name.", "error");
      return;
    }

    if (!/^[0-9]{10}$/.test(phone)) {
      showMessage(
        "registerMessage",
        "Enter a valid 10-digit mobile number.",
        "error",
      );
      return;
    }

    if (password.length < 12 || password.length > 128) {
      showMessage(
        "registerMessage",
        "Password must contain 12 to 128 characters.",
        "error",
      );
      return;
    }

    if (password !== confirmPassword) {
      showMessage("registerMessage", "Passwords do not match.", "error");
      return;
    }

    button.disabled = true;

    try {
      const salt = createSalt();

      const passwordHash = await hashPassword(password, salt);

      let newUser;
      await withDataLock(async () => {
        const users = readRecords(USER_KEY);

        if (
          users.some((user) => user.email === email) ||
          Object.values(STAFF_ACCOUNTS).some(
            (account) =>
              account.enabled === true &&
              String(account.email).trim().toLowerCase() === email,
          )
        ) {
          showMessage(
            "registerMessage",
            "This email is already registered.",
            "error",
          );
          throw new Error("Duplicate email");
        }

        newUser = {
          id: crypto.randomUUID(),
          name: name,
          email: email,
          phone: phone,
          salt: salt,
          passwordHash: passwordHash,
          role: role,
          ...(doctorId ? { doctorId } : {}),
          createdAt: new Date().toISOString(),
        };

        users.push(newUser);

        localStorage.setItem(USER_KEY, JSON.stringify(users));
      });
      const returnURL = getSafeReturnURL();
      if (returnURL && role === "patient") {
        createSession(newUser, false);
      }

      showMessage(
        "registerMessage",
        "Account created successfully!",
        "success",
      );

      setTimeout(function () {
        if (returnURL && role === "patient") {
          window.location.href = returnURL;
          return;
        }

        const loginURL = new URL(
          getPageURL("login.html"),
          window.location.href,
        );
        loginURL.searchParams.set("role", role);
        window.location.href = loginURL.href;
      }, 1000);
    } catch (error) {
      showMessage(
        "registerMessage",
        error.message === "Duplicate email"
          ? "This email is already registered."
          : "Unable to create your account. Please try again or check your privacy settings.",
        "error",
      );
    } finally {
      button.disabled = false;
    }
  });
}

/* CREATE LOGIN SESSION */

function createSession(user, remember) {
  const session = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    credentialVersion: user.credentialVersion || null,
    loginTime: Date.now(),

    expiresAt: Date.now() + (remember ? 7 : 1) * 24 * 60 * 60 * 1000,
  };

  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);

  const storage = remember ? localStorage : sessionStorage;

  storage.setItem(SESSION_KEY, JSON.stringify(session));
}

/* GET CURRENT LOGGED-IN USER */

function getCurrentUser() {
  try {
    const raw =
      sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);

    if (!raw) return null;

    const session = JSON.parse(raw);
    if (
      session &&
      Number(localStorage.getItem("swasthya-logout-" + session.id) || 0) >=
        session.loginTime
    )
      return null;

    if (
      !session ||
      typeof session.id !== "string" ||
      !["patient", "doctor", "pharmacy", "admin"].includes(session.role) ||
      !Number.isFinite(session.loginTime) ||
      !Number.isFinite(session.expiresAt) ||
      Date.now() >= session.expiresAt
    ) {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);

      return null;
    }

    // Browser sessions are convenience state, never a security boundary.
    const account = getUsers().find(
      (user) => user.id === session.id && user.role === session.role,
    );
    if (
      !account ||
      (account.credentialVersion || null) !==
        (session.credentialVersion || null)
    )
      return null;
    return {
      ...session,
      name: account.name,
      email: account.email,
      doctorId: account.doctorId,
    };
  } catch {
    return null;
  }
}

/* DASHBOARD REDIRECTION */

function redirectToDashboard(role) {
  const returnURL = getSafeReturnURL();
  if (role === "patient" && returnURL) {
    window.location.href = returnURL;
    return;
  }

  if (role === "patient") {
    window.location.href = getPageURL("patient-dashboard.html");
  } else {
    window.location.href = getPageURL("dashboard.html");
  }
}

/* LOGIN SYSTEM */

const loginForm = document.getElementById("loginForm");

if (loginForm) {
  const loginRoleSelect = document.getElementById("loginRole");
  const requestedRole = new URLSearchParams(window.location.search).get("role");
  if (
    loginRoleSelect &&
    ["patient", "doctor", "pharmacy", "admin"].includes(requestedRole)
  ) {
    loginRoleSelect.value = requestedRole;
  }
  const registerLink = document.querySelector(".switch-page a");
  const returnURL = getSafeReturnURL();
  const syncRegisterLink = () => {
    if (!registerLink) return;
    const registerURL = new URL(
      getPageURL("register.html"),
      window.location.href,
    );
    if (returnURL) registerURL.searchParams.set("next", returnURL);
    if (loginRoleSelect) registerURL.searchParams.set("role", loginRoleSelect.value);
    registerLink.href = registerURL.href;
  };
  loginRoleSelect?.addEventListener("change", () => {
    showAccountAvailability();
    syncRegisterLink();
  });
  syncRegisterLink();

  loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (event.currentTarget.querySelector('button[type="submit"]').disabled)
      return;

    const role = document.getElementById("loginRole").value;

    const email = document
      .getElementById("loginEmail")
      .value.trim()
      .toLowerCase();

    const password = document.getElementById("loginPassword").value;

    const remember = document.getElementById("rememberMe").checked;

    const button = loginForm.querySelector('button[type="submit"]');

    const environmentIssue = accountEnvironmentIssue(role === "patient");
    if (environmentIssue) { showMessage("loginMessage", environmentIssue, "error"); return; }

    button.disabled = true;

    try {
      let loggedInUser = null;

      /* PATIENT LOGIN */

      if (role === "patient") {
        const users = getUsers();

        const user = users.find(
          (item) => item.email === email && item.role === "patient",
        );

        if (user) {
          const passwordHash = await hashPassword(password, user.salt);

          if (passwordHash === user.passwordHash) {
            loggedInUser = user;
          }
        }
      } else {
        const account = getUsers().find(
          (item) =>
            item.email === email &&
            item.role === role &&
            ["doctor", "pharmacy", "admin"].includes(role),
        );
        if (!account && !getUsers().some(user => user.role === role)) {
          showMessage("loginMessage", `No ${role} account found on this device. Click Create Account below to register a ${role} account.`, "error");
          return;
        }
        if (account && !hasDirectStaffPassword(account)) {
          const issue = accountEnvironmentIssue(true);
          if (issue) { showMessage("loginMessage", issue, "error"); return; }
        }
        if (
          account &&
          (hasDirectStaffPassword(account)
            ? password === account.password
            : (await hashPassword(password, account.salt)) === account.passwordHash)
        )
          loggedInUser = account;
      }

      if (!loggedInUser) {
        showMessage("loginMessage", role === "patient"
          ? "Incorrect email or password. If you registered on another device or web address, create an account here first."
          : `Incorrect email or password for ${role}. Use Create Account below to register a ${role} account on this device.`, "error");

        return;
      }

      createSession(loggedInUser, remember);

      showMessage("loginMessage", "Login successful! Continuing...", "success");

      setTimeout(function () {
        redirectToDashboard(loggedInUser.role);
      }, 800);
    } catch (error) {
      console.error(error);

      showMessage("loginMessage", "Login failed. Please try again.", "error");
    } finally {
      button.disabled = false;
    }
  });
}

document.addEventListener("DOMContentLoaded", showAccountAvailability);

/* CONTINUE AS GUEST */

function continueAsGuest() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);

  window.location.href = "../../index.html";
}

/* LOGOUT SYSTEM */

function logoutUser() {
  const user = getCurrentUser();
  if (user)
    localStorage.setItem("swasthya-logout-" + user.id, String(Date.now()));

  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);

  window.location.replace(getPageURL("login.html"));
}

/* CONNECT PATIENT DASHBOARD */

function initializePatientDashboardAuth() {
  const heading = document.getElementById("patientWelcome");

  if (!heading) return;

  const user = getCurrentUser();

  if (!user || user.role !== "patient") {
    redirectToLoginWithReturn();
    return;
  }

  heading.textContent = "Welcome, " + user.name;

  const accountButton = document.getElementById("patientAccountButton");

  if (accountButton) {
    accountButton.textContent = "Logout";
    accountButton.onclick = logoutUser;
  }
}

/* INITIALIZE PAGE */

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializePatientDashboardAuth);
} else {
  initializePatientDashboardAuth();
}
