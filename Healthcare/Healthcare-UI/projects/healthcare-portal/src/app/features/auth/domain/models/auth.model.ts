export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  userType: 'Admin' | 'Doctor' | 'Patient';
}

export interface AuthResponse {
  token?: string;
  refreshToken?: string;
  requiresMfa: boolean;
  tempToken?: string;
  user?: User;
}
