export interface AuthActionState {
  success: boolean;
  message: string;
  error?: string;
}

export type LoginActionState = AuthActionState;
