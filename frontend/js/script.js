console.log("DisruptIQ script.js loaded successfully!");
const API = "http://localhost:5000/api";

// Automatically attach login token to API requests
const originalFetch = window.fetch.bind(window);

window.fetch = function (url, options = {}) {
    const token = localStorage.getItem("disruptiqToken");

    if (
        typeof url === "string" &&
        url.startsWith(API) &&
        !url.includes("/auth/login") &&
        token
    ) {
        const headers = new Headers(options.headers || {});
        headers.set("Authorization", `Bearer ${token}`);

        options = {
            ...options,
            headers
        };
    }

    return originalFetch(url, options);
};

// Switch between pages
function showPage(pageId, link) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.add("hidden");
    });

    const selectedPage = document.getElementById(pageId);
    if (selectedPage) {
        selectedPage.classList.remove("hidden");
    }

    // Refresh dropdown data whenever the related page is opened.
    // This ensures the API request runs after login and the token is available.
    if (pageId === "materials") {
        loadSupplierOptions();
        loadMaterials();
    }

    if (pageId === "inventory") {
        loadMaterialOptions();
        loadInventory();
    }

    if (pageId === "disruptions") {
        loadDisruptionInventory();
        loadDisruptions();
    }

    // Load department accounts when Admin opens User Management.
    if (pageId === "users") {
        loadDepartmentUsers();
    }

    document.querySelectorAll("nav a").forEach(item => {
        item.classList.remove("active");
    });

    if (link) {
        link.classList.add("active");
    }

    const pageTitle = document.getElementById("pageTitle");
    if (pageTitle) {
        pageTitle.textContent =
            pageId.charAt(0).toUpperCase() + pageId.slice(1);
    }
}

// Add supplier through backend API
document.getElementById("supplierForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const supplierData = {
        supplierName: document.getElementById("supplierName").value,
        contactPerson: document.getElementById("contactPerson").value,
        email: document.getElementById("supplierEmail").value,
        phone: document.getElementById("supplierPhone").value,
        address: document.getElementById("supplierAddress").value
    };

    try {
        const response = await fetch(`${API}/suppliers`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(supplierData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to add supplier");
        }

        alert("Supplier added successfully!");
        this.reset();
        loadSuppliers();
        loadSupplierOptions();
        loadDashboard();
        loadDisruptionInventory();

    } catch (error) {
        alert("Error: " + error.message);
    }
});

// Display suppliers
async function loadSuppliers() {
    try {
        const response = await fetch(`${API}/suppliers`);

        if (!response.ok) {
            throw new Error("Unable to load suppliers");
        }

        const suppliers = await response.json();

        let html = "";

        if (suppliers.length === 0) {
            html = "<p>No suppliers added yet.</p>";
        } else {
            html = `
                <table>
                    <tr>
                        <th>Name</th>
                        <th>Contact Person</th>
                        <th>Email</th>
                        <th>Phone</th>
                    </tr>
                    ${suppliers.map(supplier => `
                        <tr>
                            <td>${supplier.supplierName}</td>
                            <td>${supplier.contactPerson}</td>
                            <td>${supplier.email}</td>
                            <td>${supplier.phone}</td>
                        </tr>
                    `).join("")}
                </table>
            `;
        }

        document.getElementById("supplierList").innerHTML = html;

    } catch (error) {
        document.getElementById("supplierList").textContent = error.message;
    }
}

// Update dashboard counts

