# Desafío 04 · Automatización de pruebas de rendimiento

Prueba de `GET /products/{id}` con k6 y datos externos. El perfil de carga usa una réplica local del endpoint. El perfil de verificación consulta `https://fakestoreapi.com/products/1` una sola vez.

## Requisitos

- k6 2.1.0, versión usada para la medición.
- Node.js 18 o posterior para ejecutar la réplica sin dependencias.

## Ejecutar la prueba de carga

Desde la raíz del repositorio, inicia la réplica en una terminal.

```sh
node mock/server.mjs
```

En otra terminal, crea el directorio de salida y ejecuta k6.

```sh
mkdir results
k6 run --summary-export=results/load.json tests/products.js
```

La prueba tarda **28 min 20 s**. Al finalizar, k6 muestra el resumen y escribe las métricas en `results/load.json`. Puedes cerrar el servidor con Ctrl+C.

## Verificar el endpoint público

Con el directorio `results` creado, ejecuta el perfil de una sola solicitud. Este perfil usa un VU y no requiere la réplica local.

```sh
k6 run --summary-export=results/smoke.json -e PROFILE=smoke tests/products.js
```

## Diseño

| Fase | Duración | Usuarios virtuales |
| --- | ---: | --- |
| Subida | 100 s | De 0 a 100, uno más por segundo |
| Meseta | 25 min | 100 |
| Bajada | 100 s | De 100 a 0, uno menos por segundo |

- El ejecutor `ramping-vus` controla la concurrencia. Cada VU espera entre 4 y 8 segundos, elegidos uniformemente, antes de su primera solicitud y de cada solicitud posterior. Aplicar la espera a cada iteración mantiene un ritmo por usuario durante la meseta.
- Los IDs del 1 al 19 se leen de [un archivo JSON](data/product-ids.json) al iniciar k6. El índice global de iteración recorre los IDs de manera cíclica y k6 comprueba la cobertura de cada ID.
- Una solicitud tiene éxito funcional si devuelve HTTP 200, un cuerpo JSON y el ID solicitado. El tiempo límite es de 10 s. Los umbrales de ensayo son al menos 99 % de éxito funcional, p95 global inferior a 500 ms y al menos una solicitud registrada por ID.
- Al retirar un VU se interrumpe su iteración en curso para respetar la bajada programada. Una espera interrumpida antes de iniciar el GET queda fuera del total de solicitudes. Las latencias HTTP excluyen la espera del VU y cada fase se asigna al iniciar el GET.
- La réplica sirve productos sintéticos en memoria mediante HTTP local. La medición caracteriza el escenario de carga y el servidor de prueba en este entorno.

La implementación sigue la documentación de [rampas de usuarios virtuales de k6](https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/ramping-vus/) y de [parametrización de datos](https://grafana.com/docs/k6/latest/examples/data-parameterization/).

## Resultados

El [informe de resultados](reportes/resultado.md) reúne las métricas, las conclusiones, las recomendaciones y los resúmenes JSON de k6.
