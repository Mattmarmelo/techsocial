// Profile page specific JavaScript
document.addEventListener('DOMContentLoaded', function() {
    initializeProfilePage();
});

let currentUser = null;
let originalFormData = {};

function initializeProfilePage() {
    checkAuthentication();
    setupTabNavigation();
    setupForms();
    setupPasswordToggles();
    setupAvatarUpload();
    loadUserProfile();
}

// Check if user is authenticated
async function checkAuthentication() {
    const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
    
    if (!token) {
        window.location.href = '/login.html';
        return;
    }
    
    try {
        const response = await fetch('/api/profile', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            currentUser = await response.json();
            updateProfileUI(currentUser);
        } else {
            localStorage.removeItem('authToken');
            sessionStorage.removeItem('authToken');
            window.location.href = '/login.html';
        }
    } catch (error) {
        console.error('Authentication check failed:', error);
        window.location.href = '/login.html';
    }
}

// Setup tab navigation
function setupTabNavigation() {
    const navItems = document.querySelectorAll('.profile-nav-item');
    const tabs = document.querySelectorAll('.profile-tab');
    
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const targetTab = this.getAttribute('data-tab');
            
            // Remove active class from all nav items and tabs
            navItems.forEach(nav => nav.classList.remove('active'));
            tabs.forEach(tab => tab.classList.remove('active'));
            
            // Add active class to clicked nav item and corresponding tab
            this.classList.add('active');
            const targetTabElement = document.getElementById(`${targetTab}-tab`);
            if (targetTabElement) {
                targetTabElement.classList.add('active');
            }
            
            // Load tab-specific data
            loadTabData(targetTab);
        });
    });
}

// Load tab-specific data
function loadTabData(tabName) {
    switch (tabName) {
        case 'saved':
            loadSavedNews();
            break;
        case 'activity':
            loadUserActivity();
            break;
        case 'security':
            checkConnectedAccounts();
            break;
    }
}

// Setup forms
function setupForms() {
    setupPersonalForm();
    setupPasswordForm();
    setupNotificationsForm();
}

// Setup personal information form
function setupPersonalForm() {
    const personalForm = document.getElementById('personal-form');
    const savePersonalBtn = document.getElementById('save-personal');
    const cancelPersonalBtn = document.getElementById('cancel-personal');
    
    if (personalForm) {
        personalForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const formData = new FormData(personalForm);
            const userData = {
                name: formData.get('name'),
                phone: formData.get('phone') ? 
                    document.getElementById('country-code').value + formData.get('phone').replace(/\D/g, '') : 
                    null,
                bio: formData.get('bio')
            };
            
            // Show loading
            showLoading(true);
            
            // Disable button
            savePersonalBtn.disabled = true;
            savePersonalBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Salvando...';
            
            try {
                const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
                const response = await fetch('/api/profile', {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(userData)
                });
                
                if (response.ok) {
                    showNotification('Perfil atualizado com sucesso!', 'success');
                    // Update current user data
                    Object.assign(currentUser, userData);
                    updateProfileUI(currentUser);
                    // Update original form data
                    storeOriginalFormData();
                } else {
                    const error = await response.json();
                    showNotification(error.message || 'Erro ao atualizar perfil', 'error');
                }
            } catch (error) {
                console.error('Update profile error:', error);
                showNotification('Erro de conexão. Tente novamente.', 'error');
            } finally {
                showLoading(false);
                savePersonalBtn.disabled = false;
                savePersonalBtn.innerHTML = '<i class="fas fa-save"></i> Salvar Alterações';
            }
        });
    }
    
    if (cancelPersonalBtn) {
        cancelPersonalBtn.addEventListener('click', function() {
            resetPersonalForm();
        });
    }
    
    // Track form changes
    const formInputs = personalForm.querySelectorAll('input, textarea');
    formInputs.forEach(input => {
        input.addEventListener('input', function() {
            checkFormChanges();
        });
    });
}

