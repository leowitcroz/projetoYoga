export * from './tipos-motor.js';
export * from './tipos-eu.js';

export const APP_NAME = 'LIFE';

/** Resposta da rota `GET /health` da API. */
export interface HealthResponse {
  status: 'ok';
}
