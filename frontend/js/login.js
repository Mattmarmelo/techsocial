// Login page specific JavaScript
document.addEventListener('DOMContentLoaded', function() {
    initializeLoginPage();
});

function initializeLoginPage() {
    setupEmailLoginForm();
    setupPhoneLoginForm();
    setupSocialLogin();
    setupTabSwitching();
}

// Setup email login form
function setupEmailLoginForm() {
    const emailForm = document.getElementById('email-login-form');
    const emailLoginBtn = document.getElementById('email-login-btn');
    
    if (emailForm) {
        emailForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const formData = new FormData(emailForm);
            const email = formData.get('email');
            const password = formData.get('password');
            const rememberMe = document.getElementById('remember-me').checked;
            
            // Validate form
            if (!email || !password) {
                authManager.showError('Por favor, preencha todos os campos');
                return;
            }
            
            if (!authManager.validateEmail({ target: { value: email } })) {
                authManager.showError('Digite um email válido');
                return;
            }
            
            // Show loading
            authManager.showLoading(true);
            authManager.hideMessages();
            
            // Disable button
            emailLoginBtn.disabled = true;
            emailLoginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Entrando...';
            
            try {
                const result = await authManager.loginWithEmail(email, password, rememberMe);
                
                if (result.success) {
                    authManager.showSuccess('Login realizado com sucesso!');
                    // Redirect will be handled by authManager.handleAuthSuccess
                } else {
                    authManager.showError(result.message || 'Erro ao fazer login');
                }
            } catch (error) {
                console.error('Login error:', error);
                authManager.showError('Erro de conexão. Tente novamente.');
            } finally {
                authManager.showLoading(false);
                emailLoginBtn.disabled = false;
                emailLoginBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Entrar';
            }
        });
    }
}

// Setup phone login form
function setupPhoneLoginForm() {
    const phoneForm = document.getElementById('phone-login-form');
    const sendSMSBtn = document.getElementById('send-sms-btn');
    const verifySMSBtn = document.getElementById('verify-sms-btn');
    const resendSMSBtn = document.getElementById('resend-sms');
    const smsVerification = document.getElementById('sms-verification');
    const phoneDisplay = document.getElementById('phone-display');
    
    if (phoneForm) {
        // Send SMS code
        phoneForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const countryCode = document.getElementById('country-code').value;
            const phoneNumber = document.getElementById('phone').value;
            const fullPhone = countryCode + phoneNumber.replace(/\D/g, '');
            
            // Validate phone number
            if (!phoneNumber || phoneNumber.replace(/\D/g, '').length < 10) {
                authManager.showError('Digite um número de celular válido');
                return;
            }
            
            // Show loading
            authManager.showLoading(true);
            authManager.hideMessages();
            
            // Disable button
            sendSMSBtn.disabled = true;
            sendSMSBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';
            
            try {
                const result = await authManager.sendSMSCode(fullPhone);
                
                if (result.success) {
                    authManager.showSuccess('Código SMS enviado com sucesso!');
                    
                    // Show SMS verification section
                    if (smsVerification) {
                        smsVerification.classList.remove('hidden');
                    }
                    
                    // Display phone number
                    if (phoneDisplay) {
                        phoneDisplay.textContent = fullPhone;
                    }
                    
                    // Start countdown timer
                    startSMSTimer();
                    
                    // Focus on SMS code input
                    const smsCodeInput = document.getElementById('sms-code');
                    if (smsCodeInput) {
                        smsCodeInput.focus();
                    }
                } else {
                    authManager.showError(result.message || 'Erro ao enviar SMS');
                }
            } catch (error) {
                console.error('SMS send error:', error);
                authManager.showError('Erro de conexão. Tente novamente.');
            } finally {
                authManager.showLoading(false);
                sendSMSBtn.disabled = false;
                sendSMSBtn.innerHTML = '<i class="fas fa-sms"></i> Enviar Código SMS';
            }
        });
        
        // Verify SMS code
        if (verifySMSBtn) {
            verifySMSBtn.addEventListener('click', async function() {
                const countryCode = document.getElementById('country-code').value;
                const phoneNumber = document.getElementById('phone').value;
                const fullPhone = countryCode + phoneNumber.replace(/\D/g, '');
                const smsCode = document.getElementById('sms-code').value;
                
                // Validate SMS code
                if (!smsCode || smsCode.length !== 6) {
                    authManager.showError('Digite o código de 6 dígitos');
                    return;
                }
                
                // Show loading
                authManager.showLoading(true);
                authManager.hideMessages();
                
                // Disable button
                verifySMSBtn.disabled = true;
                verifySMSBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verificando...';
                
                try {
                    const result = await authManager.verifySMSCode(fullPhone, smsCode);
                    
                    if (result.success) {
                        authManager.showSuccess('Login realizado com sucesso!');
                        stopSMSTimer();
                        // Redirect will be handled by authManager.handleAuthSuccess
                    } else {
                        authManager.showError(result.message || 'Código inválido');
                    }
                } catch (error) {
                    console.error('SMS verification error:', error);
                    authManager.showError('Erro de verificação. Tente novamente.');
                } finally {
                    authManager.showLoading(false);
                    verifySMSBtn.disabled = false;
                    verifySMSBtn.innerHTML = '<i class="fas fa-check"></i> Verificar Código';
                }
            });
        }
        
        // Resend SMS code
        if (resendSMSBtn) {
            resendSMSBtn.addEventListener('click', async function() {
                const countryCode = document.getElementById('country-code').value;
                const phoneNumber = document.getElementById('phone').value;
                const fullPhone = countryCode + phoneNumber.replace(/\D/g, '');
                
                // Show loading
                authManager.showLoading(true);
                authManager.hideMessages();
                
                try {
                    const result = await authManager.sendSMSCode(fullPhone);
                    
                    if (result.success) {
                        authManager.showSuccess('Novo código SMS enviado!');
                        startSMSTimer();
                    } else {
                        authManager.showError(result.message || 'Erro ao reenviar SMS');
                    }
                } catch (error) {
                    console.error('SMS resend error:', error);
                    authManager.showError('Erro de conexão. Tente novamente.');
                } finally {
                    authManager.showLoading(false);
                }
            });
        }
    }
    
    // Auto-format SMS code input
    const smsCodeInput = document.getElementById('sms-code');
    if (smsCodeInput) {
        smsCodeInput.addEventListener('input', function(e) {
            // Only allow numbers
            e.target.value = e.target.value.replace(/\D/g, '');
            
            // Auto-verify when 6 digits are entered
            if (e.target.value.length === 6 && verifySMSBtn) {
                verifySMSBtn.click();
            }
        });
        
        // Handle paste
        smsCodeInput.addEventListener('paste', function(e) {
            e.preventDefault();
            const paste = (e.clipboardData || window.clipboardData).getData('text');
            const numbers = paste.replace(/\D/g, '').substring(0, 6);
            e.target.value = numbers;
            
            if (numbers.length === 6 && verifySMSBtn) {
                setTimeout(() => verifySMSBtn.click(), 100);
            }
        });
    }
}

