const KEY = "yt-embed-secure-2024";

function xor(str: string, key: string): string {
  let result = "";
  for (let i = 0; i < str.length; i++) {
    result += String.fromCharCode(str.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return result;
}

export function encodeVideoId(realId: string): string {
  return btoa(xor(realId, KEY));
}

export function decodeVideoId(obfuscatedId: string): string {
  return xor(atob(obfuscatedId), KEY);
}
