// ===== ЖДЕМ ЗАГРУЗКИ СТРАНИЦЫ =====
// cache of original history rows so multiple filters don't remove data
let historyRows = [];

// Кроссбраузерная поддержка
if (!String.prototype.padStart) {
    String.prototype.padStart = function padStart(targetLength, padString) {
        targetLength = Math.floor(targetLength) || 0;
        if (targetLength < this.length) return String(this);
        padString = String(padString || ' ');
        if (padString.length === 0) padString = ' ';
        const length = targetLength - String(this).length;
        let result = '';
        for (let i = 0; i < length; i++) {
            result += padString;
        }
        return result + String(this);
    };
}

// Поддержка Object.assign для старых браузеров
if (typeof Object.assign !== 'function') {
    Object.defineProperty(Object, "assign", {
        value: function assign(target, varArgs) {
            if (target == null) throw new TypeError('Cannot convert undefined or null to object');
            let to = Object(target);
            for (let index = 1; index < arguments.length; index++) {
                let nextSource = arguments[index];
                if (nextSource != null) {
                    for (let nextKey in nextSource) {
                        if (Object.prototype.hasOwnProperty.call(nextSource, nextKey)) {
                            to[nextKey] = nextSource[nextKey];
                        }
                    }
                }
            }
            return to;
        },
        writable: true,
        configurable: true
    });
}

document.addEventListener('DOMContentLoaded', function() {
    // Отключить zoom на input для iOS
    if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
        const metas = document.getElementsByTagName('meta');
        for (let i = 0; i < metas.length; i++) {
            if (metas[i].name === 'viewport') {
                metas[i].content = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no';
            }
        }
    }
    
    initMobileMenu();
    initFormValidation();
    initFeedbackForm();
    initScrollToTop();
    initActiveMenu();
    initQuickPayButtons();

    // history setup
    const table = document.getElementById('historyTable');
    if (table) {
        // store clones of initial rows
        historyRows = Array.from(table.querySelectorAll('tbody tr')).map(r => r.cloneNode(true));
    }

    const serviceFilter = document.getElementById('serviceFilter');
    const sortOrder = document.getElementById('sortOrder');
    const dateFilter = document.getElementById('dateFilter');
    const periodBtns = document.querySelectorAll('.period-btn');

    if (serviceFilter) serviceFilter.addEventListener('change', filterHistory);
    if (sortOrder) sortOrder.addEventListener('change', filterHistory);
    if (dateFilter) dateFilter.addEventListener('change', filterHistory);
    periodBtns.forEach(btn => btn.addEventListener('click', () => {
        periodBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        filterHistory();
    }));
    
    // Touch-событиядля мобильных
    addTouchSupport();
});

// ===== 1. МОБИЛЬНОЕ МЕНЮ =====
function initMobileMenu() {
    const burger = document.getElementById('burger');
    const nav = document.querySelector('.header__nav');
    const user = document.querySelector('.header__user');
    
    if (!burger) return;
    
    // Функция для закрытия меню
    function closeMenu() {
        burger.classList.remove('active');
        if (nav) nav.classList.remove('active');
        if (user) user.classList.remove('active');
        
        const spans = burger.querySelectorAll('span');
        spans[0].style.transform = 'none';
        spans[1].style.opacity = '1';
        spans[2].style.transform = 'none';
    }
    
    // Для старых браузеров, которые не поддерживают touch
    const isTouchDevice = () => {
        return !!(navigator.maxTouchPoints || navigator.msMaxTouchPoints || 'ontouchstart' in window);
    };
    
    burger.addEventListener('click', function(e) {
        e.preventDefault();
        burger.classList.toggle('active');
        if (nav) nav.classList.toggle('active');
        if (user) user.classList.toggle('active');
        
        const spans = burger.querySelectorAll('span');
        if (burger.classList.contains('active')) {
            spans[0].style.transform = 'rotate(45deg) translate(6px, 6px)';
            spans[1].style.opacity = '0';
            spans[2].style.transform = 'rotate(-45deg) translate(6px, -6px)';
        } else {
            spans[0].style.transform = 'none';
            spans[1].style.opacity = '1';
            spans[2].style.transform = 'none';
        }
    });
    
    // Закрыть меню при клике на ссылку
    if (nav) {
        const navLinks = nav.querySelectorAll('a');
        navLinks.forEach(link => {
            link.addEventListener('click', closeMenu);
        });
    }
    
    // Закрыть меню при клике вне меню
    document.addEventListener('click', function(e) {
        if (burger.classList.contains('active') && !burger.contains(e.target) && 
            (nav && !nav.contains(e.target)) && (user && !user.contains(e.target))) {
            closeMenu();
        }
    });
}

