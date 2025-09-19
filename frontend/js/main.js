// Main JavaScript for SocialTech
document.addEventListener('DOMContentLoaded', function() {
    // Initialize the application
    initializeApp();
});

// Global variables
let currentUser = null;
let newsData = [];
let currentCategory = 'all';

// Initialize the application
function initializeApp() {
    setupNavigation();
    setupNewsFilters();
    setupScrollEffects();
    checkAuthStatus();
    loadNews();
    setupNewsletterForm();
    setupMobileMenu();
}

// Setup navigation
function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            if (this.getAttribute('href').startsWith('#')) {
                e.preventDefault();
                const targetId = this.getAttribute('href').substring(1);
                const targetElement = document.getElementById(targetId);
                
                if (targetElement) {
                    // Remove active class from all links
                    navLinks.forEach(l => l.classList.remove('active'));
                    // Add active class to clicked link
                    this.classList.add('active');
                    
                    // Smooth scroll to target
                    targetElement.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            }
        });
    });
}

// Setup news filters
function setupNewsFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    
    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Remove active class from all buttons
            filterButtons.forEach(btn => btn.classList.remove('active'));
            // Add active class to clicked button
            this.classList.add('active');
            
            // Get selected category
            currentCategory = this.getAttribute('data-category');
            
            // Filter and display news
            filterNews(currentCategory);
        });
    });
}

// Setup scroll effects
function setupScrollEffects() {
    const header = document.querySelector('.header');
    let lastScrollY = window.scrollY;
    
    window.addEventListener('scroll', function() {
        const currentScrollY = window.scrollY;
        
        // Header background opacity
        if (currentScrollY > 50) {
            header.style.backgroundColor = 'rgba(255, 255, 255, 0.95)';
            header.style.backdropFilter = 'blur(10px)';
        } else {
            header.style.backgroundColor = 'rgba(255, 255, 255, 0.95)';
        }
        
        // Update active nav link based on scroll position
        updateActiveNavLink();
        
        lastScrollY = currentScrollY;
    });
}

// Update active navigation link based on scroll position
function updateActiveNavLink() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    
    let current = '';
    
    sections.forEach(section => {
        const sectionTop = section.offsetTop - 100;
        const sectionHeight = section.clientHeight;
        
        if (window.scrollY >= sectionTop && window.scrollY < sectionTop + sectionHeight) {
            current = section.getAttribute('id');
        }
    });
    
    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${current}`) {
            link.classList.add('active');
        }
    });
}

// Check authentication status
function checkAuthStatus() {
    const token = localStorage.getItem('authToken') || getUrlParameter('token');
    
    if (token) {
        // Validate token and get user info
        validateToken(token)
            .then(user => {
                currentUser = user;
                updateUIForLoggedInUser(user);
                localStorage.setItem('authToken', token);
            })
            .catch(error => {
                console.error('Token validation failed:', error);
                localStorage.removeItem('authToken');
                updateUIForLoggedOutUser();
            });
    } else {
        updateUIForLoggedOutUser();
    }
}

// Validate authentication token
async function validateToken(token) {
    try {
        const response = await fetch('/api/profile', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            return await response.json();
        } else {
            throw new Error('Invalid token');
        }
    } catch (error) {
        throw error;
    }
}

// Update UI for logged in user
function updateUIForLoggedInUser(user) {
    const authButtons = document.getElementById('auth-buttons');
    const userMenu = document.getElementById('user-menu');
    const userName = document.getElementById('user-name');
    const userAvatar = document.getElementById('user-avatar');
    
    if (authButtons) authButtons.style.display = 'none';
    if (userMenu) userMenu.style.display = 'block';
    if (userName) userName.textContent = user.name || user.email;
    if (userAvatar) {
        userAvatar.src = user.avatar || 'images/default-avatar.png';
        userAvatar.alt = user.name || 'User Avatar';
    }
    
    // Setup logout functionality
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            logout();
        });
    }
}

// Update UI for logged out user
function updateUIForLoggedOutUser() {
    const authButtons = document.getElementById('auth-buttons');
    const userMenu = document.getElementById('user-menu');
    
    if (authButtons) authButtons.style.display = 'flex';
    if (userMenu) userMenu.style.display = 'none';
}

// Logout function
async function logout() {
    try {
        await fetch('/api/logout', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('authToken')}`
            }
        });
    } catch (error) {
        console.error('Logout error:', error);
    } finally {
        localStorage.removeItem('authToken');
        currentUser = null;
        updateUIForLoggedOutUser();
        window.location.href = '/';
    }
}

// Load news from API
async function loadNews() {
    const newsGrid = document.getElementById('news-grid');
    const loadingSpinner = document.querySelector('.loading-spinner');
    
    try {
        const response = await fetch('/api/news');
        
        if (response.ok) {
            newsData = await response.json();
            displayNews(newsData);
        } else {
            throw new Error('Failed to load news');
        }
    } catch (error) {
        console.error('Error loading news:', error);
        if (newsGrid) {
            newsGrid.innerHTML = `
                <div class="error-message">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Erro ao carregar notícias. Tente novamente mais tarde.</p>
                    <button class="btn btn-primary" onclick="loadNews()">
                        <i class="fas fa-refresh"></i>
                        Tentar Novamente
                    </button>
                </div>
            `;
        }
    } finally {
        if (loadingSpinner) {
            loadingSpinner.style.display = 'none';
        }
    }
}