// Setup password form
function setupPasswordForm() {
    const passwordForm = document.getElementById('password-form');
    const changePasswordBtn = document.getElementById('change-password-btn');
    const newPasswordInput = document.getElementById('new-password');
    const confirmPasswordInput = document.getElementById('confirm-new-password');
    
    if (passwordForm) {
        passwordForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const formData = new FormData(passwordForm);
            const currentPassword = formData.get('current-password');
            const newPassword = formData.get('new-password');
            const confirmPassword = formData.get('confirm-new-password');
            
            // Validate passwords
            if (newPassword !== confirmPassword) {
                showNotification('As senhas não coincidem', 'error');
                return;
            }
            
            if (newPassword.length < 8) {
                showNotification('A nova senha deve ter pelo menos 8 caracteres', 'error');
                return;
            }
            
            // Show loading
            showLoading(true);
            
            // Disable button
            changePasswordBtn.disabled = true;
            changePasswordBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Alterando...';
            
            try {
                const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
                const response = await fetch('/api/change-password', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        currentPassword,
                        newPassword
                    })
                });
                
                if (response.ok) {
                    showNotification('Senha alterada com sucesso!', 'success');
                    passwordForm.reset();
                } else {
                    const error = await response.json();
                    showNotification(error.message || 'Erro ao alterar senha', 'error');
                }
            } catch (error) {
                console.error('Change password error:', error);
                showNotification('Erro de conexão. Tente novamente.', 'error');
            } finally {
                showLoading(false);
                changePasswordBtn.disabled = false;
                changePasswordBtn.innerHTML = '<i class="fas fa-key"></i> Alterar Senha';
            }
        });
    }
    
    // Password strength indicator
    if (newPasswordInput) {
        newPasswordInput.addEventListener('input', function() {
            checkPasswordStrength(this.value);
        });
    }
    
    // Confirm password validation
    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('input', function() {
            validatePasswordMatch();
        });
    }
}

// Setup notifications form
function setupNotificationsForm() {
    const notificationsForm = document.getElementById('notifications-form');
    
    if (notificationsForm) {
        notificationsForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const formData = new FormData(notificationsForm);
            const notificationSettings = {
                email_news: formData.get('email-news') === 'on',
                email_newsletter: formData.get('email-newsletter') === 'on',
                email_updates: formData.get('email-updates') === 'on',
                sms_security: formData.get('sms-security') === 'on',
                sms_breaking: formData.get('sms-breaking') === 'on'
            };
            
            // Show loading
            showLoading(true);
            
            try {
                const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
                const response = await fetch('/api/notification-settings', {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(notificationSettings)
                });
                
                if (response.ok) {
                    showNotification('Preferências de notificação salvas!', 'success');
                } else {
                    const error = await response.json();
                    showNotification(error.message || 'Erro ao salvar preferências', 'error');
                }
            } catch (error) {
                console.error('Save notifications error:', error);
                showNotification('Erro de conexão. Tente novamente.', 'error');
            } finally {
                showLoading(false);
            }
        });
    }
}

// Setup password toggles
function setupPasswordToggles() {
    const passwordToggles = document.querySelectorAll('.password-toggle');
    
    passwordToggles.forEach(toggle => {
        toggle.addEventListener('click', function() {
            const input = this.parentElement.querySelector('input');
            const icon = this.querySelector('i');
            
            if (input.type === 'password') {
                input.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else {
                input.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        });
    });
}

// Setup avatar upload
function setupAvatarUpload() {
    const avatarUploadBtn = document.getElementById('avatar-upload-btn');
    const avatarInput = document.getElementById('avatar-input');
    
    if (avatarUploadBtn && avatarInput) {
        avatarUploadBtn.addEventListener('click', function() {
            avatarInput.click();
        });
        
        avatarInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                uploadAvatar(file);
            }
        });
    }
}

