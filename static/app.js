// ===== Baby Tracker App =====
const API_BASE = '/api';

// State
let currentBabyId = null;
let babies = [];
let currentTab = 'all';
let currentView = 'dashboard';

// ===== Initialize App =====
document.addEventListener('DOMContentLoaded', async () => {
    // Register service worker
    if ('serviceWorker' in navigator) {
        try {
            await navigator.serviceWorker.register('/sw.js');
            console.log('Service Worker registered');
        } catch (error) {
            console.error('Service Worker registration failed:', error);
        }
    }

    // Set default datetime values
    setDefaultDatetimes();

    // Load babies
    await loadBabies();

    // Check for saved baby selection
    const savedBabyId = localStorage.getItem('currentBabyId');
    if (savedBabyId && babies.find(b => b._id === savedBabyId)) {
        selectBaby(savedBabyId);
    }
});

// ===== API Functions =====
async function apiRequest(endpoint, method = 'GET', data = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json'
        }
    };

    if (data) {
        options.body = JSON.stringify(data);
    }

    const response = await fetch(`${API_BASE}${endpoint}`, options);
    return response.json();
}

// ===== Baby Management =====
async function loadBabies() {
    try {
        babies = await apiRequest('/babies');
        updateBabySelector();
        updateBabiesList();
        updateWelcomeBabiesList();
    } catch (error) {
        console.error('Failed to load babies:', error);
    }
}

function updateBabySelector() {
    const selector = document.getElementById('babySelector');
    selector.innerHTML = '<option value="">Select Baby</option>';

    babies.forEach(baby => {
        const option = document.createElement('option');
        option.value = baby._id;
        option.textContent = baby.name;
        if (baby._id === currentBabyId) {
            option.selected = true;
        }
        selector.appendChild(option);
    });

    selector.onchange = (e) => selectBaby(e.target.value);
}

function updateBabiesList() {
    const list = document.getElementById('babiesList');

    if (babies.length === 0) {
        list.innerHTML = '<div class="empty-state"><p class="text-muted">No babies added yet</p></div>';
        return;
    }

    list.innerHTML = babies.map(baby => `
    <div class="timeline-item" onclick="selectBaby('${baby._id}')">
      <div class="timeline-icon" style="background: var(--gradient-secondary);">
        ${baby.gender === 'boy' ? '👦' : baby.gender === 'girl' ? '👧' : '👶'}
      </div>
      <div class="timeline-content">
        <div class="timeline-title">${baby.name}</div>
        <div class="timeline-details">${baby.birth_date ? formatAge(baby.birth_date) : 'Birth date not set'}</div>
      </div>
      <button class="timeline-delete" onclick="event.stopPropagation(); deleteBaby('${baby._id}')" title="Delete">🗑️</button>
    </div>
  `).join('');
}

function updateWelcomeBabiesList() {
    const welcomeList = document.getElementById('welcomeBabiesList');
    const welcomeMessage = document.getElementById('welcomeMessage');

    if (!welcomeList) return;

    if (babies.length === 0) {
        welcomeList.innerHTML = '';
        welcomeMessage.textContent = 'Start by adding your baby\'s profile to track their daily activities';
        return;
    }

    // Update message when babies exist
    welcomeMessage.textContent = 'Select a baby to continue tracking or add a new one';

    // Render baby cards
    welcomeList.innerHTML = babies.map(baby => `
        <div class="welcome-baby-card" onclick="selectBaby('${baby._id}')">
            <div class="welcome-baby-avatar">
                ${baby.gender === 'boy' ? '👦' : baby.gender === 'girl' ? '👧' : '👶'}
            </div>
            <div class="welcome-baby-info">
                <div class="welcome-baby-name">${baby.name}</div>
                <div class="welcome-baby-age">${baby.birth_date ? formatAge(baby.birth_date) : 'Tap to select'}</div>
            </div>
            <span style="color: var(--primary); font-size: 1.2rem;">→</span>
        </div>
    `).join('') + '<div class="welcome-or-divider">or</div>';
}

