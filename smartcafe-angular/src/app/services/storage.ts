export function read<T>(key:string, fallback:T):T {
  try {
    const value=localStorage.getItem(key);
    if (!value) return fallback;
    return JSON.parse(value) ?? fallback;
  } catch {
    return fallback;
  }
}

export function save(key:string, value:unknown){
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
