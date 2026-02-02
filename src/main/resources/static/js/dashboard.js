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

    // Если это администратор, показываем админскую секцию и загружаем пользователей
    initAdminSection();
    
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
        // Если информации нет, в будущем можно будет добавить запрос к API
        document.getElementById('userRole').textContent = 'Пользователь';
    }
}

// Инициализация админского блока
function initAdminSection() {
    const userInfo = TokenManager.getUserInfo();
    if (!userInfo) return;

    const roles = userInfo.roles || [];
    const isAdmin = roles.includes('ADMIN');

    const adminSection = document.getElementById('adminSection');
    if (!isAdmin || !adminSection) {
        return;
    }

    adminSection.style.display = 'flex';

    // Загружаем список пользователей
    loadUsers();
}

// Загрузка списка пользователей
async function loadUsers() {
    const usersList = document.getElementById('usersList');
    if (!usersList) return;

    usersList.innerHTML = '<li class="list-group-item bg-dark text-white">Загрузка...</li>';

    try {
        const users = await API.getUsers();
        if (!Array.isArray(users) || users.length === 0) {
            usersList.innerHTML = '<li class="list-group-item bg-dark text-white-50">Пользователей нет</li>';
            return;
        }

        usersList.innerHTML = '';
        users.forEach(user => {
            const li = document.createElement('li');
            li.className = 'list-group-item d-flex justify-content-between align-items-center bg-dark text-white';
            li.style.cursor = 'pointer';

            const userInfoSpan = document.createElement('span');
            userInfoSpan.textContent = `${user.username} (${user.email})`;
            userInfoSpan.addEventListener('click', () => selectUser(user));

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn btn-sm btn-danger';
            deleteBtn.textContent = 'Удалить';
            deleteBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                if (confirm(`Удалить пользователя ${user.username}?`)) {
                    await API.deleteUser(user.id);
                    loadUsers();
                    clearSelectedUser();
                }
            });

            li.appendChild(userInfoSpan);
            li.appendChild(deleteBtn);
            usersList.appendChild(li);
        });
    } catch (error) {
        console.error('Ошибка загрузки пользователей:', error);
        usersList.innerHTML = '<li class="list-group-item bg-dark text-danger">Ошибка загрузки пользователей</li>';
    }
}

let selectedUserId = null;

function clearSelectedUser() {
    selectedUserId = null;
    const userCardsSection = document.getElementById('userCardsSection');
    const adminHint = document.getElementById('adminHint');
    const cardsTableBody = document.getElementById('cardsTableBody');
    const selectedUserTitle = document.getElementById('selectedUserTitle');
    const selectedUserInfo = document.getElementById('selectedUserInfo');

    if (userCardsSection) userCardsSection.style.display = 'none';
    if (adminHint) adminHint.style.display = 'block';
    if (cardsTableBody) cardsTableBody.innerHTML = '';
    if (selectedUserTitle) selectedUserTitle.textContent = 'Карты пользователя';
    if (selectedUserInfo) selectedUserInfo.textContent = '';
}

// Выбор пользователя слева
function selectUser(user) {
    selectedUserId = user.id;

    const userCardsSection = document.getElementById('userCardsSection');
    const adminHint = document.getElementById('adminHint');
    const selectedUserTitle = document.getElementById('selectedUserTitle');
    const selectedUserInfo = document.getElementById('selectedUserInfo');

    if (userCardsSection) userCardsSection.style.display = 'block';
    if (adminHint) adminHint.style.display = 'none';
    if (selectedUserTitle) selectedUserTitle.textContent = `Карты пользователя: ${user.username}`;
    if (selectedUserInfo) selectedUserInfo.textContent = `ID: ${user.id}, Email: ${user.email}`;

    // Загружаем карты выбранного пользователя
    loadUserCards(user.id);
}

// Загрузка карт выбранного пользователя
async function loadUserCards(userId) {
    const cardsTableBody = document.getElementById('cardsTableBody');
    if (!cardsTableBody) return;

    cardsTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-white-50">Загрузка...</td></tr>';

    try {
        // Для простоты берём первую страницу с достаточно большим size
        const page = await API.getCards({ page: 0, size: 100 });
        const cards = (page && page.content) ? page.content : [];

        const userCards = cards.filter(card => card.ownerId === userId);

        if (userCards.length === 0) {
            cardsTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-white-50">Карт нет</td></tr>';
            return;
        }

        cardsTableBody.innerHTML = '';
        userCards.forEach(card => {
            const tr = document.createElement('tr');

            const statusSelectId = `status-${card.id}`;

            tr.innerHTML = `
                <td>${card.id}</td>
                <td>${card.maskedCardNumber}</td>
                <td>
                    <select class="form-select form-select-sm bg-dark text-white" id="${statusSelectId}">
                        <option value="ACTIVE"${card.status === 'ACTIVE' ? ' selected' : ''}>Активна</option>
                        <option value="BLOCKED"${card.status === 'BLOCKED' ? ' selected' : ''}>Заблокирована</option>
                        <option value="EXPIRED"${card.status === 'EXPIRED' ? ' selected' : ''}>Истекла</option>
                    </select>
                </td>
                <td>${card.balance}</td>
                <td>
                    <div class="btn-group btn-group-sm" role="group">
                        <button class="btn btn-primary" data-action="update-status" data-id="${card.id}">Сохранить</button>
                        <button class="btn btn-danger" data-action="delete-card" data-id="${card.id}">Удалить</button>
                    </div>
                </td>
            `;

            cardsTableBody.appendChild(tr);
        });

        // Вешаем обработчики на кнопки действий
        cardsTableBody.querySelectorAll('button[data-action="update-status"]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const cardId = btn.getAttribute('data-id');
                const select = document.getElementById(`status-${cardId}`);
                const status = select.value;
                try {
                    await API.updateCardStatus(cardId, status);
                    loadUserCards(userId);
                } catch (e) {
                    alert(e.message || 'Ошибка обновления статуса карты');
                }
            });
        });

        cardsTableBody.querySelectorAll('button[data-action="delete-card"]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const cardId = btn.getAttribute('data-id');
                if (confirm('Удалить карту?')) {
                    try {
                        await API.deleteCard(cardId);
                        loadUserCards(userId);
                    } catch (e) {
                        alert(e.message || 'Ошибка удаления карты');
                    }
                }
            });
        });

        // Обработчик формы создания карты
        const createCardForm = document.getElementById('createCardForm');
        if (createCardForm) {
            createCardForm.onsubmit = async (e) => {
                e.preventDefault();
                const cardNumber = document.getElementById('cardNumber').value;
                const cardholderName = document.getElementById('cardholderName').value;
                const expiryDate = document.getElementById('expiryDate').value;

                try {
                    await API.createCard({
                        cardNumber,
                        cardholderName,
                        expiryDate,
                        balance: 0
                    }, userId);
                    createCardForm.reset();
                    loadUserCards(userId);
                } catch (e) {
                    alert(e.message || 'Ошибка создания карты');
                }
            };
        }
    } catch (error) {
        console.error('Ошибка загрузки карт:', error);
        cardsTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-danger">Ошибка загрузки карт</td></tr>';
    }
}
