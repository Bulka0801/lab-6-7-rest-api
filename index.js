const express = require('express');
const cors = require('cors');
const db = require('./src/db');
const { validateUser, validatePost, validateComment } = require('./src/validation');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Simple healthcheck
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

/**
 * ---------------- USERS ENDPOINTS ----------------
 */

// Create user
app.post('/users', (req, res) => {
  const { error, value } = validateUser(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const { firstName, lastName, birthDate, email, isActive, role } = value;

  const sql = `INSERT INTO users (firstName, lastName, birthDate, email, isActive, role)
               VALUES (?, ?, ?, ?, ?, ?)`;
  const params = [firstName, lastName, birthDate, email, isActive ? 1 : 0, role];

  db.run(sql, params, function (err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'Користувач з таким email вже існує.' });
      }
      console.error(err);
      return res.status(500).json({ error: 'Помилка сервера при створенні користувача.' });
    }

    const createdUser = {
      id: this.lastID,
      firstName,
      lastName,
      birthDate,
      email,
      isActive,
      role
    };
    res.status(201).json(createdUser);
  });
});

// Get user by id
app.get('/users/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Id користувача має бути додатнім цілим числом.' });
  }

  db.get('SELECT * FROM users WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Помилка сервера при отриманні користувача.' });
    }
    if (!row) {
      return res.status(404).json({ error: 'Користувача не знайдено.' });
    }

    row.isActive = !!row.isActive;
    res.json(row);
  });
});

// Get all users with filters
app.get('/users', (req, res) => {
  const {
    firstName,
    lastName,
    birthDateFrom,
    birthDateTo,
    role
  } = req.query;

  const conditions = [];
  const params = [];

  if (firstName) {
    conditions.push('LOWER(firstName) LIKE ?');
    params.push('%' + firstName.toLowerCase() + '%');
  }
  if (lastName) {
    conditions.push('LOWER(lastName) LIKE ?');
    params.push('%' + lastName.toLowerCase() + '%');
  }
  if (birthDateFrom) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDateFrom)) {
      return res.status(400).json({ error: 'birthDateFrom має бути у форматі YYYY-MM-DD.' });
    }
    conditions.push('birthDate >= ?');
    params.push(birthDateFrom);
  }
  if (birthDateTo) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDateTo)) {
      return res.status(400).json({ error: 'birthDateTo має бути у форматі YYYY-MM-DD.' });
    }
    conditions.push('birthDate <= ?');
    params.push(birthDateTo);
  }
  if (role) {
    const upperRole = String(role).toUpperCase();
    if (!['USER', 'ADMIN'].includes(upperRole)) {
      return res.status(400).json({ error: 'Невідома роль. Дозволені значення: USER, ADMIN.' });
    }
    conditions.push('role = ?');
    params.push(upperRole);
  }

  let sql = 'SELECT * FROM users';
  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  db.all(sql, params, (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Помилка сервера при отриманні списку користувачів.' });
    }
    rows.forEach(r => r.isActive = !!r.isActive);
    res.json(rows);
  });
});

// Update user
app.put('/users/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Id користувача має бути додатнім цілим числом.' });
  }

  const { error, value } = validateUser(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  db.get('SELECT * FROM users WHERE id = ?', [id], (err, existing) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Помилка сервера при пошуку користувача.' });
    }
    if (!existing) {
      return res.status(404).json({ error: 'Користувача не знайдено.' });
    }

    const { firstName, lastName, birthDate, email, isActive, role } = value;

    const sql = `UPDATE users
                 SET firstName = ?, lastName = ?, birthDate = ?, email = ?, isActive = ?, role = ?
                 WHERE id = ?`;
    const params = [firstName, lastName, birthDate, email, isActive ? 1 : 0, role, id];

    db.run(sql, params, function (err2) {
      if (err2) {
        if (err2.message.includes('UNIQUE constraint failed')) {
          return res.status(400).json({ error: 'Користувач з таким email вже існує.' });
        }
        console.error(err2);
        return res.status(500).json({ error: 'Помилка сервера при оновленні користувача.' });
      }

      res.json({
        id,
        firstName,
        lastName,
        birthDate,
        email,
        isActive,
        role
      });
    });
  });
});

// Delete user
app.delete('/users/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Id користувача має бути додатнім цілим числом.' });
  }

  db.run('DELETE FROM users WHERE id = ?', [id], function (err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Помилка сервера при видаленні користувача.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Користувача не знайдено.' });
    }
    return res.status(204).send();
  });
});

/**
 * ---------------- POSTS ENDPOINTS ----------------
 */

