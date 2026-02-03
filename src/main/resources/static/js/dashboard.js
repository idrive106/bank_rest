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

   // Загружаем собственные карты пользователя
   loadOwnUserCards();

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


   // Добавляем обработчик переключения вида для собственных карт
   const ownToggleViewBtn = document.getElementById('ownToggleViewBtn');
   if (ownToggleViewBtn) {
       setupToggleView(ownToggleViewBtn, 'ownCardsContainer', 'ownCardsTable');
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

// Загрузка собственных карт пользователя
async function loadOwnUserCards() {
    const cardsContainer = document.getElementById('ownCardsContainer');
    const cardsTableBody = document.getElementById('ownCardsTableBody');
    
    if (!cardsContainer || !cardsTableBody) return;

    // Показываем сообщение загрузки
    cardsContainer.innerHTML = '<div class="text-center text-white-50 py-3">Загрузка...</div>';
    cardsTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-white-50">Загрузка...</td></tr>';

    try {
        // Запрашиваем все карты текущего пользователя (получаем ID текущего пользователя и запрашиваем его карты)
        const userInfo = TokenManager.getUserInfo();
        const userId = userInfo ? userInfo.id : null;
        
        if (!userId) {
            throw new Error('Не удалось получить информацию о пользователе');
        }
        
        const page = await API.getCards({ page: 0, size: 100, ownerId: userId });
        const cards = (page && page.content) ? page.content : [];

        if (cards.length === 0) {
            cardsContainer.innerHTML = '<div class="text-center text-white-50 py-3">У вас пока нет карт</div>';
            cardsTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-white-50">У вас пока нет карт</td></tr>';
            return;
        }

        // Очищаем контейнеры
        cardsContainer.innerHTML = '';
        cardsTableBody.innerHTML = '';

        // Создаем карточки для каждой карты
        cards.forEach(card => {
            const cardElement = createOwnCardElement(card);
            cardsContainer.appendChild(cardElement);

            // Создаем строку таблицы
            const tr = document.createElement('tr');
            const statusSelectId = `status-own-${card.id}`;
            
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
                        <button class="btn btn-primary" data-action="update-status-own" data-id="${card.id}">Сохранить</button>
                    </div>
                </td>
            `;
            
            cardsTableBody.appendChild(tr);
        });

        // Вешаем обработчики на кнопки действий для собственных карт
        cardsTableBody.querySelectorAll('button[data-action="update-status-own"]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const cardId = btn.getAttribute('data-id');
                const select = document.getElementById(`status-own-${cardId}`);
                const status = select.value;
                try {
                    await API.updateCardStatus(cardId, status);
                    loadOwnUserCards(); // Перезагружаем собственные карты
                } catch (e) {
                    alert(e.message || 'Ошибка обновления статуса карты');
                }
            });
        });

    } catch (error) {
        console.error('Ошибка загрузки собственных карт:', error);
        cardsContainer.innerHTML = '<div class="text-center text-danger py-3">Ошибка загрузки карт</div>';
        cardsTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-danger">Ошибка загрузки карт</td></tr>';
    }
}

// Инициализация админского блока
function initAdminSection() {
   const userInfo = TokenManager.getUserInfo();
   if (!userInfo) return;

   const roles = userInfo.roles || [];
   const isAdmin = roles.includes('ADMIN');

   const adminSection = document.getElementById('adminSection');
   if (!adminSection) {
       return;
   }
   
   // Показываем админский раздел только администраторам
   if (isAdmin) {
       adminSection.style.display = 'flex';
       // Загружаем список пользователей
       loadUsers();
   } else {
       adminSection.style.display = 'none';
   }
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
                    try {
                        await API.deleteUser(user.id);
                        loadUsers();
                        clearSelectedUser();
                    } catch (error) {
                        alert('Ошибка при удалении пользователя: ' + (error.message || error));
                    }
                }
            });

            li.appendChild(userInfoSpan);
            li.appendChild(deleteBtn);
            usersList.appendChild(li);
        });
    } catch (error) {
        console.error('Ошибка загрузки пользователей:', error);
        usersList.innerHTML = `<li class="list-group-item bg-dark text-danger">Ошибка загрузки пользователей: ${error.message || 'Неизвестная ошибка'}</li>`;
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
    const cardsContainer = document.getElementById('cardsContainer');
    const toggleViewBtn = document.getElementById('toggleViewBtn');
    
    if (!cardsTableBody || !cardsContainer || !toggleViewBtn) return;

    // Показываем сообщение загрузки
    cardsContainer.innerHTML = '<div class="text-center text-white-50 py-3">Загрузка...</div>';
    cardsTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-white-50">Загрузка...</td></tr>';

    try {
        // Запрашиваем карты конкретного пользователя
        const page = await API.getCards({ page: 0, size: 100, ownerId: userId });
        const cards = (page && page.content) ? page.content : [];

        const userCards = cards; // Теперь все карты уже принадлежат выбранному пользователю

        if (userCards.length === 0) {
            cardsContainer.innerHTML = '<div class="text-center text-white-50 py-3">Карт нет</div>';
            cardsTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-white-50">Карт нет</td></tr>';
            return;
        }

        // Очищаем контейнеры
        cardsContainer.innerHTML = '';
        cardsTableBody.innerHTML = '';

        // Создаем карточки для каждой карты
        userCards.forEach(card => {
            const cardElement = createCardElement(card, userId);
            cardsContainer.appendChild(cardElement);

            // Создаем строку таблицы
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
            btn.addEventListener('click', async (e) => {
                e.stopPropagation(); // Останавливаем всплытие события
                const cardId = btn.getAttribute('data-id');
                if (confirm('Удалить карту?')) {
                    try {
                        await API.deleteCard(cardId);
                        loadUserCards(userId);
                    } catch (e) {
                        console.error('Ошибка удаления карты:', e);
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
                const initialBalance = document.getElementById('initialBalance').value;

                try {
                    // Получаем ID пользователя из токена, если selectedUserId не определен
                    let targetUserId = selectedUserId;
                    if (!targetUserId) {
                        const userInfo = TokenManager.getUserInfo();
                        targetUserId = userInfo ? userInfo.id : null;
                    }

                    if (!targetUserId) {
                        alert('Не удалось определить пользователя для создания карты');
                        return;
                    }

                    await API.createCard({
                        cardNumber,
                        cardholderName,
                        expiryDate,
                        balance: initialBalance ? parseFloat(initialBalance) : 0
                    }, targetUserId);
                    createCardForm.reset();
                    loadUserCards(targetUserId);
                } catch (e) {
                    alert(e.message || 'Ошибка создания карты');
                }
            };
        }
        
        // Добавляем обработчик переключения вида
        setupToggleView(toggleViewBtn);
    } catch (error) {
        console.error('Ошибка загрузки карт:', error);
        cardsContainer.innerHTML = '<div class="text-center text-danger py-3">Ошибка загрузки карт</div>';
        cardsTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-danger">Ошибка загрузки карт</td></tr>';
    }
}

// Функция создания элемента карточки карты
function createCardElement(card, userId) {
   const cardDiv = document.createElement('div');
   cardDiv.className = 'card mb-3';
   cardDiv.innerHTML = `
       <div class="card-body">
           <div class="d-flex justify-content-between align-items-center">
               <h5 class="card-title">${card.maskedCardNumber}</h5>
               <span class="badge ${getStatusBadgeClass(card.status)}">${getStatusText(card.status)}</span>
           </div>
           <p class="card-text">
               Владелец: ${card.ownerUsername}<br>
               Баланс: ${card.balance} руб.<br>
               Имя держателя: ${card.cardholderName}<br>
               Срок действия: ${formatDate(card.expiryDate)}<br>
               ID: ${card.id}
           </p>
           <div class="d-flex justify-content-between">
               <div class="btn-group" role="group">
                   <select class="form-select form-select-sm me-2" id="status-${card.id}-card-view">
                       <option value="ACTIVE"${card.status === 'ACTIVE' ? ' selected' : ''}>Активна</option>
                       <option value="BLOCKED"${card.status === 'BLOCKED' ? ' selected' : ''}>Заблокирована</option>
                       <option value="EXPIRED"${card.status === 'EXPIRED' ? ' selected' : ''}>Истекла</option>
                   </select>
                   <button class="btn btn-primary btn-sm" data-action="update-status-card" data-id="${card.id}">Сохранить</button>
               </div>
               <button class="btn btn-danger btn-sm" data-action="delete-card" data-id="${card.id}">Удалить</button>
           </div>
       </div>
   `;
   
   // Добавляем обработчики событий для кнопок в карточке
   const updateBtn = cardDiv.querySelector(`button[data-action="update-status-card"][data-id="${card.id}"]`);
   const deleteBtn = cardDiv.querySelector(`button[data-action="delete-card"][data-id="${card.id}"]`);
   
   updateBtn.addEventListener('click', async () => {
       const cardId = updateBtn.getAttribute('data-id');
       const select = cardDiv.querySelector(`#status-${cardId}-card-view`);
       const status = select.value;
       try {
           await API.updateCardStatus(cardId, status);
           loadUserCards(userId);
       } catch (e) {
           alert(e.message || 'Ошибка обновления статуса карты');
       }
   });
   
   deleteBtn.addEventListener('click', async (e) => {
       e.stopPropagation();
       const cardId = deleteBtn.getAttribute('data-id');
       if (confirm('Удалить карту?')) {
           try {
               await API.deleteCard(cardId);
               loadUserCards(userId);
           } catch (e) {
               alert(e.message || 'Ошибка удаления карты');
           }
       }
   });
   
   return cardDiv;
}

// Функция создания элемента собственной карточки карты с кнопкой отправки
function createOwnCardElement(card) {
   const cardDiv = document.createElement('div');
   cardDiv.className = 'card mb-3';
   cardDiv.innerHTML = `
       <div class="card-body">
           <div class="d-flex justify-content-between align-items-center">
               <h5 class="card-title">${card.maskedCardNumber}</h5>
               <span class="badge ${getStatusBadgeClass(card.status)}">${getStatusText(card.status)}</span>
           </div>
           <p class="card-text">
               Баланс: ${card.balance} руб.<br>
               Имя держателя: ${card.cardholderName}<br>
               Срок действия: ${formatDate(card.expiryDate)}<br>
               ID: ${card.id}
           </p>
           <div class="d-flex justify-content-between">
               <div class="btn-group" role="group">
                   <select class="form-select form-select-sm me-2" id="status-own-${card.id}-card-view">
                       <option value="ACTIVE"${card.status === 'ACTIVE' ? ' selected' : ''}>Активна</option>
                       <option value="BLOCKED"${card.status === 'BLOCKED' ? ' selected' : ''}>Заблокирована</option>
                       <option value="EXPIRED"${card.status === 'EXPIRED' ? ' selected' : ''}>Истекла</option>
                   </select>
                   <button class="btn btn-primary btn-sm" data-action="update-status-own-card" data-id="${card.id}">Сохранить</button>
               </div>
               <div class="btn-group" role="group">
                   <button class="btn btn-success btn-sm" data-action="send-money" data-id="${card.id}">Отправить</button>
               </div>
           </div>
       </div>
   `;
   
   // Добавляем обработчики событий для кнопок в карточке
   const updateBtn = cardDiv.querySelector(`button[data-action="update-status-own-card"][data-id="${card.id}"]`);
   const sendMoneyBtn = cardDiv.querySelector(`button[data-action="send-money"][data-id="${card.id}"]`);
   
   updateBtn.addEventListener('click', async () => {
       const cardId = updateBtn.getAttribute('data-id');
       const select = cardDiv.querySelector(`#status-own-${cardId}-card-view`);
       const status = select.value;
       try {
           await API.updateCardStatus(cardId, status);
           loadOwnUserCards(); // Обновляем собственные карты
       } catch (e) {
           alert(e.message || 'Ошибка обновления статуса карты');
       }
   });
   
   // Обработчик кнопки отправки денег
   sendMoneyBtn.addEventListener('click', (e) => {
       e.stopPropagation();
       openSendMoneyModal(card);
   });
   
   return cardDiv;
}

// Функция установки переключения вида
function setupToggleView(toggleBtn, containerId, tableId) {
   const cardsContainer = document.getElementById(containerId);
   const cardsTable = document.getElementById(tableId);
   
   if (!cardsContainer || !cardsTable) return;
   
   let isTableView = false;
   
   toggleBtn.textContent = 'Вид таблицы';
   toggleBtn.onclick = () => {
       isTableView = !isTableView;
       if (isTableView) {
           cardsContainer.style.display = 'none';
           cardsTable.style.display = 'block';
           toggleBtn.textContent = 'Вид карточек';
       } else {
           cardsContainer.style.display = 'block';
           cardsTable.style.display = 'none';
           toggleBtn.textContent = 'Вид таблицы';
       }
   };
}

// Функция открытия модального окна отправки денег
async function openSendMoneyModal(card) {
    // Проверяем, существует ли уже модальное окно
    let modal = document.getElementById('sendMoneyModal');
    if (modal) {
        modal.remove();
    }
    
    try {
        // Получаем список всех карт для перевода (новый API метод)
        const allCards = await API.getCardsForTransfer({ page: 0, size: 100 });
        const cards = (allCards && allCards.content) ? allCards.content : [];
        
        // Фильтруем карты, исключая карту отправителя
        const recipientCards = cards.filter(c => c.id !== card.id);
        
        // Создаем опции для выпадающего списка
        let cardOptions = '';
        if (recipientCards.length > 0) {
            recipientCards.forEach(recipientCard => {
                // Показываем только номер карты и имя владельца, без баланса
                cardOptions += `<option value="${recipientCard.id}">${recipientCard.maskedCardNumber} (${recipientCard.ownerUsername})</option>`;
            });
        } else {
            cardOptions = '<option value="">Нет доступных карт для перевода</option>';
        }
        
        // Добавляем проверку баланса перед созданием модального окна
        if (card.balance <= 0) {
            alert('Недостаточно средств для перевода. Баланс карты: ' + card.balance + ' руб.');
            return;
        }
        
        // Создаем HTML модального окна
        const modalHtml = `
            <div class="modal fade" id="sendMoneyModal" tabindex="-1" aria-hidden="true">
                <div class="modal-dialog">
                    <div class="modal-content bg-dark text-white">
                        <div class="modal-header">
                            <h5 class="modal-title">Отправить деньги</h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                        </div>
                        <div class="modal-body">
                            <div class="mb-3">
                                <label class="form-label">Карта отправителя</label>
                                <input type="text" class="form-control bg-dark text-white" value="${card.maskedCardNumber}" readonly>
                                <input type="hidden" id="fromCardId" value="${card.id}">
                            </div>
                            <div class="mb-3">
                                <label for="toCardId" class="form-label">Карта получателя</label>
                                <select class="form-select bg-dark text-white" id="toCardId" ${recipientCards.length === 0 ? 'disabled' : ''}>
                                    ${cardOptions}
                                </select>
                            </div>
                            <div class="mb-3">
                                <label for="amount" class="form-label">Сумма перевода</label>
                                <input type="number" class="form-control bg-dark text-white" id="amount" placeholder="Введите сумму" min="0.01" step="0.01">
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Текущий баланс: ${card.balance} руб.</label>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Отмена</button>
                            <button type="button" class="btn btn-primary" id="confirmSendMoney" ${recipientCards.length === 0 ? 'disabled' : ''}>Подтвердить</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Добавляем модальное окно в документ
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        
        // Получаем элемент модального окна
        modal = document.getElementById('sendMoneyModal');
        
        // Инициализируем Bootstrap модальное окно
        const modalInstance = new bootstrap.Modal(modal);
        
        // Добавляем обработчик события для кнопки подтверждения ДО показа модального окна
        const confirmBtn = document.getElementById('confirmSendMoney');
        if (confirmBtn) {
            confirmBtn.addEventListener('click', async (event) => {
                event.preventDefault(); // Предотвращаем стандартное поведение
                
                const toCardId = document.getElementById('toCardId').value;
                const amount = parseFloat(document.getElementById('amount').value);
                const fromCardId = document.getElementById('fromCardId').value;
                
                if (!toCardId) {
                    alert('Пожалуйста, выберите карту получателя');
                    return;
                }
                
                if (!amount || amount <= 0) {
                    alert('Пожалуйста, введите корректную сумму перевода');
                    return;
                }
                
                if (amount > card.balance) {
                    alert('Недостаточно средств на карте. Текущий баланс: ' + card.balance + ' руб.');
                    return;
                }
                
                if (isNaN(parseFloat(amount)) || !isFinite(amount)) {
                    alert('Сумма перевода должна быть числом');
                    return;
                }
                
                // Подтверждение перевода
                if (confirm(`Вы уверены, что хотите отправить ${amount} руб. на выбранную карту?`)) {
                    try {
                        console.log('Отправка запроса на перевод:', {fromCardId: parseInt(fromCardId), toCardId: parseInt(toCardId), amount: amount});
                        const transferResult = await sendMoneyTransfer(parseInt(fromCardId), parseInt(toCardId), amount);
                        console.log('Результат перевода получен:', transferResult);
                        
                        if (transferResult) {
                            alert('Перевод успешно выполнен!');
                            modalInstance.hide();
                            loadOwnUserCards(); // Обновляем собственные карты
                        }
                    } catch (error) {
                        console.error('Ошибка при выполнении перевода:', error);
                        let errorMessage = 'Ошибка при выполнении перевода';
                        if (error.message) {
                            errorMessage += ': ' + error.message;
                        } else if (error.err) {
                            errorMessage += ': ' + error.err;
                        }
                        alert(errorMessage);
                    }
                }
            });
        }
        
        // Удаляем модальное окно после закрытия
        modal.addEventListener('hidden.bs.modal', function () {
            modal.remove();
        });
        
        // Показываем модальное окно
        modalInstance.show();
    } catch (error) {
        console.error('Ошибка при открытии модального окна отправки денег:', error);
        alert('Ошибка при загрузке доступных карт для перевода');
    }
}

// Функция выполнения перевода денег
async function sendMoneyTransfer(fromCardId, toCardId, amount) {
    try {
        // Создаем объект запроса на перевод
        const transferData = {
            fromCardId: parseInt(fromCardId),
            toCardId: parseInt(toCardId),
            amount: parseFloat(amount)
        };
        
        // Отправляем запрос на перевод на произвольную карту
        const result = await API.transferToAnyCard(transferData);
        console.log('Результат перевода:', result);
        return result;
    } catch (error) {
        console.error('Ошибка при выполнении перевода:', error);
        if (error.message) {
            console.error('Сообщение об ошибке:', error.message);
        }
        throw error;
    }
}

// Функция получения класса для статуса
function getStatusBadgeClass(status) {
    switch(status) {
        case 'ACTIVE':
            return 'bg-success';
        case 'BLOCKED':
            return 'bg-danger';
        case 'EXPIRED':
            return 'bg-warning';
        default:
            return 'bg-secondary';
    }
}

// Функция получения текста статуса
function getStatusText(status) {
    switch(status) {
        case 'ACTIVE':
            return 'Активна';
        case 'BLOCKED':
            return 'Заблокирована';
        case 'EXPIRED':
            return 'Истекла';
        default:
            return status;
    }
}

// Функция форматирования даты
function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU');
}