// Upload avatar
async function uploadAvatar(file) {
    // Validate file
    if (!file.type.startsWith('image/')) {
        showNotification('Por favor, selecione uma imagem válida', 'error');
        return;
    }
    
    if (file.size > 5 * 1024 * 1024) { // 5MB limit
        showNotification('A imagem deve ter no máximo 5MB', 'error');
        return;
    }
    
    // Show loading
    showLoading(true);
    
    try {
        const formData = new FormData();
        formData.append('avatar', file);
        
        const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
        const response = await fetch('/api/upload-avatar', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });
        
        if (response.ok) {
            const result = await response.json();
            showNotification('Avatar atualizado com sucesso!', 'success');
            
            // Update avatar images
            const avatarImages = document.querySelectorAll('.profile-avatar, .user-avatar, #profile-avatar, #user-avatar');
            avatarImages.forEach(img => {
                img.src = result.avatarUrl + '?t=' + Date.now(); // Cache busting
            });
        } else {
            const error = await response.json();
            showNotification(error.message || 'Erro ao fazer upload da imagem', 'error');
        }
    } catch (error) {
        console.error('Avatar upload error:', error);
        showNotification('Erro de conexão. Tente novamente.', 'error');
    } finally {
        showLoading(false);
    }
}

// Load user profile
async function loadUserProfile() {
    if (!currentUser) return;
    
    // Fill personal information form
    const nameInput = document.getElementById('name');
    const emailInput = document.getElementById('email');
    const phoneInput = document.getElementById('phone');
    const bioInput = document.getElementById('bio');
    
    if (nameInput) nameInput.value = currentUser.name || '';
    if (emailInput) emailInput.value = currentUser.email || '';
    if (phoneInput && currentUser.phone) {
        // Extract phone number without country code
        const phone = currentUser.phone.replace(/^\+\d{1,3}/, '');
        phoneInput.value = formatPhoneNumber(phone);
    }
    if (bioInput) bioInput.value = currentUser.bio || '';
    
    // Store original form data
    storeOriginalFormData();
    
    // Load notification settings
    loadNotificationSettings();
}

// Update profile UI
function updateProfileUI(user) {
    // Update header information
    const profileName = document.getElementById('profile-name');
    const profileEmail = document.getElementById('profile-email');
    const userName = document.getElementById('user-name');
    
    if (profileName) profileName.textContent = user.name || 'Usuário';
    if (profileEmail) profileEmail.textContent = user.email || '';
    if (userName) userName.textContent = user.name || user.email || 'Usuário';
    
    // Update avatar
    const avatarImages = document.querySelectorAll('.profile-avatar, .user-avatar, #profile-avatar, #user-avatar');
    const avatarUrl = user.avatar || '/images/default-avatar.svg';
    avatarImages.forEach(img => {
        img.src = avatarUrl;
        img.alt = user.name || 'Avatar';
    });
    
    // Update stats (placeholder values)
    updateProfileStats();
}

// Update profile stats
function updateProfileStats() {
    // This would be populated with real data from the API
    const stats = document.querySelectorAll('.stat-number');
    if (stats.length >= 3) {
        stats[0].textContent = '0'; // Saved news
        stats[1].textContent = '0'; // Comments
        stats[2].textContent = calculateDaysActive(); // Days active
    }
}

