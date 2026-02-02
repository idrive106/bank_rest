# Система управления банковскими картами

Backend-приложение на Java 17 (Spring Boot) для управления банковскими картами с аутентификацией через JWT и ролевым доступом.

## 🚀 Технологии

- **Java 17**
- **Spring Boot 3.2.0**
- **Spring Security** с JWT
- **Spring Data JPA**
- **PostgreSQL 15**
- **Liquibase** для миграций БД
- **Swagger/OpenAPI** для документации API
- **Docker Compose** для развёртывания

## 📋 Требования

- Java 17 или выше
- Maven 3.6+
- Docker и Docker Compose (для запуска PostgreSQL)

## 🔧 Установка и запуск

### 1. Запуск базы данных

Запустите PostgreSQL через Docker Compose:

```bash
docker-compose up -d
```

Это создаст контейнер PostgreSQL на порту 5432 с:
- БД: `bankdb`
- Пользователь: `bankuser`
- Пароль: `bankpass`

### 2. Настройка приложения

Настройки подключения к БД находятся в `src/main/resources/application.yml`. По умолчанию они соответствуют настройкам Docker Compose.

### 3. Запуск приложения

Соберите и запустите приложение:

```bash
mvn clean install
mvn spring-boot:run
```

Или используйте IDE для запуска класса `BankCardsApplication`.

Приложение будет доступно по адресу: `http://localhost:8080`

## 📚 API Документация

После запуска приложения документация Swagger UI доступна по адресу:
- **Swagger UI**: http://localhost:8080/swagger-ui.html
- **OpenAPI JSON**: http://localhost:8080/api-docs

## 🔐 Аутентификация

### Учётные данные по умолчанию

При первом запуске создаётся администратор:
- **Логин**: `admin`
- **Пароль**: `admin`

### Регистрация нового пользователя

Любой пользователь может зарегистрироваться через публичный эндпоинт `/api/auth/register`:

```json
{
  "username": "newuser",
  "password": "password123",
  "email": "user@example.com"
}
```

Ответ:
```json
{
  "id": 2,
  "username": "newuser",
  "email": "user@example.com",
  "roles": [
    {
      "id": 2,
      "name": "USER"
    }
  ]
}
```

**Примечание**: При регистрации автоматически присваивается роль `USER`.

### Получение JWT токена

Отправьте POST запрос на `/api/auth/login`:

```json
{
  "username": "admin",
  "password": "admin"
}
```

Ответ:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "type": "Bearer",
  "id": 1,
  "username": "admin",
  "email": "admin@bank.com",
  "roles": ["ADMIN"]
}
```

### Использование токена

Добавьте заголовок в запросы:
```
Authorization: Bearer <ваш_токен>
```

## 👥 Роли и возможности

### Администратор (ADMIN)

- Создание, блокировка, активация и удаление карт
- Управление пользователями (CRUD)
- Просмотр всех карт в системе

### Пользователь (USER)

- Просмотр своих карт (с поиском и пагинацией)
- Запрос блокировки своей карты
- Переводы между своими картами
- Просмотр баланса

## 📡 Основные эндпоинты

### Аутентификация
- `POST /api/auth/register` - Регистрация нового пользователя (публичный)
- `POST /api/auth/login` - Вход в систему

### Карты
- `GET /api/cards` - Список карт (с фильтрацией и пагинацией)
- `POST /api/cards` - Создать карту (ADMIN)
- `GET /api/cards/{id}` - Получить карту по ID
- `PUT /api/cards/{id}/status?status=BLOCKED` - Изменить статус карты
- `DELETE /api/cards/{id}` - Удалить карту (ADMIN)
- `POST /api/cards/transfer` - Перевод между своими картами

### Пользователи (ADMIN)
- `GET /api/users` - Список пользователей
- `POST /api/users` - Создать пользователя
- `GET /api/users/{id}` - Получить пользователя по ID
- `DELETE /api/users/{id}` - Удалить пользователя

## 🔒 Безопасность

- Номера карт шифруются в базе данных (AES)
- Номера карт маскируются при отображении (формат: `**** **** **** 1234`)
- JWT токены с настраиваемым временем жизни
- Ролевой доступ к эндпоинтам
- Валидация всех входящих данных

## 🗄️ Структура базы данных

Миграции Liquibase находятся в `src/main/resources/db/migration/`:

- `001-create-roles-table.xml` - Таблица ролей
- `002-create-users-table.xml` - Таблица пользователей
- `003-create-user-roles-table.xml` - Связь пользователей и ролей
- `004-create-cards-table.xml` - Таблица карт
- `005-insert-default-roles.xml` - Роли ADMIN и USER
- `006-insert-default-admin.xml` - Администратор по умолчанию
- `007-reset-admin-user.xml` - Восстанавливает пользователя admin и его роль независимо от предыдущих изменений

## 🧪 Тестирование

Для запуска тестов:

```bash
mvn test
```

## 📝 Примеры запросов

### Регистрация нового пользователя

```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "newuser",
    "password": "password123",
    "email": "user@example.com"
  }'
```

### Создание карты (ADMIN)

```bash
curl -X POST http://localhost:8080/api/cards \
  -H "Authorization: Bearer <токен>" \
  -H "Content-Type: application/json" \
  -d '{
    "cardNumber": "1234567890123456",
    "cardholderName": "IVAN IVANOV",
    "expiryDate": "2025-12-31",
    "balance": 1000.00
  }'
```

### Перевод между картами (USER)

```bash
curl -X POST http://localhost:8080/api/cards/transfer \
  -H "Authorization: Bearer <токен>" \
  -H "Content-Type: application/json" \
  -d '{
    "fromCardId": 1,
    "toCardId": 2,
    "amount": 100.00
  }'
```

## 🛠️ Разработка

### Структура проекта

```
src/main/java/com/example/bankcards/
├── config/          # Конфигурации (OpenAPI)
├── controller/      # REST контроллеры
├── dto/             # Data Transfer Objects
├── entity/          # JPA сущности
├── exception/       # Обработка исключений
├── repository/      # JPA репозитории
├── security/        # Spring Security конфигурация
├── service/         # Бизнес-логика
└── util/            # Утилиты (шифрование, маскирование)
```

### Настройка JWT

Параметры JWT настраиваются в `application.yml`:
- `jwt.secret` - Секретный ключ для подписи токенов
- `jwt.expiration` - Время жизни токена в миллисекундах (по умолчанию 24 часа)

## 📄 Лицензия

Этот проект создан в учебных целях.
