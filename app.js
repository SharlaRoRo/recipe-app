// ---------------------- SAVE & LOAD ----------------------

function saveData() {
  const recipes = [...document.querySelectorAll(".recipe-card")].map(card => ({
    title: card.dataset.title,
    category1: card.dataset.category1,
    category2: card.dataset.category2,
    image: card.dataset.image,
    ingredients: JSON.parse(card.dataset.ingredients || "[]")
  }));

  const planner = {};
  document.querySelectorAll(".day").forEach(day => {
    const slot = day.querySelector(".dropzone");
    const meal = slot.querySelector(".meal-assigned");

    planner[day.dataset.day] = meal
      ? {
          title: meal.dataset.title,
          category1: meal.dataset.category1,
          category2: meal.dataset.category2,
          image: meal.dataset.image,
          ingredients: JSON.parse(meal.dataset.ingredients || "[]")
        }
      : null;
  });

  localStorage.setItem("recipes", JSON.stringify(recipes));
  localStorage.setItem("planner", JSON.stringify(planner));
  localStorage.setItem("shoppingList", document.getElementById("shoppingListPanel").innerHTML);
}

function loadData() {
  const recipes = JSON.parse(localStorage.getItem("recipes") || "[]");
  const planner = JSON.parse(localStorage.getItem("planner") || "{}");
  const shoppingList = localStorage.getItem("shoppingList");

  recipes.forEach(r => rebuildRecipeCard(r));
  Object.keys(planner).forEach(day => {
    if (planner[day]) rebuildPlannerSlot(day, planner[day]);
  });

  if (shoppingList) {
    document.getElementById("shoppingListPanel").innerHTML = shoppingList;
  }

  attachDropListeners();
}

// ---------------------- ADD RECIPE ----------------------

function addRecipe() {
  const title = document.getElementById("recipeTitle").value;
  const category1 = document.getElementById("recipeCategory1").value;
  const category2 = document.getElementById("recipeCategory2").value;
  const ingredients = document.getElementById("recipeIngredients").value
    .split("\n")
    .map(x => x.trim())
    .filter(x => x);
  const imageInput = document.getElementById("recipeImage");

  if (!title.trim()) return;

  const finish = (image) => {
    const recipe = { title, category1, category2, image, ingredients };
    rebuildRecipeCard(recipe);
    saveData();
  };

  if (imageInput.files && imageInput.files[0]) {
    const reader = new FileReader();
    reader.onload = e => finish(e.target.result);
    reader.readAsDataURL(imageInput.files[0]);
  } else {
    finish("");
  }

  document.getElementById("recipeTitle").value = "";
  document.getElementById("recipeCategory1").value = "";
  document.getElementById("recipeCategory2").value = "";
  document.getElementById("recipeImage").value = "";
  document.getElementById("recipeIngredients").value = "";
}

// ---------------------- RECIPE CARD BUILDER ----------------------

function rebuildRecipeCard(data) {
  const list = document.getElementById("recipeList");

  const card = document.createElement("div");
  card.className = "recipe-card";
  card.draggable = true;

  card.dataset.title = data.title;
  card.dataset.category1 = data.category1 || "";
  card.dataset.category2 = data.category2 || "";
  card.dataset.image = data.image || "";
  card.dataset.ingredients = JSON.stringify(data.ingredients || []);

  card.innerHTML = `
    ${data.image ? `<img src="${data.image}" class="recipe-image">` : ""}
    <h3>${data.title}</h3>
    <p><strong>Main Category:</strong> ${data.category1 || "-"}</p>
    <p><strong>Protein:</strong> ${data.category2 || "-"}</p>

    <button class="delete-btn" title="Delete Recipe">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="red">
        <path d="M3 6h18v2H3V6zm2 3h14l-1.5 12.5c-.1.8-.8 1.5-1.6 1.5H8.1c-.8 0-1.5-.7-1.6-1.5L5 9zm5 2v9h2v-9H8zm4 0v9h2v-9h-2zM9 4V2h6v2h5v2H4V4h5z"/>
      </svg>
    </button>
  `;

  card.querySelector(".delete-btn").onclick = () => {
    card.remove();
    removeRecipeFromPlanner(data.title);
    saveData();
  };

  card.addEventListener("dragstart", dragStart);

  list.appendChild(card);

  applyFilters();
}

// ---------------------- DRAG & DROP ----------------------

function dragStart(e) {
  e.dataTransfer.setData("text/plain", JSON.stringify({
    title: e.target.dataset.title,
    category1: e.target.dataset.category1,
    category2: e.target.dataset.category2,
    image: e.target.dataset.image,
    ingredients: JSON.parse(e.target.dataset.ingredients || "[]")
  }));
}

function attachDropListeners() {
  document.querySelectorAll(".dropzone").forEach(zone => {
    zone.addEventListener("dragover", e => e.preventDefault());
    zone.addEventListener("drop", e => {
      e.preventDefault();
      const data = JSON.parse(e.dataTransfer.getData("text/plain"));
      rebuildPlannerSlot(e.target.closest(".day").dataset.day, data);
      saveData();
    });
  });
}

attachDropListeners();

// ---------------------- PLANNER SLOT BUILDER ----------------------