// Calculate days active
function calculateDaysActive() {
    if (!currentUser || !currentUser.created_at) return '0';
    
    const createdDate = new Date(currentUser.created_at);
    const today = new Date();
    const diffTime = Math.abs(today - createdDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays.toString();
}

// Load saved news
async function loadSavedNews() {
    const savedNewsContainer = document.getElementById('saved-news');
    
    try {
        const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
        const response = await fetch('/api/saved-news', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const savedNews = await response.json();
            displaySavedNews(savedNews);
        }
    } catch (error) {
        console.error('Load saved news error:', error);
    }
}

// Display saved news
function displaySavedNews(newsArray) {
    const savedNewsContainer = document.getElementById('saved-news');
    
    if (!newsArray || newsArray.length === 0) {
        // Show empty state (already in HTML)
        return;
    }
    
    const newsHTML = newsArray.map(article => `
        <article class="saved-news-item">
            <img src="${article.imageUrl}" alt="${article.title}" class="saved-news-image">
            <div class="saved-news-content">
                <span class="news-category">${article.category}</span>
                <h3 class="saved-news-title">${article.title}</h3>
                <p class="saved-news-summary">${article.summary}</p>
                <div class="saved-news-actions">
                    <button class="btn btn-outline btn-sm" onclick="readNews(${article.id})">
                        <i class="fas fa-eye"></i> Ler
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="unsaveNews(${article.id})">
                        <i class="fas fa-trash"></i> Remover
                    </button>
                </div>
            </div>
        </article>
    `).join('');
    
    savedNewsContainer.innerHTML = newsHTML;
}

// Load user activity
async function loadUserActivity() {
    const activityContainer = document.getElementById('activity-timeline');
    
    try {
        const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
        const response = await fetch('/api/user-activity', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const activities = await response.json();
            displayUserActivity(activities);
        }
    } catch (error) {
        console.error('Load user activity error:', error);
    }
}

// Display user activity
function displayUserActivity(activities) {
    const activityContainer = document.getElementById('activity-timeline');
    
    if (!activities || activities.length === 0) {
        // Show empty state (already in HTML)
        return;
    }
    
    const activityHTML = activities.map(activity => `
        <div class="activity-item">
            <div class="activity-icon">
                <i class="fas fa-${getActivityIcon(activity.type)}"></i>
            </div>
            <div class="activity-content">
                <h4>${activity.title}</h4>
                <p>${activity.description}</p>
                <span class="activity-time">${formatActivityTime(activity.created_at)}</span>
            </div>
        </div>
    `).join('');
    
    activityContainer.innerHTML = activityHTML;
}

// Get activity icon based on type
function getActivityIcon(type) {
    const icons = {
        'login': 'sign-in-alt',
        'profile_update': 'user-edit',
        'password_change': 'key',
        'news_save': 'bookmark',
        'comment': 'comment'
    };
    return icons[type] || 'circle';
}

// Format activity time
function formatActivityTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
        return 'Ontem';
    } else if (diffDays < 7) {
        return `${diffDays} dias atrás`;
    } else {
        return date.toLocaleDateString('pt-BR');
    }
}

// Check connected accounts
async function checkConnectedAccounts() {
    try {
        const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
        const response = await fetch('/api/connected-accounts', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const accounts = await response.json();
            updateConnectedAccountsUI(accounts);
        }
    } catch (error) {
        console.error('Check connected accounts error:', error);
    }
}

// Update connected accounts UI
function updateConnectedAccountsUI(accounts) {
    const googleStatus = document.getElementById('google-status');
    const githubStatus = document.getElementById('github-status');
    const connectGoogleBtn = document.getElementById('connect-google');
    const connectGithubBtn = document.getElementById('connect-github');
    
    if (accounts.google) {
        if (googleStatus) googleStatus.textContent = 'Conectado';
        if (connectGoogleBtn) {
            connectGoogleBtn.textContent = 'Desconectar';
            connectGoogleBtn.onclick = () => disconnectAccount('google');
        }
    }
    
    if (accounts.github) {
        if (githubStatus) githubStatus.textContent = 'Conectado';
        if (connectGithubBtn) {
            connectGithubBtn.textContent = 'Desconectar';
            connectGithubBtn.onclick = () => disconnectAccount('github');
        }
    }
}

// Load notification settings
async function loadNotificationSettings() {
    try {
        const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
        const response = await fetch('/api/notification-settings', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const settings = await response.json();
            updateNotificationSettingsUI(settings);
        }
    } catch (error) {
        console.error('Load notification settings error:', error);
    }
}

// Update notification settings UI
function updateNotificationSettingsUI(settings) {
    const checkboxes = {
        'email-news': settings.email_news,
        'email-newsletter': settings.email_newsletter,
        'email-updates': settings.email_updates,
        'sms-security': settings.sms_security,
        'sms-breaking': settings.sms_breaking
    };
    
    Object.entries(checkboxes).forEach(([id, checked]) => {
        const checkbox = document.getElementById(id);
        if (checkbox) {
            checkbox.checked = checked;
        }
    });
}

// Utility functions
function storeOriginalFormData() {
    const personalForm = document.getElementById('personal-form');
    if (personalForm) {
        const formData = new FormData(personalForm);
        originalFormData = Object.fromEntries(formData.entries());
    }
}

