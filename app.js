// ==================== INITIAL SAMPLE DATA ====================
const DEFAULT_HALLS = [
    {
        id: "HALL-01",
        name: "Central Community Auditorium",
        capacity: 500,
        price: 18000,
        amenities: "Main Stage • Audio System • Dining Wing • Parking"
    },
    {
        id: "HALL-02",
        name: "Neighborhood Cultural Hall",
        capacity: 250,
        price: 10000,
        amenities: "Air Conditioned • Projector • Green Rooms"
    },
    {
        id: "HALL-03",
        name: "Civic Seminar & Meeting Room",
        capacity: 100,
        price: 4500,
        amenities: "Wi-Fi • Smart Display • Conference Seating"
    }
];

function getFutureDate(daysAhead) {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return d.toISOString().split("T")[0];
}

const DEFAULT_BOOKINGS = [
    {
        id: "CHB-1001",
        hall: "Central Community Auditorium",
        date: getFutureDate(3),
        event: "Wedding / Reception",
        name: "Prashanth Kumar",
        phone: "9845012345",
        guests: 420,
        amount: 18000,
        payment: "Full Paid",
        status: "Confirmed",
        adminNote: "Approved by Hall Manager. Stage & audio included."
    },
    {
        id: "CHB-1002",
        hall: "Neighborhood Cultural Hall",
        date: getFutureDate(6),
        event: "Cultural / Festival Program",
        name: "Ananya Rao",
        phone: "9900112233",
        guests: 180,
        amount: 10000,
        payment: "Advance Paid",
        status: "Pending",
        adminNote: "Awaiting Hall Admin review"
    },
    {
        id: "CHB-1003",
        hall: "Civic Seminar & Meeting Room",
        date: getFutureDate(4),
        event: "Workshop / Health Camp",
        name: "Residents Welfare Association",
        phone: "9741122334",
        guests: 75,
        amount: 4500,
        payment: "Full Paid",
        status: "Confirmed",
        adminNote: "Approved for community welfare activity."
    }
];

const DEFAULT_MAINTENANCE = [
    {
        id: "MNT-01",
        hall: "Central Community Auditorium",
        date: getFutureDate(9),
        reason: "Deep Sanitation & Electrical Safety Inspection"
    }
];

const DEFAULT_NOTIFICATIONS = [
    {
        id: "NTF-1",
        bookingId: "CHB-1002",
        title: "Booking Request Received",
        message: "Your request CHB-1002 for Neighborhood Cultural Hall is currently Pending Admin approval.",
        type: "info",
        time: "Just now",
        unread: true
    }
];

// ==================== STATE & VOICE ENGINE ====================
let halls = JSON.parse(localStorage.getItem("chb_halls")) || DEFAULT_HALLS;
let bookings = JSON.parse(localStorage.getItem("chb_bookings")) || DEFAULT_BOOKINGS;
let maintenance = JSON.parse(localStorage.getItem("chb_maintenance")) || DEFAULT_MAINTENANCE;
let notifications = JSON.parse(localStorage.getItem("chb_notifications")) || DEFAULT_NOTIFICATIONS;

let selectedRole = "customer";
let currentUser = null;
let voiceEnabled = true;
let currentCalDate = new Date();

