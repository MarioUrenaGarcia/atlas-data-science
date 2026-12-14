---
id: suavizador-de-rauch-tung-striebel
titulo: Suavizador de Rauch-Tung-Striebel
titulo_en: Rauch-Tung-Striebel smoother
alias:
  - suavizador RTS
  - suavizador de Kalman
  - suavizado de intervalo fijo
modulo: 11
submodulo: '11.6'
orden: 4
nivel: avanzado
prerrequisitos:
  - filtro-de-kalman
etiquetas:
  - suavizado
  - estados ocultos
  - análisis retrospectivo
  - Kalman
resumen: >
  El suavizador de Rauch-Tung-Striebel recorre los datos hacia atrás después del filtro de Kalman y mejora la estimación de
  cada estado usando también las observaciones posteriores.
formula: '\hat{\mathbf{x}}_{t \mid n} = \hat{\mathbf{x}}_{t \mid t} + \mathbf{J}_t(\hat{\mathbf{x}}_{t+1 \mid n} - \hat{\mathbf{x}}_{t+1 \mid t})'
visualizacion:
  componente: KalmanFilterViz
  parametros:
    modo: suavizador
    hueco: true
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

El filtro de Kalman estima el estado de cada momento con la información disponible hasta ese momento, como haría un controlador en tiempo real. Pero si el objetivo es reconstruir el pasado, por ejemplo estimar la trayectoria de un huracán después de que pasó, no hay razón para ignorar lo que se observó después. Una medición de las 15 horas dice algo sobre dónde estaba el huracán a las 14 horas.

El **suavizador de Rauch-Tung-Striebel** aprovecha esa información. Primero corre el filtro hacia adelante y guarda sus predicciones y estimaciones. Luego recorre los datos hacia atrás: en cada paso compara la estimación suavizada del momento siguiente con lo que se había predicho para él, y usa esa diferencia para corregir la estimación del momento actual. El resultado es una trayectoria más suave y con menos incertidumbre, sobre todo en medio de la serie; en el último dato coincide con el filtro.

## Definición

:::definicion[Suavizador RTS]
Con las salidas del filtro $\hat{\mathbf{x}}_{t \mid t}$, $\mathbf{P}_{t \mid t}$, $\hat{\mathbf{x}}_{t+1 \mid t}$ y $\mathbf{P}_{t+1 \mid t}$, para $t = n - 1, \dots, 1$:

$$
\mathbf{J}_t = \mathbf{P}_{t \mid t}\mathbf{F}^\top\mathbf{P}_{t+1 \mid t}^{-1},
$$
$$
\hat{\mathbf{x}}_{t \mid n} = \hat{\mathbf{x}}_{t \mid t} + \mathbf{J}_t(\hat{\mathbf{x}}_{t+1 \mid n} - \hat{\mathbf{x}}_{t+1 \mid t}), \qquad \mathbf{P}_{t \mid n} = \mathbf{P}_{t \mid t} + \mathbf{J}_t(\mathbf{P}_{t+1 \mid n} - \mathbf{P}_{t+1 \mid t})\mathbf{J}_t^\top,
$$

empezando en $\hat{\mathbf{x}}_{n \mid n}$ y $\mathbf{P}_{n \mid n}$.
:::

:::nota[Qué significa cada símbolo]
- $\hat{\mathbf{x}}_{t \mid n}$: estimación suavizada con todos los datos; $\mathbf{P}_{t \mid n}$: su covarianza.
- $\hat{\mathbf{x}}_{t \mid t}$, $\mathbf{P}_{t \mid t}$: salidas filtradas; $\hat{\mathbf{x}}_{t+1 \mid t}$, $\mathbf{P}_{t+1 \mid t}$: predicciones.
- $\mathbf{J}_t$: ganancia del suavizador; $\mathbf{F}$: matriz de transición; $n$: número de observaciones.
:::

## Cómo usar la visualización

