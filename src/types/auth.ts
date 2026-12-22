export type LoginRequest = {
  email: string;
  password: string;
};

export type AuthResponse = {
  token: string;
  tokenType: string;
  userId: number;
  name: string;
  email: string;
  role: string;
};
