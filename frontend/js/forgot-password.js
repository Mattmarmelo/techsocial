// Forgot Password page specific JavaScript
document.addEventListener('DOMContentLoaded', function() {
    initializeForgotPasswordPage();
});

let currentUserData = null;

function initializeForgotPasswordPage() {
    setupForgotPasswordForm();
    setupRecoveryMethods();
    setupResendFunctionality();
}

// Setup forgot password form
function setupForgotPasswordForm() {
    const forgotPasswordForm = document.getElementById('forgot-password-form');
    const checkEmailBtn = document.getElementById('check-email-btn');
    
    if (forgotPasswordForm) {
        forgotPasswordForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const email = document.getElementById('email').value.trim();
            
            // Validate email
            if (!email) {
                authManager.showError('Digite seu email');
                return;
            }
            
            if (!isValidEmail(email)) {
                authManager.showError('Digite um email válido');
                return;
            }
            
            // Show loading
            authManager.showLoading(true);
            authManager.hideMessages();
            
            // Disable button
            checkEmailBtn.disabled = true;
            checkEmailBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verificando...';
            
            try {
                // Check if user exists and get recovery options
                const response = await fetch('/api/check-user', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ email })
                });
                
                const data = await response.json();
                
                if (response.ok && data.exists) {
                    currentUserData = data.user;
                    showRecoveryMethods(data.user);
                } else {
                    authManager.showError('Email não encontrado em nossa base de dados');
                }
            } catch (error) {
                console.error('Check user error:', error);
                authManager.showError('Erro de conexão. Tente novamente.');
            } finally {
                authManager.showLoading(false);
                checkEmailBtn.disabled = false;
                checkEmailBtn.innerHTML = '<i class="fas fa-search"></i> Verificar Email';
            }
        });
    }
}

// Show recovery methods
function showRecoveryMethods(userData) {
    const forgotPasswordForm = document.getElementById('forgot-password-form');
    const recoveryMethods = document.getElementById('recovery-methods');
    const accountEmail = document.getElementById('account-email');
    const emailDisplay = document.getElementById('email-display');
    const phoneDisplay = document.getElementById('phone-display');
    const emailMethod = document.getElementById('email-method');
    const smsMethod = document.getElementById('sms-method');
    
    // Hide form and show methods
    if (forgotPasswordForm) {
        forgotPasswordForm.classList.add('hidden');
    }
    
    if (recoveryMethods) {
        recoveryMethods.classList.remove('hidden');
    }
    
    // Update displays
    if (accountEmail) {
        accountEmail.textContent = userData.email;
    }
    
    if (emailDisplay) {
        emailDisplay.textContent = maskEmail(userData.email);
    }
    
    if (phoneDisplay && userData.phone) {
        phoneDisplay.textContent = maskPhone(userData.phone);
    }
    
    // Show/hide methods based on available options
    if (emailMethod) {
        emailMethod.style.display = 'flex';
    }
    
    if (smsMethod) {
        if (userData.phone) {
            smsMethod.style.display = 'flex';
        } else {
            smsMethod.style.display = 'none';
        }
    }
}

// Setup recovery methods
function setupRecoveryMethods() {
    const emailMethod = document.getElementById('email-method');
    const smsMethod = document.getElementById('sms-method');
    
    if (emailMethod) {
        emailMethod.addEventListener('click', function() {
            sendRecoveryLink('email');
        });
    }
    
    if (smsMethod) {
        smsMethod.addEventListener('click', function() {
            sendRecoveryLink('sms');
        });
    }
}

// Send recovery link
async function sendRecoveryLink(method) {
    if (!currentUserData) return;
    
    // Show loading
    authManager.showLoading(true);
    authManager.hideMessages();
    
    try {
        const result = await authManager.forgotPassword(currentUserData.email, method);
        
        if (result.success) {
            showRecoveryConfirmation(method);
        } else {
            authManager.showError(result.message || 'Erro ao enviar link de recuperação');
        }
    } catch (error) {
        console.error('Send recovery error:', error);
        authManager.showError('Erro de conexão. Tente novamente.');
    } finally {
        authManager.showLoading(false);
    }
}

// Show recovery confirmation
function showRecoveryConfirmation(method) {
    const recoveryMethods = document.getElementById('recovery-methods');
    const recoveryConfirmation = document.getElementById('recovery-confirmation');
    const confirmationMessage = document.getElementById('confirmation-message');
    
    // Hide methods and show confirmation
    if (recoveryMethods) {
        recoveryMethods.classList.add('hidden');
    }
    
    if (recoveryConfirmation) {
        recoveryConfirmation.classList.remove('hidden');
    }
    
    // Update message based on method
    if (confirmationMessage) {
        if (method === 'email') {
            confirmationMessage.textContent = 'Enviamos um link de recuperação para seu email. Verifique sua caixa de entrada e siga as instruções para redefinir sua senha.';
        } else if (method === 'sms') {
            confirmationMessage.textContent = 'Enviamos um código de recuperação para seu celular. Use o código para redefinir sua senha.';
        }
    }
    
    // Store method for resend functionality
    window.currentRecoveryMethod = method;
}

