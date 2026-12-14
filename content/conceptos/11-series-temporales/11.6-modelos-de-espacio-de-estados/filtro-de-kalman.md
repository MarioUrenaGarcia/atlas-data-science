---
id: filtro-de-kalman
titulo: Filtro de Kalman
titulo_en: Kalman filter
alias:
  - filtro de Kalman-Bucy discreto
  - estimación recursiva del estado
modulo: 11
submodulo: '11.6'
orden: 2
nivel: avanzado
prerrequisitos:
  - modelo-de-espacio-de-estados
  - distribucion-normal-multivariada
etiquetas:
  - filtrado
  - estimación recursiva
  - predicción y corrección
  - estados ocultos
resumen: >
  El filtro de Kalman estima el estado oculto de un modelo lineal gaussiano alternando dos pasos: predice el estado con la
  dinámica y lo corrige con la nueva medición, ponderando cada fuente según su incertidumbre.
formula: '\hat{\mathbf{x}}_{t \mid t} = \hat{\mathbf{x}}_{t \mid t-1} + \mathbf{K}_t(\mathbf{y}_t - \mathbf{H}\hat{\mathbf{x}}_{t \mid t-1})'
visualizacion:
  componente: KalmanFilterViz
  parametros:
    modo: seguimiento
referencias:
  - clave: shumway-stoffer
  - clave: brockwell-davis
publicado: true
---

## Intuición

Un navegante sin GPS sabe a qué velocidad y en qué rumbo va, así que puede calcular dónde debería estar dentro de una hora. Pero el viento y las corrientes acumulan errores, y su incertidumbre crece. Cuando ve un faro y toma una medición, también imprecisa, combina las dos fuentes: si confía más en su cálculo, mueve poco su estimación; si confía más en el faro, la mueve mucho.

El **filtro de Kalman** hace exactamente eso, con números. En cada paso predice el estado y su incertidumbre usando la dinámica del modelo; luego, al llegar la medición, calcula la diferencia entre lo medido y lo esperado (la innovación) y corrige la predicción con una fracción de esa diferencia. La fracción, la ganancia de Kalman, crece cuando la predicción es incierta y baja cuando la medición es ruidosa. Para modelos lineales con ruido gaussiano, el resultado es la mejor estimación posible del estado, la media de su distribución condicional.

## Definición

:::definicion[Filtro de Kalman]
Para el modelo $\mathbf{x}_t = \mathbf{F}\mathbf{x}_{t-1} + \mathbf{w}_t$, $\mathbf{y}_t = \mathbf{H}\mathbf{x}_t + \mathbf{v}_t$:

**Predicción:**
$$
\hat{\mathbf{x}}_{t \mid t-1} = \mathbf{F}\hat{\mathbf{x}}_{t-1 \mid t-1}, \qquad \mathbf{P}_{t \mid t-1} = \mathbf{F}\mathbf{P}_{t-1 \mid t-1}\mathbf{F}^\top + \mathbf{Q}.
$$

**Corrección:**
$$
\mathbf{S}_t = \mathbf{H}\mathbf{P}_{t \mid t-1}\mathbf{H}^\top + \mathbf{R}, \qquad \mathbf{K}_t = \mathbf{P}_{t \mid t-1}\mathbf{H}^\top\mathbf{S}_t^{-1},
$$
$$
\hat{\mathbf{x}}_{t \mid t} = \hat{\mathbf{x}}_{t \mid t-1} + \mathbf{K}_t(\mathbf{y}_t - \mathbf{H}\hat{\mathbf{x}}_{t \mid t-1}), \qquad \mathbf{P}_{t \mid t} = (\mathbf{I} - \mathbf{K}_t\mathbf{H})\mathbf{P}_{t \mid t-1}.
$$

Si el modelo es gaussiano, $\mathbf{x}_t \mid \mathbf{y}_{1:t} \sim \mathcal{N}(\hat{\mathbf{x}}_{t \mid t}, \mathbf{P}_{t \mid t})$.
:::

:::nota[Qué significa cada símbolo]
- $\hat{\mathbf{x}}_{t \mid t-1}$: predicción del estado con datos hasta $t - 1$; $\hat{\mathbf{x}}_{t \mid t}$: estimación filtrada con datos hasta $t$.
- $\mathbf{P}$: covarianzas de esas estimaciones.
- $\mathbf{y}_t - \mathbf{H}\hat{\mathbf{x}}_{t \mid t-1}$: innovación; $\mathbf{S}_t$: su covarianza.
- $\mathbf{K}_t$: ganancia de Kalman.
- $\mathbf{F}$, $\mathbf{H}$, $\mathbf{Q}$, $\mathbf{R}$: matrices del modelo de espacio de estados; $\mathbf{I}$: identidad.
:::

## Cómo usar la visualización