// ===== 2. ВАЛИДАЦИЯ ФОРМЫ ПЕРЕДАЧИ ПОКАЗАНИЙ =====
function initFormValidation() {
    const readingsForm = document.getElementById('readingsForm');
    if (!readingsForm) return;
    
    readingsForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const service = document.getElementById('service');
        const reading = document.getElementById('reading');
        const messageDiv = document.getElementById('formMessage');
        
        let isValid = true;
        let errorMessage = '';
        
        clearAllErrors();
        
        if (!service.value) {
            showError(service, 'Пожалуйста, выберите услугу');
            isValid = false;
        }
        
        if (!reading.value) {
            showError(reading, 'Введите показания');
            isValid = false;
        } else if (reading.value < 0) {
            showError(reading, 'Показания не могут быть отрицательными');
            isValid = false;
        } else if (!/^\d+$/.test(reading.value)) {
            showError(reading, 'Введите только цифры');
            isValid = false;
        }
        
        if (isValid) {
            messageDiv.textContent = 'Показания успешно отправлены!';
            messageDiv.className = 'form-message success';
            
            addToHistory(service.value, reading.value);
            
            readingsForm.reset();
            
            setTimeout(() => {
                messageDiv.style.display = 'none';
            }, 3000);
        }
    });
    
    const inputs = document.querySelectorAll('#readingsForm input, #readingsForm select');
    inputs.forEach(input => {
        input.addEventListener('input', function() {
            clearFieldError(this);
        });
    });
}

// ===== 3. ВАЛИДАЦИЯ ФОРМЫ ОБРАТНОЙ СВЯЗИ =====
function initFeedbackForm() {
    const feedbackForm = document.getElementById('feedbackForm');
    if (!feedbackForm) return;
    
    feedbackForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const name = document.getElementById('name');
        const email = document.getElementById('email');
        const message = document.getElementById('message');
        const agree = document.getElementById('agree');
        const messageDiv = document.getElementById('feedbackMessage');
        
        let isValid = true;
        
        clearAllErrors();
        
        if (!name.value.trim()) {
            showError(name, 'Введите ваше имя');
            isValid = false;
        }
        
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email.value) {
            showError(email, 'Введите email');
            isValid = false;
        } else if (!emailRegex.test(email.value)) {
            showError(email, 'Введите корректный email');
            isValid = false;
        }
        
        if (!message.value.trim()) {
            showError(message, 'Введите сообщение');
            isValid = false;
        } else if (message.value.trim().length < 10) {
            showError(message, 'Сообщение должно содержать минимум 10 символов');
            isValid = false;
        }
        
        if (!agree.checked) {
            alert('Необходимо согласие на обработку персональных данных');
            isValid = false;
        }
        
        if (isValid) {
            messageDiv.textContent = 'Сообщение отправлено! Мы ответим вам в ближайшее время.';
            messageDiv.className = 'form-message success';
            
            feedbackForm.reset();
            
            setTimeout(() => {
                messageDiv.style.display = 'none';
            }, 3000);
        }
    });
}

