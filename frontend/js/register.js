// Register page specific JavaScript
document.addEventListener('DOMContentLoaded', function() {
    initializeRegisterPage();
});

function initializeRegisterPage() {
    setupRegisterForm();
    setupSocialRegister();
    setupPasswordValidation();
    setupFormValidation();
}

// Setup register form
function setupRegisterForm() {
    const registerForm = document.getElementById('register-form');
    const registerBtn = document.getElementById('register-btn');
    
    if (registerForm) {
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            // Validate form before submission
            if (!validateRegisterForm()) {
                return;
            }
            
            const formData = new FormData(registerForm);
            const userData = {
                name: formData.get('name'),
                email: formData.get('email'),
                phone: formData.get('phone') ? 
                    document.getElementById('country-code').value + formData.get('phone').replace(/\D/g, '') : 
                    null,
                password: formData.get('password')
            };
            
            // Show loading
            authManager.showLoading(true);
            authManager.hideMessages();
            
            // Disable button
            registerBtn.disabled = true;
            registerBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Criando conta...';
            
            try {
                const result = await authManager.register(userData);
                
                if (result.success) {
                    // Show email verification section
                    showEmailVerification(userData.email);
                    authManager.showSuccess('Conta criada com sucesso! Verifique seu email.');
                } else {
                    authManager.showError(result.message || 'Erro ao criar conta');
                }
            } catch (error) {
                console.error('Registration error:', error);
                authManager.showError('Erro de conexão. Tente novamente.');
            } finally {
                authManager.showLoading(false);
                registerBtn.disabled = false;
                registerBtn.innerHTML = '<i class="fas fa-user-plus"></i> Criar Conta';
            }
        });
    }
}

// Validate register form
function validateRegisterForm() {
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm-password').value;
    const termsAccepted = document.getElementById('terms').checked;
    
    // Name validation
    if (!name || name.length < 2) {
        authManager.showError('Digite seu nome completo');
        document.getElementById('name').focus();
        return false;
    }
    
    // Email validation
    if (!email) {
        authManager.showError('Digite seu email');
        document.getElementById('email').focus();
        return false;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        authManager.showError('Digite um email válido');
        document.getElementById('email').focus();
        return false;
    }
    
    // Password validation
    if (!password) {
        authManager.showError('Digite uma senha');
        document.getElementById('password').focus();
        return false;
    }
    
    const passwordStrength = authManager.calculatePasswordStrength(password);
    if (passwordStrength.score < 3) {
        authManager.showError('Sua senha é muito fraca. Use pelo menos 8 caracteres com letras maiúsculas, minúsculas e números.');
        document.getElementById('password').focus();
        return false;
    }
    
    // Confirm password validation
    if (password !== confirmPassword) {
        authManager.showError('As senhas não coincidem');
        document.getElementById('confirm-password').focus();
        return false;
    }
    
    // Terms validation
    if (!termsAccepted) {
        authManager.showError('Você deve aceitar os Termos de Uso e Política de Privacidade');
        document.getElementById('terms').focus();
        return false;
    }
    
    return true;
}

// Setup social register
function setupSocialRegister() {
    const googleRegisterBtn = document.getElementById('google-register');
    const githubRegisterBtn = document.getElementById('github-register');
    
    if (googleRegisterBtn) {
        googleRegisterBtn.addEventListener('click', function() {
            authManager.loginWithGoogle();
        });
    }
    
    if (githubRegisterBtn) {
        githubRegisterBtn.addEventListener('click', function() {
            authManager.loginWithGitHub();
        });
    }
}

// Setup password validation
function setupPasswordValidation() {
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirm-password');
    
    if (passwordInput) {
        passwordInput.addEventListener('input', function() {
            // Update password strength indicator
            authManager.checkPasswordStrength({ target: passwordInput });
            
            // Validate confirm password if it has value
            if (confirmPasswordInput && confirmPasswordInput.value) {
                validatePasswordMatch();
            }
        });
    }
    
    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('input', validatePasswordMatch);
        confirmPasswordInput.addEventListener('blur', validatePasswordMatch);
    }
}

// Validate password match
function validatePasswordMatch() {
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm-password').value;
    const confirmPasswordInput = document.getElementById('confirm-password');
    
    if (confirmPassword) {
        if (password === confirmPassword) {
            confirmPasswordInput.classList.remove('invalid');
            confirmPasswordInput.classList.add('valid');
            confirmPasswordInput.setCustomValidity('');
        } else {
            confirmPasswordInput.classList.remove('valid');
            confirmPasswordInput.classList.add('invalid');
            confirmPasswordInput.setCustomValidity('As senhas não coincidem');
        }
    }
}

