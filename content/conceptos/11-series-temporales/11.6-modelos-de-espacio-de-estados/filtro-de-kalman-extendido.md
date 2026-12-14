---
id: filtro-de-kalman-extendido
titulo: Filtro de Kalman extendido
titulo_en: Extended Kalman filter
alias:
  - EKF
  - Kalman linealizado
modulo: 11
submodulo: '11.6'
orden: 5
nivel: avanzado
prerrequisitos:
  - filtro-de-kalman
  - matriz-jacobiana
etiquetas:
  - filtrado no lineal
  - linealización
  - navegación
  - Kalman
resumen: >
  El filtro de Kalman extendido aplica el filtro de Kalman a modelos no lineales linealizándolos en cada paso con sus
  matrices jacobianas alrededor de la estimación actual.
formula: '\mathbf{F}_t = \left.\frac{\partial f}{\partial \mathbf{x}}\right|_{\hat{\mathbf{x}}_{t-1 \mid t-1}},\qquad \mathbf{H}_t = \left.\frac{\partial h}{\partial \mathbf{x}}\right|_{\hat{\mathbf{x}}_{t \mid t-1}}'
visualizacion:
  componente: KalmanTracker
  parametros:
    modo: extendido
referencias:
  - clave: murphy
publicado: true
---

## Intuición

Un radar no mide la posición de un avión en coordenadas $x$ e $y$: mide la distancia y el ángulo. Pasar de posición a distancia y ángulo exige raíces cuadradas y arcotangentes, funciones no lineales, y el filtro de Kalman solo sabe tratar relaciones lineales. El **filtro de Kalman extendido** resuelve esto con la idea más directa del cálculo: cerca de la estimación actual, cualquier función suave se parece a su recta tangente. En cada paso reemplaza las funciones no lineales por su aproximación lineal, calculada con la matriz jacobiana, y aplica las ecuaciones de siempre.

Funciona bien cuando la incertidumbre es pequeña comparada con la curvatura de las funciones. Si la estimación está lejos del estado verdadero o las funciones se doblan mucho, la aproximación tangente falla y el filtro puede divergir.

## Definición

:::definicion[Filtro de Kalman extendido]
Para $\mathbf{x}_t = f(\mathbf{x}_{t-1}) + \mathbf{w}_t$ y $\mathbf{y}_t = h(\mathbf{x}_t) + \mathbf{v}_t$:

- Predicción: $\hat{\mathbf{x}}_{t \mid t-1} = f(\hat{\mathbf{x}}_{t-1 \mid t-1})$, $\mathbf{P}_{t \mid t-1} = \mathbf{F}_t\mathbf{P}_{t-1 \mid t-1}\mathbf{F}_t^\top + \mathbf{Q}$.
- Corrección: $\mathbf{K}_t = \mathbf{P}_{t \mid t-1}\mathbf{H}_t^\top(\mathbf{H}_t\mathbf{P}_{t \mid t-1}\mathbf{H}_t^\top + \mathbf{R})^{-1}$, $\hat{\mathbf{x}}_{t \mid t} = \hat{\mathbf{x}}_{t \mid t-1} + \mathbf{K}_t(\mathbf{y}_t - h(\hat{\mathbf{x}}_{t \mid t-1}))$, $\mathbf{P}_{t \mid t} = (\mathbf{I} - \mathbf{K}_t\mathbf{H}_t)\mathbf{P}_{t \mid t-1}$,

con $\mathbf{F}_t$ y $\mathbf{H}_t$ las jacobianas de $f$ y $h$ evaluadas en $\hat{\mathbf{x}}_{t-1 \mid t-1}$ y $\hat{\mathbf{x}}_{t \mid t-1}$.
:::

:::nota[Qué significa cada símbolo]
- $f$: función de transición; $h$: función de observación.
- $\mathbf{F}_t$, $\mathbf{H}_t$: matrices jacobianas (derivadas parciales) de $f$ y $h$.
- $\mathbf{Q}$, $\mathbf{R}$: covarianzas de los ruidos; $\mathbf{K}_t$: ganancia.
:::

## Cómo usar la visualización

Un sensor fijo en el origen (cuadrado) mide la distancia y el ángulo de un objeto que pasa cerca; los círculos son esas mediciones convertidas a posición. El filtro extendido linealiza la medición en cada posición predicha: el encabezado muestra la predicción, la distancia predicha y la fila de la jacobiana de la distancia, y el plano dibuja la trayectoria estimada con su elipse. Los controles fijan el ruido del ángulo, la incertidumbre inicial que declara el filtro y el error real con que arranca.

Experimentos sugeridos: con incertidumbre inicial pequeña y sin error, ver que el filtro sigue al objeto; con un error de arranque grande y poca incertidumbre declarada, observar cuánto tarda en corregir; subir el ruido del ángulo cuando el objeto pasa cerca del sensor.

## Ejemplo

Medición de distancia $h(x, y) = \sqrt{x^2 + y^2}$ con predicción $(\hat{x}, \hat{y}) = (3, 4)$.

1. Distancia predicha: 5.
2. Jacobiana: $\mathbf{H} = (x/r,\ y/r) = (0.6,\ 0.8)$.
3. Si se mide 5.5, la innovación es 0.5 y la corrección se reparte según $\mathbf{K}_t$ en la dirección radial $(0.6, 0.8)$.

:::figura[Un objeto quieto en (3, 4): en el primer paso la distancia predicha es 5 y la fila de la jacobiana es (0.6, 0.8), la dirección radial.]{componente="KalmanTracker"}
```yaml
modo: extendido
inicio: [3, 4]
error: 0
incertidumbre: 0.5
```
:::

## Propiedades

- **Exacto para modelos lineales**, donde se reduce al filtro de Kalman.
- **Sesgo de linealización** cuando la curvatura es grande respecto a la incertidumbre.
- **Requiere derivadas**, analíticas o numéricas.

## Errores comunes

- **Usarlo con incertidumbre grande.** La aproximación tangente deja de ser válida.
- **Calcular mal las jacobianas.** Es la fuente de errores más frecuente.
- **Confiar en su covarianza.** Suele subestimar la incertidumbre real.

## Conexiones

Extiende el [[filtro-de-kalman]] con la [[matriz-jacobiana]]; el [[filtro-de-kalman-unscented]] evita las derivadas propagando puntos sigma.

## Formulario

:::formula[Jacobianas]
$$
\mathbf{F}_t = \left.\frac{\partial f}{\partial \mathbf{x}}\right|_{\hat{\mathbf{x}}_{t-1 \mid t-1}}, \qquad \mathbf{H}_t = \left.\frac{\partial h}{\partial \mathbf{x}}\right|_{\hat{\mathbf{x}}_{t \mid t-1}}
$$

- $f$, $h$: funciones de transición y observación.
:::

:::formula[Corrección]
$$
\hat{\mathbf{x}}_{t \mid t} = \hat{\mathbf{x}}_{t \mid t-1} + \mathbf{K}_t(\mathbf{y}_t - h(\hat{\mathbf{x}}_{t \mid t-1}))
$$

- $\mathbf{K}_t$: ganancia calculada con $\mathbf{H}_t$.
:::
