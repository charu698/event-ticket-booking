const TOKEN_KEY = "tickethub.token";
const USER_KEY = "tickethub.user";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable (private mode); the session then lasts until reload.
  }
}

export const tokenStorage = {
  get: () => read(TOKEN_KEY),
  set: (token: string) => write(TOKEN_KEY, token),
  getUserJson: () => read(USER_KEY),
  setUserJson: (json: string) => write(USER_KEY, json),
  clear: () => {
    write(TOKEN_KEY, null);
    write(USER_KEY, null);
  },
};
