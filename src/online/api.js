// Chamadas ao servidor online (worker/index.js)

export class ApiFailure extends Error {
  constructor(message, status) {
    super(message);
    this.status = status; // 0 = sem conexão
  }
}

export const api = async (path, { method = 'GET', body } = {}) => {
  let response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    });
  } catch {
    throw new ApiFailure('Sem conexão com a internet.', 0);
  }
  // Hospedagem sem o servidor devolve a própria página do app (HTML)
  if (!(response.headers.get('Content-Type') || '').includes('application/json')) {
    throw new ApiFailure('Servidor indisponível.', response.status >= 500 ? response.status : 404);
  }
  const data = await response.json();
  if (!response.ok) throw new ApiFailure(data.error || 'Erro no servidor.', response.status);
  return data;
};