function speak(text) {
    if (!voiceEnabled || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.05;
    window.speechSynthesis.speak(utter);
}

function toggleVoiceReadout() {
    voiceEnabled = !voiceEnabled;
    const label = document.getElementById("voice-status-label");
    const btn = document.getElementById("voice-toggle-btn");
    label.textContent = voiceEnabled ? "Voice: ON" : "Voice: OFF";
    btn.classList.toggle("text-sky-400", voiceEnabled);
    btn.classList.toggle("text-slate-500", !voiceEnabled);
    if (voiceEnabled) speak("Voice assistant enabled.");
}

function speakSummary(role) {
    if (role === "customer") {
        const hall = document.getElementById("calendar-hall-filter").value;
        speak(`Showing live availability for ${hall}. Green dates are open, red dates are booked, and amber dates are under maintenance.`);
    } else {
        const pendingCount = bookings.filter(b => b.status === "Pending").length;
        speak(`Admin dashboard active. You have ${pendingCount} pending booking requests awaiting your decision.`);
    }
}

function saveData() {
    localStorage.setItem("chb_halls", JSON.stringify(halls));
    localStorage.setItem("chb_bookings", JSON.stringify(bookings));
    localStorage.setItem("chb_maintenance", JSON.stringify(maintenance));
    localStorage.setItem("chb_notifications", JSON.stringify(notifications));
    refreshAllViews();
}

function pushNotification(bookingId, title, message, type = "success") {
    notifications.unshift({
        id: "NTF-" + Date.now(),
        bookingId,
        title,
        message,
        type,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        unread: true
    });
}

function showToast(message, type = "success") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    const colors = {
        success: "bg-emerald-950/95 border-emerald-500 text-emerald-200",
        error: "bg-rose-950/95 border-rose-500 text-rose-200",
        info: "bg-sky-950/95 border-sky-500 text-sky-200"
    };
    const icons = {
        success: "fa-circle-check text-emerald-400",
        error: "fa-circle-xmark text-rose-400",
        info: "fa-circle-info text-sky-400"
    };

    toast.className = `toast-enter flex items-center gap-3 px-4 py-3 rounded-xl border shadow-xl text-xs font-medium ${colors[type]}`;
    toast.innerHTML = `<i class="fa-solid ${icons[type]} text-base"></i><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transition = "opacity 0.3s ease";
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// ==================== LOGIN & ROLE SEPARATION ====================
function selectLoginRole(role) {
    selectedRole = role;
    const custBtn = document.getElementById("role-btn-customer");
    const admBtn = document.getElementById("role-btn-admin");
    const submitBtn = document.getElementById("login-submit-btn");
    const hint = document.getElementById("demo-hint-text");

    if (role === "customer") {
        custBtn.className = "py-2.5 rounded-xl text-xs font-bold bg-sky-500 text-slate-950 transition flex items-center justify-center gap-2";
        admBtn.className = "py-2.5 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition flex items-center justify-center gap-2";
        submitBtn.className = "w-full py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-slate-950 font-extrabold text-sm shadow-lg transition flex items-center justify-center gap-2";
        submitBtn.innerHTML = `<span>Enter Customer Booking Portal</span><i class="fa-solid fa-arrow-right"></i>`;
        hint.innerHTML = `Demo Customer Pass: <strong class="text-sky-400">user123</strong>`;
    } else {
        admBtn.className = "py-2.5 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 transition flex items-center justify-center gap-2";
        custBtn.className = "py-2.5 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition flex items-center justify-center gap-2";
        submitBtn.className = "w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-extrabold text-sm shadow-lg transition flex items-center justify-center gap-2";
        submitBtn.innerHTML = `<span>Enter Hall Admin Dashboard</span><i class="fa-solid fa-shield-halved"></i>`;
        hint.innerHTML = `Demo Admin Pass: <strong class="text-amber-400">admin123</strong>`;
    }
}

function fillDemoCredentials() {
    if (selectedRole === "customer") {
        document.getElementById("login-username").value = "Ananya Rao";
        document.getElementById("login-password").value = "user123";
    } else {
        document.getElementById("login-username").value = "Hall Manager (Admin)";
        document.getElementById("login-password").value = "admin123";
    }
}

function handleLogin(e) {
    e.preventDefault();
    const name = document.getElementById("login-username").value.trim();
    const pass = document.getElementById("login-password").value.trim();

    if (selectedRole === "admin" && pass !== "admin123") {
        showToast("Invalid Admin password! Use 'admin123'.", "error");
        speak("Invalid admin password.");
        return;
    }
    if (selectedRole === "customer" && pass.length < 3) {
        showToast("Enter a valid password (e.g., user123).", "error");
        return;
    }

    currentUser = { name, role: selectedRole };
    document.getElementById("login-screen").classList.add("hidden");
    document.getElementById("app-shell").classList.remove("hidden");
    document.getElementById("welcome-user-text").textContent = `Signed in as ${name}`;

    const badge = document.getElementById("active-role-badge");
    const logoBox = document.getElementById("nav-logo-box");

    if (selectedRole === "customer") {
        document.getElementById("portal-customer").classList.remove("hidden");
        document.getElementById("portal-admin").classList.add("hidden");
        document.getElementById("customer-nav-links").classList.remove("hidden");
        document.getElementById("cust-bell-wrapper").classList.remove("hidden");
        document.getElementById("admin-nav-links").classList.add("hidden");

        badge.textContent = "Resident / Customer Portal";
        badge.className = "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-sky-500/20 text-sky-400 border border-sky-500/30";
        logoBox.className = "w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-slate-950 font-bold text-lg shadow-lg";

        document.getElementById("book-name").value = name;
        switchSubTab("cust-book");
        checkCustomerDecisionBanner();
    } else {
        document.getElementById("portal-admin").classList.remove("hidden");
        document.getElementById("portal-customer").classList.add("hidden");
        document.getElementById("admin-nav-links").classList.remove("hidden");
        document.getElementById("customer-nav-links").classList.add("hidden");
        document.getElementById("cust-bell-wrapper").classList.add("hidden");

        badge.textContent = "Hall Admin / Management";
        badge.className = "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-500/20 text-amber-400 border border-amber-500/30";
        logoBox.className = "w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-slate-950 font-bold text-lg shadow-lg";

        switchSubTab("adm-requests");
        const pending = bookings.filter(b => b.status === "Pending").length;
        speak(`Welcome Admin. You have ${pending} pending booking requests awaiting approval.`);
    }

    refreshAllViews();
}

// Show Instant Decision Banner & Voice Alert when Customer Logs In
function checkCustomerDecisionBanner() {
    const banner = document.getElementById("cust-decision-banner");
    const unreadDecision = notifications.find(n => n.unread && (n.type === "approved" || n.type === "rejected"));

    if (!unreadDecision) {
        banner.classList.add("hidden");
        speak(`Welcome ${currentUser.name}. Select a hall and click any green date to check availability.`);
        return;
    }

    banner.classList.remove("hidden", "bg-emerald-950/80", "border-emerald-500/50", "bg-rose-950/80", "border-rose-500/50");

    if (unreadDecision.type === "approved") {
        banner.classList.add("bg-emerald-950/80", "border-emerald-500/50");
        banner.innerHTML = `
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-lg">
                    <i class="fa-solid fa-circle-check"></i>
                </div>
                <div>
                    <p class="text-xs font-extrabold text-emerald-300 uppercase tracking-wide">Booking Approved by Hall Admin!</p>
                    <p class="text-xs text-slate-200 mt-0.5">${unreadDecision.message}</p>
                </div>
            </div>
            <div class="flex items-center gap-2">
                <button onclick="openPassModal('${unreadDecision.bookingId}'); markAllNotifsRead();" class="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition">
                    <i class="fa-solid fa-ticket mr-1.5"></i>View Approval Pass
                </button>
                <button onclick="markAllNotifsRead()" class="px-2.5 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs">Dismiss</button>
            </div>
        `;
        speak(`Good news ${currentUser.name}! ${unreadDecision.message}`);
    } else {
        banner.classList.add("bg-rose-950/80", "border-rose-500/50");
        banner.innerHTML = `
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center text-lg">
                    <i class="fa-solid fa-circle-xmark"></i>
                </div>
                <div>
                    <p class="text-xs font-extrabold text-rose-300 uppercase tracking-wide">Booking Request Update</p>
                    <p class="text-xs text-slate-200 mt-0.5">${unreadDecision.message}</p>
                </div>
            </div>
            <button onclick="markAllNotifsRead()" class="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs">Dismiss</button>
        `;
        speak(`Attention ${currentUser.name}. ${unreadDecision.message}`);
    }
}

function toggleNotifDropdown() {
    document.getElementById("notif-dropdown").classList.toggle("hidden");
}

function markAllNotifsRead() {
    notifications.forEach(n => n.unread = false);
    document.getElementById("cust-decision-banner").classList.add("hidden");
    document.getElementById("notif-dropdown").classList.add("hidden");
    saveData();
}

function renderNotifications() {
    const unreadCount = notifications.filter(n => n.unread).length;
    const badge = document.getElementById("notif-badge");
    const list = document.getElementById("notif-list");

    if (badge) {
        if (unreadCount > 0) {
            badge.textContent = unreadCount;
            badge.classList.remove("hidden");
        } else {
            badge.classList.add("hidden");
        }
    }

    if (list) {
        list.innerHTML = notifications.map(n => `
            <div class="p-2.5 rounded-xl border ${n.unread ? 'bg-slate-800/90 border-sky-500/40' : 'bg-slate-950/60 border-slate-800'}">
                <div class="flex justify-between items-center mb-1">
                    <span class="font-bold ${n.type === 'approved' ? 'text-emerald-400' : n.type === 'rejected' ? 'text-rose-400' : 'text-sky-400'}">${n.title}</span>
                    <span class="text-[10px] text-slate-500">${n.time}</span>
                </div>
                <p class="text-slate-300 text-[11px] leading-relaxed">${n.message}</p>
            </div>
        `).join("") || `<p class="text-slate-500 text-center py-3">No notifications yet.</p>`;
    }
}

function openPassModal(bookingId) {
    const b = bookings.find(item => item.id === bookingId);
    if (!b) return;
    document.getElementById("pass-modal-content").innerHTML = `
        <div class="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2.5">
            <div class="flex justify-between"><span class="text-slate-400">Booking Reference:</span><span class="font-extrabold text-emerald-400">${b.id}</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Applicant Name:</span><span class="font-semibold text-white">${b.name}</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Community Venue:</span><span class="font-semibold text-white">${b.hall}</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Reserved Date:</span><span class="font-bold text-amber-400">${b.date}</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Event Purpose:</span><span class="text-slate-200">${b.event} (${b.guests} Guests)</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Payment Status:</span><span class="font-semibold text-sky-400">${b.payment} (₹${b.amount.toLocaleString("en-IN")})</span></div>
            <div class="pt-2 border-t border-slate-800 text-[11px] text-emerald-300">
                <i class="fa-solid fa-shield-check mr-1"></i> ${b.adminNote || "Confirmed & Locked on Venue Calendar"}
            </div>
        </div>
    `;
    document.getElementById("pass-modal").classList.remove("hidden");
}

function closePassModal() {
    document.getElementById("pass-modal").classList.add("hidden");
}

function logout() {
    currentUser = null;
    window.speechSynthesis.cancel();
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("login-screen").classList.remove("hidden");
    document.getElementById("login-password").value = "";
    showToast("Logged out. Switch roles anytime for your presentation.", "info");
}

function switchSubTab(tab) {
    if (tab.startsWith("cust-")) {
        ["cust-book", "cust-my"].forEach(id => {
            document.getElementById(`sub-${id}`).classList.add("hidden");
            const b = document.getElementById(`btn-${id}`);
            b.classList.remove("bg-sky-500", "text-slate-950");
            b.classList.add("text-slate-300");
        });
        document.getElementById(`sub-${tab}`).classList.remove("hidden");
        const active = document.getElementById(`btn-${tab}`);
        active.classList.add("bg-sky-500", "text-slate-950");
        active.classList.remove("text-slate-300");
    } else {
        ["adm-requests", "adm-maint"].forEach(id => {
            document.getElementById(`sub-${id}`).classList.add("hidden");
            const b = document.getElementById(`btn-${id}`);
            b.classList.remove("bg-amber-500", "text-slate-950");
            b.classList.add("text-slate-300");
        });
        document.getElementById(`sub-${tab}`).classList.remove("hidden");
        const active = document.getElementById(`btn-${tab}`);
        active.classList.add("bg-amber-500", "text-slate-950");
        active.classList.remove("text-slate-300");
    }
    refreshAllViews();
}

// ==================== HALLS & CALENDAR ====================
function renderHallsUI() {
    const showcase = document.getElementById("halls-showcase");
    if (showcase) {
        showcase.innerHTML = halls.map(h => `
            <div class="glass-card rounded-2xl p-5 flex flex-col justify-between">
                <div>
                    <div class="flex justify-between items-start gap-2 mb-2">
                        <h4 class="font-bold text-white text-sm">${h.name}</h4>
                        <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-500/20 text-sky-400">₹${h.price.toLocaleString("en-IN")}/day</span>
                    </div>
                    <p class="text-xs text-slate-400 mb-2"><i class="fa-solid fa-users text-emerald-400 mr-1.5"></i>Capacity: <strong class="text-slate-200">${h.capacity} Guests</strong></p>
                    <p class="text-xs text-slate-400 leading-relaxed">${h.amenities}</p>
                </div>
                <button onclick="selectHallForBooking('${h.name}')" class="mt-4 w-full py-2 rounded-xl bg-slate-800 hover:bg-sky-500 hover:text-slate-950 text-xs font-bold text-sky-400 transition">
                    Select & View Calendar
                </button>
            </div>
        `).join("");
    }

    const calFilter = document.getElementById("calendar-hall-filter");
    const bookSelect = document.getElementById("book-hall");
    const maintSelect = document.getElementById("maint-hall");

    const prevCal = calFilter?.value;
    const prevBook = bookSelect?.value;

    if (calFilter) calFilter.innerHTML = halls.map(h => `<option value="${h.name}">${h.name} (Max ${h.capacity})</option>`).join("");
    if (bookSelect) bookSelect.innerHTML = halls.map(h => `<option value="${h.name}" data-price="${h.price}" data-cap="${h.capacity}">${h.name} (₹${h.price.toLocaleString("en-IN")}/day)</option>`).join("");
    if (maintSelect) maintSelect.innerHTML = halls.map(h => `<option value="${h.name}">${h.name}</option>`).join("");

    if (prevCal && halls.some(h => h.name === prevCal)) calFilter.value = prevCal;
    if (prevBook && halls.some(h => h.name === prevBook)) bookSelect.value = prevBook;

    updatePricePreview();
}

function selectHallForBooking(hallName) {
    document.getElementById("calendar-hall-filter").value = hallName;
    document.getElementById("book-hall").value = hallName;
    renderCalendar();
    updatePricePreview();
    speak(`Selected ${hallName}.`);
    document.getElementById("calendar-grid").scrollIntoView({ behavior: "smooth", block: "center" });
}

function getDateStatus(hallName, dateStr) {
    const maint = maintenance.find(m => m.hall === hallName && m.date === dateStr);
    if (maint) return { status: "maintenance", label: `Maintenance: ${maint.reason}` };

    const activeBooking = bookings.find(
        b => b.hall === hallName && b.date === dateStr && b.status !== "Cancelled" && b.status !== "Rejected"
    );
    if (activeBooking) return { status: "booked", label: `Booked (${activeBooking.status}) - ${activeBooking.event}` };

    return { status: "available", label: "Available for Booking" };
}

function renderCalendar() {
    const grid = document.getElementById("calendar-grid");
    const monthLabel = document.getElementById("calendar-month-year");
    const filterEl = document.getElementById("calendar-hall-filter");
    if (!grid || !filterEl) return;

    const selectedHall = filterEl.value;
    const year = currentCalDate.getFullYear();
    const month = currentCalDate.getMonth();
    monthLabel.textContent = currentCalDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayStr = new Date().toISOString().split("T")[0];

    grid.innerHTML = "";

    for (let i = 0; i < firstDay; i++) {
        grid.innerHTML += `<div class="cal-empty h-11 rounded-xl"></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const info = getDateStatus(selectedHall, dateStr);
        const isPast = dateStr < todayStr;

        let styleClass = "bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30";
        if (isPast) {
            styleClass = "cal-past bg-slate-900/50 border-slate-800 text-slate-600 cursor-not-allowed";
        } else if (info.status === "booked") {
            styleClass = "bg-rose-500/20 border-rose-500/40 text-rose-300";
        } else if (info.status === "maintenance") {
            styleClass = "bg-amber-500/20 border-amber-500/40 text-amber-300";
        }

        const tile = document.createElement("div");
        tile.className = `cal-day h-11 rounded-xl border flex items-center justify-center text-xs font-bold ${styleClass}`;
        tile.title = isPast ? "Past Date" : info.label;
        tile.textContent = day;

        if (!isPast) {
            tile.onclick = () => {
                document.getElementById("book-hall").value = selectedHall;
                document.getElementById("book-date").value = dateStr;
                updatePricePreview();
                checkDateBadge();
                if (info.status === "available") {
                    showToast(`Date ${dateStr} is available!`, "success");
                    speak(`${dateStr} is available for ${selectedHall}.`);
                } else {
                    showToast(info.label, "error");
                    speak(`Unavailable. ${info.label}`);
                }
            };
        }
        grid.appendChild(tile);
    }
}

