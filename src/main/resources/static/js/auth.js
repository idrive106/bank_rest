// Обработка формы входа
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    
    // Если пользователь уже авторизован, перенаправляем на dashboard
    if (TokenManager.getToken() && window.location.pathname.includes('index.html')) {
        window.location.href = 'dashboard.html';
        return;
    }
    
    // Обработка входа
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const errorMessage = document.getElementById('errorMessage');
            errorMessage.classList.add('d-none');
            
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            try {
                const response = await API.login({ username, password });
                
                // Сохраняем токен и информацию о пользователе
                TokenManager.setToken(response.token);
                TokenManager.setUserInfo({
                    id: response.id,
                    username: response.username,
                    email: response.email,
                    roles: response.roles
                });
                
                // Перенаправляем на dashboard
                window.location.href = 'dashboard.html';
            } catch (error) {
                errorMessage.textContent = error.message || 'Ошибка входа. Проверьте правильность данных.';
                errorMessage.classList.remove('d-none');
            }
        });
    }
    
    // Обработка регистрации
    if (registerForm) {
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const errorMessage = document.getElementById('errorMessage');
            const successMessage = document.getElementById('successMessage');
            errorMessage.classList.add('d-none');
            successMessage.classList.add('d-none');
            
            const username = document.getElementById('regUsername').value;
            const email = document.getElementById('regEmail').value;
            const password = document.getElementById('regPassword').value;
            
            try {
                await API.register({ username, email, password });
                
                successMessage.textContent = 'Регистрация успешна! Перенаправление на страницу входа...';
                successMessage.classList.remove('d-none');
                
                // Перенаправляем на страницу входа через 2 секунды
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 2000);
            } catch (error) {
                errorMessage.textContent = error.message || 'Ошибка регистрации. Попробуйте снова.';
                errorMessage.classList.remove('d-none');
            }
        });
    }
});

