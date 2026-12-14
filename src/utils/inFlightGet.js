const inFlightRequests = new Map();

function getAuthorizationHeader(headers) {
  if (!headers) return "";
  if (typeof Headers !== "undefined" && headers instanceof Headers) {
    return headers.get("Authorization") || "";
  }
  if (Array.isArray(headers)) {
    const entry = headers.find(
      ([name]) => String(name).toLowerCase() === "authorization"
    );
    return entry ? String(entry[1] || "") : "";
  }
  const entry = Object.entries(headers).find(
    ([name]) => String(name).toLowerCase() === "authorization"
  );
  return entry ? String(entry[1] || "") : "";
}

export async function fetchInFlightGet(url, options = {}) {
  const method = String(options.method || "GET").toUpperCase();
  if (method !== "GET") {
    return fetch(url, options);
  }

  if (String(options.credentials || "").toLowerCase() === "include") {
    return fetch(url, { ...options, method: "GET" });
  }

  const authorization = getAuthorizationHeader(options.headers);
  const explicitlyNoCookies =
    String(options.credentials || "").toLowerCase() === "omit";

  if (!authorization && !explicitlyNoCookies) {
    return fetch(url, { ...options, method: "GET" });
  }

  const key = `${method}:${url}:${authorization}`;

  if (inFlightRequests.has(key)) {
    const existingResponse = await inFlightRequests.get(key);
    return existingResponse.clone();
  }

  const request = fetch(url, { ...options, method: "GET" });
  inFlightRequests.set(key, request);

  try {
    const response = await request;
    return response.clone();
  } finally {
    inFlightRequests.delete(key);
  }
}