async function handleAddBaby(event) {
    event.preventDefault();

    const form = event.target;
    const formData = new FormData(form);

    const data = {
        name: formData.get('name'),
        birth_date: formData.get('birth_date') || null,
        gender: formData.get('gender') || null
    };

    try {
        const baby = await apiRequest('/babies', 'POST', data);
        babies.push(baby);
        updateBabySelector();
        updateBabiesList();
        updateWelcomeBabiesList();
        selectBaby(baby._id);
        closeModal();
        form.reset();
        showToast('Baby added successfully! 👶');
    } catch (error) {
        console.error('Failed to add baby:', error);
        showToast('Failed to add baby', 'error');
    }
}

async function deleteBaby(babyId) {
    if (!confirm('Are you sure you want to delete this baby and all their records?')) {
        return;
    }

    try {
        await apiRequest(`/babies/${babyId}`, 'DELETE');
        babies = babies.filter(b => b._id !== babyId);
        updateBabySelector();
        updateBabiesList();
        updateWelcomeBabiesList();

        if (currentBabyId === babyId) {
            currentBabyId = null;
            localStorage.removeItem('currentBabyId');
            showWelcomeScreen();
        }

        showToast('Baby deleted');
    } catch (error) {
        console.error('Failed to delete baby:', error);
        showToast('Failed to delete baby', 'error');
    }
}

function selectBaby(babyId) {
    if (!babyId) {
        currentBabyId = null;
        localStorage.removeItem('currentBabyId');
        showWelcomeScreen();
        return;
    }

    currentBabyId = babyId;
    localStorage.setItem('currentBabyId', babyId);

    const baby = babies.find(b => b._id === babyId);
    if (baby) {
        document.getElementById('babyName').textContent = baby.name;
        document.getElementById('babyAge').textContent = baby.birth_date ? formatAge(baby.birth_date) : '';

        const avatar = document.getElementById('babyProfile').querySelector('.baby-avatar');
        avatar.textContent = baby.gender === 'boy' ? '👦' : baby.gender === 'girl' ? '👧' : '👶';
    }

    document.getElementById('babySelector').value = babyId;
    showDashboard();
    loadStats();
    loadRecentActivity();
}

// ===== View Management =====
function showWelcomeScreen() {
    document.getElementById('welcomeScreen').classList.remove('hidden');
    document.getElementById('dashboard').classList.add('hidden');
    document.getElementById('historyView').classList.add('hidden');
    document.getElementById('chartsView').classList.add('hidden');
    document.getElementById('settingsView').classList.add('hidden');
}

function showDashboard() {
    document.getElementById('welcomeScreen').classList.add('hidden');
    document.getElementById('dashboard').classList.remove('hidden');
    document.getElementById('historyView').classList.add('hidden');
    document.getElementById('chartsView').classList.add('hidden');
    document.getElementById('settingsView').classList.add('hidden');
}

function switchView(viewId) {
    currentView = viewId;

    // Update nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.view === viewId);
    });

    // Hide all views
    document.getElementById('welcomeScreen').classList.add('hidden');
    document.getElementById('dashboard').classList.add('hidden');
    document.getElementById('historyView').classList.add('hidden');
    document.getElementById('chartsView').classList.add('hidden');
    document.getElementById('settingsView').classList.add('hidden');

    // Show selected view
    if (viewId === 'dashboard') {
        if (currentBabyId) {
            document.getElementById('dashboard').classList.remove('hidden');
            loadStats();
            loadRecentActivity();
        } else {
            document.getElementById('welcomeScreen').classList.remove('hidden');
        }
    } else if (viewId === 'historyView') {
        if (currentBabyId) {
            document.getElementById('historyView').classList.remove('hidden');
            loadHistory();
        } else {
            document.getElementById('welcomeScreen').classList.remove('hidden');
        }
    } else if (viewId === 'chartsView') {
        if (currentBabyId) {
            document.getElementById('chartsView').classList.remove('hidden');
            loadGrowthChart();
        } else {
            document.getElementById('welcomeScreen').classList.remove('hidden');
        }
    } else if (viewId === 'settingsView') {
        document.getElementById('settingsView').classList.remove('hidden');
        updateBabiesList();
    }
}