// Setup resend functionality
function setupResendFunctionality() {
    const resendRecoveryBtn = document.getElementById('resend-recovery');
    
    if (resendRecoveryBtn) {
        resendRecoveryBtn.addEventListener('click', async function() {
            if (!currentUserData || !window.currentRecoveryMethod) return;
            
            this.disabled = true;
            this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Reenviando...';
            
            try {
                const result = await authManager.forgotPassword(currentUserData.email, window.currentRecoveryMethod);
                
                if (result.success) {
                    authManager.showSuccess('Link de recuperação reenviado!');
                } else {
                    authManager.showError(result.message || 'Erro ao reenviar link');
                }
            } catch (error) {
                console.error('Resend recovery error:', error);
                authManager.showError('Erro de conexão. Tente novamente.');
            } finally {
                this.disabled = false;
                this.innerHTML = '<i class="fas fa-redo"></i> Reenviar';
            }
        });
    }
}

// Utility functions
function maskEmail(email) {
    const [username, domain] = email.split('@');
    const maskedUsername = username.length > 2 
        ? username[0] + '*'.repeat(username.length - 2) + username[username.length - 1]
        : username;
    return `${maskedUsername}@${domain}`;
}

function maskPhone(phone) {
    if (!phone) return '';
    
    // Remove country code and format
    const cleanPhone = phone.replace(/^\+\d{1,3}/, '').replace(/\D/g, '');
    
    if (cleanPhone.length >= 10) {
        const masked = cleanPhone.substring(0, 2) + '*'.repeat(cleanPhone.length - 4) + cleanPhone.substring(cleanPhone.length - 2);
        return `(**) ${masked.substring(2, 7)}-${masked.substring(7)}`;
    }
    
    return phone;
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Handle URL parameters (for reset password tokens)
function handleURLParameters() {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    const success = urlParams.get('success');
    const error = urlParams.get('error');
    
    if (token) {
        // Redirect to reset password page
        window.location.href = `/reset-password.html?token=${token}`;
    } else if (success === 'true') {
        authManager.showSuccess('Senha redefinida com sucesso! Você pode fazer login agora.');
        setTimeout(() => {
            window.location.href = '/login.html';
        }, 3000);
    } else if (error) {
        if (error === 'invalid_token') {
            authManager.showError('Link de recuperação inválido ou expirado');
        } else if (error === 'token_expired') {
            authManager.showError('Link de recuperação expirado. Solicite um novo link.');
        } else {
            authManager.showError('Erro na recuperação de senha. Tente novamente.');
        }
    }
}

// Initialize URL parameter handling
handleURLParameters();

// Auto-focus on email input
window.addEventListener('load', function() {
    const emailInput = document.getElementById('email');
    if (emailInput && !emailInput.value) {
        emailInput.focus();
    }
});

// Form persistence
function setupFormPersistence() {
    const emailInput = document.getElementById('email');
    
    if (emailInput) {
        // Load saved value
        const savedEmail = localStorage.getItem('forgot_password_email');
        if (savedEmail && !emailInput.value) {
            emailInput.value = savedEmail;
        }
        
        // Save value on input
        emailInput.addEventListener('input', function() {
            if (this.value) {
                localStorage.setItem('forgot_password_email', this.value);
            } else {
                localStorage.removeItem('forgot_password_email');
            }
        });
    }
}

// Initialize form persistence
setupFormPersistence();

// Clear form persistence on successful submission
function clearFormPersistence() {
    localStorage.removeItem('forgot_password_email');
}

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Escape key to go back
    if (e.key === 'Escape') {
        const recoveryMethods = document.getElementById('recovery-methods');
        const recoveryConfirmation = document.getElementById('recovery-confirmation');
        const forgotPasswordForm = document.getElementById('forgot-password-form');
        
        if (!recoveryMethods.classList.contains('hidden')) {
            // Go back to email form
            recoveryMethods.classList.add('hidden');
            forgotPasswordForm.classList.remove('hidden');
        } else if (!recoveryConfirmation.classList.contains('hidden')) {
            // Go back to methods
            recoveryConfirmation.classList.add('hidden');
            recoveryMethods.classList.remove('hidden');
        }
    }
});

// Add back button functionality
function addBackButtons() {
    const recoveryMethods = document.getElementById('recovery-methods');
    const recoveryConfirmation = document.getElementById('recovery-confirmation');
    
    if (recoveryMethods && !recoveryMethods.querySelector('.back-btn')) {
        const backBtn = document.createElement('button');
        backBtn.className = 'btn btn-outline back-btn';
        backBtn.innerHTML = '<i class="fas fa-arrow-left"></i> Voltar';
        backBtn.addEventListener('click', function() {
            recoveryMethods.classList.add('hidden');
            document.getElementById('forgot-password-form').classList.remove('hidden');
        });
        
        recoveryMethods.insertBefore(backBtn, recoveryMethods.firstChild);
    }
    
    if (recoveryConfirmation && !recoveryConfirmation.querySelector('.back-btn-confirmation')) {
        const backBtn = document.createElement('button');
        backBtn.className = 'btn btn-outline back-btn-confirmation';
        backBtn.innerHTML = '<i class="fas fa-arrow-left"></i> Escolher outro método';
        backBtn.addEventListener('click', function() {
            recoveryConfirmation.classList.add('hidden');
            recoveryMethods.classList.remove('hidden');
        });
        
        const confirmationActions = recoveryConfirmation.querySelector('.confirmation-actions');
        if (confirmationActions) {
            confirmationActions.insertBefore(backBtn, confirmationActions.firstChild);
        }
    }
}

// Initialize back buttons
addBackButtons();

