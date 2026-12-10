export interface IAuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
}

/** Corpo de POST /api/auth/login e /api/auth/token/refresh — os tokens vão só nos cookies httpOnly. */
export interface IAuthSession {
  user: IAuthUser;
}