// ===== Stats & Activity =====
async function loadStats() {
    if (!currentBabyId) return;

    try {
        const stats = await apiRequest(`/babies/${currentBabyId}/stats`);

        document.getElementById('statFeedings').textContent = stats.today_feedings || 0;
        document.getElementById('statDiapers').textContent = stats.today_diapers || 0;
        document.getElementById('statWeight').textContent = stats.latest_growth?.weight || '--';

        // Calculate today's sleep (simplified)
        document.getElementById('statSleep').textContent = stats.last_sleep?.duration
            ? `${Math.round(stats.last_sleep.duration / 60)}h`
            : '0h';
    } catch (error) {
        console.error('Failed to load stats:', error);
    }
}

async function loadRecentActivity() {
    if (!currentBabyId) return;

    const timeline = document.getElementById('activityTimeline');
    timeline.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

    try {
        // Load all activity types
        const [feedings, diapers, sleeps] = await Promise.all([
            apiRequest(`/babies/${currentBabyId}/feedings?limit=10`),
            apiRequest(`/babies/${currentBabyId}/diapers?limit=10`),
            apiRequest(`/babies/${currentBabyId}/sleep?limit=10`)
        ]);

        // Combine and sort by timestamp
        const activities = [
            ...feedings.map(f => ({ ...f, activityType: 'feeding' })),
            ...diapers.map(d => ({ ...d, activityType: 'diaper' })),
            ...sleeps.map(s => ({ ...s, activityType: 'sleep', timestamp: s.start_time }))
        ].sort((a, b) => new Date(b.timestamp || b.start_time) - new Date(a.timestamp || a.start_time))
            .slice(0, 15);

        if (activities.length === 0) {
            timeline.innerHTML = `
        <div class="empty-state">
          <div class="emoji">📝</div>
          <p>No activities yet<br>Start tracking by tapping a quick action above</p>
        </div>
      `;
            return;
        }

        timeline.innerHTML = activities.map(activity => renderActivityItem(activity)).join('');
    } catch (error) {
        console.error('Failed to load activity:', error);
        timeline.innerHTML = '<div class="empty-state"><p class="text-muted">Failed to load activity</p></div>';
    }
}

function renderActivityItem(activity) {
    let icon, title, details, deleteAction;
    const time = formatRelativeTime(activity.timestamp || activity.start_time);

    switch (activity.activityType) {
        case 'feeding':
            icon = '🍼';
            title = `${capitalizeFirst(activity.type)} Feeding`;
            details = activity.amount ? `${activity.amount} ${activity.unit}` :
                activity.duration ? `${activity.duration} min` : '';
            if (activity.side) details += ` (${activity.side})`;
            deleteAction = `deleteFeeding('${activity._id}')`;
            break;
        case 'diaper':
            icon = activity.type === 'wet' ? '💧' : activity.type === 'dirty' ? '💩' : '💧💩';
            title = `${capitalizeFirst(activity.type)} Diaper`;
            details = activity.notes || '';
            deleteAction = `deleteDiaper('${activity._id}')`;
            break;
        case 'sleep':
            icon = '😴';
            title = 'Sleep';
            details = activity.duration ? `${Math.round(activity.duration)} min` : 'In progress...';
            if (activity.quality) details += ` (${activity.quality})`;
            deleteAction = `deleteSleep('${activity._id}')`;
            break;
        default:
            icon = '📝';
            title = 'Activity';
            details = '';
    }

    return `
    <div class="timeline-item animate-fade-in">
      <div class="timeline-icon ${activity.activityType}">${icon}</div>
      <div class="timeline-content">
        <div class="timeline-title">${title}</div>
        <div class="timeline-details">${details}</div>
      </div>
      <div class="timeline-time">${time}</div>
      <button class="timeline-delete" onclick="${deleteAction}" title="Delete">×</button>
    </div>
  `;
}

// ===== History =====
function switchTab(tab) {
    currentTab = tab;

    document.querySelectorAll('.tab').forEach(t => {
        t.classList.toggle('active', t.dataset.tab === tab);
    });

    loadHistory();
}

