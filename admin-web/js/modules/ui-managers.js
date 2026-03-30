(function(window) {
    const sanitizeNotificationText = (value, fallback = '') => {
        if (value === null || value === undefined) {
            return fallback;
        }
        let text = String(value).replace(/[\x00-\x1F\x7F]/g, '').trim();
        if (!text) {
            return fallback;
        }
        try {
            const fixer = window.utils?.fixVietnameseEncoding;
            if (typeof fixer === 'function') {
                const fixed = fixer(text);
                if (fixed && typeof fixed === 'string') {
                    text = fixed;
                }
            }
        } catch (error) {
            console.warn('Notification sanitize error:', error);
        }
        return text || fallback;
    };

    class NotificationManager {
        constructor() {
            this.container = this.createContainer();
            this.notifications = new Map();
            this.nextId = 1;
        }

        createContainer() {
            let container = document.querySelector('.notification-container');
            if (!container) {
                container = document.createElement('div');
                container.className = 'notification-container';
                document.body.appendChild(container);
            }
            return container;
        }

        show(message, type = 'info', title = null, duration = 5000) {
            const id = this.nextId++;
            const safeMessage = sanitizeNotificationText(message, '');
            const safeTitle = sanitizeNotificationText(title == null ? '' : title, '');
            const notification = this.createNotification(id, safeMessage, type, safeTitle);
            this.container.appendChild(notification);
            this.notifications.set(id, notification);
            if (duration > 0) {
                setTimeout(() => this.remove(id), duration);
            }
            return id;
        }

        createNotification(id, message, type, title) {
            const notification = document.createElement('div');
            notification.className = `notification ${type}`;
            notification.dataset.id = id;

            const iconMap = {
                success: 'fas fa-check',
                error: 'fas fa-times',
                warning: 'fas fa-exclamation-triangle',
                info: 'fas fa-info'
            };

            const defaultTitles = {
                success: 'Th\u00e0nh c\u00f4ng',
                error: 'L\u1ed7i',
                warning: 'C\u1ea3nh b\u00e1o',
                info: 'Th\u00f4ng tin'
            };
            const resolvedTitle = title || defaultTitles[type] || defaultTitles.info;
            const displayTitle = sanitizeNotificationText(resolvedTitle, defaultTitles.info);
            const displayMessage = sanitizeNotificationText(message, '');

            notification.innerHTML = `
                <div class="notification-icon">
                    <i class="${iconMap[type]}"></i>
                </div>
                <div class="notification-content">
                    <div class="notification-title">${displayTitle}</div>
                    <div class="notification-message">${displayMessage}</div>
                </div>
                <button class="notification-close" onclick="notificationManager.remove(${id})">
                    <i class="fas fa-times"></i>
                </button>
            `;

            return notification;
        }

        remove(id) {
            const notification = this.notifications.get(id);
            if (notification) {
                notification.style.animation = 'slideOutNotification 0.3s ease forwards';
                setTimeout(() => {
                    if (notification.parentNode) {
                        notification.parentNode.removeChild(notification);
                    }
                    this.notifications.delete(id);
                }, 300);
            }
        }

        success(message, title = null) {
            return this.show(message, 'success', title);
        }

        error(message, title = null) {
            return this.show(message, 'error', title);
        }

        warning(message, title = null) {
            return this.show(message, 'warning', title);
        }

        info(message, title = null) {
            return this.show(message, 'info', title);
        }
    }

    class LoadingManager {
        constructor() {
            this.loadingElements = new Set();
        }

        show(element) {
            if (typeof element === 'string') {
                element = document.querySelector(element);
            }
            if (element) {
                element.classList.add('loading');
                this.loadingElements.add(element);
            }
        }

        hide(element) {
            if (typeof element === 'string') {
                element = document.querySelector(element);
            }
            if (element) {
                element.classList.remove('loading');
                this.loadingElements.delete(element);
            }
        }

        hideAll() {
            this.loadingElements.forEach(element => {
                element.classList.remove('loading');
            });
            this.loadingElements.clear();
        }
    }

    class ScrollToTop {
        constructor() {
            this.button = document.getElementById('scrollToTop');
            this.threshold = 300;
            this.init();
        }

        init() {
            if (!this.button) return;
            window.addEventListener('scroll', this.handleScroll.bind(this));
            this.button.addEventListener('click', this.scrollToTop.bind(this));
            this.handleScroll();
        }

        handleScroll() {
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            if (scrollTop > this.threshold) {
                this.showButton();
            } else {
                this.hideButton();
            }
        }

        showButton() {
            this.button.classList.add('show');
            if (!this.button.classList.contains('pulse')) {
                this.button.classList.add('pulse');
                setTimeout(() => {
                    this.button.classList.remove('pulse');
                }, 2000);
            }
        }

        hideButton() {
            this.button.classList.remove('show');
            this.button.classList.remove('pulse');
        }

        scrollToTop() {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });

            this.button.style.transform = 'translateY(-3px) scale(1.05)';
            setTimeout(() => {
                this.button.style.transform = '';
            }, 150);

            notificationManager.success('\u0110\u00e3 cu\u1ed9n l\u00ean \u0111\u1ea7u trang', 'Th\u00e0nh c\u00f4ng');
        }
    }

    window.notificationManager = new NotificationManager();
    window.loadingManager = new LoadingManager();
    window.NotificationManager = NotificationManager;
    window.LoadingManager = LoadingManager;
    window.ScrollToTop = ScrollToTop;
})(window);