// ===== 4. ФУНКЦИИ ДЛЯ РАБОТЫ С ОШИБКАМИ =====
function showError(element, message) {
    element.classList.add('error');
    
    let errorDiv = element.parentNode.querySelector('.error-message');
    if (!errorDiv) {
        errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        element.parentNode.appendChild(errorDiv);
    }
    errorDiv.textContent = message;
    errorDiv.style.color = '#D32F2F';
    errorDiv.style.fontSize = '12px';
    errorDiv.style.marginTop = '4px';
}

function clearFieldError(element) {
    element.classList.remove('error');
    const errorDiv = element.parentNode.querySelector('.error-message');
    if (errorDiv) {
        errorDiv.remove();
    }
}

function clearAllErrors() {
    document.querySelectorAll('.error').forEach(el => {
        el.classList.remove('error');
    });
    
    document.querySelectorAll('.error-message').forEach(el => {
        el.remove();
    });
    
    document.querySelectorAll('.form-message').forEach(el => {
        el.style.display = 'none';
    });
}

// ===== 5. ДОБАВЛЕНИЕ В ИСТОРИЮ =====
function addToHistory(service, reading) {
    const tableBody = document.querySelector('.history-table tbody');
    if (!tableBody) return;
    
    const today = new Date();
    const date = `${today.getDate().toString().padStart(2, '0')}.${(today.getMonth()+1).toString().padStart(2, '0')}.${today.getFullYear()}`;
    
    let serviceName = '';
    let serviceClass = '';
    let serviceIcon = '';
    
    switch(service) {
        case 'water':
            serviceName = 'Вода';
            serviceClass = 'water-badge';
            serviceIcon = '💧';
            break;
        case 'electricity':
            serviceName = 'Электричество';
            serviceClass = 'electricity-badge';
            serviceIcon = '⚡';
            break;
        case 'gas':
            serviceName = 'Газ';
            serviceClass = 'gas-badge';
            serviceIcon = '🔥';
            break;
        default:
            serviceName = service;
    }
    
    const newRow = document.createElement('tr');
    newRow.innerHTML = `
        <td>${date}</td>
        <td><span class="service-badge ${serviceClass}">${serviceIcon} ${serviceName}</span></td>
        <td>${reading}</td>
        <td><span class="status success">Принято</span></td>
    `;
    
    tableBody.insertBefore(newRow, tableBody.firstChild);
    // also update cached rows so filtering stays in sync
    historyRows.unshift(newRow.cloneNode(true));
    if (historyRows.length > 10) {
        historyRows.pop();
    }

    if (tableBody.children.length > 10) {
        tableBody.removeChild(tableBody.lastChild);
    }
}

// ===== 6. КНОПКА БЫСТРОЙ ОПЛАТЫ =====
function initQuickPayButtons() {
    // redirect both standard and large pay buttons to success page
    document.querySelectorAll('.btn-pay, .btn-pay-large').forEach(btn => {
        btn.addEventListener('click', function() {
            window.location.href = 'success.html';
        });
    });
}

// ===== 7. КНОПКА «НАВЕРХ» =====
function initScrollToTop() {
    const scrollBtn = document.getElementById('scrollToTop');
    if (!scrollBtn) return;
    
    window.addEventListener('scroll', function() {
        if (window.scrollY > 300) {
            scrollBtn.classList.add('visible');
        } else {
            scrollBtn.classList.remove('visible');
        }
    });
    
    scrollBtn.addEventListener('click', function() {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

// ===== 8. ПОДСВЕТКА АКТИВНОГО ПУНКТА МЕНЮ =====
function initActiveMenu() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const menuLinks = document.querySelectorAll('.nav__list a');
    
    menuLinks.forEach(link => {
        const linkPage = link.getAttribute('href');
        if (linkPage === currentPage) {
            link.classList.add('active');
        }
    });
}

// ===== 9. ПЛАВНАЯ ПРОКРУТКА =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        const href = this.getAttribute('href');
        if (href !== '#') {
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        }
    });
});


