const currentUser = getCurrentUser();
      if (currentUser) {
        const loginLink = document.getElementById("loginLink");
        loginLink.textContent = "Hi, " + currentUser.name.split(" ")[0];
        loginLink.href =
          currentUser.role === "patient"
            ? "frontend/pages/patient-dashboard.html"
            : "frontend/pages/dashboard.html";
        document.getElementById("registerLink").hidden = true;
        document.getElementById("logoutLink").hidden = false;
      }
