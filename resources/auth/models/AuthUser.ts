import type { EUserRole } from '@/src/resources/user/enums/UserRole';
import type { EUserStatus } from '@/src/resources/user/enums/UserStatus';

export interface IAuthUser {
  id: number;
  name: string;
  email: string;
  role: `${EUserRole}`;
  status: `${EUserStatus}`;
}

export interface IAuthSession {
  user: IAuthUser;
}
