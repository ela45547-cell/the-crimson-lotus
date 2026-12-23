import { db } from "./firebase.js";

import {
    doc,
    collection,
    runTransaction,
    serverTimestamp,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// STOCK DATA

const stock = {};

function group(area, unit, quantity, minLevel, items) {

    for (const [id, name] of Object.entries(items)) {

        stock[id] = {
            name,
            quantity,
            unit,
            minLevel,
            storageArea: area
        };

    }

}

const dry = "Dry Storage";
const cold = "Refrigerator";
const frozen = "Freezer";

group(dry, "g", 5000, 1000, {
    rice: "Rice"
});

group(dry, "g", 1500, 250, {
    noodles: "Wheat Noodles",
    flour: "Glutinous Rice Flour",
    sugar: "Sugar",
    starch: "Cornstarch"
});

group(dry, "g", 300, 50, {
    salt: "Salt",
    chili: "Dried Chilli",
    pepper: "White Pepper",
    sichuan: "Sichuan Pepper",
    peanuts: "Roasted Peanuts",
    sesame: "White Sesame",
    black: "Black Sesame",
    gelatin: "Gelatin"
});

group(dry, "ml", 3000, 500, {
    oil: "Vegetable Oil",
    water: "Water"
});

group(dry, "ml", 600, 100, {
    vinegar: "Black Vinegar",
    sesameOil: "Sesame Oil",
    chiliOil: "Chilli Oil"
});

group(cold, "ml", 1000, 150, {
    soy: "Soy Sauce",
    milk: "Milk",
    cream: "Cream",
    ketchup: "Ketchup"
});

group(cold, "ml", 4000, 800, {
    broth: "Chicken Broth"
});

group(cold, "g", 500, 80, {
    garlic: "Garlic",
    ginger: "Ginger",
    scallion: "Scallions",
    butter: "Butter",
    paste: "Chilli Bean Paste",
    bean: "Red Bean Paste",
    tahini: "Chinese Sesame Paste",
    sprouts: "Bean Sprouts"
});

group(cold, "g", 1200, 200, {
    cabbage: "Cabbage",
    carrot: "Carrot",
    mushroom: "Shiitake Mushrooms",
    cucumber: "Cucumber",
    tofu: "Tofu",
    bell: "Bell Pepper",
    pineapple: "Pineapple",
    mango: "Mango Pulp",
    wide: "Fresh Wide Rice Noodles",
    bok: "Bok Choy"
});

group(cold, "pcs", 50, 10, {
    egg: "Eggs",
    wonton: "Wonton Wrappers",
    dumpling: "Dumpling Wrappers",
    roll: "Spring Roll Wrappers"
});

group(frozen, "g", 2000, 400, {
    shrimp: "Peeled Shrimp",
    chicken: "Chicken",
    beef: "Beef",
    fish: "White Fish Fillet",
    peas: "Green Peas"
});

// MENU DATA

const menu = {};

function dish(
    id,
    name,
    category,
    price,
    prepTime,
    description,
    amounts
) {

    const recipe = Object.entries(amounts).map(
        ([ingredient, quantity]) => ({
            ingredient,
            quantity,
            unit: stock[ingredient].unit
        })
    );

    menu[id] = {
        name,
        category,
        description,
        price,
        prepTime,
        photoPath: "images/" + id + ".jpg",
        recipe
    };

}

// STARTERS

dish(
    "spring-rolls",
    "Vegetable Spring Rolls",
    "Starters",
    8,
    15,
    "Golden pastry rolls filled with cabbage, carrots and fragrant shiitake mushrooms.",
    {
        roll: 3,
        cabbage: 60,
        carrot: 30,
        mushroom: 25,
        soy: 6,
        oil: 15
    }
);

dish(
    "chicken-dumplings",
    "Chicken Dumplings",
    "Starters",
    10,
    20,
    "Pan-seared dumplings filled with tender chicken, fresh ginger and scallions.",
    {
        dumpling: 6,
        chicken: 90,
        cabbage: 35,
        ginger: 4,
        scallion: 8,
        soy: 8,
        oil: 7,
        water: 40
    }
);

dish(
    "shrimp-wontons",
    "Crispy Shrimp Wontons",
    "Starters",
    12,
    15,
    "Delicate wonton parcels with a juicy shrimp filling and a subtle sesame aroma.",
    {
        wonton: 6,
        shrimp: 85,
        scallion: 8,
        sesameOil: 3,
        salt: 1,
        oil: 15
    }
);

dish(
    "cucumber",
    "Smashed Cucumber Salad",
    "Starters",
    7,
    10,
    "Crunchy cucumber pieces dressed with garlic, black vinegar and chilli oil.",
    {
        cucumber: 180,
        garlic: 5,
        vinegar: 12,
        chiliOil: 5,
        soy: 6,
        sesame: 3
    }
);

// SOUPS

dish(
    "hot-sour",
    "Hot and Sour Soup",
    "Soups",
    9,
    20,
    "A warming broth with soft tofu, mushrooms, white pepper and black vinegar.",
    {
        broth: 260,
        tofu: 55,
        mushroom: 30,
        pepper: 1,
        vinegar: 12,
        soy: 8,
        starch: 6,
        scallion: 5
    }
);

dish(
    "egg-drop",
    "Egg Drop Soup",
    "Soups",
    7,
    10,
    "Silky egg ribbons floating in a light chicken broth finished with sesame oil.",
    {
        broth: 280,
        egg: 1,
        starch: 4,
        scallion: 6,
        sesameOil: 2
    }
);

dish(
    "wonton-soup",
    "Chicken Wonton Soup",
    "Soups",
    11,
    25,
    "Hand-folded chicken wontons served in clear broth with tender bok choy.",
    {
        wonton: 5,
        chicken: 65,
        ginger: 3,
        soy: 5,
        broth: 260,
        bok: 45,
        scallion: 6
    }
);

// MAIN COURSES

dish(
    "kung-pao",
    "Kung Pao Chicken",
    "Main Courses",
    21,
    25,
    "Wok-seared chicken with roasted peanuts, dried chillies and a tangy glaze.",
    {
        chicken: 160,
        peanuts: 22,
        chili: 4,
        sichuan: 1,
        soy: 14,
        vinegar: 9,
        sugar: 6,
        starch: 5,
        scallion: 16,
        oil: 12
    }
);

dish(
    "sweet-sour",
    "Sweet and Sour Chicken",
    "Main Courses",
    19,
    25,
    "Crispy chicken balanced with juicy pineapple and colourful bell peppers.",
    {
        chicken: 160,
        pineapple: 55,
        bell: 55,
        starch: 25,
        ketchup: 24,
        sugar: 10,
        vinegar: 12,
        oil: 20
    }
);

dish(
    "chilli-beef",
    "Sichuan Chilli Beef",
    "Main Courses",
    24,
    25,
    "Thin beef slices served in a fiery broth with aromatic Sichuan pepper.",
    {
        beef: 160,
        cabbage: 90,
        broth: 140,
        chili: 5,
        sichuan: 2,
        paste: 14,
        garlic: 6,
        starch: 6,
        oil: 14
    }
);

dish(
    "mapo-tofu",
    "Mapo Tofu",
    "Main Courses",
    17,
    20,
    "Soft tofu cubes surrounded by a rich chilli bean sauce and minced beef.",
    {
        tofu: 190,
        beef: 45,
        paste: 18,
        sichuan: 2,
        garlic: 5,
        broth: 80,
        starch: 4,
        scallion: 8,
        oil: 10
    }
);

dish(
    "ginger-fish",
    "Ginger Scallion Fish",
    "Main Courses",
    26,
    25,
    "Gently steamed white fish finished with fresh ginger and scallion oil.",
    {
        fish: 190,
        ginger: 12,
        scallion: 22,
        soy: 16,
        oil: 10
    }
);

dish(
    "garlic-shrimp",
    "Garlic Butter Shrimp",
    "Main Courses",
    23,
    20,
    "Succulent shrimp tossed in garlic butter with scallions and soy sauce.",
    {
        shrimp: 170,
        butter: 18,
        garlic: 10,
        scallion: 12,
        soy: 6
    }
);

// RICE AND NOODLES

dish(
    "yangzhou-rice",
    "Yangzhou Fried Rice",
    "Rice & Noodles",
    16,
    15,
    "Wok-fried rice with shrimp, golden egg, diced carrots and green peas.",
    {
        rice: 90,
        shrimp: 55,
        egg: 1,
        carrot: 25,
        peas: 30,
        scallion: 10,
        oil: 12,
        salt: 2
    }
);

dish(
    "chow-mein",
    "Vegetable Chow Mein",
    "Rice & Noodles",
    15,
    20,
    "Wheat noodles tossed with crisp vegetables and savoury shiitake mushrooms.",
    {
        noodles: 95,
        mushroom: 40,
        carrot: 35,
        sprouts: 50,
        cabbage: 45,
        soy: 15,
        oil: 12,
        sesameOil: 3
    }
);

dish(
    "chow-fun",
    "Beef Chow Fun",
    "Rice & Noodles",
    19,
    20,
    "Wide rice noodles stir-fried with tender beef strips and crunchy bean sprouts.",
    {
        wide: 190,
        beef: 100,
        sprouts: 55,
        scallion: 20,
        soy: 18,
        oil: 14,
        starch: 4
    }
);

dish(
    "dan-dan",
    "Dan Dan Noodles",
    "Rice & Noodles",
    18,
    20,
    "Springy noodles coated in sesame paste, chilli oil and seasoned minced beef.",
    {
        noodles: 95,
        beef: 65,
        peanuts: 12,
        tahini: 16,
        chiliOil: 10,
        soy: 10,
        sichuan: 1,
        scallion: 8,
        broth: 40
    }
);

// DESSERTS

dish(
    "mango-pudding",
    "Mango Pudding",
    "Desserts",
    9,
    10,
    "A chilled mango dessert with a smooth texture and a delicate cream finish.",
    {
        mango: 110,
        milk: 55,
        cream: 20,
        sugar: 12,
        gelatin: 3,
        water: 15
    }
);

dish(
    "sesame-balls",
    "Sesame Balls",
    "Desserts",
    8,
    25,
    "Golden sesame-coated rice pastries with a sweet red bean centre.",
    {
        flour: 65,
        water: 45,
        sugar: 12,
        bean: 36,
        sesame: 15,
        oil: 14
    }
);

dish(
    "tangyuan",
    "Black Sesame Tangyuan",
    "Desserts",
    10,
    20,
    "Warm rice dumplings filled with black sesame and served in ginger syrup.",
    {
        flour: 65,
        black: 25,
        butter: 12,
        sugar: 24,
        water: 225,
        ginger: 6
    }
);

// AUTOMATIC DATABASE SETUP

async function seedMissing() {

    const entries = [];

    for (const [path, records] of [
        ["stock", stock],
        ["menuItems", menu]
    ]) {

        for (const [id, data] of Object.entries(records)) {

            entries.push({
                path,
                id,
                data,
                ref: doc(db, path, id)
            });

        }

    }

    return runTransaction(db, async transaction => {

        const snapshots = await Promise.all(
            entries.map(entry =>
                transaction.get(entry.ref)
            )
        );

        const added = {
            stock: 0,
            menuItems: 0
        };

        entries.forEach((entry, index) => {

            if (snapshots[index].exists()) return;

            transaction.set(entry.ref, entry.data);

            added[entry.path]++;

            if (entry.path === "stock") {

                transaction.set(
                    doc(
                        db,
                        "stockMovements",
                        "opening-" + entry.id
                    ),
                    {
                        ingredient: entry.id,
                        change: entry.data.quantity,
                        reason: "Opening stock",
                        createdAt: serverTimestamp()
                    }
                );

            }

        });

        return added;

    });

}

// LOAD BUTTON

const seedButton = document.createElement("button");

seedButton.type = "button";

seedButton.textContent = "Load Menu & Stock";

document.getElementById("inventory")
    .appendChild(seedButton);

seedButton.onclick = async () => {

    seedButton.disabled = true;

    seedButton.textContent = "Loading...";

    try {

        const added = await seedMissing();

        alert(
            "Added " +
            added.menuItems +
            " dishes and " +
            added.stock +
            " ingredients."
        );

    } catch (error) {

        console.error(error);

        alert(
            "Import failed: " +
            (error.code || error.message)
        );

    } finally {

        seedButton.disabled = false;

        seedButton.textContent = "Load Menu & Stock";

    }

};

// DISPLAY MENU

const menuContainer =
    document.getElementById("menuItems");

const searchInput =
    document.getElementById("searchMenu");

let dishes = [];

function addElement(parent, tag, text, className = "") {

    const element = document.createElement(tag);

    element.className = className;

    element.textContent = text;

    parent.appendChild(element);

    return element;

}

function renderMenu() {

    menuContainer.replaceChildren();

    const query =
        searchInput.value.toLowerCase().trim();

    for (const { id, data } of dishes) {

        const searchable =
            (data.name + " " + data.category)
            .toLowerCase();

        if (!searchable.includes(query)) continue;

        const card = addElement(
            menuContainer,
            "article",
            "",
            "menu-card"
        );

        card.dataset.id = id;

        const image = addElement(card, "img", "");

        image.alt = data.name;

        image.loading = "lazy";

        image.onerror = () => image.remove();

        image.src = data.photoPath;

        const content = addElement(
            card,
            "div",
            "",
            "menu-content"
        );

        addElement(
            content,
            "span",
            data.category,
            "category"
        );

        addElement(content, "h3", data.name);

        addElement(content, "p", data.description);

        addElement(
            content,
            "div",
            "$" + Number(data.price).toFixed(2),
            "price"
        );

        addElement(
            content,
            "span",
            data.prepTime + " min",
            "prep-time"
        );

        const details =
            addElement(content, "details", "");

        addElement(
            details,
            "summary",
            "View Recipe - One Portion"
        );

        const list = addElement(details, "ul", "");

        for (const item of data.recipe) {

            const ingredientName =
                stock[item.ingredient]?.name ||
                item.ingredient;

            addElement(
                list,
                "li",
                ingredientName +
                " - " +
                item.quantity +
                " " +
                item.unit
            );

        }

    }

    if (!menuContainer.children.length) {

        menuContainer.textContent =
            dishes.length
            ? "No matching dishes."
            : "Menu not loaded yet.";

    }

}

searchInput.addEventListener("input", renderMenu);

const menuOrder = Object.keys(menu);

onSnapshot(

    collection(db, "menuItems"),

    snapshot => {

        dishes = snapshot.docs.map(item => ({
            id: item.id,
            data: item.data()
        }));

        dishes.sort(
            (a, b) =>
                menuOrder.indexOf(a.id) -
                menuOrder.indexOf(b.id)
        );

        renderMenu();

    },

    error => {

        menuContainer.textContent =
            "Menu unavailable: " + error.code;

    }

);