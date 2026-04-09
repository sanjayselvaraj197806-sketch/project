document.addEventListener("DOMContentLoaded", () => {
    // 1. Initialize Icons
    lucide.createIcons();

    // 2. DOM Elements
    const themeBtn = document.getElementById("theme-toggle");
    const htmlEl = document.documentElement;
    const formView = document.getElementById("form-view");
    const dashboardView = document.getElementById("dashboard-view");
    const mainForm = document.getElementById("financial-form");
    const editBtn = document.getElementById("edit-btn");
    const simSlider = document.getElementById("sim-savings");
    const simSavingsVal = document.getElementById("sim-savings-val");
    const simProjectedWealth = document.getElementById("sim-projected-wealth");
    const downloadBtn = document.getElementById("download-btn");
    const dependentsSelect = document.getElementById("dependents");
    const familySection = document.getElementById("family-members-section");
    const familyList = document.getElementById("family-members-list");
    const addMemberBtn = document.getElementById("add-member-btn");

    // Charts instances
    let budgetChartInstance = null;
    let growthChartInstance = null;

    // State
    let currentUserData = null;

    // 3. Theme Toggling
    themeBtn.addEventListener("click", () => {
        const currentTheme = htmlEl.getAttribute("data-theme");
        const newTheme = currentTheme === "dark" ? "light" : "dark";
        htmlEl.setAttribute("data-theme", newTheme);
        
        document.getElementById("moon-icon").style.display = newTheme === "dark" ? "none" : "block";
        document.getElementById("sun-icon").style.display = newTheme === "dark" ? "block" : "none";
        
        // Re-render charts to update colors based on theme if they exist
        if (currentUserData) {
            renderCharts(currentUserData);
        }
    });

    // Form Submission & "AI" Logic
    
    // Family Member Toggle
    dependentsSelect.addEventListener("change", (e) => {
        if (e.target.value === "yes") {
            familySection.style.display = "block";
        } else {
            familySection.style.display = "none";
            familyList.innerHTML = ""; // Clear if switched back to no
        }
    });

    // Add Family Member Row
    addMemberBtn.addEventListener("click", () => {
        const row = document.createElement("div");
        row.className = "family-member-row";
        row.innerHTML = `
            <input type="text" name="family-name" placeholder="Name" required style="flex: 2;">
            <input type="number" name="family-age" placeholder="Age" min="0" required style="flex: 1;">
            <input type="text" name="family-relation" placeholder="Relation (e.g. Son)" required style="flex: 2;">
            <button type="button" class="remove-member-btn" title="Remove"><i data-lucide="trash-2"></i></button>
        `;
        row.querySelector(".remove-member-btn").addEventListener("click", () => row.remove());
        familyList.appendChild(row);
        lucide.createIcons();
    });

    mainForm.addEventListener("submit", (e) => {
        e.preventDefault();
        
        const formData = new FormData(mainForm);
        const familyNames = formData.getAll("family-name");
        const familyAges = formData.getAll("family-age");
        const familyRelations = formData.getAll("family-relation");
        const familyMembers = familyNames.map((name, i) => ({
            name: name, age: familyAges[i], relation: familyRelations[i]
        }));

        const data = {
            age: parseInt(formData.get("age")),
            income: parseFloat(formData.get("income")),
            expenses: parseFloat(formData.get("expenses")),
            savings: parseFloat(formData.get("savings")),
            risk: formData.get("risk"),
            employment: formData.get("employment"),
            dependents: formData.get("dependents"),
            goals: formData.getAll("goals"),
            familyMembers: familyMembers
        };

        currentUserData = data;
        processAIAnalysis(data);
        
        // Switch Views
        formView.style.display = "none";
        dashboardView.style.display = "block";
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    editBtn.addEventListener("click", () => {
        dashboardView.style.display = "none";
        formView.style.display = "block";
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // 5. AI Processor Engine
    function processAIAnalysis(data) {
        const { income, expenses, savings, age, risk, employment, dependents } = data;
        
        const monthlySavings = income - expenses;
        const savingsRate = (monthlySavings / income) * 100;
        const runway = expenses > 0 ? (savings / expenses) : 999;

        // Base Health Score Logic
        let score = 50;
        if (savingsRate >= 20) score += 15;
        if (savingsRate >= 30) score += 10;
        if (runway >= 3) score += 10;
        if (runway >= 6) score += 15;
        
        // Normalize
        score = Math.min(Math.max(score, 10), 98) + Math.floor(Math.random() * 2); // adding tiny variance to feel dynamic

        let scoreDesc = "Needs Improvement";
        if (score >= 80) scoreDesc = "Excellent Financial Health";
        else if (score >= 60) scoreDesc = "Good, with room to grow";

        // Update Score UI
        document.getElementById("health-score-value").innerText = score;
        document.getElementById("health-score-desc").innerText = scoreDesc;
        
        // Update Metrics UI
        document.getElementById("metric-monthly-savings").innerText = `$${monthlySavings.toFixed(0)}`;
        document.getElementById("metric-savings-rate").innerText = `${savingsRate.toFixed(1)}%`;
        document.getElementById("metric-runway").innerText = `${runway.toFixed(1)} mos`;

        // Generate Text Recommendations
        generateRecommendationsList(data, monthlySavings);
        
        // Render Charts
        renderCharts({ ...data, monthlySavings });
        
        // Set Simulator initial state
        simSlider.value = 0;
        simSavingsVal.innerText = "0%";
        updateSimulatorProjection(data, monthlySavings, 0);
    }

    // List Generator
    function generateRecommendationsList(data, monthlySavings) {
        const invList = document.getElementById("rec-investments");
        const insList = document.getElementById("rec-insurance");
        const taxList = document.getElementById("rec-tax");
        
        invList.innerHTML = "";
        insList.innerHTML = "";
        taxList.innerHTML = "";

        // Investments
        if (monthlySavings <= 0) {
            invList.innerHTML = `<li><strong>Reduce Expenses:</strong> You are currently spending more than you earn. Focus on tracking daily leaks.</li>`;
        } else {
            if (data.risk === "low") {
                invList.innerHTML += `<li><strong>Fixed Deposits & Bonds:</strong> Allocate 70% of savings to guaranteed returns.</li>`;
                invList.innerHTML += `<li><strong>Index Funds:</strong> Minimal allocation (30%) in blue-chip index funds.</li>`;
            } else if (data.risk === "medium") {
                invList.innerHTML += `<li><strong>Diversified Approach:</strong> 50% Equity Mutual Funds, 30% Debt/Bonds, 20% Gold.</li>`;
                invList.innerHTML += `<li><strong>SIPs:</strong> Start automated monthly investments of $${(monthlySavings*0.5).toFixed(0)}.</li>`;
            } else {
                invList.innerHTML += `<li><strong>Aggressive Growth:</strong> 80% Direct Equity or Small/Mid Cap Funds.</li>`;
                invList.innerHTML += `<li><strong>Crypto/Alternatives:</strong> Dedicate 5-10% to high-yield alternate assets.</li>`;
            }
        }

        // Insurance
        if (data.dependents === "yes") {
            insList.innerHTML += `<li><strong>Term Life Insurance:</strong> A must-have to protect your family. Coverage should be at least 10x your annual income.</li>`;
            if (data.familyMembers && data.familyMembers.length > 0) {
                const minors = data.familyMembers.filter(m => parseInt(m.age) < 18);
                if (minors.length > 0) {
                     insList.innerHTML += `<li><strong>Education Fund:</strong> Consider 529 Plans or specialized child education accounts for your ${minors.length} minor dependent(s).</li>`;
                }
            }
        } else {
            insList.innerHTML += `<li><strong>Health Insurance:</strong> Ensure independent health coverage aside from employer benefits.</li>`;
        }
        insList.innerHTML += `<li><strong>Emergency Fund:</strong> Keep 6 months of expenses ($${data.expenses * 6}) fully liquid.</li>`;

        // Tax
        if (data.employment === "salaried") {
            taxList.innerHTML += `<li><strong>Employer matching:</strong> Maximize your 401(k) / EPF to get full employer match.</li>`;
            taxList.innerHTML += `<li><strong>Tax Savings:</strong> Invest in Section 80C equivalents or IRA accounts to trim taxable income.</li>`;
        } else if (data.employment === "self-employed") {
            taxList.innerHTML += `<li><strong>Business Deductions:</strong> Keep meticulous records of operating expenses.</li>`;
            taxList.innerHTML += `<li><strong>Solo 401(k) / SEP:</strong> Utilize self-employed retirement accounts.</li>`;
        } else {
            taxList.innerHTML += `<li><strong>Student Loans:</strong> Deduct educational loan interest if applicable.</li>`;
        }
    }

    // Render Charts
    function renderCharts(data) {
        const theme = htmlEl.getAttribute("data-theme");
        const textColor = theme === 'dark' ? '#f8fafc' : '#0f172a';
        const gridColor = theme === 'dark' ? '#334155' : '#e2e8f0';

        // Destroy previous
        if (budgetChartInstance) budgetChartInstance.destroy();
        if (growthChartInstance) growthChartInstance.destroy();

        // 1. Budget Pie Chart
        const budgetCtx = document.getElementById('budgetChart').getContext('2d');
        budgetChartInstance = new Chart(budgetCtx, {
            type: 'doughnut',
            data: {
                labels: ['Expenses', 'Savings'],
                datasets: [{
                    data: [data.expenses, Math.max(0, data.monthlySavings)],
                    backgroundColor: ['#f59e0b', '#2563eb'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: textColor } }
                }
            }
        });

        // 2. Initial Growth Chart Generation executed inside simulator
        // updateSimulatorProjection calls the growth chart render.
    }

    // Simulator Handler
    simSlider.addEventListener("input", (e) => {
        const percentIncrease = parseInt(e.target.value);
        simSavingsVal.innerText = `${percentIncrease}%`;
        
        if (currentUserData) {
            const monthlySavings = currentUserData.income - currentUserData.expenses;
            updateSimulatorProjection(currentUserData, monthlySavings, percentIncrease);
        }
    });

    function updateSimulatorProjection(data, baseSavings, percentIncrease) {
        const newSavings = baseSavings > 0 ? baseSavings * (1 + percentIncrease/100) : 0;
        
        // Compound interest logic (assumed 7% annual return)
        const years = 10;
        const rate = 0.07;
        let currentPrincipal = data.savings;
        const projectedData = [];
        const labels = [];

        for (let i = 0; i <= years; i++) {
            labels.push(`Year ${i}`);
            projectedData.push(Math.round(currentPrincipal));
            // Add year's savings + interest
            currentPrincipal = currentPrincipal * (1 + rate) + (newSavings * 12);
        }

        const finalAmount = projectedData[projectedData.length - 1];
        simProjectedWealth.innerText = `$${finalAmount.toLocaleString()}`;

        // Render Line Chart
        const theme = htmlEl.getAttribute("data-theme");
        const textColor = theme === 'dark' ? '#f8fafc' : '#0f172a';
        const gridColor = theme === 'dark' ? '#334155' : '#e2e8f0';
        
        const growthCtx = document.getElementById('growthChart').getContext('2d');
        
        if (growthChartInstance) growthChartInstance.destroy();
        
        growthChartInstance = new Chart(growthCtx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Projected Wealth ($)',
                    data: projectedData,
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: textColor } }
                },
                scales: {
                    x: { ticks: { color: textColor }, grid: { color: gridColor } },
                    y: { ticks: { color: textColor }, grid: { color: gridColor } }
                }
            }
        });
    }

    // PDF Download
    downloadBtn.addEventListener("click", () => {
        const element = document.getElementById('pdf-content');
        const opt = {
            margin:       0.5,
            filename:     'Financial_Plan.pdf',
            image:        { type: 'jpeg', quality: 0.98 },
            html2canvas:  { scale: 2 },
            jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
        };
        
        // Temporary style fixes for PDF printing (dark mode doesn't print well usually, forces light mode view momentarily)
        const originalTheme = htmlEl.getAttribute("data-theme");
        htmlEl.setAttribute("data-theme", "light");
        
        // Optional: Re-render charts for light mode before print to ensure visibility
        if(currentUserData) renderCharts({...currentUserData, monthlySavings: currentUserData.income - currentUserData.expenses});

        setTimeout(() => {
            html2pdf().set(opt).from(element).save().then(() => {
                htmlEl.setAttribute("data-theme", originalTheme);
                if(currentUserData && originalTheme === "dark") renderCharts({...currentUserData, monthlySavings: currentUserData.income - currentUserData.expenses});
            });
        }, 500);
    });

});
