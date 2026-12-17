import { sleep } from 'k6';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';
import http from 'k6/http';
import { Rate, Trend } from 'k6/metrics';

const productIds = new SharedArray('IDs de productos', () => {
  const ids = JSON.parse(open('../data/product-ids.json'));
  if (ids.length !== 19 || Array.from({ length: 19 }, (_, i) => i + 1)
    .some((id) => !ids.includes(id))) {
    throw new Error('El archivo debe contener una vez cada ID del 1 al 19.');
  }
  return ids;
});

const smoke = __ENV.PROFILE === 'smoke';
const baseUrl = smoke ? 'https://fakestoreapi.com' : 'http://127.0.0.1:8765';
const rampUpSeconds = 100;
const holdSeconds = 25 * 60;
const productSuccess = new Rate('product_success');
const phaseDuration = {
  ramp_up: new Trend('ramp_up_duration', true),
  hold: new Trend('hold_duration', true),
  ramp_down: new Trend('ramp_down_duration', true),
};

http.setResponseCallback(http.expectedStatuses(200));

export const options = {
  scenarios: {
    products: smoke
      ? { executor: 'shared-iterations', vus: 1, iterations: 1, maxDuration: '30s' }
      : {
          executor: 'ramping-vus',
          startVUs: 0,
          stages: [
            { duration: `${rampUpSeconds}s`, target: 100 },
            { duration: `${holdSeconds}s`, target: 100 },
            { duration: '100s', target: 0 },
          ],
          gracefulRampDown: '0s',
          gracefulStop: '0s',
        },
  },
  systemTags: ['status', 'method', 'name', 'scenario', 'error', 'error_code', 'expected_response'],
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'p(99)', 'max', 'count'],
  thresholds: smoke
    ? { product_success: ['rate==1'] }
    : {
        product_success: ['rate>=0.99'],
        http_req_duration: ['p(95)<500'],
        ...Object.fromEntries(productIds.map((id) => [`http_reqs{product_id:${id}}`, ['count>0']])),
      },
};

function currentPhase() {
  const elapsed = (Date.now() - exec.scenario.startTime) / 1000;
  if (elapsed < rampUpSeconds) return 'ramp_up';
  if (elapsed < rampUpSeconds + holdSeconds) return 'hold';
  return 'ramp_down';
}

export default function () {
  // También se espera antes de la primera solicitud de cada VU.
  sleep(4 + Math.random() * 4);

  const id = productIds[exec.scenario.iterationInTest % productIds.length];
  const phase = smoke ? 'smoke' : currentPhase();
  const response = http.get(`${baseUrl}/products/${id}`, {
    redirects: 0,
    timeout: '10s',
    tags: { name: 'GET /products/:id', product_id: String(id), phase },
  });

  let matchesProduct = false;
  if (response.status === 200) {
    try {
      matchesProduct = response.json('id') === id;
    } catch {
      // Un cuerpo que no sea JSON también cuenta como fallo funcional.
    }
  }
  productSuccess.add(matchesProduct, { phase });

  if (!smoke) phaseDuration[phase].add(response.timings.duration);
}
