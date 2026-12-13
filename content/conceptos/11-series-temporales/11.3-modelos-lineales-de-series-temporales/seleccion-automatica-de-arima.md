---
id: seleccion-automatica-de-arima
titulo: Selección automática de ARIMA
titulo_en: Automatic ARIMA selection
alias:
  - auto ARIMA
  - algoritmo de Hyndman-Khandakar
  - búsqueda escalonada
modulo: 11
submodulo: '11.3'
orden: 13
nivel: intermedio
prerrequisitos:
  - criterios-de-informacion-en-series-temporales
  - prueba-kpss
etiquetas:
  - selección de modelos
  - automatización
  - ARIMA
  - pronóstico masivo
resumen: >
  La selección automática elige d con pruebas de raíz unitaria y luego busca p y q por pasos, moviéndose al modelo vecino
  con menor AICc hasta que ninguno mejora. Permite ajustar miles de series sin intervención manual.
formula: '(p, q)^* = \arg\min_{(p, q)} \mathrm{AICc}(p, d, q)'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: auto-arima
    modelo: 1
    n: 200
referencias:
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Una cadena de supermercados necesita pronosticar la venta semanal de cada producto en cada tienda: cientos de miles de series. Nadie puede revisar correlogramas a mano para cada una. La **selección automática** reproduce los pasos de Box-Jenkins con reglas fijas: decide cuántas diferencias tomar con pruebas de raíz unitaria, y después busca los órdenes que minimizan el AICc.

Probar todas las combinaciones de órdenes sería lento, así que el algoritmo de Hyndman y Khandakar hace una búsqueda escalonada: empieza con unos pocos modelos sencillos, se queda con el mejor y prueba sus vecinos, cambiando $p$ o $q$ en uno, agregando o quitando la constante. Si alguno mejora el AICc, se mueve ahí y repite; cuando ningún vecino mejora, se detiene. El resultado no siempre es el óptimo global, pero es bueno y rápido.

## Definición

:::definicion[Algoritmo de Hyndman-Khandakar]
1. Elegir $d$ aplicando pruebas KPSS sucesivas: se diferencia mientras se rechace la estacionariedad. Para series estacionales, elegir $D$ con una prueba de fuerza estacional.
2. Ajustar los modelos iniciales ARIMA$(0, d, 0)$, $(1, d, 0)$, $(0, d, 1)$ y $(2, d, 2)$, con constante si $d \le 1$.
3. Tomar el de menor AICc como modelo actual.
4. Ajustar sus vecinos: $p \pm 1$, $q \pm 1$, $p$ y $q$ a la vez $\pm 1$, con y sin constante.
5. Si algún vecino tiene menor AICc, convertirlo en el actual y volver al paso 4; si no, terminar.
:::

:::nota[Qué significa cada símbolo]
- $p$, $d$, $q$: órdenes del ARIMA; $D$: diferencias estacionales.
- AICc: criterio de información de Akaike corregido.
- $\arg\min$: combinación que hace mínimo el criterio.
:::

## Cómo usar la visualización

Se simula una serie del modelo elegido en el selector y la barra de pasos sigue la búsqueda escalonada sobre los ARMA$(p, q)$ con $p, q \le 3$: primero los cuatro modelos iniciales, después los vecinos del mejor, que cambian $p$, $q$ o ambos en uno, hasta que ninguno mejora. Cada paso llena una celda de la tabla con su AICc y dice si mejora. Al terminar se resaltan el modelo elegido y el mínimo de toda la tabla, y las celdas que la búsqueda no visitó quedan marcadas como sin ajustar. Los ajustes con parte MA no invertible se descartan.

Experimentos sugeridos: cambiar la semilla y contar cuántas veces la búsqueda termina en el mínimo de la tabla; comparar el número de modelos ajustados con los 16 posibles; cambiar el modelo a MA(2) y ver si la búsqueda llega a él.

## Ejemplo

Para 200 datos de una serie estacionaria, los AICc de los modelos iniciales son: ARMA(0,0): 801.1; ARMA(1,0): 639.4; ARMA(2,2): 625.3. El ARMA(0,1) da una parte MA no invertible y se descarta.

1. Modelo actual: ARMA(2,2).
2. Vecinos: (3,2): 629.5; (1,2): 623.3; (2,3): 627.5; (2,1): 623.5; (3,3): 630.6; (1,1): 621.1. Se pasa a ARMA(1,1).
3. Todos los vecinos de (1,1) ya se ajustaron y ninguno mejora: la búsqueda se detiene.
4. Se elige ARMA(1,1) tras 10 ajustes de los 16 posibles.

:::figura[La búsqueda del ejemplo sobre 200 datos de un ARMA(1,1): de ARMA(2,2) pasa a ARMA(1,1) y se detiene tras 10 ajustes, en el mínimo de la tabla, 621.1.]{componente="ARMAGenerator"}
```yaml
modo: auto-arima
modelo: 4
n: 200
semilla: 2
```
:::

## Propiedades

- **No exhaustiva.** Puede quedarse en un óptimo local.
- **Diferenciación fija.** $d$ y $D$ se deciden antes y no se comparan por AICc, porque cambian los datos.
- **Restricciones.** Se descartan modelos con raíces cerca del círculo unitario.

:::figura[Un óptimo local: con esta serie de un AR(2), la búsqueda se detiene en ARMA(1,1), con AICc 623.5, y nunca visita el AR(2), que tiene 620.7.]{componente="ARMAGenerator"}
```yaml
modo: auto-arima
modelo: 1
n: 200
semilla: 2
```
:::

## Errores comunes

- **Aceptar el resultado sin diagnóstico.** El algoritmo no revisa los residuos por sí mismo.
- **Usarla con muy pocos datos.** Las pruebas de raíz unitaria y el AICc son poco confiables.
- **Comparar su AICc con el de un modelo ajustado con otro $d$.** No son comparables.

## Conexiones

Automatiza la [[metodologia-de-box-jenkins]] con los [[criterios-de-informacion-en-series-temporales]], decide la [[diferenciacion]] con la [[prueba-kpss]] y produce un [[modelo-arima]] o un [[modelo-sarima]].

## Formulario

:::formula[Criterio de selección]
$$
(p, q)^* = \arg\min_{(p, q)} \mathrm{AICc}(p, d, q)
$$

- La búsqueda se restringe a los vecinos del modelo actual.
:::