async function loadDashboard() {
    try {
        const endpoints = ["suppliers", "materials", "inventory", "disruptions"];

        const results = await Promise.all(
            endpoints.map(async endpoint => {
                const response = await fetch(`${API}/${endpoint}`);
                if (!response.ok) {
                    throw new Error(`Failed to load ${endpoint}`);
                }
                return response.json();
            })
        );

        const suppliers = results[0];
        const materials = results[1];
        const inventory = results[2];
        const disruptions = results[3];

        // Summary Cards
        document.getElementById("supplierCount").textContent = suppliers.length;
        document.getElementById("materialCount").textContent = materials.length;
        document.getElementById("inventoryCount").textContent = inventory.length;
        document.getElementById("disruptionCount").textContent = disruptions.length;

        // Disruption Priority Overview
        const priorities = ["Critical", "High", "Medium", "Low"];

        const priorityCounts = {};
        priorities.forEach(priority => {
            priorityCounts[priority] = disruptions.filter(item => {
                const level = item.analysis?.priority || item.priority;
                return level?.toLowerCase() === priority.toLowerCase();
            }).length;
        });

        document.getElementById("dashboardPriority").innerHTML =
            priorities.map(priority =>
                `<p><strong>${priority}:</strong> ${priorityCounts[priority]}</p>`
            ).join("");

        // Recent Disruptions
        const recent = [...disruptions]
            .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
            .slice(0, 5);

        document.getElementById("recentDisruptions").innerHTML =
            recent.length
                ? recent.map(item => `
                    <p>
                        <strong>${escapeHTML(item.disruptionType || "Disruption")}</strong><br>
                        ${escapeHTML(item.description || "No description")}<br>
                        Priority: ${escapeHTML(item.analysis?.priority || item.priority || "Not available")}
                    </p>
                `).join("")
                : "<p>No disruptions reported yet.</p>";

        // Low Stock Alerts
        const lowStockItems = inventory.filter(item =>
            Number(item.availableStock) <= Number(item.minimumStockLevel)
        );

        document.getElementById("inventoryAlerts").innerHTML =
            lowStockItems.length
                ? lowStockItems.map(item => {
                    const materialName =
                        item.material?.materialName ||
                        item.materialName ||
                        "Unknown Material";

                    return `
                        <p>
                            <strong>${escapeHTML(materialName)}</strong><br>
                            Available Stock: ${item.availableStock}<br>
                            Minimum Stock Level: ${item.minimumStockLevel}
                        </p>
                    `;
                }).join("")
                : "<p>No low-stock alerts.</p>";

    } catch (error) {
        console.error("Dashboard loading error:", error);
    }
}

// Load Suppliers into Material Dropdown
async function loadSupplierOptions() {
    const dropdown = document.getElementById("materialSupplier");

    // Stop safely if this page does not contain the supplier dropdown.
    if (!dropdown) return;

    dropdown.innerHTML = '<option value="">Loading suppliers...</option>';

    try {
        const response = await fetch(`${API}/suppliers`);

        if (!response.ok) {
            throw new Error("Unable to load suppliers. Please log in again or check your access.");
        }

        const suppliers = await response.json();

        dropdown.innerHTML = '<option value="">Select Supplier</option>';

        if (!Array.isArray(suppliers) || suppliers.length === 0) {
            dropdown.innerHTML = '<option value="">No suppliers available</option>';
            return;
        }

        suppliers.forEach(supplier => {
            if (!supplier._id || !supplier.supplierName) return;

            const option = document.createElement("option");
            option.value = supplier._id;
            option.textContent = supplier.supplierName;
            dropdown.appendChild(option);
        });

        if (dropdown.options.length === 1) {
            dropdown.innerHTML = '<option value="">No valid suppliers available</option>';
        }

    } catch (error) {
        console.error("Supplier dropdown error:", error);
        dropdown.innerHTML = '<option value="">Unable to load suppliers</option>';
    }
}

// Display Materials
async function loadMaterials() {
    try {
        const response = await fetch(`${API}/materials`);

        if (!response.ok) {
            throw new Error("Unable to load materials");
        }

        const materials = await response.json();

        let html = "";

        if (materials.length === 0) {
            html = "<p>No materials added yet.</p>";
        } else {
            html = `
                <table>
                    <tr>
                        <th>Material Name</th>
                        <th>Material Code</th>
                        <th>Category</th>
                        <th>Criticality</th>
                        <th>Supplier</th>
                    </tr>
                    ${materials.map(material => `
                        <tr>
                            <td>${material.materialName}</td>
                            <td>${material.materialCode}</td>
                            <td>${material.category}</td>
                            <td>${material.criticality}</td>
                            <td>${material.supplier?.supplierName || "N/A"}</td>
                        </tr>
                    `).join("")}
                </table>
            `;
        }

        document.getElementById("materialList").innerHTML = html;

    } catch (error) {
        document.getElementById("materialList").textContent = error.message;
    }
}

// Load Material Data
loadSupplierOptions();
loadMaterials();
// Load Materials into Inventory Dropdown
async function loadMaterialOptions() {
    try {
        const response = await fetch(`${API}/materials`);

        if (!response.ok) {
            throw new Error("Unable to load materials");
        }

        const materials = await response.json();

        const dropdown = document.getElementById("inventoryMaterial");

        dropdown.innerHTML = '<option value="">Select Material</option>';

        materials.forEach(material => {
            const option = document.createElement("option");
            option.value = material._id;
            option.textContent = material.materialName;
            dropdown.appendChild(option);
        });

    } catch (error) {
        console.error("Material dropdown error:", error);
    }
}


