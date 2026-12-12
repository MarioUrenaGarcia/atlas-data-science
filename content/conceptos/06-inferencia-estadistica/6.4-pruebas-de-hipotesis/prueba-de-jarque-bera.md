---
id: prueba-de-jarque-bera
titulo: Prueba de Jarque-Bera
titulo_en: Jarque-Bera test
alias:
  - Jarque-Bera
  - prueba de asimetría y curtosis
modulo: 6
submodulo: '6.4'
orden: 35
nivel: intermedio
prerrequisitos:
  - valor-p
  - curtosis-muestral-y-exceso-de-curtosis
etiquetas:
  - inferencia
  - normalidad
  - asimetría
  - curtosis
resumen: >
  Prueba la normalidad combinando la asimetría y el exceso de curtosis de la muestra, que son cero en una
  normal. El estadístico sigue aproximadamente una ji cuadrada con dos grados de libertad en muestras grandes.
formula: 'JB = \frac{n}{6}\Big(S^2 + \frac{K^2}{4}\Big) \;\dot\sim\; \chi^2_2'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: normalidad
    poblacion: colas-pesadas
    n: 150
    resaltar: jarque-bera
referencias:
  - clave: tsay
  - clave: wasserman
publicado: true
---

## Intuición

Una normal tiene asimetría cero y exceso de curtosis cero. La **prueba de Jarque-Bera** mide qué tan lejos están la asimetría $S$ y el exceso de curtosis $K$ de la muestra de esos valores, y combina ambas desviaciones en una sola cantidad. Es muy usada en econometría y finanzas para revisar si los rendimientos o los residuos tienen colas más pesadas que las normales.

Su justificación es asintótica: con muchos datos, $S$ y $K$ son aproximadamente normales con varianzas $6/n$ y $24/n$, así que la suma de sus cuadrados estandarizados es una ji cuadrada con dos grados de libertad. Con muestras pequeñas la aproximación es pobre y la prueba tiene poca potencia.

## Definición

:::definicion[Estadístico de Jarque-Bera]
Con la asimetría muestral $S$ y el exceso de curtosis $K$,
$$
JB = \frac{n}{6}\Big(S^2 + \frac{K^2}{4}\Big) \;\dot\sim\; \chi^2_2\quad \text{bajo normalidad, para}\ n\ \text{grande}.
$$
:::

:::nota[Qué significa cada símbolo]
- $S$: asimetría muestral; $K$: exceso de curtosis muestral (curtosis menos 3).
- $n$: tamaño de muestra; $\chi^2_2$: ji cuadrada con dos grados de libertad.
:::

## Cómo usar la visualización

Muestras de 150 datos con colas pesadas, como los rendimientos financieros diarios. Las barras comparan los rechazos de las cinco pruebas; Jarque-Bera está resaltada.

Experimentos sugeridos:

1. Con colas pesadas y 150 datos, Jarque-Bera rechaza casi siempre: el exceso de curtosis es grande.
2. Bajar $n$ a 20: la potencia de todas las pruebas cae; frente a colas pesadas Jarque-Bera sigue siendo competitiva.
3. Cambiar a uniforme: la curtosis es negativa y Jarque-Bera necesita muchos datos para detectarla.

## Ejemplo

Las distancias de 12 viajes en bicicleta compartida: 2.1, 3.4, 1.2, 2.8, 0.5, 2.2, 2.9, 5.8, 1.9, 2.4, 3.1 y 7.2 kilómetros.

1. Con los momentos centrales de divisor $n$: asimetría $S = 1.125$, alta por los dos valores grandes, y exceso de curtosis $K = 0.598$.
2. $JB = \tfrac{12}{6}\big(1.125^2 + 0.598^2/4\big) = 2.71$.
3. $p = P(\chi^2_2 > 2.71) = 0.26$.
4. Con 12 datos la aproximación ji cuadrada es dudosa; aquí coincide en no rechazar con Shapiro-Wilk.

:::figura[Quince datos con colas pesadas: todas las pruebas tienen poca potencia; Jarque-Bera rechaza en poco más de una de cada cinco muestras (22 %), cerca de Shapiro-Wilk y Anderson-Darling.]{componente="HypothesisTestViz"}
```yaml
modo: normalidad
poblacion: colas-pesadas
n: 15
resaltar: jarque-bera
```
:::

## Propiedades

- **Basada en momentos:** detecta asimetría y curtosis, no otros desvíos.
- **Asintótica:** con $n$ pequeño su nivel y su potencia son pobres.
- **Muy usada con residuos** de modelos de series de tiempo y regresión.
- **Insensible** a formas no normales con asimetría y curtosis cercanas a las normales.

:::figura[Bimodal con 100 datos: la curtosis es negativa y Jarque-Bera la detecta, aunque no fue diseñada para bimodalidad.]{componente="HypothesisTestViz"}
```yaml
modo: normalidad
poblacion: bimodal
n: 100
resaltar: jarque-bera
```
:::

## Errores comunes

- **Usarla con muestras pequeñas.** La aproximación ji cuadrada no es buena.
- **Confiar en ella sola.** Puede no detectar distribuciones no normales con momentos parecidos a la normal.
- **Interpretar un rechazo como colas pesadas sin mirar el signo de la curtosis.**

:::figura[Uniforme con 70 datos: asimetría nula y exceso de curtosis de -1.2, pero con 70 datos Jarque-Bera tiene poca potencia frente a colas ligeras y casi nunca rechaza, mientras Shapiro-Wilk sí.]{componente="HypothesisTestViz"}
```yaml
modo: normalidad
poblacion: uniforme
n: 70
resaltar: jarque-bera
```
:::

## Conexiones

Se basa en la [[asimetria-muestral]] y la [[curtosis-muestral-y-exceso-de-curtosis]], con referencia en la [[distribucion-chi-cuadrada]]. Se compara con la [[prueba-de-shapiro-wilk]] y la [[prueba-de-anderson-darling]].

## Formulario

:::formula[Estadístico de Jarque-Bera]
$$
JB = \frac{n}{6}\Big(S^2 + \frac{K^2}{4}\Big)
$$

- $JB$: estadístico; $n$: tamaño; $S = m_3/m_2^{3/2}$: asimetría muestral; $K = m_4/m_2^2 - 3$: exceso de curtosis; $m_r$: momento central muestral de orden $r$ con divisor $n$.
:::

:::formula[Varianzas asintóticas]
$$
\operatorname{Var}(S) \approx \frac{6}{n},\qquad \operatorname{Var}(K) \approx \frac{24}{n}
$$

- $S$: asimetría; $K$: exceso de curtosis; $n$: tamaño. Valen bajo normalidad, para $n$ grande.
:::
