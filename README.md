# Лабораторна робота №6-7 — REST API

## Опис

REST API сервіс, який реалізує три ресурси:

- **Користувачі** (`users`)
- **Публікації** (`posts`)
- **Коментарі** (`comments`)

Всі CRUD-операції реалізовані через базу даних **SQLite** (файл `database.sqlite` в корені проєкту).

Сервіс написаний на **Node.js** (Express).
---

## 1. Вимоги

- Node.js (версія 18+ бажано, але підійде і 16+)
- npm (звичайно ставиться разом з Node.js)

База даних — SQLite, жодних додаткових сервісів ставити не потрібно. Файл БД створюється автоматично при старті сервера.

---

## 2. Інструкція з запуску з нуля

1. **Клонувати репозиторій** (або розпакувати архів у папку):

   ```bash
   cd rest-api-lab-6-7
   ```

2. **Встановити залежності:**

   ```bash
   npm install
   ```

3. **Запустити сервер:**

   ```bash
   npm start
   ```

4. За замовчуванням сервер слухає порт **3000**:

   ```
   http://localhost:3000
   ```

5. Перевірка, що все працює:

   ```bash
   curl http://localhost:3000/health
   ```

   Відповідь:

   ```json
   { "status": "ok" }
   ```

---

## 3. Структура проєкту

```text
rest-api-lab-6-7/
  ├─ index.js          # Головний файл сервера (маршрути + логіка)
  ├─ package.json      # Залежності та скрипти
  ├─ database.sqlite   # Файл бази даних (створюється автоматично)
  ├─ README.md         # Цей файл
  └─ src/
      ├─ db.js         # Підключення до SQLite + створення таблиць
      └─ validation.js # Простенька валідація вхідних даних
```

---

## 4. Реалізовані таблиці (SQLite)

### users

- `id` (INTEGER, PK, AUTOINCREMENT)
- `firstName` (TEXT, NOT NULL)
- `lastName` (TEXT, NOT NULL)
- `birthDate` (TEXT, NOT NULL, формат `YYYY-MM-DD`)
- `email` (TEXT, NOT NULL, UNIQUE)
- `isActive` (INTEGER, 0 або 1)
- `role` (TEXT, `USER` або `ADMIN`)

### posts

- `id` (INTEGER, PK, AUTOINCREMENT)
- `title` (TEXT, NOT NULL)
- `text` (TEXT, NOT NULL)
- `link` (TEXT, NULL)
- `userId` (INTEGER, NOT NULL, FK → users.id)

### comments

- `id` (INTEGER, PK, AUTOINCREMENT)
- `text` (TEXT, NOT NULL)
- `authorId` (INTEGER, NOT NULL, FK → users.id)
- `postId` (INTEGER, NOT NULL, FK → posts.id)

---

## 5. REST-ендпоінти

### 5.1. Користувачі (`/users`)

#### Створити користувача

`POST /users`

```json
{
  "firstName": "Ivan",
  "lastName": "Petrenko",
  "birthDate": "2000-01-15",
  "email": "ivan@example.com",
  "isActive": true,
  "role": "USER"
}
```

**Можливі відповіді:**

- `201 Created` — успішно створено
- `400 Bad Request` — помилка валідації
- `500 Internal Server Error` — помилка сервера

#### Отримати користувача за Id

`GET /users/:id`

- `200 OK` — повертає користувача
- `400 Bad Request` — якщо id не число
- `404 Not Found` — якщо користувача немає

#### Отримати всіх користувачів + фільтри

`GET /users`

Підтримуються query-параметри:

- `firstName` — частковий пошук (LIKE)
- `lastName`
- `birthDateFrom` — формат `YYYY-MM-DD`
- `birthDateTo` — формат `YYYY-MM-DD`
- `role` — `USER` або `ADMIN`

Приклад:

```bash
GET /users?firstName=iv&role=USER
```

#### Оновити користувача

`PUT /users/:id`

Тіло таке ж, як при створенні (`POST /users`).

Повертає:

- `200 OK` — оновлений користувач
- `400 Bad Request` — помилка валідації або id
- `404 Not Found` — користувача немає

#### Видалити користувача

`DELETE /users/:id`

- `204 No Content` — успіх
- `400 Bad Request` — некоректний id
- `404 Not Found` — користувача немає

---

### 5.2. Публікації (`/posts`)

#### Створити публікацію

`POST /posts`

```json
{
  "title": "Мій перший пост",
  "text": "Текст публікації",
  "link": "https://example.com",
  "userId": 1
}
```

- Перевіряється, чи існує користувач з `userId`.
- `201 Created` або `400` / `500`.

#### Отримати публікацію за Id

`GET /posts/:id`

#### Отримати всі публікації + фільтри

`GET /posts`

Query-параметри:

- `title` — частковий пошук по назві
- `userId` — фільтр за користувачем

Приклад:

```bash
GET /posts?title=перший&userId=1
```

#### Оновити публікацію

`PUT /posts/:id`

Тіло, як при створенні.

#### Видалити публікацію

`DELETE /posts/:id`

---

### 5.3. Коментарі (`/comments`)

#### Створити коментар

`POST /comments`

```json
{
  "text": "Класна публікація!",
  "authorId": 1,
  "postId": 2
}
```

- Перевіряється існування автора та публікації.
- `201 Created` або `400` / `500`.

#### Отримати коментар за Id

`GET /comments/:id`

#### Отримати всі коментарі (фільтри)

`GET /comments`

Query-параметри:

- `authorId`
- `postId`

Приклади:

- `GET /comments?authorId=1` — всі коментарі автора.
- `GET /comments?postId=2` — всі коментарі до публікації.
- `GET /comments?authorId=1&postId=2` — всі коментарі автора до конкретної публікації.

#### Отримати всі коментарі публікації за Id

`GET /posts/:postId/comments`

Додатковий фільтр:

- `authorId` — `GET /posts/2/comments?authorId=1`

#### Оновити коментар

`PUT /comments/:id`

Тіло, як при створенні.

#### Видалити коментар

`DELETE /comments/:id`

---

## 6. Валідація та статус-коди

- Валідація типів та обов'язкових полів реалізована в `src/validation.js`.
- Email перевіряється на наявність `@` та базовий формат.
- Дати перевіряються за шаблоном `YYYY-MM-DD`.
- Статуси:
  - `200 OK` — успішні GET/PUT
  - `201 Created` — успішний POST
  - `204 No Content` — успішний DELETE
  - `400 Bad Request` — помилки валідації, некоректні параметри
  - `404 Not Found` — ресурс не знайдено
  - `500 Internal Server Error` — внутрішня помилка сервера
---

## 7. Примітка щодо БД та DBeaver

Файл `database.sqlite` можна відкрити у **DBeaver** як звичайну SQLite базу і переглядати дані в таблицях `users`, `posts`, `comments`.