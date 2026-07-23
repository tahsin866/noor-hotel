import bcrypt from 'bcryptjs';
import { ApiError } from '../../utils/ApiError';
import { CreateUserInput, UpdateUserInput } from './user.validation';
import { User } from '../../types';
import { getDb } from '../../config/database';

export class UserModel {
  findAll(page = 1, limit = 10) {
    const db = getDb();
    const offset = (page - 1) * limit;
    const users = db
      .prepare('SELECT id, name, email, role, created_at, updated_at FROM users LIMIT ? OFFSET ?')
      .all(limit, offset) as Omit<User, 'password'>[];
    const countRow = db.prepare('SELECT COUNT(*) as total FROM users').get() as { total: number };
    return { users, total: countRow.total };
  }

  findById(id: number) {
    const db = getDb();
    return db
      .prepare('SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ?')
      .get(id) as Omit<User, 'password'> | undefined;
  }

  findByEmail(email: string) {
    const db = getDb();
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email) as User | undefined;
  }

  create(data: CreateUserInput) {
    const db = getDb();
    const existing = this.findByEmail(data.email);
    if (existing) {
      throw ApiError.conflict('Email already exists');
    }

    const hashedPassword = bcrypt.hashSync(data.password, 10);
    const result = db
      .prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)')
      .run(data.name, data.email, hashedPassword, data.role);

    return this.findById(result.lastInsertRowid)!;
  }

  update(id: number, data: UpdateUserInput) {
    const db = getDb();
    const user = this.findById(id);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    if (data.email && data.email !== user.email) {
      const existing = this.findByEmail(data.email);
      if (existing) {
        throw ApiError.conflict('Email already exists');
      }
    }

    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.name) { fields.push('name = ?'); values.push(data.name); }
    if (data.email) { fields.push('email = ?'); values.push(data.email); }
    if (data.role) { fields.push('role = ?'); values.push(data.role); }

    if (fields.length === 0) return user;

    fields.push("updated_at = datetime('now')");
    values.push(id);

    db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return this.findById(id)!;
  }

  delete(id: number) {
    const db = getDb();
    const user = this.findById(id);
    if (!user) {
      throw ApiError.notFound('User not found');
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    return user;
  }
}
