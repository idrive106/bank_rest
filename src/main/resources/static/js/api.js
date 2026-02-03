// Конфигурация API
const API_BASE_URL = 'http://localhost:8080/api';

// Утилиты для работы с токеном
const TokenManager = {
    getToken() {
        return localStorage.getItem('token');
    },
    
    setToken(token) {
        localStorage.setItem('token', token);
    },
    
    removeToken() {
        localStorage.removeItem('token');
    },
    
    getUserInfo() {
        const userInfo = localStorage.getItem('userInfo');
        return userInfo ? JSON.parse(userInfo) : null;
    },
    
    setUserInfo(userInfo) {
        localStorage.setItem('userInfo', JSON.stringify(userInfo));
    },
    
    removeUserInfo() {
        localStorage.removeItem('userInfo');
    },
    
    clear() {
        this.removeToken();
        this.removeUserInfo();
    }
};

// Базовые функции для API запросов
async function apiRequest(endpoint, options = {}) {
    const token = TokenManager.getToken();
    
    const defaultHeaders = {
        'Content-Type': 'application/json',
    };
    
    if (token) {
        defaultHeaders['Authorization'] = `Bearer ${token}`;
    }
    
    const config = {
        ...options,
        headers: {
            ...defaultHeaders,
            ...options.headers,
        },
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        
        if (!response.ok) {
            if (response.status === 401) {
                // Неавторизован - перенаправляем на страницу входа
                TokenManager.clear();
                window.location.href = 'index.html';
                throw new Error('Сессия истекла. Пожалуйста, войдите снова.');
            }
            
            const errorData = await response.json().catch(() => ({ message: 'Произошла ошибка' }));
            throw new Error(errorData.message || `Ошибка: ${response.status}`);
        }
        
        // Если ответ пустой (например, 204 No Content)
        if (response.status === 204) {
            return null;
        }
        
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// API методы
const API = {
    // Аутентификация
    async login(credentials) {
        return await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials),
        });
    },
    
    async register(userData) {
        return await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData),
        });
    },
    
    // Карты
    async getCards(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const endpoint = `/cards${queryString ? `?${queryString}` : ''}`;
        return await apiRequest(endpoint);
    },
    
    async getCardById(id) {
        return await apiRequest(`/cards/${id}`);
    },
    
    async createCard(cardData, ownerId) {
        const endpoint = ownerId ? `/cards?ownerId=${ownerId}` : '/cards';
        return await apiRequest(endpoint, {
            method: 'POST',
            body: JSON.stringify(cardData),
        });
    },
    
    async updateCardStatus(id, status) {
        return await apiRequest(`/cards/${id}/status?status=${status}`, {
            method: 'PUT',
        });
    },
    
    async deleteCard(id) {
        return await apiRequest(`/cards/${id}`, {
            method: 'DELETE',
        });
    },
    
    async transfer(transferData) {
        return await apiRequest('/cards/transfer', {
            method: 'POST',
            body: JSON.stringify(transferData),
        });
    },
    
    async transferToAnyCard(transferData) {
        return await apiRequest('/cards/transfer-to-card', {
            method: 'POST',
            body: JSON.stringify(transferData),
        });
    },
    
    async getCardsForTransfer(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const endpoint = `/cards/for-transfer${queryString ? `?${queryString}` : ''}`;
        return await apiRequest(endpoint);
    },
    
    // Пользователи (только для ADMIN)
    async getUsers(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const endpoint = `/users${queryString ? `?${queryString}` : ''}`;
        return await apiRequest(endpoint);
    },
    
    async getUserById(id) {
        return await apiRequest(`/users/${id}`);
    },
    
    async createUser(userData) {
        return await apiRequest('/users', {
            method: 'POST',
            body: JSON.stringify(userData),
        });
    },
    
    async updateUser(id, userData) {
        return await apiRequest(`/users/${id}`, {
            method: 'PUT',
            body: JSON.stringify(userData),
        });
    },
    
    async deleteUser(id) {
        return await apiRequest(`/users/${id}`, {
            method: 'DELETE',
        });
    },
};