// Setup form validation
function setupFormValidation() {
    // Real-time email validation
    const emailInput = document.getElementById('email');
    if (emailInput) {
        emailInput.addEventListener('blur', function() {
            const email = this.value.trim();
            if (email) {
                validateEmailAvailability(email);
            }
        });
        
        emailInput.addEventListener('input', function() {
            // Remove validation classes while typing
            this.classList.remove('valid', 'invalid');
        });
    }
    
    // Real-time name validation
    const nameInput = document.getElementById('name');
    if (nameInput) {
        nameInput.addEventListener('input', function() {
            const name = this.value.trim();
            if (name.length >= 2) {
                this.classList.remove('invalid');
                this.classList.add('valid');
            } else if (name.length > 0) {
                this.classList.remove('valid');
                this.classList.add('invalid');
            } else {
                this.classList.remove('valid', 'invalid');
            }
        });
    }
    
    // Phone number validation
    const phoneInput = document.getElementById('phone');
    if (phoneInput) {
        phoneInput.addEventListener('input', function() {
            const phone = this.value.replace(/\D/g, '');
            if (phone.length >= 10) {
                this.classList.remove('invalid');
                this.classList.add('valid');
            } else if (phone.length > 0) {
                this.classList.remove('valid');
                this.classList.add('invalid');
            } else {
                this.classList.remove('valid', 'invalid');
            }
        });
    }
}

// Validate email availability
async function validateEmailAvailability(email) {
    const emailInput = document.getElementById('email');
    
    try {
        const response = await fetch('/api/check-email', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            if (data.available) {
                emailInput.classList.remove('invalid');
                emailInput.classList.add('valid');
            } else {
                emailInput.classList.remove('valid');
                emailInput.classList.add('invalid');
                authManager.showError('Este email já está em uso');
            }
        }
    } catch (error) {
        console.error('Email validation error:', error);
        // Don't show error for network issues during validation
    }
}

// Show email verification section
function showEmailVerification(email) {
    const registerForm = document.getElementById('register-form');
    const emailVerification = document.getElementById('email-verification');
    const emailDisplay = document.getElementById('email-display');
    
    if (registerForm) {
        registerForm.classList.add('hidden');
    }
    
    if (emailVerification) {
        emailVerification.classList.remove('hidden');
    }
    
    if (emailDisplay) {
        emailDisplay.textContent = email;
    }
    
    // Setup resend verification
    setupResendVerification(email);
}

// Setup resend verification
function setupResendVerification(email) {
    const resendBtn = document.getElementById('resend-verification');
    
    if (resendBtn) {
        resendBtn.addEventListener('click', async function() {
            this.disabled = true;
            this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Reenviando...';
            
            try {
                const response = await fetch('/api/resend-verification', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ email })
                });
                
                if (response.ok) {
                    authManager.showSuccess('Email de verificação reenviado!');
                } else {
                    authManager.showError('Erro ao reenviar email');
                }
            } catch (error) {
                console.error('Resend verification error:', error);
                authManager.showError('Erro de conexão. Tente novamente.');
            } finally {
                this.disabled = false;
                this.innerHTML = '<i class="fas fa-paper-plane"></i> Reenviar Email';
            }
        });
    }
}

// Handle URL parameters (for OAuth redirects and email verification)
function handleURLParameters() {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    const verified = urlParams.get('verified');
    const error = urlParams.get('error');
    
    if (token) {
        // Store token and redirect
        localStorage.setItem('authToken', token);
        authManager.showSuccess('Conta criada com sucesso!');
        setTimeout(() => {
            window.location.href = '/index.html';
        }, 1000);
    } else if (verified === 'true') {
        authManager.showSuccess('Email verificado com sucesso! Você pode fazer login agora.');
        setTimeout(() => {
            window.location.href = '/login.html';
        }, 2000);
    } else if (error) {
        if (error === 'email_not_verified') {
            authManager.showError('Verifique seu email antes de fazer login');
        } else {
            authManager.showError('Erro na autenticação. Tente novamente.');
        }
    }
}

// Initialize URL parameter handling
handleURLParameters();

// Form auto-save (save progress)
function setupFormAutoSave() {
    const inputs = document.querySelectorAll('#register-form input[type="text"], #register-form input[type="email"], #register-form input[type="tel"]');
    
    inputs.forEach(input => {
        // Load saved value
        const savedValue = localStorage.getItem(`register_${input.id}`);
        if (savedValue && !input.value) {
            input.value = savedValue;
        }
        
        // Save value on input
        input.addEventListener('input', function() {
            if (this.value) {
                localStorage.setItem(`register_${this.id}`, this.value);
            } else {
                localStorage.removeItem(`register_${this.id}`);
            }
        });
    });
}

