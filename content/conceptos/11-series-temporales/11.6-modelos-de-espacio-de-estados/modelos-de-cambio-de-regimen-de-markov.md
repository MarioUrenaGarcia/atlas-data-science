---
id: modelos-de-cambio-de-regimen-de-markov
titulo: Modelos de cambio de régimen de Markov
titulo_en: Markov regime-switching models
alias:
  - modelo de Hamilton
  - cambio de régimen
  - Markov switching
modulo: 11
submodulo: '11.6'
orden: 10
nivel: avanzado
prerrequisitos:
  - matriz-de-transicion
  - modelo-autorregresivo-ar-p
etiquetas:
  - regímenes
  - estados ocultos
  - ciclos económicos
  - Markov
resumen: >
  En un modelo de cambio de régimen, los parámetros de la serie dependen de un estado oculto que salta entre regímenes según
  una cadena de Markov, como expansión y recesión.
formula: 'y_t = \mu_{s_t} + \phi\,(y_{t-1} - \mu_{s_{t-1}}) + \sigma_{s_t}\varepsilon_t,\qquad P(s_t = j \mid s_{t-1} = i) = p_{ij}'
visualizacion:
  componente: KalmanFilterViz
  parametros:
    modo: cambio-de-regimen
referencias:
  - clave: shumway-stoffer
publicado: true
---

## Intuición

La economía no crece siempre al mismo ritmo: alterna expansiones, con crecimiento trimestral cercano al 1 %, y recesiones, con caídas. Cada fase dura varios trimestres y luego cambia. Hamilton propuso modelar el crecimiento del producto con dos juegos de parámetros, uno por régimen, y un estado oculto que dice cuál está activo. El estado salta según una cadena de Markov: si hoy hay expansión, mañana probablemente también, con una pequeña probabilidad de entrar en recesión.

Como el régimen no se observa, el modelo produce probabilidades: dada la historia de datos, ¿qué tan probable es que la economía esté hoy en recesión? El filtro de Hamilton calcula esas probabilidades paso a paso, de forma parecida al filtro de Kalman: predice el régimen con la matriz de transición y lo corrige con la verosimilitud del dato observado en cada régimen.

## Definición

:::definicion[Modelo de cambio de régimen]
Con un estado oculto $s_t \in \{1, \dots, K\}$ que sigue una cadena de Markov con matriz $\mathbf{P} = (p_{ij})$,

$$
y_t \mid s_t = j \sim \mathcal{N}(\mu_j, \sigma_j^2) \quad \text{(caso sin autorregresión)}.
$$

El **filtro de Hamilton** actualiza $\xi_{t \mid t}(j) = P(s_t = j \mid y_{1:t})$:

$$
\xi_{t \mid t-1}(j) = \sum_i p_{ij}\,\xi_{t-1 \mid t-1}(i), \qquad \xi_{t \mid t}(j) = \frac{\xi_{t \mid t-1}(j)\,f(y_t \mid s_t = j)}{\sum_k \xi_{t \mid t-1}(k)\,f(y_t \mid s_t = k)}.
$$

La duración esperada del régimen $j$ es $1/(1 - p_{jj})$.
:::

:::nota[Qué significa cada símbolo]
- $s_t$: régimen oculto; $K$: número de regímenes.
- $p_{ij}$: probabilidad de pasar del régimen $i$ al $j$.
- $\mu_j$, $\sigma_j$: media y desviación del régimen $j$.
- $\xi_{t \mid t}(j)$: probabilidad filtrada del régimen $j$; $f(y_t \mid s_t = j)$: densidad del dato en ese régimen.
:::

## Cómo usar la visualización

Se simulan 160 trimestres de crecimiento con dos regímenes, expansión y recesión, y se sombrean las recesiones verdaderas. Debajo aparecen la probabilidad filtrada de recesión del filtro de Hamilton y, al final, la suavizada. Los controles fijan las probabilidades de permanencia y la separación entre las medias. El encabezado escribe el primer paso del filtro y, después, las duraciones esperadas de cada régimen.

Experimentos sugeridos: con medias muy separadas, ver probabilidades nítidas cercanas a 0 o 1; acercarlas y ver probabilidades indecisas; subir la permanencia y ver regímenes más largos.

## Ejemplo

Dos regímenes: expansión $\mathcal{N}(1, 0.5^2)$ y recesión $\mathcal{N}(-0.5, 0.8^2)$, con $p_{11} = 0.95$ y $p_{22} = 0.8$. Probabilidad previa de recesión 0.1; se observa $y_t = -0.6$.

1. Predicción: $\xi_{t \mid t-1}(2) = 0.9 \times 0.05 + 0.1 \times 0.8 = 0.125$.
2. Densidades: $f(-0.6 \mid 1) = 0.0048$, $f(-0.6 \mid 2) = 0.4948$.
3. Filtrada: $\dfrac{0.125 \times 0.4948}{0.875 \times 0.0048 + 0.125 \times 0.4948} = \dfrac{0.0619}{0.0660} = 0.94$.
4. Duraciones esperadas: 20 trimestres de expansión y 5 de recesión.

:::figura[El paso del ejemplo: con probabilidad previa de recesión 0.1 la predicción es 0.125, y al observar -0.6 la probabilidad filtrada sube a 0.937.]{componente="KalmanFilterViz"}
```yaml
modo: cambio-de-regimen
previa: 0.1
primera: -0.6
```
:::

## Propiedades

- **Distribución mezcla.** La distribución incondicional es una mezcla de normales, con colas pesadas y posible asimetría.
- **Estimación** por máxima verosimilitud con el filtro o con el algoritmo EM.
- **Suavizado.** Las probabilidades suavizadas usan toda la muestra y fechan mejor los cambios.

## Errores comunes

- **Elegir demasiados regímenes.** La verosimilitud siempre mejora y los regímenes pierden sentido.
- **Etiquetar regímenes sin restricciones.** Los índices pueden intercambiarse entre estimaciones.
- **Leer la probabilidad filtrada como fechado definitivo.** Cambia al llegar nuevos datos.

:::figura[Con medias separadas solo 0.5 los regímenes se confunden y la probabilidad filtrada pasa buena parte del tiempo lejos de 0 y de 1.]{componente="KalmanFilterViz"}
```yaml
modo: cambio-de-regimen
separacion: 0.5
```
:::

## Conexiones

Usa una cadena de Markov oculta, descrita por su [[matriz-de-transicion]], como los modelos ocultos de Markov, combinada con un [[modelo-autorregresivo-ar-p]]. Es alternativa a la [[deteccion-de-puntos-de-cambio-cusum-pelt-bayesiana-en-linea]] cuando los regímenes se repiten.

## Formulario

:::formula[Predicción del régimen]
$$
\xi_{t \mid t-1}(j) = \sum_i p_{ij}\,\xi_{t-1 \mid t-1}(i)
$$

- $p_{ij}$: probabilidades de transición.
:::

:::formula[Actualización]
$$
\xi_{t \mid t}(j) = \frac{\xi_{t \mid t-1}(j)\,f(y_t \mid s_t = j)}{\sum_k \xi_{t \mid t-1}(k)\,f(y_t \mid s_t = k)}
$$

- $f(y_t \mid s_t = j)$: verosimilitud del dato en el régimen $j$.
:::

:::formula[Duración esperada]
$$
\mathbb{E}[D_j] = \frac{1}{1 - p_{jj}}
$$

- $p_{jj}$: probabilidad de permanecer en el régimen $j$.
:::