function changeMonth(delta) {
    currentCalDate.setMonth(currentCalDate.getMonth() + delta);
    renderCalendar();
}

function updatePricePreview() {
    const select = document.getElementById("book-hall");
    if (!select || !select.options.length) return;
    const opt = select.options[select.selectedIndex];
    const price = opt.getAttribute("data-price");
    const cap = opt.getAttribute("data-cap");
    document.getElementById("price-preview").textContent = `₹${Number(price).toLocaleString("en-IN")}`;
    document.getElementById("book-guests").max = cap;
    checkDateBadge();
}

function checkDateBadge() {
    const hall = document.getElementById("book-hall").value;
    const date = document.getElementById("book-date").value;
    const banner = document.getElementById("date-status-banner");
    if (!date) {
        banner.classList.add("hidden");
        return;
    }
    const info = getDateStatus(hall, date);
    banner.classList.remove("hidden", "bg-emerald-500/20", "text-emerald-300", "bg-rose-500/20", "text-rose-300");

    if (info.status === "available") {
        banner.classList.add("bg-emerald-500/20", "text-emerald-300");
        banner.innerHTML = `<i class="fa-solid fa-check-circle mr-1.5"></i> Available! ${hall} is open on ${date}.`;
    } else {
        banner.classList.add("bg-rose-500/20", "text-rose-300");
        banner.innerHTML = `<i class="fa-solid fa-ban mr-1.5"></i> Blocked: ${info.label}.`;
    }
}

