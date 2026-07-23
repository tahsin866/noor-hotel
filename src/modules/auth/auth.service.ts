import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../../config';
import { ApiError } from '../../utils/ApiError';
import { RegisterInput, LoginInput } from './auth.validation';
import { User } from '../../types';
import { getDb } from '../../config/database';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function signToken(payload: object): string {
  return jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.expiresIn } as any);
}

export class AuthService {
  async register(data: RegisterInput) {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(data.email) as User | undefined;
    if (existing) {
      throw ApiError.conflict('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const result = db
      .prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)')
      .run(data.name, data.email, hashedPassword, data.role);

    const user = db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(result.lastInsertRowid) as Record<string, unknown>;

    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    return { user, token };
  }

  async login(data: LoginInput) {
    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(data.email) as User | undefined;
    if (!user) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const isValid = await bcrypt.compare(data.password, user.password);
    if (!isValid) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    const { password: _, ...userWithoutPassword } = user;
    return { user: userWithoutPassword, token };
  }
}
