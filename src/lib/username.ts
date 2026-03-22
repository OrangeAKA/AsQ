const USERNAME_KEY = "atc_username";

export function getSavedUsername(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(USERNAME_KEY);
}

export function saveUsername(name: string) {
  localStorage.setItem(USERNAME_KEY, name.trim());
}