function rebuildPlannerSlot(day, data) {
  const slot = document.querySelector(`.day[data-day="${day}"] .dropzone`);
  slot.innerHTML = "";

  const meal = document.createElement("div");
  meal.className = "meal-assigned";

  meal.dataset.title = data.title;
  meal.dataset.category1 = data.category1 || "";
  meal.dataset.category2 = data.category2 || "";
  meal.dataset.image = data.image || "";
  meal.dataset.ingredients = JSON.stringify(data.ingredients || []);

  meal.innerHTML = `
    ${data.image ? `<img src="${data.image}" class="meal-image">` : ""}
    <strong>${data.title}</strong><br>
    <em>${data.category1 || "-"} • ${data.category2 || "-"}</em>
  `;

  slot.appendChild(meal);
}

// ---------------------- CLEAR DAY ----------------------

document.querySelectorAll(".clear-day").forEach(btn => {
  btn.onclick = e => {
    const slot = e.target.closest(".day").querySelector(".dropzone");
    slot.innerHTML = "";
    saveData();
  };
});

// ---------------------- DELETE RECIPE FROM PLANNER ----------------------

function removeRecipeFromPlanner(title) {
  document.querySelectorAll(".meal-assigned").forEach(meal => {
    if (meal.dataset.title === title) meal.remove();
  });
}

// ---------------------- SEARCH + FILTERS ----------------------

document.getElementById("filterToggle").onclick = () => {
  document.getElementById("filterPanel").classList.toggle("hidden");
};

document.getElementById("searchInput").oninput = applyFilters;
document.getElementById("filterCategory1").onchange = applyFilters;
document.getElementById("filterCategory2").onchange = applyFilters;

function applyFilters() {
  const search = document.getElementById("searchInput").value.toLowerCase();
  const cat1 = document.getElementById("filterCategory1").value;
  const cat2 = document.getElementById("filterCategory2").value;

  document.querySelectorAll(".recipe-card").forEach(card => {
    const matchesSearch = card.dataset.title.toLowerCase().includes(search);
    const matchesCat1 = !cat1 || card.dataset.category1 === cat1;
    const matchesCat2 = !cat2 || card.dataset.category2 === cat2;

    card.style.display = (matchesSearch && matchesCat1 && matchesCat2) ? "block" : "none";
  });
}

// ---------------------- SHOPPING LIST GENERATOR ----------------------

function generateShoppingList() {
  const plannerMeals = [...document.querySelectorAll(".meal-assigned")];

  const allIngredients = plannerMeals.flatMap(meal =>
    JSON.parse(meal.dataset.ingredients || "[]")
  );

  const deduped = [...new Set(allIngredients.map(i => i.toLowerCase()))];

  const categories = {
    "Produce": [],
    "Meat & Fish": [],
    "Dairy & Eggs": [],
    "Bakery": [],
    "Canned & Jarred": [],
    "Dry Goods": [],
    "Frozen": [],
    "Spices & Seasoning": [],
    "Other": []
  };

  deduped.forEach(itemLower => {
    const item = allIngredients.find(i => i.toLowerCase() === itemLower) || itemLower;
    const lower = itemLower;

    if (/(tomato|onion|garlic|lettuce|pepper|carrot|broccoli|apple|banana|spinach)/.test(lower))
      categories["Produce"].push(item);
    else if (/(chicken|beef|pork|lamb|turkey|fish|salmon|tuna|cod|mince)/.test(lower))
      categories["Meat & Fish"].push(item);
    else if (/(milk|cheese|butter|yoghurt|yogurt|cream|egg)/.test(lower))
      categories["Dairy & Eggs"].push(item);
    else if (/(bread|roll|wrap|bun|baguette)/.test(lower))
      categories["Bakery"].push(item);
    else if (/(tin|canned|jar|beans|chickpeas|coconut milk|pesto|tomato sauce)/.test(lower))
      categories["Canned & Jarred"].push(item);
    else if (/(pasta|rice|flour|sugar|oats|noodle|couscous|lentil)/.test(lower))
      categories["Dry Goods"].push(item);
    else if (/(frozen)/.test(lower))
      categories["Frozen"].push(item);
    else if (/(salt|pepper|paprika|cumin|oregano|garlic powder|spice)/.test(lower))
      categories["Spices & Seasoning"].push(item);
    else
      categories["Other"].push(item);
  });

  const panel = document.getElementById("shoppingListPanel");
  panel.innerHTML = "";

  Object.keys(categories).forEach(cat => {
    if (categories[cat].length === 0) return;

    const section = document.createElement("div");
    section.className = "shopping-section";

    section.innerHTML = `<h3>${cat}</h3>`;

    categories[cat].forEach(item => {
      const row = document.createElement("div");
      row.className = "shopping-item";
      row.innerHTML = `
        <input type="checkbox">
        <span>${item}</span>
        <span class="remove-item">❌</span>
      `;
      row.querySelector(".remove-item").onclick = () => {
        row.remove();
        saveData();
      };
      section.appendChild(row);
    });

    panel.appendChild(section);
  });

  saveData();
}

function clearShoppingList() {
  document.getElementById("shoppingListPanel").innerHTML = "";
  saveData();
}

// ---------------------- RANDOM MEAL ----------------------

function randomMeal() {
  const recipes = [...document.querySelectorAll(".recipe-card")].filter(r => r.style.display !== "none");
  if (recipes.length === 0) return;

  const randomRecipe = recipes[Math.floor(Math.random() * recipes.length)];

  randomRecipe.scrollIntoView({ behavior: "smooth", block: "center" });
  randomRecipe.style.background = "#fff3cd";

  setTimeout(() => {
    randomRecipe.style.background = "#fafafa";
  }, 1500);
}

// ---------------------- INIT ----------------------

loadData();