Un objeto se mueve en el plano y se mide su posición con ruido. Cada paso del tiempo ocupa dos pasos de la barra: primero la predicción, con la elipse punteada que se agranda y avanza con la velocidad, y luego la corrección, que mueve la estimación hacia la medición y encoge la elipse. El encabezado escribe la ecuación de la etapa en curso y las lecturas dan el área de las dos elipses y la ganancia de la posición. Los controles ajustan el ruido del proceso y el de medición; un interruptor quita las mediciones de los pasos 15 a 20.

Experimentos sugeridos: con medición muy ruidosa, ver que la estimación casi ignora los círculos; con ruido de proceso alto, ver que los sigue de cerca; quitar las mediciones y observar cómo crece la elipse.

## Ejemplo

Nivel escalar con $F = 1$, $H = 1$, $Q = 1$, $R = 4$. Estimación previa $\hat{x}_{t-1 \mid t-1} = 10$ con $P = 2$; medición $y_t = 13$.

1. Predicción: $\hat{x}_{t \mid t-1} = 10$, $P_{t \mid t-1} = 2 + 1 = 3$.
2. Innovación: $13 - 10 = 3$; $S_t = 3 + 4 = 7$.
3. Ganancia: $K_t = 3/7 = 0.429$.
4. Corrección: $\hat{x}_{t \mid t} = 10 + 0.429 \times 3 = 11.29$; $P_{t \mid t} = (1 - 0.429) \times 3 = 1.71$.

:::figura[El paso del ejemplo: predicción N(10, 3), medición 13 con varianza 4, ganancia 0.429 y estimación corregida 11.29 con varianza 1.71.]{componente="KalmanFilterViz"}
```yaml
modo: ganancia
q: 1
r: 4
p0: 2
previa: 10
medicion: 13
```
:::

## Propiedades

- **Óptimo** entre los estimadores lineales aun sin normalidad; con normalidad, entre todos.
- **Recursivo.** Solo guarda la estimación y su covarianza, no la historia.
- **Verosimilitud.** Las innovaciones dan la verosimilitud exacta: $\log L = -\tfrac{1}{2}\sum_t(\log|2\pi\mathbf{S}_t| + \mathbf{e}_t^\top\mathbf{S}_t^{-1}\mathbf{e}_t)$.
- **Estado estacionario.** Si el modelo es invariante en el tiempo, $\mathbf{K}_t$ converge a una constante.

## Errores comunes

- **Subestimar $\mathbf{Q}$.** El filtro se vuelve demasiado confiado y deja de seguir cambios reales.
- **Calcular $\mathbf{P}_{t \mid t}$ con la forma corta en precisión limitada.** Puede perder simetría; la forma de Joseph es más estable.
- **Aplicarlo a dinámicas no lineales sin modificarlo.** Se usan las versiones extendida o unscented.

:::figura[Sin mediciones en los pasos 15 a 20 el filtro solo predice: la elipse crece en cada paso y vuelve a encogerse al regresar las mediciones.]{componente="KalmanFilterViz"}
```yaml
modo: seguimiento
hueco: true
```
:::

## Conexiones

Estima el estado del [[modelo-de-espacio-de-estados]] usando la [[distribucion-normal-multivariada]]. Su pieza central es la [[ganancia-de-kalman]], el [[suavizador-de-rauch-tung-striebel]] lo complementa con datos futuros, y el [[filtro-de-kalman-extendido]] y el [[filtro-de-kalman-unscented]] lo llevan a modelos no lineales.

## Formulario

:::formula[Predicción]
$$
\hat{\mathbf{x}}_{t \mid t-1} = \mathbf{F}\hat{\mathbf{x}}_{t-1 \mid t-1}, \qquad \mathbf{P}_{t \mid t-1} = \mathbf{F}\mathbf{P}_{t-1 \mid t-1}\mathbf{F}^\top + \mathbf{Q}
$$

- $\mathbf{F}$: transición; $\mathbf{Q}$: ruido del proceso.
:::

:::formula[Ganancia]
$$
\mathbf{K}_t = \mathbf{P}_{t \mid t-1}\mathbf{H}^\top(\mathbf{H}\mathbf{P}_{t \mid t-1}\mathbf{H}^\top + \mathbf{R})^{-1}
$$

- $\mathbf{H}$: observación; $\mathbf{R}$: ruido de medición.
:::

:::formula[Corrección]
$$
\hat{\mathbf{x}}_{t \mid t} = \hat{\mathbf{x}}_{t \mid t-1} + \mathbf{K}_t(\mathbf{y}_t - \mathbf{H}\hat{\mathbf{x}}_{t \mid t-1}), \qquad \mathbf{P}_{t \mid t} = (\mathbf{I} - \mathbf{K}_t\mathbf{H})\mathbf{P}_{t \mid t-1}
$$

- $\mathbf{y}_t$: medición; $\mathbf{I}$: identidad.
:::