// ==================== BOOKING & ADMIN DECISIONS ====================
function handleBookingSubmit(e) {
    e.preventDefault();
    const hallName = document.getElementById("book-hall").value;
    const date = document.getElementById("book-date").value;
    const event = document.getElementById("book-event").value;
    const name = document.getElementById("book-name").value.trim();
    const phone = document.getElementById("book-phone").value.trim();
    const guests = Number(document.getElementById("book-guests").value);

    const hallObj = halls.find(h => h.name === hallName);
    if (hallObj && guests > hallObj.capacity) {
        showToast(`Guest count (${guests}) exceeds ${hallName} capacity (${hallObj.capacity})!`, "error");
        speak(`Guest count exceeds maximum capacity of ${hallObj.capacity}.`);
        return;
    }

    const conflict = getDateStatus(hallName, date);
    if (conflict.status !== "available") {
        showToast(`Double-Booking Prevented! ${conflict.label}`, "error");
        speak(`Booking blocked. ${conflict.label}`);
        return;
    }

    const newBooking = {
        id: "CHB-" + Math.floor(1000 + Math.random() * 9000),
        hall: hallName,
        date,
        event,
        name,
        phone,
        guests,
        amount: hallObj ? hallObj.price : 10000,
        payment: "Advance Pending",
        status: "Pending",
        adminNote: "Sent to Hall Admin queue"
    };

    bookings.unshift(newBooking);
    pushNotification(
        newBooking.id,
        "Request Submitted",
        `Booking ${newBooking.id} for ${hallName} on ${date} is awaiting Hall Admin approval.`,
        "info"
    );
    saveData();
    e.target.reset();
    if (currentUser) document.getElementById("book-name").value = currentUser.name;
    document.getElementById("date-status-banner").classList.add("hidden");

    showToast(`Request ${newBooking.id} submitted! Switch to Admin role to approve.`, "success");
    speak(`Booking request ${newBooking.id} submitted. You will receive an alert here as soon as the Hall Admin approves it.`);
}

