const transactionForm = document.getElementById("transactionForm");

let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
let budget = Number(localStorage.getItem("budget")) || 0;

let expenseChart = null;

const balanceElement = document.getElementById("balance");
const incomeElement = document.getElementById("income");
const expensesElement = document.getElementById("expenses");

document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

function saveData() {
    localStorage.setItem("transactions", JSON.stringify(transactions));
    localStorage.setItem("budget", budget);
}

function formatMoney(amount) {
    return "₹" + amount.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function updateDashboard() {
    let income = 0;
    let expenses = 0;

    transactions.forEach(transaction => {
        if (transaction.type === "income") {
            income += transaction.amount;
        } else {
            expenses += transaction.amount;
        }
    });

    balanceElement.textContent = formatMoney(income - expenses);
    incomeElement.textContent = formatMoney(income);
    expensesElement.textContent = formatMoney(expenses);

    updateBudget(expenses);
    updateChart();
    updateInsights(expenses);
}

transactionForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const description = document.getElementById("description").value.trim();
    const amount = Number(document.getElementById("amount").value);
    const type = document.getElementById("type").value;
    const category = document.getElementById("category").value;

    if (!description || !Number.isFinite(amount) || amount <= 0) {
        alert("Please enter valid transaction details.");
        return;
    }

    transactions.unshift({
        id: Date.now(),
        description,
        amount,
        type,
        category,
        date: new Date().toLocaleDateString("en-IN")
    });

    saveData();
    transactionForm.reset();

    displayTransactions();
    updateDashboard();
});

function displayTransactions() {
    const list = document.getElementById("transactionList");
    const filter = document.getElementById("filter").value;

    const filtered = transactions.filter(transaction =>
        filter === "all" || transaction.type === filter
    );

    list.innerHTML = "";

    if (filtered.length === 0) {
        list.innerHTML = '<p class="empty">No transactions found.</p>';
        return;
    }

    filtered.forEach(transaction => {
        const div = document.createElement("div");
        div.className = "transaction-item";

        const details = document.createElement("div");

        const title = document.createElement("h4");
        title.textContent = transaction.description;

        const meta = document.createElement("small");
        meta.textContent = `${transaction.category} • ${transaction.date}`;

        details.append(title, meta);

        const right = document.createElement("div");
        right.className = "transaction-right";

        const amount = document.createElement("span");
        amount.className = transaction.type === "income"
            ? "amount-income" : "amount-expense";

        amount.textContent =
            (transaction.type === "income" ? "+" : "-") +
            formatMoney(transaction.amount);

        const button = document.createElement("button");
        button.className = "delete-btn";
        button.textContent = "Delete";

        button.addEventListener("click", () => {
            if (confirm("Delete this transaction?")) {
                transactions = transactions.filter(item =>
                    item.id !== transaction.id
                );

                saveData();
                displayTransactions();
                updateDashboard();
            }
        });

        right.append(amount, button);
        div.append(details, right);
        list.appendChild(div);
    });
}

document.getElementById("filter").addEventListener("change", displayTransactions);

document.getElementById("setBudget").addEventListener("click", function() {
    const value = Number(document.getElementById("budgetInput").value);

    if (!Number.isFinite(value) || value <= 0) {
        alert("Please enter a valid budget.");
        return;
    }

    budget = value;
    saveData();
    updateDashboard();
    alert("Monthly budget saved successfully!");
});

function updateBudget(expenses) {
    document.getElementById("budgetAmount").textContent = formatMoney(budget);
    document.getElementById("budgetSpent").textContent = formatMoney(expenses);

    const remaining = budget - expenses;

    document.getElementById("budgetRemaining").textContent =
        formatMoney(remaining);

    const percentage = budget > 0
        ? Math.min((expenses / budget) * 100, 100) : 0;

    document.getElementById("budgetProgress").style.width = percentage + "%";

    document.getElementById("budgetProgress").style.background =
        percentage >= 100 ? "#f16b75" :
        percentage >= 80 ? "#f5a623" : "#20bd8b";

    document.getElementById("budgetStatus").textContent =
        budget === 0 ? "Set a budget to get started." :
        expenses > budget ? "⚠️ You have exceeded your budget!" :
        percentage >= 80 ? "⚠️ You are approaching your budget limit." :
        "✅ You are within your budget!";
}

function updateChart() {
    const categories = {};

    transactions
        .filter(transaction => transaction.type === "expense")
        .forEach(transaction => {
            categories[transaction.category] =
                (categories[transaction.category] || 0) + transaction.amount;
        });

    const canvas = document.getElementById("expenseChart");

    if (expenseChart) {
        expenseChart.destroy();
    }

    expenseChart = new Chart(canvas, {
        type: "doughnut",
        data: {
            labels: Object.keys(categories),
            datasets: [{
                data: Object.values(categories),
                backgroundColor: [
                    "#536dfe",
                    "#20bd8b",
                    "#f16b75",
                    "#ffb84d",
                    "#9b6bdf",
                    "#45b7d1"
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });
}

function updateInsights(expenses) {
    const insights = document.getElementById("insights");

    const categoryTotals = {};

    transactions
        .filter(transaction => transaction.type === "expense")
        .forEach(transaction => {
            categoryTotals[transaction.category] =
                (categoryTotals[transaction.category] || 0) +
                transaction.amount;
        });

    const topCategory = Object.entries(categoryTotals)
        .sort((a, b) => b[1] - a[1])[0];

    if (transactions.length === 0) {
        insights.textContent =
            "Add transactions to see your spending insights.";
        return;
    }

    insights.textContent = "";

    const p1 = document.createElement("p");
    p1.textContent = "Total spending: " + formatMoney(expenses);

    const p2 = document.createElement("p");
    p2.textContent = topCategory
        ? "Highest spending category: " + topCategory[0] +
          " (" + formatMoney(topCategory[1]) + ")"
        : "No expenses recorded yet.";

    insights.append(p1, p2);
}

// Initial dashboard setup
displayTransactions();
updateDashboard();