// Add Inventory
document.getElementById("inventoryForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const inventoryData = {
        material: document.getElementById("inventoryMaterial").value,
        warehouse: document.getElementById("warehouse").value,
        availableStock: Number(document.getElementById("availableStock").value),
        averageDailyUsage: Number(document.getElementById("dailyUsage").value),
        minimumStockLevel: Number(document.getElementById("minimumStock").value)
    };

    try {
        const response = await fetch(`${API}/inventory`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(inventoryData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to add inventory");
        }

        alert("Inventory added successfully!");

        this.reset();

        loadInventory();
        loadDashboard();
        loadDisruptionInventory();

    } catch (error) {
        alert("Error: " + error.message);
    }
});


// Display Inventory
async function loadInventory() {
    try {
        const response = await fetch(`${API}/inventory`);

        if (!response.ok) {
            throw new Error("Unable to load inventory");
        }

        const inventory = await response.json();

        let html = "";

        if (inventory.length === 0) {
            html = "<p>No inventory added yet.</p>";
        } else {
            html = `
                <table>
                    <tr>
                        <th>Material</th>
                        <th>Warehouse</th>
                        <th>Available Stock</th>
                        <th>Daily Usage</th>
                        <th>Minimum Stock</th>
                    </tr>
                    ${inventory.map(item => `
                        <tr>
                            <td>${item.material?.materialName || "N/A"}</td>
                            <td>${item.warehouse}</td>
                            <td>${item.availableStock}</td>
                            <td>${item.averageDailyUsage}</td>
                            <td>${item.minimumStockLevel}</td>
                        </tr>
                    `).join("")}
                </table>
            `;
        }

        document.getElementById("inventoryList").innerHTML = html;

    } catch (error) {
        document.getElementById("inventoryList").textContent = error.message;
    }
}


// Load Inventory into Disruption Dropdown
async function loadDisruptionInventory() {
    try {
        const response = await fetch(`${API}/inventory`);

        if (!response.ok) {
            throw new Error("Unable to load inventory items");
        }

        const inventory = await response.json();

        const dropdown = document.getElementById("inventoryItem");

        if (!dropdown) return;

        dropdown.innerHTML =
            '<option value="">Select Inventory Item</option>';

        inventory.forEach(item => {
            const option = document.createElement("option");

            option.value = item._id;

            option.textContent =
                `${item.material?.materialName || "Unknown Material"} - ${item.warehouse}`;

            dropdown.appendChild(option);
        });

    } catch (error) {
        console.error("Disruption inventory loading error:", error);
    }
}

// Load Inventory Data
loadMaterialOptions();
loadInventory();
loadDisruptionInventory();

// ================= DISRUPTION MANAGEMENT =================

// Report a new disruption
const disruptionForm = document.getElementById("disruptionForm");

if (disruptionForm) {
    disruptionForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const disruptionData = {
            disruptionType: document.getElementById("disruptionType").value,
            description: document.getElementById("disruptionDescription").value,
            inventoryItem: document.getElementById("inventoryItem").value,
            expectedDelayDays: Number(
                document.getElementById("expectedDelayDays").value
            ),
            reportedBy: document.getElementById("reportedBy").value
        };

        try {
            const response = await fetch(`${API}/disruptions`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(disruptionData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to report disruption");
            }

            alert(
                "Disruption reported successfully!\n" +
                "Priority: " + result.analysis.priority
            );

            disruptionForm.reset();

            loadDisruptions();
            loadDashboard();

        } catch (error) {
            alert("Error: " + error.message);
            console.error("Disruption error:", error);
        }
    });
}

// Display reported disruptions
async function loadDisruptions() {
    const disruptionList = document.getElementById("disruptionList");

    if (!disruptionList) return;

    try {
        const response = await fetch(`${API}/disruptions`);

        if (!response.ok) {
            throw new Error("Unable to load disruptions");
        }

        const disruptions = await response.json();

        if (disruptions.length === 0) {
            disruptionList.innerHTML = "<p>No disruptions reported yet.</p>";
            return;
        }

        disruptionList.innerHTML = `
            <table>
                <tr>
                    <th>Type</th>
                    <th>Description</th>
                    <th>Material</th>
                    <th>Delay</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Explanation</th>
                </tr>

                ${disruptions.map(item => `
                    <tr>
                        <td>${item.disruptionType}</td>
                        <td>${item.description}</td>
                        <td>${item.inventoryItem?.material?.materialName || "N/A"}</td>
                        <td>${item.expectedDelayDays} days</td>
                        <td>${item.priority}</td>
                        <td>${item.status}</td>
                        <td>${item.explanation || "N/A"}</td>
                    </tr>
                `).join("")}
            </table>
        `;

    } catch (error) {
        disruptionList.textContent = error.message;
        console.error("Disruption loading error:", error);
    }
}