function cancelBooking(id) {
    const b = bookings.find(item => item.id === id);
    if (b) {
        b.status = "Cancelled";
        b.adminNote = "Cancelled by applicant";
        if (b.payment !== "Advance Pending") b.payment = "Refund Initiated";
        saveData();
        showToast(`Booking ${id} cancelled. Date released.`, "info");
    }
}

function updateBookingStatus(id, newStatus) {
    const b = bookings.find(item => item.id === id);
    if (b) {
        b.status = newStatus;
        if (newStatus === "Confirmed") {
            if (b.payment === "Advance Pending") b.payment = "Advance Paid";
            b.adminNote = `Approved by Hall Admin at ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
            pushNotification(
                b.id,
                "Booking Approved!",
                `Your booking ${b.id} for ${b.hall} on ${b.date} has been APPROVED. Your official Approval Pass is ready.`,
                "approved"
            );
        } else if (newStatus === "Rejected") {
            b.adminNote = "Declined by Hall Admin — Date released";
            pushNotification(
                b.id,
                "Booking Declined",
                `Your request ${b.id} for ${b.hall} on ${b.date} was declined by Hall Admin. Please select another date.`,
                "rejected"
            );
        }
        saveData();
        showToast(`Booking ${id} marked ${newStatus} & Resident Notified!`, "success");
        speak(`Booking ${id} for ${b.name} has been ${newStatus}. Notification sent to resident.`);
    }
}

function togglePayment(id) {
    const b = bookings.find(item => item.id === id);
    if (b) {
        const cycle = ["Advance Pending", "Advance Paid", "Full Paid"];
        b.payment = cycle[(cycle.indexOf(b.payment) + 1) % cycle.length];
        saveData();
        showToast(`Payment updated: ${b.payment}`, "info");
    }
}

function handleMaintenanceSubmit(e) {
    e.preventDefault();
    const hall = document.getElementById("maint-hall").value;
    const date = document.getElementById("maint-date").value;
    const reason = document.getElementById("maint-reason").value.trim();

    const check = getDateStatus(hall, date);
    if (check.status === "booked") {
        showToast("Cannot block: Hall already has an active booking on this date!", "error");
        return;
    }
    if (check.status === "maintenance") {
        showToast("Maintenance already scheduled on this date.", "info");
        return;
    }

    maintenance.push({ id: "MNT-" + Math.floor(10 + Math.random() * 90), hall, date, reason });
    saveData();
    e.target.reset();
    showToast(`Maintenance blocked on ${date}`, "success");
    speak(`Maintenance scheduled for ${hall} on ${date}.`);
}

function removeMaintenance(id) {
    maintenance = maintenance.filter(m => m.id !== id);
    saveData();
    showToast("Maintenance block removed.", "info");
}

function handleAddHallSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("new-hall-name").value.trim();
    const capacity = Number(document.getElementById("new-hall-cap").value);
    const price = Number(document.getElementById("new-hall-price").value);
    const amenities = document.getElementById("new-hall-amenities").value.trim();

    if (halls.some(h => h.name.toLowerCase() === name.toLowerCase())) {
        showToast("Hall already exists.", "error");
        return;
    }

    halls.push({ id: "HALL-0" + (halls.length + 1), name, capacity, price, amenities });
    saveData();
    e.target.reset();
    showToast(`Added "${name}" to platform!`, "success");
}

// ==================== RENDER TABLES ====================
function renderRecords() {
    const query = (document.getElementById("search-records")?.value || "").toLowerCase();
    const custBody = document.getElementById("customer-records-body");
    const adminBody = document.getElementById("admin-records-body");

    const badgeColor = (status) => {
        if (status === "Confirmed") return "bg-emerald-500/20 text-emerald-300 border-emerald-500/30";
        if (status === "Pending") return "bg-amber-500/20 text-amber-300 border-amber-500/30";
        return "bg-rose-500/20 text-rose-300 border-rose-500/30";
    };

    if (custBody) {
        const filtered = bookings.filter(b =>
            b.name.toLowerCase().includes(query) ||
            b.id.toLowerCase().includes(query) ||
            b.hall.toLowerCase().includes(query)
        );
        custBody.innerHTML = filtered.map(b => `
            <tr class="hover:bg-slate-900/40">
                <td class="px-5 py-4 font-bold text-sky-400">${b.id}</td>
                <td class="px-5 py-4"><div class="text-white font-semibold">${b.hall}</div><div class="text-[11px] text-slate-400">${b.event} • ${b.guests} guests</div></td>
                <td class="px-5 py-4 font-medium text-slate-200">${b.date}</td>
                <td class="px-5 py-4">
                    <span class="px-2.5 py-1 rounded-full text-[11px] font-bold border ${badgeColor(b.status)}">${b.status}</span>
                    <div class="text-[11px] text-slate-400 mt-1">${b.adminNote || ""}</div>
                </td>
                <td class="px-5 py-4"><span class="font-semibold text-amber-300">${b.payment}</span><div class="text-[11px] text-slate-400">₹${b.amount.toLocaleString("en-IN")}</div></td>
                <td class="px-5 py-4 text-right space-x-1.5">
                    ${b.status === "Confirmed"
                        ? `<button onclick="openPassModal('${b.id}')" class="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 font-bold"><i class="fa-solid fa-ticket mr-1"></i>Approval Pass</button>`
                        : ""}
                    ${(b.status === "Pending" || b.status === "Confirmed")
                        ? `<button onclick="cancelBooking('${b.id}')" class="px-2.5 py-1.5 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 font-semibold">Cancel</button>`
                        : `<span class="text-slate-500">—</span>`}
                </td>
            </tr>
        `).join("") || `<tr><td colspan="6" class="text-center py-6 text-slate-400">No matching booking records.</td></tr>`;
    }

    if (adminBody) {
        adminBody.innerHTML = bookings.map(b => `
            <tr class="hover:bg-slate-900/40">
                <td class="px-4 py-3.5 font-bold text-amber-400">${b.id}</td>
                <td class="px-4 py-3.5"><div class="font-semibold text-white">${b.name}</div><div class="text-[11px] text-slate-400">${b.phone} • ${b.guests} guests</div></td>
                <td class="px-4 py-3.5"><div class="text-slate-200">${b.hall}</div><div class="text-[11px] text-slate-400">${b.event}</div></td>
                <td class="px-4 py-3.5 font-semibold text-slate-200">${b.date}</td>
                <td class="px-4 py-3.5">
                    <button onclick="togglePayment('${b.id}')" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold" title="Click to update payment">
                        ${b.payment}
                    </button>
                </td>
                <td class="px-4 py-3.5"><span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeColor(b.status)}">${b.status}</span></td>
                <td class="px-4 py-3.5 text-right space-x-1.5">
                    ${b.status === "Pending" ? `
                        <button onclick="updateBookingStatus('${b.id}', 'Confirmed')" class="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400">Approve</button>
                        <button onclick="updateBookingStatus('${b.id}', 'Rejected')" class="px-3 py-1 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 font-semibold">Reject</button>
                    ` : `<span class="text-slate-500 text-[11px]">Notified</span>`}
                </td>
            </tr>
        `).join("");
    }

    const maintList = document.getElementById("maintenance-list");
    if (maintList) {
        maintList.innerHTML = maintenance.map(m => `
            <div class="flex items-center justify-between bg-slate-900/80 px-3.5 py-2.5 rounded-xl border border-slate-800 text-xs">
                <div>
                    <span class="font-bold text-amber-400">${m.date}</span> • <span class="text-white font-medium">${m.hall}</span>
                    <p class="text-slate-400 text-[11px]">${m.reason}</p>
                </div>
                <button onclick="removeMaintenance('${m.id}')" class="text-rose-400 hover:text-rose-300 px-2">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `).join("") || `<p class="text-xs text-slate-500">No active maintenance blocks.</p>`;
    }

    document.getElementById("stat-total").textContent = bookings.length;
    document.getElementById("stat-pending").textContent = bookings.filter(b => b.status === "Pending").length;
    const revenue = bookings.filter(b => b.status === "Confirmed").reduce((sum, b) => sum + b.amount, 0);
    document.getElementById("stat-revenue").textContent = `₹${revenue.toLocaleString("en-IN")}`;
    document.getElementById("stat-maint").textContent = maintenance.length;
}

function exportCSV() {
    const headers = ["Booking ID", "Applicant Name", "Phone", "Hall", "Event Type", "Date", "Guests", "Amount", "Payment Status", "Booking Status"];
    const rows = bookings.map(b => [b.id, b.name, b.phone, b.hall, b.event, b.date, b.guests, b.amount, b.payment, b.status]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].map(e => e.join(",")).join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", "CivicSpace_Booking_Register.csv");
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast("Booking register exported as CSV!", "success");
}

function resetDemoData() {
    localStorage.removeItem("chb_halls");
    localStorage.removeItem("chb_bookings");
    localStorage.removeItem("chb_maintenance");
    localStorage.removeItem("chb_notifications");
    halls = [...DEFAULT_HALLS];
    bookings = [...DEFAULT_BOOKINGS];
    maintenance = [...DEFAULT_MAINTENANCE];
    notifications = [...DEFAULT_NOTIFICATIONS];
    saveData();
    showToast("Demo data reset cleanly.", "info");
}

function refreshAllViews() {
    renderHallsUI();
    renderCalendar();
    renderRecords();
    renderNotifications();
}

document.addEventListener("DOMContentLoaded", () => {
    const today = new Date().toISOString().split("T")[0];
    document.getElementById("book-date").min = today;
    document.getElementById("maint-date").min = today;
    refreshAllViews();
});