// Clear form auto-save
function clearFormAutoSave() {
    localStorage.removeItem('register_name');
    localStorage.removeItem('register_email');
    localStorage.removeItem('register_phone');
}

// Initialize form auto-save
setupFormAutoSave();

// Clear auto-save on successful registration
const originalRegister = authManager.register;
authManager.register = async function(userData) {
    const result = await originalRegister.call(this, userData);
    if (result.success) {
        clearFormAutoSave();
    }
    return result;
};

// Keyboard shortcuts and accessibility
document.addEventListener('keydown', function(e) {
    // Escape key to clear current field
    if (e.key === 'Escape' && e.target.tagName === 'INPUT') {
        e.target.value = '';
        e.target.classList.remove('valid', 'invalid');
    }
    
    // Ctrl+Enter to submit form
    if (e.ctrlKey && e.key === 'Enter') {
        const registerBtn = document.getElementById('register-btn');
        if (registerBtn && !registerBtn.disabled) {
            registerBtn.click();
        }
    }
});

// Auto-focus on first empty input
window.addEventListener('load', function() {
    const inputs = document.querySelectorAll('#register-form input[required]');
    for (let input of inputs) {
        if (!input.value) {
            input.focus();
            break;
        }
    }
});

// Password visibility toggle enhancement
function enhancePasswordToggles() {
    const passwordToggles = document.querySelectorAll('.password-toggle');
    
    passwordToggles.forEach(toggle => {
        const input = toggle.parentElement.querySelector('input');
        
        // Add keyboard shortcut (Ctrl+Shift+H)
        input.addEventListener('keydown', function(e) {
            if (e.ctrlKey && e.shiftKey && e.key === 'H') {
                e.preventDefault();
                toggle.click();
            }
        });
        
        // Add tooltip
        toggle.title = 'Mostrar/Ocultar senha (Ctrl+Shift+H)';
    });
}

// Initialize password toggle enhancements
enhancePasswordToggles();

// Form progress indicator
function setupFormProgress() {
    const requiredInputs = document.querySelectorAll('#register-form input[required]');
    const progressBar = createProgressBar();
    
    if (progressBar) {
        requiredInputs.forEach(input => {
            input.addEventListener('input', updateProgress);
            input.addEventListener('blur', updateProgress);
        });
    }
    
    function updateProgress() {
        let filledInputs = 0;
        requiredInputs.forEach(input => {
            if (input.type === 'checkbox') {
                if (input.checked) filledInputs++;
            } else {
                if (input.value.trim()) filledInputs++;
            }
        });
        
        const progress = (filledInputs / requiredInputs.length) * 100;
        progressBar.style.width = progress + '%';
        
        // Change color based on progress
        if (progress < 50) {
            progressBar.style.backgroundColor = '#ef4444';
        } else if (progress < 100) {
            progressBar.style.backgroundColor = '#f59e0b';
        } else {
            progressBar.style.backgroundColor = '#10b981';
        }
    }
}

// Create progress bar
function createProgressBar() {
    const form = document.getElementById('register-form');
    if (!form) return null;
    
    const progressContainer = document.createElement('div');
    progressContainer.className = 'form-progress';
    progressContainer.innerHTML = `
        <div class="progress-bar">
            <div class="progress-fill"></div>
        </div>
        <span class="progress-text">Preencha todos os campos</span>
    `;
    
    // Add CSS
    const progressCSS = `
        .form-progress {
            margin-bottom: 24px;
        }
        
        .progress-bar {
            width: 100%;
            height: 4px;
            background-color: #e5e7eb;
            border-radius: 2px;
            overflow: hidden;
            margin-bottom: 8px;
        }
        
        .progress-fill {
            height: 100%;
            width: 0%;
            background-color: #ef4444;
            transition: all 0.3s ease;
            border-radius: 2px;
        }
        
        .progress-text {
            font-size: 12px;
            color: #6b7280;
        }
    `;
    
    if (!document.getElementById('progress-styles')) {
        const style = document.createElement('style');
        style.id = 'progress-styles';
        style.textContent = progressCSS;
        document.head.appendChild(style);
    }
    
    form.insertBefore(progressContainer, form.firstChild);
    return progressContainer.querySelector('.progress-fill');
}

// Initialize form progress
setupFormProgress();

