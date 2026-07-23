import { Request } from 'express';

export interface JwtPayload {
  userId: number;
  email: string;
  role: 'admin' | 'staff';
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export interface User {
  id: number;
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'staff';
  created_at: string;
  updated_at: string;
}

export interface Room {
  id: number;
  room_number: string;
  room_type: 'single' | 'double' | 'suite' | 'deluxe';
  price_per_night: number;
  status: 'available' | 'occupied' | 'maintenance';
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: number;
  guest_name: string;
  guest_phone: string;
  guest_email: string | null;
  room_id: number;
  user_id: number;
  check_in: string;
  check_out: string;
  total_amount: number;
  status: 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';
  notes: string | null;
  created_at: string;
  updated_at: string;
}