async function loadHistory() {
    if (!currentBabyId) return;

    const timeline = document.getElementById('historyTimeline');
    timeline.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

    try {
        let activities = [];

        if (currentTab === 'all' || currentTab === 'feeding') {
            const feedings = await apiRequest(`/babies/${currentBabyId}/feedings?limit=50`);
            activities = activities.concat(feedings.map(f => ({ ...f, activityType: 'feeding' })));
        }

        if (currentTab === 'all' || currentTab === 'diaper') {
            const diapers = await apiRequest(`/babies/${currentBabyId}/diapers?limit=50`);
            activities = activities.concat(diapers.map(d => ({ ...d, activityType: 'diaper' })));
        }

        if (currentTab === 'all' || currentTab === 'sleep') {
            const sleeps = await apiRequest(`/babies/${currentBabyId}/sleep?limit=50`);
            activities = activities.concat(sleeps.map(s => ({ ...s, activityType: 'sleep', timestamp: s.start_time })));
        }

        if (currentTab === 'all' || currentTab === 'growth') {
            const growth = await apiRequest(`/babies/${currentBabyId}/growth`);
            activities = activities.concat(growth.map(g => ({ ...g, activityType: 'growth', timestamp: g.date })));
        }

        activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        if (activities.length === 0) {
            timeline.innerHTML = '<div class="empty-state"><div class="emoji">📋</div><p>No records found</p></div>';
            return;
        }

        timeline.innerHTML = activities.map(activity => {
            if (activity.activityType === 'growth') {
                return `
          <div class="timeline-item animate-fade-in">
            <div class="timeline-icon growth">📏</div>
            <div class="timeline-content">
              <div class="timeline-title">Growth Measurement</div>
              <div class="timeline-details">
                ${activity.weight ? `Weight: ${activity.weight}kg` : ''}
                ${activity.height ? ` Height: ${activity.height}cm` : ''}
                ${activity.head_circumference ? ` Head: ${activity.head_circumference}cm` : ''}
              </div>
            </div>
            <div class="timeline-time">${formatDate(activity.date)}</div>
            <button class="timeline-delete" onclick="deleteGrowth('${activity._id}')" title="Delete">×</button>
          </div>
        `;
            }
            return renderActivityItem(activity);
        }).join('');
    } catch (error) {
        console.error('Failed to load history:', error);
        timeline.innerHTML = '<div class="empty-state"><p class="text-muted">Failed to load history</p></div>';
    }
}

// ===== Growth Chart =====
async function loadGrowthChart() {
    if (!currentBabyId) return;

    const chartContainer = document.getElementById('growthChart');

    try {
        const growth = await apiRequest(`/babies/${currentBabyId}/growth`);

        if (growth.length === 0) {
            chartContainer.innerHTML = '<p class="text-muted">No growth data yet. Add measurements to see the chart.</p>';
            return;
        }

        // Simple text-based chart (could be replaced with Chart.js)
        const sortedGrowth = growth.sort((a, b) => new Date(a.date) - new Date(b.date));

        chartContainer.innerHTML = `
      <div style="width: 100%; overflow-x: auto;">
        <table style="width: 100%; font-size: 0.85rem; border-collapse: collapse;">
          <thead>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.1);">
              <th style="padding: 8px; text-align: left; color: var(--text-secondary);">Date</th>
              <th style="padding: 8px; text-align: right; color: var(--text-secondary);">Weight</th>
              <th style="padding: 8px; text-align: right; color: var(--text-secondary);">Height</th>
              <th style="padding: 8px; text-align: right; color: var(--text-secondary);">Head</th>
            </tr>
          </thead>
          <tbody>
            ${sortedGrowth.map(g => `
              <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                <td style="padding: 8px;">${formatDate(g.date)}</td>
                <td style="padding: 8px; text-align: right;">${g.weight ? g.weight + ' kg' : '-'}</td>
                <td style="padding: 8px; text-align: right;">${g.height ? g.height + ' cm' : '-'}</td>
                <td style="padding: 8px; text-align: right;">${g.head_circumference ? g.head_circumference + ' cm' : '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    } catch (error) {
        console.error('Failed to load growth chart:', error);
        chartContainer.innerHTML = '<p class="text-muted">Failed to load growth data</p>';
    }
}

// ===== Modal Management =====
function openModal(type) {
    const overlay = document.getElementById('modalOverlay');

    // Hide all modals
    document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));

    // Show appropriate modal
    const modalId = type === 'addBaby' ? 'addBabyModal' :
        type === 'feeding' ? 'feedingModal' :
            type === 'diaper' ? 'diaperModal' :
                type === 'sleep' ? 'sleepModal' :
                    type === 'growth' ? 'growthModal' : null;

    if (modalId) {
        document.getElementById(modalId).classList.remove('hidden');
        overlay.classList.add('active');
        setDefaultDatetimes();
    }
}