// ===== МОДАЛЬНОЕ ОКНО ДЛЯ ПЕРЕДАЧИ ПОКАЗАНИЙ =====
function openReadingModal(service) {
    const modal = document.getElementById('readingModal');
    const serviceInput = document.getElementById('modalService');
    serviceInput.value = service;
    modal.style.display = 'block';
    
    // Настраиваем заголовок
    const serviceName = {
        'water': 'Вода',
        'electricity': 'Электроэнергия',
        'gas': 'Газ'
    }[service];
    
    document.querySelector('#readingModal h2').textContent = `Передать показания (${serviceName})`;
}

// Закрытие модального окна
document.querySelector('.close')?.addEventListener('click', function() {
    document.getElementById('readingModal').style.display = 'none';
});

window.addEventListener('click', function(event) {
    const modal = document.getElementById('readingModal');
    if (event.target == modal) {
        modal.style.display = 'none';
    }
});

// Обработка формы передачи показаний
const readingForm = document.getElementById('readingForm');
if (readingForm) {
    readingForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const reading = document.getElementById('modalReading');
        const messageDiv = document.getElementById('modalMessage');
        
        if (!reading.value) {
            messageDiv.textContent = 'Введите показания';
            messageDiv.style.color = 'red';
            return;
        }
        
        if (reading.value < 0) {
            messageDiv.textContent = 'Показания не могут быть отрицательными';
            messageDiv.style.color = 'red';
            return;
        }
        
        messageDiv.textContent = 'Показания успешно переданы!';
        messageDiv.style.color = 'green';
        
        setTimeout(() => {
            document.getElementById('readingModal').style.display = 'none';
            readingForm.reset();
            messageDiv.textContent = '';
        }, 2000);
    });
}

// ===== СОРТИРОВКА В ИСТОРИИ =====
function filterHistory() {
    const serviceFilter = document.getElementById('serviceFilter')?.value || 'all';
    const sortOrder = document.getElementById('sortOrder')?.value || 'desc';
    const dateFilterVal = document.getElementById('dateFilter')?.value || '';
    const activePeriod = document.querySelector('.period-btn.active')?.dataset.period || 'all';

    const table = document.getElementById('historyTable');
    if (!table) return;

    const tbody = table.querySelector('tbody');
    // use cached original rows if available, otherwise current
    const rows = historyRows.length ? historyRows.map(r => r.cloneNode(true)) : Array.from(tbody.querySelectorAll('tr'));

    let filteredRows = rows.filter(row => {
        if (serviceFilter === 'all') return true;
        return row.dataset.service === serviceFilter;
    });

    if (activePeriod === 'month' || activePeriod === 'year') {
        const now = new Date();
        const prior = new Date();
        if (activePeriod === 'month') {
            prior.setMonth(now.getMonth() - 1);
        } else {
            prior.setFullYear(now.getFullYear() - 1);
        }
        filteredRows = filteredRows.filter(row => {
            const [y,m,d] = row.dataset.date.split('-');
            const rowDate = new Date(y, m-1, d);
            return rowDate >= prior;
        });
    }

    if (dateFilterVal) {
        filteredRows = filteredRows.filter(row => row.dataset.date === formatDate(dateFilterVal));
    }

    filteredRows.sort((a,b) => {
        const dateA = a.dataset.date;
        const dateB = b.dataset.date;
        return sortOrder === 'desc' ? dateB.localeCompare(dateA) : dateA.localeCompare(dateB);
    });

    tbody.innerHTML = '';
    filteredRows.forEach(row => tbody.appendChild(row));

    updateSummary(filteredRows);
}

function formatDate(input) {
    const parts = input.split('-');
    if (parts.length !== 3) return input;
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function updateSummary(rows) {
    const totalAmount = rows.reduce((sum,row) => sum + (parseFloat(row.dataset.amount) || 0), 0);
    const count = rows.length;
    const summaryAmounts = document.querySelectorAll('.summary-amount');
    if (summaryAmounts.length >= 2) {
        summaryAmounts[0].textContent = totalAmount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,' ') + ' ₽';
        summaryAmounts[1].textContent = count;
    }
}

