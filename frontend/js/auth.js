// Authentication JavaScript for SocialTech
class AuthManager {
    constructor() {
        this.apiBase = '';
        this.token = localStorage.getItem('authToken');
        this.user = null;
        
        this.init();
    }
    
    init() {
        this.setupPasswordToggles();
        this.setupFormValidation();
        this.checkExistingAuth();
    }
    
    // Setup password visibility toggles
    setupPasswordToggles() {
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
    
    // Setup form validation
    setupFormValidation() {
        // Password strength indicator
        const passwordInput = document.getElementById('password');
        if (passwordInput) {
            passwordInput.addEventListener('input', this.checkPasswordStrength.bind(this));
        }
        
        // Confirm password validation
        const confirmPasswordInput = document.getElementById('confirm-password');
        if (confirmPasswordInput) {
            confirmPasswordInput.addEventListener('input', this.validatePasswordMatch.bind(this));
        }
        
        // Phone number formatting
        const phoneInput = document.getElementById('phone');
        if (phoneInput) {
            phoneInput.addEventListener('input', this.formatPhoneNumber.bind(this));
        }
        
        // Email validation
        const emailInput = document.getElementById('email');
        if (emailInput) {
            emailInput.addEventListener('blur', this.validateEmail.bind(this));
        }
    }
    
    // Check for existing authentication
    checkExistingAuth() {
        if (this.token) {
            this.validateToken(this.token)
                .then(user => {
                    this.user = user;
                    this.redirectIfAuthenticated();
                })
                .catch(() => {
                    localStorage.removeItem('authToken');
                    this.token = null;
                });
        }
    }
    
    // Redirect if user is already authenticated
    redirectIfAuthenticated() {
        const currentPage = window.location.pathname;
        const authPages = ['/login.html', '/register.html', '/forgot-password.html'];
        
        if (authPages.some(page => currentPage.includes(page))) {
            window.location.href = '/index.html';
        }
    }
    
    // Validate authentication token
    async validateToken(token) {
        const response = await fetch(`${this.apiBase}/api/profile`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            return await response.json();
        } else {
            throw new Error('Invalid token');
        }
    }
    
    // Login with email and password
    async loginWithEmail(email, password, rememberMe = false) {
        try {
            const response = await fetch(`${this.apiBase}/api/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                this.handleAuthSuccess(data, rememberMe);
                return { success: true, user: data.user };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, message: 'Erro de conexão. Tente novamente.' };
        }
    }
    
    // Register new user
    async register(userData) {
        try {
            const response = await fetch(`${this.apiBase}/api/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(userData)
            });
            
            const data = await response.json();
            
            if (response.ok) {
                return { success: true, user: data.user, token: data.token };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error('Registration error:', error);
            return { success: false, message: 'Erro de conexão. Tente novamente.' };
        }
    }
    
    // Send SMS verification code
    async sendSMSCode(phone) {
        try {
            const response = await fetch(`${this.apiBase}/api/auth/sms/send`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ phone })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                return { success: true, message: data.message };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error('SMS send error:', error);
            return { success: false, message: 'Erro ao enviar SMS. Tente novamente.' };
        }
    }
    
