const form = document.getElementById("signin-form");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("toggle-password");
const resetHelp = document.getElementById("reset-help");
const message = document.getElementById("form-message");
const year = document.getElementById("year");

if (year) {
  year.textContent = new Date().getFullYear();
}

if (passwordInput && togglePassword) {
  togglePassword.addEventListener("click", function () {
    const shouldShow = passwordInput.type === "password";
    passwordInput.type = shouldShow ? "text" : "password";
    togglePassword.textContent = shouldShow ? "Hide" : "Show";
    togglePassword.setAttribute("aria-pressed", String(shouldShow));
  });
}

if (resetHelp && message) {
  resetHelp.addEventListener("click", function () {
    message.textContent = "Password resets are not set up on this demo page. Please contact your MNA insurance agent.";
  });
}

if (form && passwordInput && message) {
  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const username = document.getElementById("name").value.trim();
    const expectedUsername = "MNA INSURANCE@1";
    const expectedPassword = "MNA@123";

    if (username === expectedUsername && passwordInput.value === expectedPassword) {
      window.location.href = "dashboard.html";
      return;
    }

    passwordInput.value = "";
    message.textContent = "The user name or password is incorrect. Please try again.";
  });
}