// ===== ПОДДЕРЖКА TOUCH-СОБЫТИЙ ДЛЯ МОБИЛЬНЫХ =====
function addTouchSupport() {
    // Добавить эффект при касании кнопок
    const buttons = document.querySelectorAll('button, .btn-pay, .btn-submit, .btn-service, .period-btn');
    buttons.forEach(button => {
        button.addEventListener('touchstart', function() {
            this.style.opacity = '0.7';
        });
        button.addEventListener('touchend', function() {
            this.style.opacity = '1';
        });
    });
    
    // Добавить свайп для закрытия меню (опционально)
    let touchStartX = 0;
    let touchEndX = 0;
    
    document.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
    }, false);
    
    document.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
    }, false);
    
    function handleSwipe() {
        const burger = document.getElementById('burger');
        const nav = document.querySelector('.header__nav');
        
        if (burger && burger.classList.contains('active') && (touchStartX - touchEndX) > 50) {
            burger.click();
        }
    }
    
    // Улучшенная поддержка масштабирования
    const htmlElement = document.documentElement;
    htmlElement.style.touchAction = 'manipulation';
}

// ===== КРОССБРАУЗЕРНАЯ ПОДДЕРЖКА СОБЫТИЙ =====
// Поддержка passive event listeners для улучшения производительности
function addPassiveEventListener(element, eventName, callback) {
    if (!element) return;
    
    let options = false;
    try {
        const opts = Object.defineProperty({}, 'passive', {
            get: function() {
                options = { passive: true };
                return true;
            }
        });
        window.addEventListener('test', null, opts);
    } catch (e) {}
    
    element.addEventListener(eventName, callback, options);
}

// Добавить passive listeners для улучшения производительности прокрутки
const scrollElements = document.querySelectorAll('.history-table, .payments-table, body, window');
scrollElements.forEach(el => {
    if (el === window || el === document) {
        addPassiveEventListener(window, 'scroll', function() {});
    } else if (el) {
        addPassiveEventListener(el, 'scroll', function() {});
    }
});

// ===== УЛУЧШЕННАЯ ПОДДЕРЖКА ФОРМ =====
function improveFormSupport() {
    // Добавить автоматический фокус на мобильных
    const inputs = document.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
        input.addEventListener('focus', function() {
            // Для iOS, убедиться что фокус видна
            setTimeout(() => {
                this.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 300);
        });
    });
}

document.addEventListener('DOMContentLoaded', improveFormSupport);

// ===== ОПРЕДЕЛЕНИЕ ВОЗМОЖНОСТЕЙ БРАУЗЕРА =====
const browserFeatures = {
    touch: !!(navigator.maxTouchPoints || navigator.msMaxTouchPoints || 'ontouchstart' in window),
    flexbox: CSS.supports('display', 'flex'),
    grid: CSS.supports('display', 'grid'),
    transform: CSS.supports('transform', 'translateY(0)'),
    transition: CSS.supports('transition', 'all 0.3s'),
    fetch: typeof fetch !== 'undefined',
    localStorage: typeof Storage !== 'undefined'
};

// Добавить класс для detection в HTML
if (browserFeatures.touch) {
    document.documentElement.classList.add('touch-enabled');
}

// ===== ПОДДЕРЖКА СТАРЫХ БРАУЗЕРОВ =====
// Полифил для forEach на NodeList
if (window.NodeList && !NodeList.prototype.forEach) {
    NodeList.prototype.forEach = Array.prototype.forEach;
}

// Полифил для Array.from
if (!Array.from) {
    Array.from = (function () {
        const toStr = Object.prototype.toString;
        const isCallable = function (fn) {
            return typeof fn === 'function' || toStr.call(fn) === '[object Function]';
        };
        return function from(arrayLike) {
            if (!arrayLike) throw new TypeError('Object is not iterable');
            const to = [];
            for (let i = 0; i < arrayLike.length; i++) {
                to.push(arrayLike[i]);
            }
            return to;
        };
    }());
}