// Display news in the grid
function displayNews(news) {
    const newsGrid = document.getElementById('news-grid');
    
    if (!newsGrid || !news.length) return;
    
    const newsHTML = news.map(article => `
        <article class="news-card" data-category="${article.category.toLowerCase()}" onclick="openNewsModal(${article.id})">
            <img src="${article.imageUrl}" alt="${article.title}" class="news-image" loading="lazy">
            <div class="news-content">
                <span class="news-category">${article.category}</span>
                <h3 class="news-title">${article.title}</h3>
                <p class="news-summary">${article.summary}</p>
                <div class="news-meta">
                    <span class="news-author">
                        <i class="fas fa-user"></i>
                        ${article.author}
                    </span>
                    <span class="news-date">
                        <i class="fas fa-clock"></i>
                        ${formatDate(article.publishedAt)}
                    </span>
                </div>
            </div>
        </article>
    `).join('');
    
    newsGrid.innerHTML = newsHTML;
    
    // Add animation to news cards
    const newsCards = document.querySelectorAll('.news-card');
    newsCards.forEach((card, index) => {
        card.style.animationDelay = `${index * 0.1}s`;
        card.classList.add('fade-in');
    });
}

// Filter news by category
function filterNews(category) {
    const newsCards = document.querySelectorAll('.news-card');
    
    newsCards.forEach(card => {
        const cardCategory = card.getAttribute('data-category');
        
        if (category === 'all' || cardCategory === category) {
            card.style.display = 'block';
            card.classList.add('fade-in');
        } else {
            card.style.display = 'none';
            card.classList.remove('fade-in');
        }
    });
}

