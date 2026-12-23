import { db } from "./firebase.js";

import {
    collection,
    doc,
    addDoc,
    onSnapshot,
    runTransaction,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import {
    getAuth,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const auth = getAuth(db.app);

let cart = [];
let menuData = new Map();
let orderList = [];
let stockList = [];
let signedIn = false;
let placingOrder = false;

const get = id => document.getElementById(id);

function create(parent, tag, text, className = "") {
    const element = document.createElement(tag);
    element.textContent = text;
    element.className = className;
    parent.appendChild(element);
    return element;
}

function button(parent, text, action) {
    const btn = create(parent, "button", text);
    btn.type = "button";
    btn.onclick = action;
    btn.style.margin = "5px";
    return btn;
}

// MENU AND CART

onSnapshot(collection(db, "menuItems"), snapshot => {
    menuData.clear();

    snapshot.docs.forEach(item => {
        menuData.set(item.id, item.data());
    });

    addOrderButtons();
});

function addOrderButtons() {
    document.querySelectorAll(".menu-card").forEach(card => {

        const id = card.dataset.id;
        const existing = card.querySelector(".add-order-btn");

        if (!signedIn) {
            if (existing) existing.remove();
            return;
        }

        if (existing || !menuData.has(id)) return;

        const target = card.querySelector(".menu-content") || card;

        const btn = button(target, "Add to Order", () => {
            addToCart(id);
        });

        btn.className = "add-order-btn";
    });
}

const observer = new MutationObserver(addOrderButtons);

observer.observe(get("menuItems"), {
    childList: true,
    subtree: true
});

function addToCart(id) {

    if (!signedIn || placingOrder) return;

    const dish = menuData.get(id);

    if (!dish) return;

    const existing = cart.find(item => item.id === id);

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({
            id,
            name: dish.name,
            price: Number(dish.price),
            quantity: 1
        });
    }

    renderCart();
}

function changeQuantity(id, amount) {

    if (placingOrder) return;

    const item = cart.find(item => item.id === id);

    if (!item) return;

    item.quantity += amount;

    cart = cart.filter(item => item.quantity > 0);

    renderCart();
}

function renderCart() {

    const container = get("cart");

    container.replaceChildren();

    let total = 0;

    if (cart.length === 0) {
        create(container, "p", "Your order is empty.");
    }

    cart.forEach(item => {

        const row = create(container, "div", "", "cart-item");

        const subtotal = item.price * item.quantity;

        total += subtotal;

        create(
            row,
            "span",
            `${item.name} × ${item.quantity} — $${subtotal.toFixed(2)}`
        );

        button(row, "−", () => changeQuantity(item.id, -1));

        button(row, "+", () => changeQuantity(item.id, 1));

        button(row, "Remove", () => {
            if (placingOrder) return;
            cart = cart.filter(dish => dish.id !== item.id);
            renderCart();
        });
    });

    get("total").textContent = total.toFixed(2);

    get("placeOrder").disabled =
        !signedIn || placingOrder || cart.length === 0;
}

// CREATE ORDER

get("placeOrder").onclick = async event => {

    event.preventDefault();

    if (!signedIn || placingOrder) return;

    if (cart.length === 0) {
        alert("Please select a dish.");
        return;
    }

    placingOrder = true;
    renderCart();

    try {

        const items = cart.map(item => {

            const dish = menuData.get(item.id);

            if (!dish || !Array.isArray(dish.recipe) ||
                dish.recipe.length === 0) {
                throw new Error("Missing recipe: " + item.name);
            }

            return {
                ...item,
                recipe: dish.recipe
            };
        });

        await addDoc(collection(db, "orders"), {

            items,

            total: items.reduce(
                (sum, item) => sum + item.price * item.quantity,
                0
            ),

            status: "New",

            createdAt: serverTimestamp(),

            completedAt: null
        });

        cart = [];

        alert("Order successfully sent to the kitchen!");

        location.hash = "kitchen";

    } catch (error) {

        alert("Order error: " + error.message);

    } finally {

        placingOrder = false;
        renderCart();
    }
};

// KITCHEN ORDER MANAGEMENT

function formatTime(timestamp) {

    if (!timestamp) return "Saving...";

    return timestamp.toDate().toLocaleString("en-GB");
}

function renderOrders() {

    const columns = {
        New: get("newOrders"),
        Preparing: get("preparingOrders"),
        Ready: get("readyOrders")
    };

    Object.values(columns).forEach(column => {
        column.replaceChildren();
    });

    orderList.forEach(order => {

        const column = columns[order.status];

        if (!column) return;

        const card = create(column, "div", "", "order-card");

        create(
            card,
            "h4",
            "Order #" + order.id.slice(0, 6).toUpperCase()
        );

        create(
            card,
            "p",
            "Received: " + formatTime(order.createdAt)
        );

        order.items.forEach(item => {
            create(card, "p", `${item.name} × ${item.quantity}`);
        });

        create(
            card,
            "strong",
            "$" + Number(order.total).toFixed(2)
        );

        if (order.status === "New") {

            button(card, "Start Preparing", async event => {

                const btn = event.currentTarget;

                btn.disabled = true;

                try {
                    await startPreparing(order.id);
                } finally {
                    btn.disabled = false;
                }
            });
        }

        if (order.status === "Preparing") {

            button(card, "Mark as Ready", async event => {

                const btn = event.currentTarget;

                btn.disabled = true;

                try {
                    await markReady(order.id);
                } finally {
                    btn.disabled = false;
                }
            });
        }

        if (order.status === "Ready") {

            create(
                card,
                "p",
                "Completed: " + formatTime(order.completedAt)
            );
        }
    });
}

// AUTOMATIC STOCK DEDUCTION

async function startPreparing(orderId) {

    try {

        await runTransaction(db, async transaction => {

            const orderRef = doc(db, "orders", orderId);

            const orderSnapshot = await transaction.get(orderRef);

            if (!orderSnapshot.exists()) {
                throw new Error("Order not found.");
            }

            const order = orderSnapshot.data();

            if (order.status !== "New") {
                throw new Error("This order has already been processed.");
            }

            const required = new Map();

            for (const item of order.items) {

                if (!Number.isInteger(item.quantity) ||
                    item.quantity <= 0 ||
                    !Array.isArray(item.recipe) ||
                    !item.recipe.length) {
                    throw new Error("Invalid order or recipe.");
                }

                for (const ingredient of item.recipe) {

                    const id = ingredient.ingredient;

                    const amount =
                        Number(ingredient.quantity) * item.quantity;

                    if (!id || !Number.isFinite(amount) || amount <= 0) {
                        throw new Error("Invalid ingredient quantity.");
                    }

                    const previous = required.get(id);

                    if (previous && previous.unit !== ingredient.unit) {
                        throw new Error("Ingredient unit mismatch.");
                    }

                    required.set(id, {
                        amount: (previous?.amount || 0) + amount,
                        unit: ingredient.unit
                    });
                }
            }

            const updates = [];

            for (const [id, requirement] of required) {

                const stockRef = doc(db, "stock", id);

                const stockSnapshot =
                    await transaction.get(stockRef);

                if (!stockSnapshot.exists()) {
                    throw new Error("Missing ingredient: " + id);
                }

                const stock = stockSnapshot.data();

                if (stock.unit !== requirement.unit ||
                    !Number.isFinite(stock.quantity)) {
                    throw new Error("Invalid stock data: " + stock.name);
                }

                if (stock.quantity < requirement.amount) {

                    throw new Error(
                        "Insufficient stock: " + stock.name +
                        ". Required: " + requirement.amount +
                        " " + stock.unit +
                        ". Available: " + stock.quantity +
                        " " + stock.unit
                    );
                }

                updates.push({
                    ref: stockRef,
                    id,
                    amount: requirement.amount,
                    remaining: stock.quantity - requirement.amount
                });
            }

            for (const update of updates) {

                transaction.update(update.ref, {
                    quantity: update.remaining
                });

                const movementRef =
                    doc(collection(db, "stockMovements"));

                transaction.set(movementRef, {

                    ingredient: update.id,

                    change: -update.amount,

                    reason: "Order preparation",

                    orderId,

                    createdAt: serverTimestamp()
                });
            }

            transaction.update(orderRef, {

                status: "Preparing",

                preparingAt: serverTimestamp()
            });
        });

        alert("Preparation started. Stock updated.");

    } catch (error) {

        alert(error.message);
    }
}

// COMPLETE ORDER

async function markReady(orderId) {

    try {

        await runTransaction(db, async transaction => {

            const ref = doc(db, "orders", orderId);

            const snapshot = await transaction.get(ref);

            if (!snapshot.exists() ||
                snapshot.data().status !== "Preparing") {

                throw new Error("Order must be preparing.");
            }

            transaction.update(ref, {

                status: "Ready",

                completedAt: serverTimestamp()
            });
        });

    } catch (error) {

        alert(error.message);
    }
}

// DELIVERY MANAGEMENT

get("deliveryForm").addEventListener("submit", async event => {

    event.preventDefault();

    if (!signedIn) return;

    const id = get("ingredient").value;

    const quantity = Number(get("deliveryQuantity").value);

    if (!id || !Number.isFinite(quantity) || quantity <= 0) {

        alert("Please enter a valid quantity.");
        return;
    }

    const submit = event.currentTarget.querySelector("button");

    if (submit.disabled) return;

    submit.disabled = true;

    try {

        await runTransaction(db, async transaction => {

            const ref = doc(db, "stock", id);

            const snapshot = await transaction.get(ref);

            if (!snapshot.exists()) {
                throw new Error("Ingredient not found.");
            }

            const stock = snapshot.data();

            if (stock.unit === "pcs" && !Number.isInteger(quantity)) {
                throw new Error("Enter a whole number of pieces.");
            }

            if (!Number.isFinite(stock.quantity)) {
                throw new Error("Invalid stock quantity.");
            }

            transaction.update(ref, {

                quantity: stock.quantity + quantity
            });

            const movementRef =
                doc(collection(db, "stockMovements"));

            transaction.set(movementRef, {

                ingredient: id,

                change: quantity,

                reason: "New delivery",

                createdAt: serverTimestamp()
            });
        });

        get("deliveryQuantity").value = "";

        alert("Delivery added to stock successfully!");

    } catch (error) {

        alert("Delivery error: " + error.message);

    } finally {

        submit.disabled = false;
    }
});

// RESTAURANT REPORTS

function renderReports() {

    const completed = orderList.filter(
        order => order.status === "Ready"
    );

    get("completedOrders").textContent =
        "Total Completed Orders: " + completed.length;

    const popularity = new Map();

    completed.forEach(order => {

        order.items.forEach(item => {

            popularity.set(
                item.name,
                (popularity.get(item.name) || 0) + item.quantity
            );
        });
    });

    const popularContainer = get("popularDishes");

    popularContainer.replaceChildren();

    const sorted = [...popularity.entries()].sort(
        (a, b) => b[1] - a[1]
    );

    if (!sorted.length) {
        create(popularContainer, "p", "No completed orders yet.");
    }

    sorted.forEach(([name, quantity], index) => {

        create(
            popularContainer,
            "p",
            `${index + 1}. ${name} — ${quantity} portions`
        );
    });

    const lowContainer = get("lowStock");

    lowContainer.replaceChildren();

    const lowItems = stockList.filter(
        item => item.quantity < item.minLevel
    );

    if (!lowItems.length) {

        create(
            lowContainer,
            "p",
            "All ingredients are sufficiently stocked."
        );
    }

    lowItems.forEach(item => {

        create(
            lowContainer,
            "p",
            `${item.name}: ${item.quantity} ${item.unit} remaining`,
            "alert"
        );
    });
}

// REAL-TIME DATABASE CONNECTION

let stopOrders = null;
let stopStock = null;

onAuthStateChanged(auth, user => {

    if (stopOrders) stopOrders();
    if (stopStock) stopStock();

    signedIn = Boolean(user);

    cart = [];
    orderList = [];
    stockList = [];

    renderCart();
    renderOrders();
    renderReports();
    addOrderButtons();

    if (!user) return;

    stopOrders = onSnapshot(

        collection(db, "orders"),

        snapshot => {

            orderList = snapshot.docs.map(item => ({
                ...item.data(),
                id: item.id
            }));

            orderList.sort((a, b) =>
                (b.createdAt?.toMillis() || 0) -
                (a.createdAt?.toMillis() || 0)
            );

            renderOrders();
            renderReports();
        },

        error => alert("Orders error: " + error.code)
    );

    stopStock = onSnapshot(

        collection(db, "stock"),

        snapshot => {

            stockList = snapshot.docs.map(item => ({
                ...item.data(),
                id: item.id
            }));

            renderReports();
        },

        error => alert("Stock error: " + error.code)
    );
});
