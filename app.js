import { db } from "./firebase.js";

import {
    getAuth,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    setPersistence,
    inMemoryPersistence
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
    collection,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const auth = getAuth(db.app);

let stopStockListener = null;

const dashboard = document.getElementById("dashboard");

const loginBox = document.createElement("div");

loginBox.innerHTML = `
    <h3>Restaurant Management Login</h3>

    <form id="loginForm">

        <input
            type="email"
            id="email"
            placeholder="Manager Email"
            required
        >

        <input
            type="password"
            id="password"
            placeholder="Password"
            required
        >

        <button type="submit">
            Sign In
        </button>

    </form>

    <button id="logoutButton" hidden>
        Sign Out
    </button>

    <p id="loginMessage"></p>
`;

dashboard.appendChild(loginBox);

const loginForm =
    document.getElementById("loginForm");

const logoutButton =
    document.getElementById("logoutButton");

const loginMessage =
    document.getElementById("loginMessage");

const stockTable =
    document.getElementById("stockTable");

const alerts =
    document.getElementById("alerts");

const ingredientSelect =
    document.getElementById("ingredient");

const privateSections = [
    "orders",
    "kitchen",
    "inventory",
    "deliveries",
    "reports"
];

function showPrivateSections(visible) {

    privateSections.forEach(id => {

        document.getElementById(id).hidden = !visible;

    });

}

showPrivateSections(false);

// LOGIN SYSTEM

loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email =
        document.getElementById("email").value.trim();

    const password =
        document.getElementById("password").value;

    try {

        loginMessage.textContent = "Signing in...";

        await setPersistence(auth, inMemoryPersistence);

        await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        loginForm.reset();

    } catch (error) {

        loginMessage.textContent =
            "Login failed: " + error.code;

        loginMessage.style.color = "red";

    }

});

// LOGOUT SYSTEM

logoutButton.addEventListener("click", async () => {

    await signOut(auth);

});

// AUTHENTICATION CONTROL

onAuthStateChanged(auth, (user) => {

    if (stopStockListener) {

        stopStockListener();

        stopStockListener = null;

    }

    stockTable.replaceChildren();

    alerts.replaceChildren();

    ingredientSelect.replaceChildren();

    document.getElementById("statistics")
        .replaceChildren();

    showPrivateSections(false);

    if (user) {

        loginForm.hidden = true;

        logoutButton.hidden = false;

        loginMessage.textContent =
            "Checking management access...";

        loginMessage.style.color = "#173b32";

        loadStock();

    } else {

        loginForm.hidden = false;

        logoutButton.hidden = true;

        loginMessage.textContent =
            "Please sign in to manage the kitchen.";

    }

});

// STOCK MANAGEMENT

function loadStock() {

    stopStockListener = onSnapshot(

        collection(db, "stock"),

        (snapshot) => {

            showPrivateSections(true);

            loginMessage.textContent =
                "Welcome, Restaurant Manager!";

            loginMessage.style.color = "green";

            stockTable.replaceChildren();

            alerts.replaceChildren();

            ingredientSelect.replaceChildren();

            let lowStockCount = 0;

            snapshot.forEach((documentSnapshot) => {

                const item = documentSnapshot.data();

                const isLow =
                    item.quantity < item.minLevel;

                const row =
                    document.createElement("tr");

                const values = [
                    item.name,
                    item.quantity,
                    item.unit,
                    item.minLevel,
                    item.storageArea
                ];

                values.forEach(value => {

                    const cell =
                        document.createElement("td");

                    cell.textContent = value;

                    row.appendChild(cell);

                });

                const statusCell =
                    document.createElement("td");

                const badge =
                    document.createElement("span");

                badge.className =
                    isLow ? "low-stock" : "in-stock";

                badge.textContent =
                    isLow ? "Low Stock" : "In Stock";

                statusCell.appendChild(badge);

                row.appendChild(statusCell);

                stockTable.appendChild(row);

                const option =
                    document.createElement("option");

                option.value = documentSnapshot.id;

                option.textContent =
                    `${item.name} (${item.unit})`;

                ingredientSelect.appendChild(option);

                if (isLow) {

                    lowStockCount++;

                    const warning =
                        document.createElement("div");

                    warning.className = "alert";

                    warning.textContent =
                        `Low Stock Warning: ${item.name}
                        - ${item.quantity} ${item.unit} remaining`;

                    alerts.appendChild(warning);

                }

            });

            document.getElementById("statistics").innerHTML = `

                <div class="stat-card">
                    <h3>${snapshot.size}</h3>
                    <p>Total Ingredients</p>
                </div>

                <div class="stat-card">
                    <h3>${lowStockCount}</h3>
                    <p>Low Stock Ingredients</p>
                </div>

            `;

        },

        (error) => {

            showPrivateSections(false);

            loginMessage.textContent =
                "Database connection error: " + error.code;

            loginMessage.style.color = "red";

        }

    );

}
import "./seed.js";
import "./orders.js";