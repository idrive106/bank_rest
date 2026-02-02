// Инициализация dashboard
document.addEventListener('DOMContentLoaded', function() {
    // Проверяем авторизацию
    const token = TokenManager.getToken();
    if (!token) {
        window.location.href = 'index.html';
        return;
    }
    
    // Загружаем информацию о пользователе
    loadUserInfo();
    
    // Обработка выхода
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            TokenManager.clear();
            window.location.href = 'index.html';
        });
    }
});

// Загрузка информации о пользователе
function loadUserInfo() {
    const userInfo = TokenManager.getUserInfo();
    if (userInfo) {
        const userRoleElement = document.getElementById('userRole');
        if (userRoleElement) {
            // Отображаем роли пользователя
            const roles = userInfo.roles || [];
            const roleText = roles.length > 0 
                ? roles.map(r => r === 'ADMIN' ? 'Администратор' : 'Пользователь').join(', ')
                : 'Пользователь';
            userRoleElement.textContent = roleText;
        }
    } else {
        // Если информации нет, пытаемся получить из API
        // (в будущем можно добавить endpoint для получения текущего пользователя)
        document.getElementById('userRole').textContent = 'Пользователь';
    }
}
