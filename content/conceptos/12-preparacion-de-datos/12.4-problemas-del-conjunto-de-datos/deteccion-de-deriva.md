---
id: deteccion-de-deriva
titulo: Detección de deriva
titulo_en: Drift detection
alias:
  - índice de estabilidad poblacional
  - PSI
  - population stability index
  - prueba KS
  - prueba de Kolmogorov-Smirnov para dos muestras
  - monitoreo de modelos
modulo: 12
submodulo: '12.4'
orden: 13
nivel: intermedio
prerrequisitos:
  - cambio-en-la-distribucion-de-datos
  - funcion-de-distribucion-empirica
etiquetas:
  - monitoreo
  - producción
  - PSI
  - Kolmogorov-Smirnov
  - comparación de distribuciones
resumen: >
  Compara la distribución actual de una variable con la de referencia: el PSI compara proporciones por intervalos y la
  prueba KS mide la mayor distancia entre las funciones de distribución.
formula: '\mathrm{PSI} = \sum_{b=1}^{B} (a_b - e_b)\log\frac{a_b}{e_b}'
visualizacion:
  componente: DatasetProblemsViz
  parametros:
    modo: deteccion
    desplazamiento: 0.3
referencias:
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

Un banco califica cada mes a miles de solicitantes con un puntaje de riesgo. El modelo se validó con los solicitantes de enero. En junio, ¿siguen pareciéndose los solicitantes a los de enero? Si no, la validación ya no garantiza nada. Para saberlo no hace falta esperar a ver quién paga: basta con comparar la distribución de los puntajes de junio con la de enero.

Hay dos formas clásicas de hacer la comparación. La primera reparte los puntajes de enero en diez intervalos con el mismo número de casos (deciles) y cuenta qué proporción de los de junio cae en cada uno. Si todo sigue igual, cada intervalo debe recibir cerca del 10 %; el **índice de estabilidad poblacional** (PSI) resume en un número cuánto se apartan. La segunda dibuja las dos funciones de distribución acumulada y mide la **mayor distancia vertical** entre ellas; ese es el estadístico de Kolmogorov-Smirnov (KS), y con él se obtiene un valor p para la hipótesis de que ambas muestras vienen de la misma distribución.

Ninguno de los dos detecta todo: solo ven las entradas o los puntajes, así que una deriva de concepto pasa inadvertida.

## Definición

:::definicion[Índice de estabilidad poblacional]
Se fijan $B$ intervalos con los cuantiles de la muestra de referencia. Si $e_b$ es la proporción de la referencia en el intervalo $b$ y $a_b$ la de la muestra actual,

$$
\mathrm{PSI} = \sum_{b=1}^{B} (a_b - e_b)\log\frac{a_b}{e_b}.
$$

Por convención se lee: menor que 0.1, estable; entre 0.1 y 0.25, cambio moderado; mayor que 0.25, cambio importante.
:::

:::definicion[Prueba de Kolmogorov-Smirnov para dos muestras]
Con funciones de distribución empíricas $F_{\text{ref}}$ y $F_{\text{act}}$ de muestras de tamaños $n$ y $m$, el estadístico es

$$
D = \sup_x \left|F_{\text{ref}}(x) - F_{\text{act}}(x)\right|.
$$

Bajo la hipótesis nula de que ambas muestras vienen de la misma distribución continua, $\sqrt{n_e}\,D$ con $n_e = \frac{nm}{n + m}$ tiene aproximadamente la distribución de Kolmogorov, y se rechaza con nivel 0.05 cuando $D > 1.358/\sqrt{n_e}$.
:::

:::nota[Qué significa cada símbolo]
- $B$: número de intervalos; $b$: índice de un intervalo.
- $e_b$: proporción esperada, la de la referencia, en el intervalo $b$.
- $a_b$: proporción actual en el intervalo $b$.
- $\log$: logaritmo natural.
- $F_{\text{ref}}$, $F_{\text{act}}$: funciones de distribución empíricas de la referencia y de la muestra actual.
- $\sup_x$: valor máximo sobre todos los $x$.
- $D$: estadístico de Kolmogorov-Smirnov.
- $n$, $m$: tamaños de las dos muestras; $n_e$: tamaño efectivo.
:::

## Cómo usar la visualización

Hay 500 puntajes de referencia. Al reproducir, llegan los puntajes actuales uno a uno. El panel de barras compara las proporciones en los diez deciles de la referencia; el de curvas, las dos funciones de distribución empíricas, con un segmento que marca la distancia máxima $D$. El encabezado y las lecturas dan el PSI con su interpretación, $D$ y el valor p.

Experimentos sugeridos: con desplazamiento 0, comprobar que el PSI queda bajo y el valor p es grande; con desplazamiento 0.3, ver cómo el valor p baja conforme llegan casos; cambiar solo la escala a 0.6 y comparar cuál de los dos indicadores reacciona más.

