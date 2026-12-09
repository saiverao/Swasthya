const currentUser = getCurrentUser();
      if (currentUser) {
        const dashboardLink = document.getElementById("dashboardLink");
        const dashboardPath =
          currentUser.role === "patient"
            ? "frontend/pages/patient-dashboard.html"
            : "frontend/pages/dashboard.html";
        if (dashboardLink) dashboardLink.href = dashboardPath;
        const loginLink = document.getElementById("loginLink");
        loginLink.textContent = "Hi, " + currentUser.name.split(" ")[0];
        loginLink.href = dashboardPath;
        document.getElementById("registerLink").hidden = true;
        document.getElementById("logoutLink").hidden = false;
      }
