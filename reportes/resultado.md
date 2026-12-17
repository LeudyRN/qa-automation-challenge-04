# Resultados del desafío 04

## Alcance

El 17 de diciembre de 2026 se ejecutaron dos perfiles desde Windows 11 Pro de 64 bits con k6 2.1.0 y Node.js 22.13.0. El ensayo de 100 usuarios virtuales se realizó contra una réplica local con productos en memoria. En Fake Store API se hizo una sola consulta de verificación.

## Verificación de Fake Store API

`GET https://fakestoreapi.com/products/1` devolvió HTTP 200 y un cuerpo JSON con `id: 1`. k6 registró **487,18 ms** en `http_req_duration`. La muestra confirma que la ruta respondió durante la verificación. Se requieren más observaciones para estimar la latencia bajo concurrencia, percentiles o capacidad del servicio público. [Resumen de k6](smoke.json)

## Prueba de carga local

La ejecución duró **28 min 20 s**, alcanzó 100 VU y procesó **26.631 solicitudes**. Todas devolvieron HTTP 200 con el ID solicitado. k6 terminó con código 0 y aprobó todos los umbrales configurados. [Resumen de k6](carga-local.json)

| Métrica | Resultado | Criterio |
| --- | ---: | --- |
| Éxito funcional | 100 % (26.631 de 26.631) | ≥ 99 % |
| Errores HTTP o de transporte | 0 de 26.631 | Métrica observada |
| Cobertura de IDs | 19 de 19 | ≥ 1 solicitud por ID |
| Rendimiento global | 15,67 solicitudes/s | Métrica observada |
| Latencia media | 0,158 ms | Métrica observada |
| Latencia p90 | 0,522 ms | Métrica observada |
| Latencia p95 | 0,667 ms | < 500 ms |
| Latencia p99 | 0,742 ms | Métrica observada |
| Latencia máxima | 1,510 ms | Métrica observada |

Cada ID recibió entre 1.397 y 1.405 solicitudes. La latencia es el tiempo HTTP de k6 y excluye la espera previa del VU. La mediana registrada fue de 0 ms. Para interpretar esta medición local submilisegundo se usan los percentiles superiores.

| Fase | Ventana | Solicitudes | Solicitudes/s | p95 |
| --- | ---: | ---: | ---: | ---: |
| Subida | 100 s | 780 | 7,80 | 0,729 ms |
| Meseta | 1.500 s | 25.005 | 16,67 | 0,661 ms |
| Bajada | 100 s | 846 | 8,46 | 0,694 ms |

El caudal por fase divide sus solicitudes por la duración programada de la ventana. La fase corresponde al instante de inicio de cada GET.

## Conclusiones y recomendaciones

- La meseta sostuvo 16,67 solicitudes/s, cerca de las 100 ÷ 6 = 16,67 solicitudes/s esperadas con una espera media de seis segundos. El ritmo observado está condicionado por la pausa de cada VU. Para medir la capacidad máxima conviene una prueba escalonada con ritmo de llegada controlado en un entorno autorizado.
- El p95 de la meseta quedó por debajo del observado durante las dos rampas y se registraron cero errores. El ensayo local no mostró señales de saturación con este perfil. Para localizar un posible cuello de botella en un entorno representativo, conviene correlacionar la latencia por ventana con CPU, colas y, si el servicio usa una base de datos, el tiempo de consulta y la ocupación del pool de conexiones.
- El umbral de 500 ms fue un criterio de ensayo. La réplica sirve datos en memoria mediante HTTP local, por lo que la medición excluye la red externa, TLS y las dependencias del servicio público. Conviene acordar umbrales de p95, p99 y errores con el responsable del servicio antes de evaluar su cumplimiento en un entorno autorizado.
