import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const productIds = JSON.parse(readFileSync(
  new URL('../data/product-ids.json', import.meta.url), 'utf8',
));
const products = new Map(productIds.map((id) => [
  String(id),
  JSON.stringify({
    id,
    title: `Producto de prueba ${id}`,
    price: 10 + id,
    description: 'Datos sintéticos para la prueba de carga.',
    category: 'pruebas',
    image: 'https://example.com/product.png',
    rating: { rate: 4, count: 15 },
  }),
]));

createServer((request, response) => {
  const path = request.url.match(/^\/products\/(\d+)$/);
  const product = path && products.get(path[1]);

  if (request.method !== 'GET' || !product) {
    response.writeHead(404, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ error: 'Producto no encontrado' }));
    return;
  }

  response.writeHead(200, { 'Content-Type': 'application/json' });
  response.end(product);
}).listen(8765, '127.0.0.1', () => {
  console.log('Servidor de prueba en http://127.0.0.1:8765');
});