function closeModal(event) {
    if (event && event.target !== event.currentTarget) return;

    document.getElementById('modalOverlay').classList.remove('active');
}

function setDefaultDatetimes() {
    const now = new Date();
    const localDateTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);

    const today = localDateTime.slice(0, 10);

    // Set default values for datetime inputs
    document.querySelectorAll('input[type="datetime-local"]').forEach(input => {
        if (!input.value) {
            input.value = localDateTime;
        }
    });

    document.querySelectorAll('input[type="date"]').forEach(input => {
        if (!input.value) {
            input.value = today;
        }
    });
}

// ===== Form Handlers =====
async function handleAddFeeding(event) {
    event.preventDefault();

    const form = event.target;
    const formData = new FormData(form);

    const data = {
        type: formData.get('type'),
        amount: formData.get('amount') ? parseFloat(formData.get('amount')) : null,
        unit: formData.get('unit'),
        duration: formData.get('duration') ? parseInt(formData.get('duration')) : null,
        side: formData.get('side') || null,
        notes: formData.get('notes'),
        timestamp: formData.get('timestamp') ? new Date(formData.get('timestamp')).toISOString() : null
    };

    try {
        await apiRequest(`/babies/${currentBabyId}/feedings`, 'POST', data);
        closeModal();
        form.reset();
        loadStats();
        loadRecentActivity();
        showToast('Feeding logged! 🍼');
    } catch (error) {
        console.error('Failed to add feeding:', error);
        showToast('Failed to log feeding', 'error');
    }
}

async function handleAddDiaper(event) {
    event.preventDefault();

    const form = event.target;
    const formData = new FormData(form);

    const data = {
        type: formData.get('type'),
        notes: formData.get('notes'),
        timestamp: formData.get('timestamp') ? new Date(formData.get('timestamp')).toISOString() : null
    };

    try {
        await apiRequest(`/babies/${currentBabyId}/diapers`, 'POST', data);
        closeModal();
        form.reset();
        loadStats();
        loadRecentActivity();
        showToast('Diaper logged! 🧷');
    } catch (error) {
        console.error('Failed to add diaper:', error);
        showToast('Failed to log diaper', 'error');
    }
}

async function handleAddSleep(event) {
    event.preventDefault();

    const form = event.target;
    const formData = new FormData(form);

    const startTime = new Date(formData.get('start_time'));
    const endTime = formData.get('end_time') ? new Date(formData.get('end_time')) : null;

    const data = {
        start_time: startTime.toISOString(),
        end_time: endTime ? endTime.toISOString() : null,
        duration: endTime ? Math.round((endTime - startTime) / 60000) : null,
        quality: formData.get('quality') || null,
        notes: formData.get('notes')
    };

    try {
        await apiRequest(`/babies/${currentBabyId}/sleep`, 'POST', data);
        closeModal();
        form.reset();
        loadStats();
        loadRecentActivity();
        showToast('Sleep logged! 😴');
    } catch (error) {
        console.error('Failed to add sleep:', error);
        showToast('Failed to log sleep', 'error');
    }
}

async function handleAddGrowth(event) {
    event.preventDefault();

    const form = event.target;
    const formData = new FormData(form);

    const data = {
        date: formData.get('date'),
        weight: formData.get('weight') ? parseFloat(formData.get('weight')) : null,
        height: formData.get('height') ? parseFloat(formData.get('height')) : null,
        head_circumference: formData.get('head_circumference') ? parseFloat(formData.get('head_circumference')) : null,
        notes: formData.get('notes')
    };

    try {
        await apiRequest(`/babies/${currentBabyId}/growth`, 'POST', data);
        closeModal();
        form.reset();
        loadStats();
        showToast('Growth recorded! 📏');
    } catch (error) {
        console.error('Failed to add growth:', error);
        showToast('Failed to record growth', 'error');
    }
}