// Setup social login
function setupSocialLogin() {
    const googleLoginBtn = document.getElementById('google-login');
    const githubLoginBtn = document.getElementById('github-login');
    
    if (googleLoginBtn) {
        googleLoginBtn.addEventListener('click', function() {
            authManager.loginWithGoogle();
        });
    }
    
    if (githubLoginBtn) {
        githubLoginBtn.addEventListener('click', function() {
            authManager.loginWithGitHub();
        });
    }
}

// Setup tab switching
function setupTabSwitching() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const emailForm = document.getElementById('email-login-form');
    const phoneForm = document.getElementById('phone-login-form');
    
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            const targetTab = this.getAttribute('data-tab');
            
            // Remove active class from all tabs
            tabButtons.forEach(btn => btn.classList.remove('active'));
            // Add active class to clicked tab
            this.classList.add('active');
            
            // Hide all forms
            if (emailForm) emailForm.classList.add('hidden');
            if (phoneForm) phoneForm.classList.add('hidden');
            
            // Show target form
            if (targetTab === 'email' && emailForm) {
                emailForm.classList.remove('hidden');
                // Focus on email input
                const emailInput = document.getElementById('email');
                if (emailInput) emailInput.focus();
            } else if (targetTab === 'phone' && phoneForm) {
                phoneForm.classList.remove('hidden');
                // Focus on phone input
                const phoneInput = document.getElementById('phone');
                if (phoneInput) phoneInput.focus();
            }
            
            // Hide messages when switching tabs
            authManager.hideMessages();
        });
    });
}

// Handle URL parameters (for OAuth redirects)
function handleURLParameters() {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    const error = urlParams.get('error');
    
    if (token) {
        // Store token and redirect
        localStorage.setItem('authToken', token);
        authManager.showSuccess('Login realizado com sucesso!');
        setTimeout(() => {
            window.location.href = '/index.html';
        }, 1000);
    } else if (error) {
        authManager.showError('Erro na autenticação social. Tente novamente.');
    }
}

// Initialize URL parameter handling
handleURLParameters();

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Enter key on SMS code input
    if (e.key === 'Enter' && e.target.id === 'sms-code') {
        const verifySMSBtn = document.getElementById('verify-sms-btn');
        if (verifySMSBtn && !verifySMSBtn.disabled) {
            verifySMSBtn.click();
        }
    }
    
    // Escape key to close any modals or overlays
    if (e.key === 'Escape') {
        const loadingOverlay = document.getElementById('loading-overlay');
        if (loadingOverlay && !loadingOverlay.classList.contains('hidden')) {
            // Don't allow closing loading overlay with escape
            return;
        }
    }
    
    // Tab switching with Ctrl+1/2
    if (e.ctrlKey) {
        if (e.key === '1') {
            e.preventDefault();
            const emailTab = document.querySelector('[data-tab="email"]');
            if (emailTab) emailTab.click();
        } else if (e.key === '2') {
            e.preventDefault();
            const phoneTab = document.querySelector('[data-tab="phone"]');
            if (phoneTab) phoneTab.click();
        }
    }
});

// Auto-focus on first input when page loads
window.addEventListener('load', function() {
    const emailInput = document.getElementById('email');
    if (emailInput && !emailInput.value) {
        emailInput.focus();
    }
});

// Form persistence (save form data on input)
function setupFormPersistence() {
    const inputs = document.querySelectorAll('input[type="email"], input[type="tel"]');
    
    inputs.forEach(input => {
        // Load saved value
        const savedValue = localStorage.getItem(`login_${input.id}`);
        if (savedValue && !input.value) {
            input.value = savedValue;
        }
        
        // Save value on input
        input.addEventListener('input', function() {
            if (this.value) {
                localStorage.setItem(`login_${this.id}`, this.value);
            } else {
                localStorage.removeItem(`login_${this.id}`);
            }
        });
    });
}

// Initialize form persistence
setupFormPersistence();

// Clear form persistence on successful login
function clearFormPersistence() {
    localStorage.removeItem('login_email');
    localStorage.removeItem('login_phone');
}

// Add to successful login handler
const originalHandleAuthSuccess = authManager.handleAuthSuccess;
authManager.handleAuthSuccess = function(data, rememberMe) {
    clearFormPersistence();
    originalHandleAuthSuccess.call(this, data, rememberMe);
};