Se simula un nivel local con las varianzas $Q$ y $R$ de los controles. Al reproducir, primero avanza el filtro de izquierda a derecha, con su estimación y su banda del 95 %, y luego el suavizador regresa de derecha a izquierda con una banda más angosta. Un interruptor quita las mediciones de los tiempos 41 a 56. Las lecturas dan las varianzas estacionarias filtrada y suavizada, la ganancia del suavizador y las varianzas en la mitad de la serie.

Experimentos sugeridos: comparar el ancho de las bandas en medio de la serie y al final, donde coinciden; con el tramo sin mediciones, ver que el suavizador une los extremos en lugar de quedarse plano.

## Ejemplo

Nivel local con $Q = 1$ y $R = 4$, en estado estacionario: $P_{t \mid t} = 1.562$ y $P_{t+1 \mid t} = 2.562$.

1. Ganancia del suavizador: $J = 1.562/2.562 = 0.610$.
2. Si $\hat{x}_{t \mid t} = 11.0$, $\hat{x}_{t+1 \mid t} = 11.0$ y $\hat{x}_{t+1 \mid n} = 12.0$: $\hat{x}_{t \mid n} = 11.0 + 0.610 \times 1.0 = 11.61$.
3. Lejos de los extremos, la varianza suavizada estacionaria resuelve $P_s = 1.562 + 0.610^2(P_s - 2.562)$, de donde $P_s = 0.97$, menor que la filtrada 1.56.

:::figura[El nivel local del ejemplo con Q = 1 y R = 4: varianza filtrada estacionaria 1.562, ganancia del suavizador 0.610 y varianza suavizada 0.97.]{componente="KalmanFilterViz"}
```yaml
modo: suavizador
q: 1
r: 4
```
:::

## Propiedades

- **Usa todos los datos**, y su varianza nunca supera la filtrada.
- **Coincide con el filtro en el último dato.**
- **Rellena huecos** interpolando a través de las observaciones faltantes.
- **Base del algoritmo EM** para estimar $\mathbf{Q}$ y $\mathbf{R}$.

## Errores comunes

- **Usarlo para pronosticar o evaluar en tiempo real.** Usa datos futuros: es una forma de fuga de información.
- **Invertir $\mathbf{P}_{t+1 \mid t}$ sin cuidado.** Puede estar mal condicionada.
- **Confundirlo con un promedio móvil centrado.** Los pesos salen del modelo, no de una ventana fija.

## Conexiones

Complementa el [[filtro-de-kalman]] dentro del [[modelo-de-espacio-de-estados]]. En el [[modelo-de-nivel-local]] produce la tendencia suavizada, y su uso indebido en evaluación es un caso de fuga de información temporal.

## Formulario

:::formula[Ganancia del suavizador]
$$
\mathbf{J}_t = \mathbf{P}_{t \mid t}\mathbf{F}^\top\mathbf{P}_{t+1 \mid t}^{-1}
$$

- $\mathbf{P}_{t \mid t}$: covarianza filtrada; $\mathbf{P}_{t+1 \mid t}$: covarianza de predicción.
:::

:::formula[Estado suavizado]
$$
\hat{\mathbf{x}}_{t \mid n} = \hat{\mathbf{x}}_{t \mid t} + \mathbf{J}_t(\hat{\mathbf{x}}_{t+1 \mid n} - \hat{\mathbf{x}}_{t+1 \mid t})
$$

- $\hat{\mathbf{x}}_{t+1 \mid n}$: estimación suavizada del paso siguiente.
:::

:::formula[Covarianza suavizada]
$$
\mathbf{P}_{t \mid n} = \mathbf{P}_{t \mid t} + \mathbf{J}_t(\mathbf{P}_{t+1 \mid n} - \mathbf{P}_{t+1 \mid t})\mathbf{J}_t^\top
$$

- $\mathbf{J}_t$: ganancia del suavizador.
:::