// ===== Delete Functions =====
async function deleteFeeding(id) {
    if (!confirm('Delete this feeding record?')) return;

    try {
        await apiRequest(`/feedings/${id}`, 'DELETE');
        loadStats();
        loadRecentActivity();
        if (currentView === 'historyView') loadHistory();
        showToast('Feeding deleted');
    } catch (error) {
        console.error('Failed to delete feeding:', error);
    }
}

async function deleteDiaper(id) {
    if (!confirm('Delete this diaper record?')) return;

    try {
        await apiRequest(`/diapers/${id}`, 'DELETE');
        loadStats();
        loadRecentActivity();
        if (currentView === 'historyView') loadHistory();
        showToast('Diaper deleted');
    } catch (error) {
        console.error('Failed to delete diaper:', error);
    }
}

async function deleteSleep(id) {
    if (!confirm('Delete this sleep record?')) return;

    try {
        await apiRequest(`/sleep/${id}`, 'DELETE');
        loadStats();
        loadRecentActivity();
        if (currentView === 'historyView') loadHistory();
        showToast('Sleep record deleted');
    } catch (error) {
        console.error('Failed to delete sleep:', error);
    }
}

async function deleteGrowth(id) {
    if (!confirm('Delete this growth record?')) return;

    try {
        await apiRequest(`/growth/${id}`, 'DELETE');
        loadStats();
        if (currentView === 'historyView') loadHistory();
        if (currentView === 'chartsView') loadGrowthChart();
        showToast('Growth record deleted');
    } catch (error) {
        console.error('Failed to delete growth:', error);
    }
}

// ===== Toggle Button Handlers =====
function selectGender(btn) {
    btn.parentElement.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    btn.parentElement.querySelector('input[type="hidden"]').value = btn.dataset.value;
}

function selectFeedingType(btn) {
    btn.parentElement.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    btn.parentElement.querySelector('input[type="hidden"]').value = btn.dataset.value;

    // Toggle fields visibility
    const type = btn.dataset.value;
    document.getElementById('bottleFields').classList.toggle('hidden', type === 'breast');
    document.getElementById('breastFields').classList.toggle('hidden', type !== 'breast');
}

function selectSide(btn) {
    btn.parentElement.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    btn.parentElement.querySelector('input[type="hidden"]').value = btn.dataset.value;
}

function selectDiaperType(btn) {
    btn.parentElement.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    btn.parentElement.querySelector('input[type="hidden"]').value = btn.dataset.value;
}

function selectSleepQuality(btn) {
    btn.parentElement.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    btn.parentElement.querySelector('input[type="hidden"]').value = btn.dataset.value;
}

// ===== Utility Functions =====
function formatRelativeTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString();
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
    });
}

function formatAge(birthDate) {
    const birth = new Date(birthDate);
    const now = new Date();

    let months = (now.getFullYear() - birth.getFullYear()) * 12;
    months -= birth.getMonth();
    months += now.getMonth();

    const days = Math.floor((now - birth) / (1000 * 60 * 60 * 24));

    if (days < 30) {
        return `${days} day${days !== 1 ? 's' : ''} old`;
    } else if (months < 24) {
        return `${months} month${months !== 1 ? 's' : ''} old`;
    } else {
        const years = Math.floor(months / 12);
        return `${years} year${years !== 1 ? 's' : ''} old`;
    }
}

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// ===== Toast Notifications =====
function showToast(message, type = 'success') {
    // Remove existing toast
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.style.cssText = `
    position: fixed;
    bottom: 100px;
    left: 50%;
    transform: translateX(-50%);
    background: ${type === 'error' ? '#ef4444' : 'var(--primary)'};
    color: white;
    padding: 12px 24px;
    border-radius: 999px;
    font-weight: 500;
    box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    z-index: 2000;
    animation: slideUp 0.3s ease;
  `;
    toast.textContent = message;

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 2500);
}

// Add fadeOut animation
const style = document.createElement('style');
style.textContent = `
  @keyframes fadeOut {
    to { opacity: 0; transform: translateX(-50%) translateY(10px); }
  }
`;
document.head.appendChild(style);