// Load disruptions when website opens
loadDisruptions();


// ================= TEAM MANAGEMENT =================

const TEAM_API = `${API}/teams`;

// Load all teams
async function loadTeams() {
    const teamList = document.getElementById("teamList");

    if (!teamList) return;

    try {
        const response = await fetch(TEAM_API);

        if (!response.ok) {
            throw new Error("Unable to fetch teams");
        }

        const teams = await response.json();

        if (teams.length === 0) {
            teamList.innerHTML = "<p>No teams added yet.</p>";
            return;
        }

        teamList.innerHTML = `
            <table>
                <tr>
                    <th>Team Name</th>
                    <th>Team Leader</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Availability</th>
                    <th>Actions</th>
                </tr>

                ${teams.map(team => `
                    <tr>
                        <td>${team.teamName}</td>
                        <td>${team.teamLeader || "N/A"}</td>
                        <td>${team.email || "N/A"}</td>
                        <td>${team.department}</td>
                        <td>${team.availability || "Available"}</td>
                        <td>
                            <button onclick="editTeam('${team._id}')">
                                Edit
                            </button>
                            <button onclick="deleteTeam('${team._id}')">
                                Delete
                            </button>
                        </td>
                    </tr>
                `).join("")}
            </table>
        `;

    } catch (error) {
        console.error("Team loading error:", error);
        teamList.innerHTML = "<p>Unable to load teams.</p>";
    }
}

// Add a new team
const teamForm = document.getElementById("teamForm");

if (teamForm) {
    teamForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const teamData = {
            teamName: document.getElementById("teamName").value.trim(),
            teamLeader: document.getElementById("teamLeader").value.trim(),
            email: document.getElementById("teamEmail").value.trim(),
            department: document.getElementById("teamDepartment").value.trim(),
            availability: document.getElementById("teamAvailability").value
        };

        try {
            const response = await fetch(TEAM_API, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(teamData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to add team");
            }

            alert("Team added successfully!");

            teamForm.reset();
            loadTeams();

        } catch (error) {
            alert("Error: " + error.message);
            console.error("Team error:", error);
        }
    });
}
// Edit team
async function editTeam(id) {
    const newName = prompt("Enter new team name:");

    if (!newName || !newName.trim()) return;

    try {
        const response = await fetch(`${TEAM_API}/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                teamName: newName.trim()
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to update team");
        }

        alert("Team updated successfully!");
        loadTeams();

    } catch (error) {
        alert("Error: " + error.message);
    }
}

// Delete team
async function deleteTeam(id) {
    if (!confirm("Are you sure you want to delete this team?")) {
        return;
    }

    try {
        const response = await fetch(`${TEAM_API}/${id}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to delete team");
        }

        alert("Team deleted successfully!");
        loadTeams();

    } catch (error) {
        alert("Error: " + error.message);
    }
}

// Load teams when website opens
loadTeams();

// ================= LOGIN FUNCTIONALITY =================