## Ejemplo

Con cuatro intervalos de referencia (cuartiles), cada uno con $e_b = 0.25$, la muestra actual da $a = (0.15,\ 0.20,\ 0.30,\ 0.35)$.

1. Términos del PSI: $(-0.10)\log 0.6 = 0.0511$; $(-0.05)\log 0.8 = 0.0112$; $0.05\log 1.2 = 0.0091$; $0.10\log 1.4 = 0.0336$.
2. $\mathrm{PSI} = 0.105$: cambio moderado.
3. Funciones acumuladas en los bordes: referencia $0.25, 0.50, 0.75$; actual $0.15, 0.35, 0.65$. La mayor diferencia en esos bordes es 0.15; como $D$ es el máximo sobre todos los valores de $x$, $D \ge 0.15$.
4. Con $n = m = 500$, $n_e = 250$ y el valor crítico es $1.358/\sqrt{250} = 0.086$. Como $D \ge 0.15 > 0.086$, se rechaza que ambas muestras tengan la misma distribución.

:::figura[Sin desplazamiento: el PSI queda por debajo de 0.1 (estable) y el valor p de la prueba KS es grande; las dos curvas acumuladas casi se superponen.]{componente="DatasetProblemsViz"}
```yaml
modo: deteccion
desplazamiento: 0
```
:::

## Propiedades

- **El PSI es una divergencia simétrica.** Es la suma de la divergencia de Kullback-Leibler en ambos sentidos entre las proporciones por intervalo; siempre es mayor o igual que cero.
- **La prueba KS gana potencia con el tamaño de muestra.** Con muchos casos, desplazamientos minúsculos dan valores p muy pequeños; importa también el tamaño de $D$, no solo el valor p.
- **El PSI tiene ruido aun sin cambio.** Con 500 casos en cada muestra y diez intervalos, el PSI de dos muestras de la misma distribución queda entre 0.013 y 0.069 en 90 % de los casos, con mediana 0.034.
- **KS es poco sensible a cambios de dispersión.** Se fija en la mayor diferencia acumulada, que suele estar cerca del centro; el PSI, que compara las colas intervalo por intervalo, reacciona más a un cambio de escala.

:::figura[Solo cambia la escala a 0.6: el PSI llega a 0.42 (cambio importante), mientras que D se queda en 0.14.]{componente="DatasetProblemsViz"}
```yaml
modo: deteccion
desplazamiento: 0
escala: 0.6
```
:::

## Errores comunes

- **Leer un valor p pequeño como un cambio grave.** Con miles de casos, un desplazamiento irrelevante es significativo; se juzga el tamaño de $D$ o del PSI.
- **Calcular el PSI con intervalos de la muestra actual.** Los intervalos se fijan con la referencia; si se recalculan, el índice deja de ser comparable entre meses.
- **Creer que un PSI estable garantiza el modelo.** La [[deriva-de-concepto]] no cambia las entradas.

:::figura[Desplazamiento de 1 desviación: el PSI supera 0.8 y D llega a cerca de 0.38; ambos indicadores detectan el cambio sin ambigüedad.]{componente="DatasetProblemsViz"}
```yaml
modo: deteccion
desplazamiento: 1
```
:::

## Conexiones

Vigila el [[cambio-en-la-distribucion-de-datos]], en particular el [[cambio-de-covariables]] y el [[cambio-de-etiquetas]], que alteran la distribución de entradas o puntajes. Usa la [[funcion-de-distribucion-empirica]] y los deciles de [[cuantiles-cuartiles-deciles-y-percentiles]]. El PSI es una versión simétrica de la divergencia entre [[distribucion-empirica|distribuciones empíricas]] agrupadas.

## Formulario

:::formula[Índice de estabilidad poblacional]
$$
\mathrm{PSI} = \sum_{b=1}^{B} (a_b - e_b)\log\frac{a_b}{e_b}
$$

- $B$: número de intervalos, fijados con cuantiles de la referencia.
- $e_b$, $a_b$: proporción de referencia y actual en el intervalo $b$.
:::

:::formula[Estadístico de Kolmogorov-Smirnov]
$$
D = \sup_x \left|F_{\text{ref}}(x) - F_{\text{act}}(x)\right|
$$

- $F_{\text{ref}}$, $F_{\text{act}}$: funciones de distribución empíricas.
- $\sup_x$: máximo sobre todos los valores $x$.
:::

:::formula[Valor crítico aproximado al 5 %]
$$
D_{0.05} = \frac{1.358}{\sqrt{n_e}}, \qquad n_e = \frac{nm}{n + m}
$$

- $n$, $m$: tamaños de las muestras; $n_e$: tamaño efectivo.
:::