    // Verify SMS code
    async verifySMSCode(phone, code) {
        try {
            const response = await fetch(`${this.apiBase}/api/auth/sms/verify`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ phone, code })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                this.handleAuthSuccess(data);
                return { success: true, user: data.user };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error('SMS verification error:', error);
            return { success: false, message: 'Erro de verificação. Tente novamente.' };
        }
    }
    
    // Forgot password
    async forgotPassword(email, method = 'email') {
        try {
            const response = await fetch(`${this.apiBase}/api/forgot-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, method })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                return { success: true, message: data.message };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error('Forgot password error:', error);
            return { success: false, message: 'Erro de conexão. Tente novamente.' };
        }
    }
    
    // Reset password
    async resetPassword(token, newPassword) {
        try {
            const response = await fetch(`${this.apiBase}/api/reset-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ token, newPassword })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                return { success: true, message: data.message };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error('Reset password error:', error);
            return { success: false, message: 'Erro de conexão. Tente novamente.' };
        }
    }
    
    // Handle successful authentication
    handleAuthSuccess(data, rememberMe = false) {
        this.token = data.token;
        this.user = data.user;
        
        // Store token
        if (rememberMe) {
            localStorage.setItem('authToken', this.token);
        } else {
            sessionStorage.setItem('authToken', this.token);
        }
        
        // Redirect to main page
        setTimeout(() => {
            window.location.href = '/index.html';
        }, 1000);
    }
    
    // Logout
    async logout() {
        try {
            await fetch(`${this.apiBase}/api/logout`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            this.token = null;
            this.user = null;
            localStorage.removeItem('authToken');
            sessionStorage.removeItem('authToken');
            window.location.href = '/login.html';
        }
    }
    
    // Social authentication (Google)
    loginWithGoogle() {
        window.location.href = `${this.apiBase}/auth/google`;
    }
    
    // Social authentication (GitHub)
    loginWithGitHub() {
        window.location.href = `${this.apiBase}/auth/github`;
    }
    
    // Password strength checker
    checkPasswordStrength(event) {
        const password = event.target.value;
        const strengthIndicator = document.getElementById('password-strength');
        
        if (!strengthIndicator) return;
        
        const strength = this.calculatePasswordStrength(password);
        const strengthFill = strengthIndicator.querySelector('.strength-fill');
        const strengthText = strengthIndicator.querySelector('.strength-text');
        
        // Remove existing classes
        strengthIndicator.classList.remove('strength-weak', 'strength-medium', 'strength-strong');
        
        if (password.length === 0) {
            strengthText.textContent = 'Digite uma senha';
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
    
    // Calculate password strength
    calculatePasswordStrength(password) {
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
    
    // Validate password match
    validatePasswordMatch(event) {
        const confirmPassword = event.target.value;
        const password = document.getElementById('password').value;
        const input = event.target;
        
        if (confirmPassword && password !== confirmPassword) {
            input.setCustomValidity('As senhas não coincidem');
            input.classList.add('invalid');
        } else {
            input.setCustomValidity('');
            input.classList.remove('invalid');
        }
    }
    
    // Format phone number
    formatPhoneNumber(event) {
        let value = event.target.value.replace(/\D/g, '');
        
        if (value.length <= 11) {
            value = value.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
            value = value.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
            value = value.replace(/(\d{2})(\d{4})/, '($1) $2');
            value = value.replace(/(\d{2})/, '($1');
        }
        
        event.target.value = value;
    }
    
    // Validate email
    validateEmail(event) {
        const email = event.target.value;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const input = event.target;
        
        if (email && !emailRegex.test(email)) {
            input.setCustomValidity('Digite um email válido');
            input.classList.add('invalid');
        } else {
            input.setCustomValidity('');
            input.classList.remove('invalid');
        }
    }
    
    // Show loading state
    showLoading(show = true) {
        const loadingOverlay = document.getElementById('loading-overlay');
        if (loadingOverlay) {
            if (show) {
                loadingOverlay.classList.remove('hidden');
            } else {
                loadingOverlay.classList.add('hidden');
            }
        }
    }
    
    // Show error message
    showError(message) {
        const errorElement = document.getElementById('error-message');
        const errorText = document.getElementById('error-text');
        
        if (errorElement && errorText) {
            errorText.textContent = message;
            errorElement.classList.remove('hidden');
            
            // Hide after 5 seconds
            setTimeout(() => {
                errorElement.classList.add('hidden');
            }, 5000);
        }
    }
    
    // Show success message
    showSuccess(message) {
        const successElement = document.getElementById('success-message');
        const successText = document.getElementById('success-text');
        
        if (successElement && successText) {
            successText.textContent = message;
            successElement.classList.remove('hidden');
            
            // Hide after 5 seconds
            setTimeout(() => {
                successElement.classList.add('hidden');
            }, 5000);
        }
    }
    
    // Hide all messages
    hideMessages() {
        const errorElement = document.getElementById('error-message');
        const successElement = document.getElementById('success-message');
        
        if (errorElement) errorElement.classList.add('hidden');
        if (successElement) successElement.classList.add('hidden');
    }
}

// Initialize AuthManager
const authManager = new AuthManager();

// Tab switching functionality
document.addEventListener('DOMContentLoaded', function() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const forms = document.querySelectorAll('.auth-form');
    
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            const targetTab = this.getAttribute('data-tab');
            
            // Remove active class from all tabs
            tabButtons.forEach(btn => btn.classList.remove('active'));
            // Add active class to clicked tab
            this.classList.add('active');
            
            // Hide all forms
            forms.forEach(form => form.classList.add('hidden'));
            
            // Show target form
            const targetForm = document.getElementById(`${targetTab}-login-form`);
            if (targetForm) {
                targetForm.classList.remove('hidden');
            }
        });
    });
});

// SMS countdown timer
class SMSTimer {
    constructor(duration = 60) {
        this.duration = duration;
        this.remaining = duration;
        this.timer = null;
        this.countdownElement = document.getElementById('countdown');
        this.resendButton = document.getElementById('resend-sms');
    }
    
    start() {
        this.remaining = this.duration;
        this.updateDisplay();
        
        if (this.resendButton) {
            this.resendButton.disabled = true;
        }
        
        this.timer = setInterval(() => {
            this.remaining--;
            this.updateDisplay();
            
            if (this.remaining <= 0) {
                this.stop();
            }
        }, 1000);
    }
    
    stop() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        
        if (this.resendButton) {
            this.resendButton.disabled = false;
        }
        
        if (this.countdownElement) {
            this.countdownElement.textContent = '';
        }
    }
    
    updateDisplay() {
        if (this.countdownElement) {
            this.countdownElement.textContent = this.remaining > 0 ? `(${this.remaining}s)` : '';
        }
    }
}

// Global SMS timer instance
let smsTimer = null;

// Utility functions for auth pages
function startSMSTimer() {
    if (smsTimer) {
        smsTimer.stop();
    }
    smsTimer = new SMSTimer(60);
    smsTimer.start();
}

function stopSMSTimer() {
    if (smsTimer) {
        smsTimer.stop();
    }
}

// Add custom CSS for form validation
const validationCSS = `
    .form-input.invalid {
        border-color: #ef4444;
        box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.1);
    }
    
    .form-input.valid {
        border-color: #10b981;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.1);
    }
    
    .form-help {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 8px;
        font-size: 12px;
        color: #6b7280;
    }
    
    .verification-icon {
        text-align: center;
        margin-bottom: 24px;
    }
    
    .verification-icon i {
        font-size: 48px;
        color: #6366f1;
    }
    
    .email-verification {
        text-align: center;
        padding: 32px;
    }
    
    .email-verification h3 {
        font-size: 24px;
        font-weight: 600;
        color: #111827;
        margin-bottom: 16px;
    }
    
    .email-verification p {
        color: #6b7280;
        margin-bottom: 16px;
        line-height: 1.6;
    }
    
    .verification-help {
        font-size: 14px;
        margin-bottom: 24px;
    }
    
    .email-verification.hidden {
        display: none;
    }
`;

// Add validation styles to head
const validationStyle = document.createElement('style');
validationStyle.textContent = validationCSS;
document.head.appendChild(validationStyle);

