// js/login.js - Handles Authentication logic connecting to Spring Boot backend

const API_BASE = 'http://localhost:8080/api/auth';

document.addEventListener('DOMContentLoaded', () => {
  const btnLogin = document.getElementById('btn-login');
  const linkRegister = document.getElementById('link-register');
  const errorMsg = document.getElementById('login-error');
  
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');

  // Handle Login
  btnLogin.addEventListener('click', async () => {
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();

    if (!email || !password) {
      showError("Please enter email and password");
      return;
    }

    btnLogin.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Authenticating...';
    btnLogin.disabled = true;

    try {
      const response = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      if (response.ok) {
        const user = await response.json();
        // Save user session
        sessionStorage.setItem('triride_user', JSON.stringify(user));
        // Redirect to booking dashboard
        window.location.href = 'index.html';
      } else {
        showError("Invalid credentials. Please try again.");
      }
    } catch (err) {
      showError("Could not connect to the backend server.");
      console.error(err);
    } finally {
      btnLogin.innerHTML = 'Log In';
      btnLogin.disabled = false;
    }
  });

  // Handle Quick Local Registration for Testing
  linkRegister.addEventListener('click', async (e) => {
    e.preventDefault();
    const mockUser = {
      name: "Demo User",
      email: "demo@triride.in",
      password: "password123",
      phone: "9876543210"
    };

    try {
      const resp = await fetch(`${API_BASE}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mockUser)
      });
      if (resp.ok) {
        alert("Demo account created successfully! Check console for credentials.");
        emailInput.value = "demo@triride.in";
        passwordInput.value = "password123";
        console.log("Created User:", mockUser);
      } else {
        alert("User might already exist. Try logging in with demo@triride.in / password123");
        emailInput.value = "demo@triride.in";
        passwordInput.value = "password123";
      }
    } catch (err) {
      alert("Error: Backend might not be running.");
    }
  });

  function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.style.display = 'block';
  }
});
