// API Base URL
const API_BASE_URL = "http://localhost:8001/api";

// Utility function to show alerts
function showAlert(message, type = "info") {
  const alertDiv = document.createElement("div");
  alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
  alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;

  // Insert at the top of the container
  const container = document.querySelector(".container");
  container.insertBefore(alertDiv, container.firstChild);

  // Auto-dismiss after 5 seconds
  setTimeout(() => {
    if (alertDiv.parentNode) {
      alertDiv.remove();
    }
  }, 5000);
}

// Utility function to handle API requests
async function apiRequest(url, options = {}) {
  try {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...options.headers,
      },
      ...options,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || `HTTP error! status: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
}

// User Form Handler
document
  .getElementById("userForm")
  .addEventListener("submit", async function (e) {
    e.preventDefault();

    const formData = {
      name: document.getElementById("userName").value,
      email: document.getElementById("userEmail").value,
    };

    try {
      const result = await apiRequest("/users", {
        method: "POST",
        body: JSON.stringify(formData),
      });

      showAlert(`User created successfully! ID: ${result.data.id}`, "success");
      this.reset();

      // Update the wallet form with the new user ID
      document.getElementById("walletUserId").value = result.data.id;
    } catch (error) {
      showAlert(`Error creating user: ${error.message}`, "danger");
    }
  });

// Wallet Form Handler
document
  .getElementById("walletForm")
  .addEventListener("submit", async function (e) {
    e.preventDefault();

    const formData = {
      user_id: document.getElementById("walletUserId").value,
      name: document.getElementById("walletName").value,
    };

    try {
      const result = await apiRequest("/wallets", {
        method: "POST",
        body: JSON.stringify(formData),
      });

      showAlert(
        `Wallet created successfully! ID: ${result.data.id}`,
        "success",
      );
      this.reset();

      // Update the transaction form with the new wallet ID
      document.getElementById("transactionWalletId").value = result.data.id;
      document.getElementById("walletDetailsId").value = result.data.id;
    } catch (error) {
      showAlert(`Error creating wallet: ${error.message}`, "danger");
    }
  });

// Transaction Form Handler
document
  .getElementById("transactionForm")
  .addEventListener("submit", async function (e) {
    e.preventDefault();

    const walletId = document.getElementById("transactionWalletId").value;
    const formData = {
      type: document.getElementById("transactionType").value,
      amount: parseFloat(document.getElementById("transactionAmount").value),
      description: document.getElementById("transactionDescription").value,
    };

    try {
      const result = await apiRequest(`/wallets/${walletId}/transactions`, {
        method: "POST",
        body: JSON.stringify(formData),
      });

      showAlert(
        `Transaction added successfully! ID: ${result.data.id}`,
        "success",
      );
      this.reset();

      // Reload wallet details if currently displayed
      const walletDetailsId = document.getElementById("walletDetailsId").value;
      if (walletDetailsId == walletId) {
        loadWalletDetails();
      }
    } catch (error) {
      showAlert(`Error adding transaction: ${error.message}`, "danger");
    }
  });

// Load User Profile
async function loadUserProfile() {
  const userId = document.getElementById("profileUserId").value;

  console.log("Loading user profile for ID:", userId);

  if (!userId) {
    showAlert("Please enter a User ID", "warning");
    return;
  }

  try {
    const result = await apiRequest(`/users/${userId}`);
    console.log("API Response:", result);

    if (result.success && result.data) {
      displayUserProfile(result.data);
      showAlert("User profile loaded successfully", "success");
    } else {
      showAlert("User not found", "danger");
      document.getElementById("userProfile").innerHTML = "";
    }
  } catch (error) {
    console.error("Error loading user profile:", error);
    if (
      error.message.includes("404") ||
      error.message.includes("not found") ||
      error.message.includes("User not found")
    ) {
      showAlert(
        `User with ID ${userId} not found. Available users: 1, 2, 3, 4`,
        "danger",
      );
    } else {
      showAlert(`Error loading user profile: ${error.message}`, "danger");
    }
    document.getElementById("userProfile").innerHTML = "";
  }
}

// Display User Profile
function displayUserProfile(data) {
  console.log("Displaying user profile data:", data);
  const profileDiv = document.getElementById("userProfile");

  const walletsHtml = data.wallets
    .map(
      (wallet) => `
        <div class="wallet-item mb-3 p-3 border rounded">
            <h6>${wallet.name}</h6>
            <p class="mb-1"><strong>Balance:</strong> $${parseFloat(wallet.balance).toFixed(2)}</p>
            <p class="mb-0"><strong>Created:</strong> ${new Date(wallet.created_at).toLocaleDateString()}</p>
        </div>
      `,
    )
    .join("");

  // Generate user icon based on name
  const userInitial = data.user.name.charAt(0).toUpperCase();
  const userIcon = generateUserIcon(data.user.name);

  profileDiv.innerHTML = `
        <div class="fade-in">
            <div class="mb-4 d-flex align-items-center">
                <img src="data:image/svg+xml;base64,${userIcon}" alt="${data.user.name}" class="rounded-circle me-3" style="width: 40px; height: 40px; object-fit: cover;" />
                <div>
                    <h5 class="mb-1">${data.user.name}</h5>
                    <p class="text-muted mb-2">${data.user.email}</p>
                </div>
            </div>
            <div class="mb-3">
                <h6>Total Balance: <span class="text-success">$${parseFloat(data.total_balance).toFixed(2)}</span></h6>
            </div>
            <div>
                <h6>Wallets (${data.wallets.length}):</h6>
                ${walletsHtml || '<p class="text-muted">No wallets found</p>'}
            </div>
        </div>
    `;
}

// Update header with current user info
function updateHeaderWithUserInfo(userName, userIcon) {
  const headerUserInfo = document.querySelector(".header-user-info");
  if (!headerUserInfo) {
    // Create header user info element if it doesn't exist
    const headerCol = document.querySelector(".app-header .col");
    if (headerCol) {
      const userInfoDiv = document.createElement("div");
      userInfoDiv.className = "header-user-info d-flex align-items-center";
      userInfoDiv.innerHTML = `
        <img src="data:image/svg+xml;base64,${generateHeaderUserIcon(userName)}" alt="${userName}" class="rounded-circle me-2" style="width: 32px; height: 32px; object-fit: cover;" />
        <span class="me-2 fw-bold">${userName}</span>
      `;
      headerCol.appendChild(userInfoDiv);
    }
  } else {
    // Update existing header user info
    headerUserInfo.innerHTML = `
      <img src="data:image/svg+xml;base64,${generateHeaderUserIcon(userName)}" alt="${userName}" class="rounded-circle me-2" style="width: 32px; height: 32px; object-fit: cover;" />
      <span class="me-2 fw-bold">${userName}</span>
    `;
  }
}

// Generate user icon based on name
function generateUserIcon(userName) {
  const colors = {
    Test: {
      primary: "#4361ee",
      secondary: "#3f37c9",
      text: "#ffffff",
    },
    Customer: {
      primary: "#06ffa5",
      secondary: "#00b4d8",
      text: "#ffffff",
    },
    Liam: {
      primary: "#ff6b6b",
      secondary: "#ee5a6f",
      text: "#ffffff",
    },
    default: {
      primary: "#7209b7",
      secondary: "#560bad",
      text: "#ffffff",
    },
  };

  const userColors = colors[userName.split(" ")[0]] || colors.default;
  const initial = userName.charAt(0).toUpperCase();

  const svg = `
  <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="grad-${initial}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:${userColors.primary};stop-opacity:1" />
        <stop offset="100%" style="stop-color:${userColors.secondary};stop-opacity:1" />
      </linearGradient>
      <filter id="shadow-${initial}">
        <feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.2"/>
      </filter>
    </defs>
    <rect width="40" height="40" fill="url(#grad-${initial})" rx="12" filter="url(#shadow-${initial})"/>
    <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="bold" fill="${userColors.text}">${initial}</text>
  </svg>
`;

  return btoa(svg);
}

// Generate header user icon (smaller version)
function generateHeaderUserIcon(userName) {
  const colors = {
    Test: {
      primary: "#4361ee",
      secondary: "#3f37c9",
      text: "#ffffff",
    },
    Customer: {
      primary: "#06ffa5",
      secondary: "#00b4d8",
      text: "#ffffff",
    },
    Liam: {
      primary: "#ff6b6b",
      secondary: "#ee5a6f",
      text: "#ffffff",
    },
    default: {
      primary: "#7209b7",
      secondary: "#560bad",
      text: "#ffffff",
    },
  };

  const userColors = colors[userName.split(" ")[0]] || colors.default;
  const initial = userName.charAt(0).toUpperCase();

  const svg = `
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="grad-header-${initial}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:${userColors.primary};stop-opacity:1" />
        <stop offset="100%" style="stop-color:${userColors.secondary};stop-opacity:1" />
      </linearGradient>
      <filter id="shadow-header-${initial}">
        <feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-opacity="0.3"/>
      </filter>
    </defs>
    <rect width="32" height="32" fill="url(#grad-header-${initial})" rx="10" filter="url(#shadow-header-${initial})"/>
    <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="${userColors.text}">${initial}</text>
  </svg>
`;

  return btoa(svg);
}

// Generate stats grid avatar (larger version)
function generateAvatar(initial, color) {
  const colors = {
    "#28a745": {
      primary: "#06ffa5",
      secondary: "#00b4d8",
      text: "#ffffff",
    },
    "#dc3545": {
      primary: "#ff006e",
      secondary: "#c9184a",
      text: "#ffffff",
    },
    "#ffc107": {
      primary: "#ffbe0b",
      secondary: "#fb8500",
      text: "#000000",
    },
    "#17a2b8": {
      primary: "#00b4d8",
      secondary: "#0077b6",
      text: "#ffffff",
    },
  };

  const avatarColors = colors[color] || colors["#17a2b8"];

  const svg = `
  <svg width="60" height="60" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="grad-avatar-${initial}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:${avatarColors.primary};stop-opacity:1" />
        <stop offset="100%" style="stop-color:${avatarColors.secondary};stop-opacity:1" />
      </linearGradient>
      <filter id="shadow-avatar-${initial}">
        <feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity="0.25"/>
      </filter>
    </defs>
    <rect width="60" height="60" fill="url(#grad-avatar-${initial})" rx="18" filter="url(#shadow-avatar-${initial})"/>
    <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="${avatarColors.text}">${initial}</text>
  </svg>
`;
  return btoa(svg);
}

// Load Wallet Details
async function loadWalletDetails() {
  const walletId = document.getElementById("walletDetailsId").value;

  if (!walletId) {
    showAlert("Please enter a Wallet ID", "warning");
    return;
  }

  try {
    const result = await apiRequest(`/wallets/${walletId}/transactions`);
    displayWalletDetails(result.data);
    showAlert("Wallet details loaded successfully", "success");
  } catch (error) {
    showAlert(`Error loading wallet details: ${error.message}`, "danger");
    document.getElementById("walletDetails").innerHTML = "";
  }
}

// Display Wallet Details
function displayWalletDetails(data) {
  const detailsDiv = document.getElementById("walletDetails");

  const transactionsHtml = data.transactions
    .map(
      (transaction) => `
        <div class="transaction-item mb-2 p-2 border rounded ${transaction.type === "income" ? "border-success" : "border-danger"}">
            <div class="d-flex justify-content-between align-items-center">
                <div>
                    <strong>${transaction.type.toUpperCase()}</strong>
                    ${transaction.description ? `<br><small class="text-muted">${transaction.description}</small>` : ""}
                </div>
                <div class="text-end">
                    <span class="${transaction.type === "income" ? "text-success" : "text-danger"}">
                        ${transaction.type === "income" ? "+" : "-"}$${parseFloat(transaction.amount).toFixed(2)}
                    </span>
                    <br><small class="text-muted">${new Date(transaction.created_at).toLocaleDateString()}</small>
                </div>
            </div>
        </div>
    `,
    )
    .join("");

  detailsDiv.innerHTML = `
        <div class="fade-in">
            <div class="mb-4">
                <h5>${data.wallet_name}</h5>
                <p class="h4">Current Balance: <span class="${parseFloat(data.balance) >= 0 ? "text-success" : "text-danger"}">$${parseFloat(data.balance).toFixed(2)}</span></p>
            </div>
            <div>
                <h6>Transactions (${data.transactions.length}):</h6>
                ${transactionsHtml || '<p class="text-muted">No transactions found</p>'}
            </div>
        </div>
    `;
}

// Initialize Bootstrap tooltips and popovers
document.addEventListener("DOMContentLoaded", function () {
  // Load all users data for stats grid
  loadUsersStats();

  // Initialize tooltips
  const tooltipTriggerList = [].slice.call(
    document.querySelectorAll('[data-bs-toggle="tooltip"]'),
  );
  tooltipTriggerList.map(function (tooltipTriggerEl) {
    return new bootstrap.Tooltip(tooltipTriggerEl);
  });

  // Add smooth scrolling
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute("href"));
      if (target) {
        target.scrollIntoView({
          behavior: "smooth",
        });
      }
    });
  });

  // Add animation to cards on scroll
  const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -50px 0px",
  };

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("fade-in");
      }
    });
  }, observerOptions);

  document.querySelectorAll(".card").forEach((card) => {
    observer.observe(card);
  });
});

// Load all users for stats grid
async function loadUsersStats() {
  try {
    const result = await apiRequest("/users");
    displayUsersStats(result.data);
    console.log("Users stats loaded:", result.data);
  } catch (error) {
    console.error("Error loading users stats:", error);
    // Keep default stats if API fails
  }
}

// Display users in stats grid
function displayUsersStats(users) {
  const statsGrid = document.querySelector(".stats-grid");
  if (!statsGrid) return;

  // Use first 4 users for the stats display
  const statsUsers = users.slice(0, 4);
  const defaultStats = [
    { name: "Robert", value: 350, color: "#28a745" },
    { name: "Inge", value: 225, color: "#dc3545" },
    { name: "Caroline", value: 117, color: "#ffc107" },
    { name: "Lihle", value: 321, color: "#17a2b8" },
  ];

  // Map users to stats or use defaults
  const statsData = statsUsers.map((user, index) => {
    const defaultStat = defaultStats[index];
    return {
      name: user.name || defaultStat.name,
      value: user.total_balance || defaultStat.value,
      color: defaultStat.color,
      initial: user.name
        ? user.name.charAt(0).toUpperCase()
        : defaultStat.name.charAt(0).toUpperCase(),
    };
  });

  const statsHtml = statsData
    .map(
      (stat) => `
        <div class="col-6 col-md-3">
            <div class="stat-card text-center">
                <img src="data:image/svg+xml;base64,${generateAvatar(stat.initial, stat.color)}" alt="${stat.name}" class="stat-avatar" />
                <div class="stat-number">${stat.value}</div>
                <div class="stat-name">${stat.name}</div>
            </div>
        </div>
    `,
    )
    .join("");

  // Update the stats grid
  const statsRow = statsGrid.querySelector(".row");
  if (statsRow) {
    statsRow.innerHTML = statsHtml;
  }
}

// Generate avatar SVG
function generateAvatar(initial, color) {
  const svg = `
        <svg width="60" height="60" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="60" height="60" fill="${color}"/>
            <text x="0" y="35" font-family="Arial" font-size="24" fill="white" text-anchor="middle">${initial}</text>
        </svg>
    `;
  return btoa(svg);
}

// Form validation enhancements
document.querySelectorAll("form").forEach((form) => {
  form.addEventListener("submit", function (e) {
    if (!form.checkValidity()) {
      e.preventDefault();
      e.stopPropagation();
    }
    form.classList.add("was-validated");
  });
});

// Add input formatting for currency fields
document
  .getElementById("transactionAmount")
  .addEventListener("input", function (e) {
    let value = e.target.value;
    if (value.includes(".")) {
      const parts = value.split(".");
      if (parts[1] && parts[1].length > 2) {
        e.target.value = parts[0] + "." + parts[1].substring(0, 2);
      }
    }
  });

// Add keyboard shortcuts
document.addEventListener("keydown", function (e) {
  // Ctrl/Cmd + S to save current form
  if ((e.ctrlKey || e.metaKey) && e.key === "s") {
    e.preventDefault();
    const activeElement = document.activeElement;
    const form = activeElement.closest("form");
    if (form) {
      form.dispatchEvent(new Event("submit"));
    }
  }

  // Escape to close alerts
  if (e.key === "Escape") {
    document.querySelectorAll(".alert").forEach((alert) => {
      alert.remove();
    });
  }
});

// Console logging for debugging
console.log("Money Tracker Frontend loaded successfully");
console.log("API Base URL:", API_BASE_URL);
