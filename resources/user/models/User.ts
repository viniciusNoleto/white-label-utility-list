import type { EUserRole } from '../enums/UserRole';
import type { EUserStatus } from '../enums/UserStatus';

export interface IUser {
  id: number;
  name: string;
  email: string;
  role: `${EUserRole}`;
  status: `${EUserStatus}`;
  privacy_accepted_at: string | null;
  created_at: string;
  updated_at: string;
}