// Create post
app.post('/posts', (req, res) => {
  const { error, value } = validatePost(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const { title, text, link, userId } = value;

  // Check user
  db.get('SELECT id FROM users WHERE id = ?', [userId], (err, userRow) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Помилка сервера при перевірці користувача.' });
    }
    if (!userRow) {
      return res.status(400).json({ error: 'Користувача з таким userId не існує.' });
    }

    const sql = `INSERT INTO posts (title, text, link, userId)
                 VALUES (?, ?, ?, ?)`;
    const params = [title, text, link || null, userId];

    db.run(sql, params, function (err2) {
      if (err2) {
        console.error(err2);
        return res.status(500).json({ error: 'Помилка сервера при створенні публікації.' });
      }

      res.status(201).json({
        id: this.lastID,
        title,
        text,
        link: link || null,
        userId
      });
    });
  });
});

// Get post by id
app.get('/posts/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Id публікації має бути додатнім цілим числом.' });
  }

  db.get('SELECT * FROM posts WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Помилка сервера при отриманні публікації.' });
    }
    if (!row) {
      return res.status(404).json({ error: 'Публікацію не знайдено.' });
    }
    res.json(row);
  });
});

// Get all posts with filters
app.get('/posts', (req, res) => {
  const { title, userId } = req.query;

  const conditions = [];
  const params = [];

  if (title) {
    conditions.push('LOWER(title) LIKE ?');
    params.push('%' + title.toLowerCase() + '%');
  }

  if (userId) {
    const uid = Number(userId);
    if (!Number.isInteger(uid) || uid <= 0) {
      return res.status(400).json({ error: 'userId має бути додатнім цілим числом.' });
    }
    conditions.push('userId = ?');
    params.push(uid);
  }

  let sql = 'SELECT * FROM posts';
  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  db.all(sql, params, (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Помилка сервера при отриманні списку публікацій.' });
    }
    res.json(rows);
  });
});

// Update post
app.put('/posts/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Id публікації має бути додатнім цілим числом.' });
  }

  const { error, value } = validatePost(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  db.get('SELECT * FROM posts WHERE id = ?', [id], (err, existing) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Помилка сервера при пошуку публікації.' });
    }
    if (!existing) {
      return res.status(404).json({ error: 'Публікацію не знайдено.' });
    }

    const { title, text, link, userId } = value;

    db.get('SELECT id FROM users WHERE id = ?', [userId], (errUser, userRow) => {
      if (errUser) {
        console.error(errUser);
        return res.status(500).json({ error: 'Помилка сервера при перевірці користувача.' });
      }
      if (!userRow) {
        return res.status(400).json({ error: 'Користувача з таким userId не існує.' });
      }

      const sql = `UPDATE posts
                   SET title = ?, text = ?, link = ?, userId = ?
                   WHERE id = ?`;
      const params = [title, text, link || null, userId, id];

      db.run(sql, params, function (err2) {
        if (err2) {
          console.error(err2);
          return res.status(500).json({ error: 'Помилка сервера при оновленні публікації.' });
        }

        res.json({
          id,
          title,
          text,
          link: link || null,
          userId
        });
      });
    });
  });
});

// Delete post
app.delete('/posts/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Id публікації має бути додатнім цілим числом.' });
  }

  db.run('DELETE FROM posts WHERE id = ?', [id], function (err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Помилка сервера при видаленні публікації.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Публікацію не знайдено.' });
    }
    return res.status(204).send();
  });
});

/**
 * ---------------- COMMENTS ENDPOINTS ----------------
 */

// Create comment
app.post('/comments', (req, res) => {
  const { error, value } = validateComment(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const { text, authorId, postId } = value;

  db.get('SELECT id FROM users WHERE id = ?', [authorId], (errUser, userRow) => {
    if (errUser) {
      console.error(errUser);
      return res.status(500).json({ error: 'Помилка сервера при перевірці автора.' });
    }
    if (!userRow) {
      return res.status(400).json({ error: 'Користувача (автора) з таким id не існує.' });
    }

    db.get('SELECT id FROM posts WHERE id = ?', [postId], (errPost, postRow) => {
      if (errPost) {
        console.error(errPost);
        return res.status(500).json({ error: 'Помилка сервера при перевірці публікації.' });
      }
      if (!postRow) {
        return res.status(400).json({ error: 'Публікації з таким postId не існує.' });
      }

      const sql = `INSERT INTO comments (text, authorId, postId)
                   VALUES (?, ?, ?)`;
      const params = [text, authorId, postId];

      db.run(sql, params, function (err2) {
        if (err2) {
          console.error(err2);
          return res.status(500).json({ error: 'Помилка сервера при створенні коментаря.' });
        }

        res.status(201).json({
          id: this.lastID,
          text,
          authorId,
          postId
        });
      });
    });
  });
});

// Get comment by id
app.get('/comments/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Id коментаря має бути додатнім цілим числом.' });
  }

  db.get('SELECT * FROM comments WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Помилка сервера при отриманні коментаря.' });
    }
    if (!row) {
      return res.status(404).json({ error: 'Коментар не знайдено.' });
    }
    res.json(row);
  });
});

