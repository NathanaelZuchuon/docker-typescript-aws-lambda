export interface User {
  id: string;
  name: string;
  email: string;
}

export interface InputPayload {
  user: User;
}
