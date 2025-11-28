/**
 * Валідатор користувача.
 * Очікує об'єкт з полями:
 * firstName, lastName, birthDate (YYYY-MM-DD), email, isActive (boolean), role ('USER' | 'ADMIN')
 */
function validateUser(body) {
  const errors = [];

  const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
  const lastName = typeof body.lastName === 'string' ? body.lastName.trim() : '';
  const birthDate = typeof body.birthDate === 'string' ? body.birthDate.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const isActive = body.isActive;
  const role = typeof body.role === 'string' ? body.role.trim().toUpperCase() : '';

  if (!firstName) {
    errors.push('Поле firstName є обов`язковим.');
  }
  if (!lastName) {
    errors.push('Поле lastName є обов`язковим.');
  }

  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
    errors.push('birthDate є обов`язковим і має бути у форматі YYYY-MM-DD.');
  } else {
    const date = new Date(birthDate);
    if (Number.isNaN(date.getTime())) {
      errors.push('birthDate має бути коректною датою.');
    }
  }

  if (!email) {
    errors.push('Поле email є обов`язковим.');
  } else {
    const emailRegex = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
    if (!emailRegex.test(email)) {
      errors.push('Email має бути коректним і містити символ @.');
    }
  }

  if (typeof isActive !== 'boolean') {
    errors.push('Поле isActive має бути типу boolean (true/false).');
  }

  if (!['USER', 'ADMIN'].includes(role)) {
    errors.push('Поле role має бути USER або ADMIN.');
  }

  if (errors.length > 0) {
    return { error: errors.join(' '), value: null };
  }

  return {
    error: null,
    value: { firstName, lastName, birthDate, email, isActive, role }
  };
}

/**
 * Валідатор публікації.
 * Очікує: title, text, (link - необов'язкове), userId (number)
 */
function validatePost(body) {
  const errors = [];

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  const link = typeof body.link === 'string' ? body.link.trim() : null;
  const userId = Number(body.userId);

  if (!title) {
    errors.push('Поле title є обов`язковим.');
  }
  if (!text) {
    errors.push('Поле text є обов`язковим.');
  }
  if (!Number.isInteger(userId) || userId <= 0) {
    errors.push('userId має бути додатнім цілим числом.');
  }

  if (errors.length > 0) {
    return { error: errors.join(' '), value: null };
  }

  return {
    error: null,
    value: { title, text, link, userId }
  };
}

/**
 * Валідатор коментаря.
 * Очікує: text, authorId (number), postId (number)
 */
function validateComment(body) {
  const errors = [];

  const text = typeof body.text === 'string' ? body.text.trim() : '';
  const authorId = Number(body.authorId);
  const postId = Number(body.postId);

  if (!text) {
    errors.push('Поле text є обов`язковим.');
  }
  if (!Number.isInteger(authorId) || authorId <= 0) {
    errors.push('authorId має бути додатнім цілим числом.');
  }
  if (!Number.isInteger(postId) || postId <= 0) {
    errors.push('postId має бути додатнім цілим числом.');
  }

  if (errors.length > 0) {
    return { error: errors.join(' '), value: null };
  }

  return {
    error: null,
    value: { text, authorId, postId }
  };
}

module.exports = {
  validateUser,
  validatePost,
  validateComment
};