// Get all comments with filters (by author, by post, both)
app.get('/comments', (req, res) => {
  const { authorId, postId } = req.query;

  const conditions = [];
  const params = [];

  if (authorId) {
    const aid = Number(authorId);
    if (!Number.isInteger(aid) || aid <= 0) {
      return res.status(400).json({ error: 'authorId має бути додатнім цілим числом.' });
    }
    conditions.push('authorId = ?');
    params.push(aid);
  }

  if (postId) {
    const pid = Number(postId);
    if (!Number.isInteger(pid) || pid <= 0) {
      return res.status(400).json({ error: 'postId має бути додатнім цілим числом.' });
    }
    conditions.push('postId = ?');
    params.push(pid);
  }

  let sql = 'SELECT * FROM comments';
  if (conditions.length > 0) {
    sql += ' WHERE ' + conditions.join(' AND ');
  }

  db.all(sql, params, (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Помилка сервера при отриманні коментарів.' });
    }
    res.json(rows);
  });
});

// Get all comments for a specific post (with optional filter by author)
app.get('/posts/:postId/comments', (req, res) => {
  const postId = Number(req.params.postId);
  if (!Number.isInteger(postId) || postId <= 0) {
    return res.status(400).json({ error: 'postId має бути додатнім цілим числом.' });
  }

  const { authorId } = req.query;
  const conditions = ['postId = ?'];
  const params = [postId];

  if (authorId) {
    const aid = Number(authorId);
    if (!Number.isInteger(aid) || aid <= 0) {
      return res.status(400).json({ error: 'authorId має бути додатнім цілим числом.' });
    }
    conditions.push('authorId = ?');
    params.push(aid);
  }

  const sql = 'SELECT * FROM comments WHERE ' + conditions.join(' AND ');

  db.all(sql, params, (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Помилка сервера при отриманні коментарів публікації.' });
    }
    res.json(rows);
  });
});

// Update comment
app.put('/comments/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Id коментаря має бути додатнім цілим числом.' });
  }

  const { error, value } = validateComment(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  db.get('SELECT * FROM comments WHERE id = ?', [id], (err, existing) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Помилка сервера при пошуку коментаря.' });
    }
    if (!existing) {
      return res.status(404).json({ error: 'Коментар не знайдено.' });
    }

    const { text, authorId, postId } = value;

    db.get('SELECT id FROM users WHERE id = ?', [authorId], (errUser, userRow) => {
      if (errUser) {
        console.error(errUser);
        return res.status(500).json({ error: 'Помилка сервера при перевірці автора.' });
      }
      if (!userRow) {
        return res.status(400).json({ error: 'Користувача (автора) з таким id не існує.' });
      }

      db.get('SELECT id FROM posts WHERE id = ?', [postId], (errPost, postRow) => {
        if (errPost) {
          console.error(errPost);
          return res.status(500).json({ error: 'Помилка сервера при перевірці публікації.' });
        }
        if (!postRow) {
          return res.status(400).json({ error: 'Публікації з таким postId не існує.' });
        }

        const sql = `UPDATE comments
                     SET text = ?, authorId = ?, postId = ?
                     WHERE id = ?`;
        const params = [text, authorId, postId, id];

        db.run(sql, params, function (err2) {
          if (err2) {
            console.error(err2);
            return res.status(500).json({ error: 'Помилка сервера при оновленні коментаря.' });
          }

          res.json({
            id,
            text,
            authorId,
            postId
          });
        });
      });
    });
  });
});

// Delete comment
app.delete('/comments/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Id коментаря має бути додатнім цілим числом.' });
  }

  db.run('DELETE FROM comments WHERE id = ?', [id], function (err) {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Помилка сервера при видаленні коментаря.' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Коментар не знайдено.' });
    }
    return res.status(204).send();
  });
});

// Global 404 for unknown routes
app.use((req, res) => {
  res.status(404).json({ error: 'Ресурс не знайдено.' });
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
