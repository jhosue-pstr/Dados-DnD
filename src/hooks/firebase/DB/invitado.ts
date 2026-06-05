import { type User } from "firebase/auth";

export function esInvitado(user: User | null): boolean {
  return user?.isAnonymous ?? false;
}