// Show only the modules allowed for the logged-in user
function updateSidebarAccess(user) {
    const departmentPages = {
        Supplier: "suppliers",
        Material: "materials",
        Inventory: "inventory",
        Disruption: "disruptions",
        Team: "teams"
    };

    const allowedPage = departmentPages[user.department];

    document.querySelectorAll("nav a").forEach(link => {
        const onclickCode = link.getAttribute("onclick") || "";
        const match = onclickCode.match(/showPage\(['"]([^'"]+)['"]/);

        // Keep Logout visible for everyone
        if (!match) {
            link.style.display = "";
            return;
        }

        const pageId = match[1];

        if (user.role === "Admin") {
            link.style.display = "";
        } else {
            link.style.display = pageId === allowedPage ? "" : "none";
        }
    });
}

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const department = document.getElementById("loginRole").value;
        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;
        const message = document.getElementById("loginMessage");

        message.textContent = "Checking login details...";
        message.style.color = "blue";

        try {
            const response = await fetch(`${API}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    department,
                    email,
                    password
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Login failed");
            }

            // Save login details
            localStorage.setItem("disruptiqToken", result.token);
            localStorage.setItem("disruptiqUser", JSON.stringify(result.user));
            updateSidebarAccess(result.user);

            message.textContent = "Login successful!";
            message.style.color = "green";

            // Hide login page
            document.getElementById("loginPage").style.display = "none";

            // Show website
            const mainContent = document.querySelector(".sidebar");

            if (mainContent) {
                mainContent.style.display = "block";
            }

            document.querySelectorAll(".page").forEach(page => {
                page.classList.add("hidden");
            });

            if (result.user.role === "Admin") {
                showPage("dashboard");

                loadSuppliers();
                loadDashboard();
                loadMaterials();
                loadInventory();
                loadDisruptions();
                loadTeams();

            } else {
                const departmentPages = {
                    Supplier: "suppliers",
                    Material: "materials",
                    Inventory: "inventory",
                    Disruption: "disruptions",
                    Team: "teams"
                };

                showPage(departmentPages[result.user.department]);

                if (result.user.department === "Supplier") {
                    loadSuppliers();
                }
            }

        } catch (error) {
            message.textContent = error.message;
            message.style.color = "red";
        }
    });
}

// ================= ADMIN REGISTRATION =================

// Show Admin registration page
function showAdminRegistration() {
    document.getElementById("loginPage").style.display = "none";
    document.getElementById("adminRegisterPage").style.display = "flex";
}

// Handle Admin registration
const adminRegisterForm = document.getElementById("adminRegisterForm");

if (adminRegisterForm) {

    adminRegisterForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const name = document.getElementById("adminName").value.trim();
        const email = document.getElementById("adminEmail").value.trim();
        const password = document.getElementById("adminPassword").value;
        const confirmPassword = document.getElementById("adminConfirmPassword").value;
        const message = document.getElementById("adminRegisterMessage");

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match!";
            message.style.color = "red";
            return;
        }

        message.textContent = "Creating Admin account...";
        message.style.color = "blue";

        try {

            const response = await fetch(`${API}/auth/register-admin`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    email,
                    password
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Registration failed");
            }

            alert("Admin account created successfully!");

            adminRegisterForm.reset();

            // Return to login page
            document.getElementById("adminRegisterPage").style.display = "none";
            document.getElementById("loginPage").style.display = "flex";

            document.getElementById("loginRole").value = "Admin";
            document.getElementById("loginEmail").value = email;

        } catch (error) {

            message.textContent = error.message;
            message.style.color = "red";

        }

    });

}

// ================= USER MANAGEMENT =================

// Create Department Account
const userForm = document.getElementById("userForm");

if (userForm) {
    userForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const name = document.getElementById("userName").value.trim();
        const email = document.getElementById("userEmail").value.trim();
        const password = document.getElementById("userPassword").value;
        const department = document.getElementById("userDepartment").value;
        const message = document.getElementById("userMessage");

        const token = localStorage.getItem("disruptiqToken");

        message.textContent = "Creating account...";
        message.style.color = "blue";

        try {
            const response = await fetch(`${API}/users`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    name,
                    email,
                    password,
                    department
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Account creation failed");
            }

            message.textContent = result.message;
            message.style.color = "green";

            userForm.reset();

            loadDepartmentUsers();

        } catch (error) {
            message.textContent = error.message;
            message.style.color = "red";
        }
    });
}


// Load Department Users
async function loadDepartmentUsers() {

    const userList = document.getElementById("userList");

    if (!userList) return;

    const token = localStorage.getItem("disruptiqToken");

    try {
        const response = await fetch(`${API}/users`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const users = await response.json();

        if (!response.ok) {
            throw new Error(users.message || "Unable to load users");
        }

        if (users.length === 0) {
            userList.textContent = "No department accounts created yet.";
            return;
        }

        userList.innerHTML = users.map(user => `
            <div class="panel">
                <h4>${escapeHTML(user.name)}</h4>
                <p>Email: ${escapeHTML(user.email)}</p>
                <p>Department: ${escapeHTML(user.department)}</p>
                <p>Role: ${escapeHTML(user.role)}</p>
            </div>
        `).join("");

    } catch (error) {
        userList.textContent = error.message;
    }
}


// Escape text before displaying user information
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function(char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char];
    });
}

// Logout User
function logoutUser() {
    localStorage.removeItem("disruptiqToken");
    localStorage.removeItem("disruptiqUser");
    window.location.reload();
}