// Open news modal (detailed view)
function openNewsModal(newsId) {
    const article = newsData.find(news => news.id === newsId);
    
    if (!article) return;
    
    // Create modal HTML
    const modalHTML = `
        <div class="news-modal-overlay" id="news-modal">
            <div class="news-modal">
                <div class="news-modal-header">
                    <button class="modal-close" onclick="closeNewsModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="news-modal-content">
                    <img src="${article.imageUrl}" alt="${article.title}" class="news-modal-image">
                    <div class="news-modal-body">
                        <span class="news-category">${article.category}</span>
                        <h1 class="news-modal-title">${article.title}</h1>
                        <div class="news-modal-meta">
                            <span class="news-author">
                                <i class="fas fa-user"></i>
                                ${article.author}
                            </span>
                            <span class="news-date">
                                <i class="fas fa-clock"></i>
                                ${formatDate(article.publishedAt)}
                            </span>
                        </div>
                        <div class="news-modal-text">
                            <p>${article.content}</p>
                        </div>
                        <div class="news-modal-actions">
                            <button class="btn btn-outline" onclick="shareNews(${article.id})">
                                <i class="fas fa-share"></i>
                                Compartilhar
                            </button>
                            <button class="btn btn-primary" onclick="saveNews(${article.id})">
                                <i class="fas fa-bookmark"></i>
                                Salvar
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Add modal to page
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Add event listener for overlay click
    const overlay = document.getElementById('news-modal');
    overlay.addEventListener('click', function(e) {
        if (e.target === overlay) {
            closeNewsModal();
        }
    });
    
    // Prevent body scroll
    document.body.style.overflow = 'hidden';
}

// Close news modal
function closeNewsModal() {
    const modal = document.getElementById('news-modal');
    if (modal) {
        modal.remove();
        document.body.style.overflow = 'auto';
    }
}

// Share news
function shareNews(newsId) {
    const article = newsData.find(news => news.id === newsId);
    
    if (!article) return;
    
    if (navigator.share) {
        navigator.share({
            title: article.title,
            text: article.summary,
            url: window.location.href
        });
    } else {
        // Fallback: copy to clipboard
        const url = window.location.href;
        navigator.clipboard.writeText(url).then(() => {
            showNotification('Link copiado para a área de transferência!', 'success');
        });
    }
}

// Save news (requires login)
function saveNews(newsId) {
    if (!currentUser) {
        showNotification('Faça login para salvar notícias', 'error');
        return;
    }
    
    // Implementation for saving news
    showNotification('Notícia salva com sucesso!', 'success');
}

// Setup newsletter form
function setupNewsletterForm() {
    const newsletterForm = document.querySelector('.newsletter-form');
    const newsletterInput = document.querySelector('.newsletter-input');
    const newsletterBtn = document.querySelector('.newsletter-btn');
    
    if (newsletterBtn) {
        newsletterBtn.addEventListener('click', function(e) {
            e.preventDefault();
            
            const email = newsletterInput.value.trim();
            
            if (!email) {
                showNotification('Digite seu email', 'error');
                return;
            }
            
            if (!isValidEmail(email)) {
                showNotification('Digite um email válido', 'error');
                return;
            }
            
            // Subscribe to newsletter
            subscribeNewsletter(email);
        });
    }
}

// Subscribe to newsletter
async function subscribeNewsletter(email) {
    try {
        const response = await fetch('/api/newsletter/subscribe', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email })
        });
        
        if (response.ok) {
            showNotification('Inscrição realizada com sucesso!', 'success');
            document.querySelector('.newsletter-input').value = '';
        } else {
            throw new Error('Subscription failed');
        }
    } catch (error) {
        console.error('Newsletter subscription error:', error);
        showNotification('Erro ao se inscrever. Tente novamente.', 'error');
    }
}

// Setup mobile menu
function setupMobileMenu() {
    const navToggle = document.getElementById('nav-toggle');
    const navMenu = document.getElementById('nav-menu');
    
    if (navToggle && navMenu) {
        navToggle.addEventListener('click', function() {
            navMenu.classList.toggle('active');
            
            // Animate hamburger menu
            const bars = navToggle.querySelectorAll('.bar');
            bars.forEach((bar, index) => {
                bar.style.transform = navMenu.classList.contains('active') 
                    ? `rotate(${index === 0 ? '45deg' : index === 1 ? '0deg' : '-45deg'})` 
                    : 'rotate(0deg)';
                bar.style.opacity = navMenu.classList.contains('active') && index === 1 ? '0' : '1';
            });
        });
        
        // Close menu when clicking on links
        const navLinks = navMenu.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', function() {
                navMenu.classList.remove('active');
                const bars = navToggle.querySelectorAll('.bar');
                bars.forEach(bar => {
                    bar.style.transform = 'rotate(0deg)';
                    bar.style.opacity = '1';
                });
            });
        });
    }
}

// Utility functions
function formatDate(dateString) {
    const date = new Date(dateString);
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

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function getUrlParameter(name) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(name);
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

// Add CSS for notifications
const notificationCSS = `
    .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        background: white;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        padding: 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-width: 300px;
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    }
    
    .notification-success {
        border-left: 4px solid #10b981;
    }
    
    .notification-error {
        border-left: 4px solid #ef4444;
    }
    
    .notification-info {
        border-left: 4px solid #3b82f6;
    }
    
    .notification-content {
        display: flex;
        align-items: center;
        gap: 12px;
    }
    
    .notification-success .notification-content i {
        color: #10b981;
    }
    
    .notification-error .notification-content i {
        color: #ef4444;
    }
    
    .notification-info .notification-content i {
        color: #3b82f6;
    }
    
    .notification-close {
        background: none;
        border: none;
        color: #6b7280;
        cursor: pointer;
        padding: 4px;
        margin-left: 12px;
    }
    
    .notification-close:hover {
        color: #374151;
    }
    
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .fade-in {
        animation: fadeIn 0.6s ease-out forwards;
    }
    
    @keyframes fadeIn {
        from {
            opacity: 0;
            transform: translateY(20px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
    
    .news-modal-overlay {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        padding: 20px;
    }
    
    .news-modal {
        background: white;
        border-radius: 12px;
        max-width: 800px;
        max-height: 90vh;
        overflow-y: auto;
        position: relative;
    }
    
    .news-modal-header {
        position: sticky;
        top: 0;
        background: white;
        padding: 16px;
        border-bottom: 1px solid #e5e7eb;
        display: flex;
        justify-content: flex-end;
        z-index: 1;
    }
    
    .modal-close {
        background: none;
        border: none;
        font-size: 24px;
        color: #6b7280;
        cursor: pointer;
        padding: 8px;
        border-radius: 50%;
        transition: all 0.2s;
    }
    
    .modal-close:hover {
        background: #f3f4f6;
        color: #374151;
    }
    
    .news-modal-image {
        width: 100%;
        height: 300px;
        object-fit: cover;
    }
    
    .news-modal-body {
        padding: 32px;
    }
    
    .news-modal-title {
        font-size: 2rem;
        font-weight: 700;
        color: #111827;
        margin-bottom: 16px;
        line-height: 1.2;
    }
    
    .news-modal-meta {
        display: flex;
        gap: 24px;
        margin-bottom: 24px;
        color: #6b7280;
        font-size: 14px;
    }
    
    .news-modal-text {
        font-size: 18px;
        line-height: 1.7;
        color: #374151;
        margin-bottom: 32px;
    }
    
    .news-modal-actions {
        display: flex;
        gap: 16px;
        justify-content: center;
    }
    
    @media (max-width: 768px) {
        .notification {
            right: 10px;
            left: 10px;
            min-width: auto;
        }
        
        .news-modal {
            margin: 10px;
            max-height: calc(100vh - 20px);
        }
        
        .news-modal-body {
            padding: 20px;
        }
        
        .news-modal-title {
            font-size: 1.5rem;
        }
        
        .news-modal-actions {
            flex-direction: column;
        }
    }
`;

// Add notification styles to head
const style = document.createElement('style');
style.textContent = notificationCSS;
document.head.appendChild(style);

