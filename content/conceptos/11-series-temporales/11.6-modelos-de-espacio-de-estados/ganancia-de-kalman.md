---
id: ganancia-de-kalman
titulo: Ganancia de Kalman
titulo_en: Kalman gain
alias:
  - matriz de ganancia
  - factor de corrección del filtro
modulo: 11
submodulo: '11.6'
orden: 3
nivel: avanzado
prerrequisitos:
  - filtro-de-kalman
etiquetas:
  - filtrado
  - ponderación
  - incertidumbre
  - Kalman
resumen: >
  La ganancia de Kalman decide qué fracción de la sorpresa de cada medición se usa para corregir la predicción. Es alta
  cuando la predicción es incierta y baja cuando la medición es ruidosa.
formula: '\mathbf{K}_t = \mathbf{P}_{t \mid t-1}\mathbf{H}^\top(\mathbf{H}\mathbf{P}_{t \mid t-1}\mathbf{H}^\top + \mathbf{R})^{-1}'
visualizacion:
  componente: KalmanFilterViz
  parametros:
    modo: ganancia
    q: 0.5
    r: 2
    p0: 50
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

Dos personas estiman la temperatura de un horno: una con un termómetro viejo y otra calculando a partir de la temperatura de hace un minuto. Para combinar sus cifras conviene ponderarlas por su precisión: a la más precisa, más peso. La **ganancia de Kalman** es ese peso. Si la predicción tiene varianza 3 y la medición varianza 4, la medición recibe peso $3/(3 + 4) = 0.43$ y la predicción el resto.

La ganancia no es fija: cambia con el tiempo según la incertidumbre de la predicción. Al principio, cuando no se sabe nada del estado, es cercana a 1 y la estimación salta hacia las mediciones. Con el paso de los datos, la incertidumbre baja hasta un equilibrio en que lo que se aprende de cada medición compensa lo que se pierde por el ruido del proceso, y la ganancia se estabiliza.

## Definición

:::definicion[Ganancia de Kalman]
$$
\mathbf{K}_t = \mathbf{P}_{t \mid t-1}\mathbf{H}^\top\mathbf{S}_t^{-1}, \qquad \mathbf{S}_t = \mathbf{H}\mathbf{P}_{t \mid t-1}\mathbf{H}^\top + \mathbf{R}.
$$

En el caso escalar con $H = 1$, $K_t = P_{t \mid t-1}/(P_{t \mid t-1} + R)$, un número entre 0 y 1. En el modelo de nivel local con $F = H = 1$, la ganancia converge a

$$
K_\infty = \frac{P_\infty}{P_\infty + R}, \qquad P_\infty = \frac{Q + \sqrt{Q^2 + 4QR}}{2}.
$$
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{K}_t$: ganancia; $\mathbf{P}_{t \mid t-1}$: covarianza de la predicción.
- $\mathbf{H}$: matriz de observación; $\mathbf{R}$: covarianza del ruido de medición.
- $\mathbf{S}_t$: covarianza de la innovación.
- $P_\infty$: varianza de predicción en el estado estacionario; $Q$: varianza del ruido del proceso.
:::

## Cómo usar la visualización

Arriba, en cuatro pasos, se ven la estimación previa, la campana de la predicción, la de la medición y la campana corregida, que cae entre ambas más cerca de la más angosta; el encabezado calcula la ganancia $K_t$ y la estimación corregida. Abajo, la ganancia a lo largo del tiempo desde la varianza inicial elegida, junto a la ganancia estacionaria (línea punteada). Los controles fijan $Q$, $R$ y la varianza previa.

Experimentos sugeridos: con varianza inicial enorme, ver la ganancia empezar casi en 1 y bajar; multiplicar $Q$ y $R$ por el mismo número y comprobar que la ganancia final no cambia, porque solo depende de $Q/R$.

## Ejemplo

Modelo de nivel local con $Q = 1$ y $R = 4$.

1. $P_\infty = (1 + \sqrt{1 + 16})/2 = (1 + 4.123)/2 = 2.562$.
2. $K_\infty = 2.562/(2.562 + 4) = 0.390$.
3. El filtro estacionario equivale a un suavizamiento exponencial simple con $\alpha = 0.39$.

:::figura[El nivel local del ejemplo con Q = 1 y R = 4: desde una varianza inicial de 100 la ganancia baja hasta 0.390, el α del suavizamiento exponencial equivalente.]{componente="KalmanFilterViz"}
```yaml
modo: ganancia
q: 1
r: 4
p0: 100
```
:::

## Propiedades

- **Entre 0 y 1** en el caso escalar con $H = 1$.
- **Depende solo de** $Q/R$ en el estado estacionario del nivel local.
- **No depende de los datos.** Se puede calcular antes de observar nada.

## Errores comunes

- **Pensar que la ganancia reacciona a innovaciones grandes.** Solo depende de las covarianzas.
- **Fijarla a mano.** Equivale a suponer un cociente $Q/R$ sin estimarlo.
- **Confundir $\mathbf{P}_{t \mid t-1}$ con $\mathbf{P}_{t \mid t}$** al calcularla.

:::figura[Con Q = 2 y R = 8, el mismo cociente, la ganancia estacionaria sigue siendo 0.390 aunque cambien las varianzas.]{componente="KalmanFilterViz"}
```yaml
modo: ganancia
q: 2
r: 8
p0: 100
```
:::

## Conexiones

Es el peso del [[filtro-de-kalman]]; en el [[modelo-de-nivel-local]] reproduce el [[suavizamiento-exponencial-simple]].

## Formulario

:::formula[Ganancia]
$$
\mathbf{K}_t = \mathbf{P}_{t \mid t-1}\mathbf{H}^\top(\mathbf{H}\mathbf{P}_{t \mid t-1}\mathbf{H}^\top + \mathbf{R})^{-1}
$$

- $\mathbf{P}_{t \mid t-1}$: covarianza de la predicción; $\mathbf{R}$: ruido de medición.
:::

:::formula[Ganancia estacionaria del nivel local]
$$
K_\infty = \frac{P_\infty}{P_\infty + R}, \qquad P_\infty = \frac{Q + \sqrt{Q^2 + 4QR}}{2}
$$

- $Q$: ruido del nivel; $R$: ruido de medición.
:::
