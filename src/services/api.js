async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const apiGet = (url) => request(url, { method: "GET" });

export const apiPost = (url, body) =>
  request(url, { method: "POST", body: JSON.stringify(body) });

export const apiPut = (url, body) =>
  request(url, { method: "PUT", body: JSON.stringify(body) });

export const apiDelete = (url) => request(url, { method: "DELETE" });