function checkFormChanges() {
    const personalForm = document.getElementById('personal-form');
    const saveBtn = document.getElementById('save-personal');
    const cancelBtn = document.getElementById('cancel-personal');
    
    if (!personalForm) return;
    
    const currentFormData = new FormData(personalForm);
    const currentData = Object.fromEntries(currentFormData.entries());
    
    const hasChanges = Object.keys(originalFormData).some(key => 
        originalFormData[key] !== currentData[key]
    );
    
    if (saveBtn) saveBtn.disabled = !hasChanges;
    if (cancelBtn) cancelBtn.style.display = hasChanges ? 'inline-flex' : 'none';
}

function resetPersonalForm() {
    const personalForm = document.getElementById('personal-form');
    if (!personalForm) return;
    
    Object.entries(originalFormData).forEach(([key, value]) => {
        const input = personalForm.querySelector(`[name="${key}"]`);
        if (input) {
            input.value = value;
        }
    });
    
    checkFormChanges();
}

function formatPhoneNumber(phone) {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 11) {
        return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7)}`;
    } else if (cleaned.length === 10) {
        return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 6)}-${cleaned.slice(6)}`;
    }
    return phone;
}

function checkPasswordStrength(password) {
    const strengthIndicator = document.getElementById('password-strength');
    if (!strengthIndicator) return;
    
    const strength = calculatePasswordStrength(password);
    const strengthFill = strengthIndicator.querySelector('.strength-fill');
    const strengthText = strengthIndicator.querySelector('.strength-text');
    
    // Remove existing classes
    strengthIndicator.classList.remove('strength-weak', 'strength-medium', 'strength-strong');
    
    if (password.length === 0) {
        strengthText.textContent = 'Digite uma nova senha';
        return;
    }
    
    if (strength.score < 3) {
        strengthIndicator.classList.add('strength-weak');
        strengthText.textContent = 'Senha fraca';
    } else if (strength.score < 5) {
        strengthIndicator.classList.add('strength-medium');
        strengthText.textContent = 'Senha média';
    } else {
        strengthIndicator.classList.add('strength-strong');
        strengthText.textContent = 'Senha forte';
    }
}

function calculatePasswordStrength(password) {
    let score = 0;
    const checks = {
        length: password.length >= 8,
        lowercase: /[a-z]/.test(password),
        uppercase: /[A-Z]/.test(password),
        numbers: /\d/.test(password),
        symbols: /[^a-zA-Z0-9]/.test(password)
    };
    
    Object.values(checks).forEach(check => {
        if (check) score++;
    });
    
    return { score, checks };
}

function validatePasswordMatch() {
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-new-password').value;
    const confirmInput = document.getElementById('confirm-new-password');
    
    if (confirmPassword && newPassword !== confirmPassword) {
        confirmInput.classList.add('invalid');
        confirmInput.setCustomValidity('As senhas não coincidem');
    } else {
        confirmInput.classList.remove('invalid');
        confirmInput.setCustomValidity('');
    }
}

function showLoading(show = true) {
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) {
        if (show) {
            loadingOverlay.classList.remove('hidden');
        } else {
            loadingOverlay.classList.add('hidden');
        }
    }
}

function showNotification(message, type = 'info') {
    // Use the notification system from main.js
    if (typeof window.showNotification === 'function') {
        window.showNotification(message, type);
    } else {
        // Fallback alert
        alert(message);
    }
}

// Global functions for saved news actions
window.readNews = function(newsId) {
    // Open news in new tab or modal
    window.open(`/news/${newsId}`, '_blank');
};

window.unsaveNews = async function(newsId) {
    try {
        const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
        const response = await fetch(`/api/saved-news/${newsId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            showNotification('Notícia removida dos salvos', 'success');
            loadSavedNews(); // Reload saved news
        } else {
            showNotification('Erro ao remover notícia', 'error');
        }
    } catch (error) {
        console.error('Unsave news error:', error);
        showNotification('Erro de conexão', 'error');
    }
};

window.disconnectAccount = async function(provider) {
    try {
        const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
        const response = await fetch(`/api/disconnect/${provider}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            showNotification(`Conta ${provider} desconectada`, 'success');
            checkConnectedAccounts(); // Reload connected accounts
        } else {
            showNotification('Erro ao desconectar conta', 'error');
        }
    } catch (error) {
        console.error('Disconnect account error:', error);
        showNotification('Erro de conexão', 'error');
    }
};

