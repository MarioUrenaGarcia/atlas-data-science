---
id: normalidad-de-los-residuos
titulo: Normalidad de los residuos
titulo_en: Normality of residuals
alias:
  - supuesto de normalidad
  - prueba de Jarque-Bera
  - gráfico QQ de residuos
modulo: 8
submodulo: '8.2'
orden: 23
nivel: intermedio
prerrequisitos:
  - supuestos-del-modelo-lineal
etiquetas:
  - normalidad
  - diagnóstico
  - gráfico cuantil-cuantil
  - asimetría
  - curtosis
resumen: >
  El supuesto de errores normales sostiene las pruebas t y F exactas con muestras chicas; se revisa con el
  gráfico cuantil-cuantil de los residuos y pruebas como Jarque-Bera, y pierde peso con muestras grandes.
formula: '\text{JB} = \frac{n}{6}\Big(S^2 + \frac{K^2}{4}\Big) \;\overset{a}{\sim}\; \chi^2_2'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: normalidad
    errores: asimetrica
    valores:
      n: 100
    casos:
      - nombre: 'Errores asimétricos'
        descripcion: 'Con errores exponenciales, el histograma tiene cola a la derecha y el gráfico QQ se curva.'
        valores: {n: 100}
      - nombre: 'Muestra chica'
        descripcion: 'Con 20 residuos, el gráfico QQ es ruidoso aunque los errores sean asimétricos.'
        valores: {n: 20}
      - nombre: 'Muestra grande'
        descripcion: 'Con 500 residuos, la forma del histograma y del gráfico QQ se aprecia con claridad.'
        valores: {n: 500}
referencias:
  - clave: james-isl
    capitulo: '3.3'
  - clave: wasserman
publicado: true
---

## Intuición

El modelo lineal clásico supone que los errores siguen una distribución normal. Ese supuesto no es necesario para que la recta de mínimos cuadrados sea buena: sin él sigue siendo insesgada y, con varianza constante, la de menor varianza entre los estimadores lineales. Lo que depende de la normalidad es que las pruebas $t$ y $F$ y los intervalos tengan exactamente el nivel que prometen con muestras chicas.

Para revisarlo se usan los residuos, que estiman los errores. La herramienta principal es el **gráfico cuantil-cuantil**: ordena los residuos estandarizados y los pone contra los cuantiles que tendría una muestra normal del mismo tamaño. Si los residuos son normales, los puntos caen sobre la diagonal. Una curva en forma de arco indica asimetría; puntos que se separan de la diagonal en los dos extremos indican colas más pesadas que las de la normal.

Las pruebas formales, como la de Jarque-Bera, resumen esa desviación en un número.

## Definición

En el modelo $y_i = \mathbf{x}_i^\top\boldsymbol{\beta} + \varepsilon_i$, el **supuesto de normalidad** es $\varepsilon_i \sim \mathcal{N}(0, \sigma^2)$, independientes, donde $\sigma^2$ es la varianza del error. Bajo ese supuesto, los estadísticos $t$ y $F$ tienen exactamente distribuciones $t$ de Student y $F$ de Fisher.

Se revisa con los **residuos estandarizados** $r_i = e_i / \big(s\sqrt{1 - h_i}\big)$, donde $e_i$ es el residuo, $s$ la desviación estándar residual y $h_i$ el apalancamiento. El gráfico cuantil-cuantil pone el $k$-ésimo residuo ordenado contra el cuantil normal $\Phi^{-1}\big((k - 0.375)/(n + 0.25)\big)$, donde $\Phi^{-1}$ es la inversa de la función de distribución normal estándar.

La **prueba de Jarque-Bera** usa la asimetría $S$ y la curtosis en exceso $K$ de los residuos:

$$\text{JB} = \frac{n}{6}\Big(S^2 + \frac{K^2}{4}\Big), \qquad S = \frac{m_3}{m_2^{3/2}}, \quad K = \frac{m_4}{m_2^2} - 3,$$

donde $m_k = \frac{1}{n}\sum (e_i - \bar{e})^k$ son los momentos centrales de los residuos. Bajo normalidad, $\text{JB}$ tiene aproximadamente distribución ji cuadrada con 2 grados de libertad, cuyo valor $p$ es $e^{-\text{JB}/2}$.

## Cómo usar la visualización

A la izquierda está el histograma de los residuos estandarizados con la densidad normal estándar encima; a la derecha, el gráfico cuantil-cuantil con la diagonal. El panel da la asimetría, la curtosis en exceso y la prueba de Jarque-Bera. El selector elige la distribución de los errores, todas con varianza 1; el otro control fija el número de observaciones. La reproducción, tras el botón de reinicio, agrega las observaciones de una en una.

Compara las formas del gráfico QQ para errores asimétricos, de colas pesadas y uniformes. Baja a 20 observaciones con errores normales y observa cuánto se mueven los puntos solo por azar.

## Ejemplo

Los residuos de una regresión con ocho observaciones son $-2, -1, -1, -1, 0, 0, 1, 4$; su media es 0.

1. Momentos: $m_2 = 24/8 = 3$, $m_3 = 54/8 = 6.75$, $m_4 = 276/8 = 34.5$.
2. Asimetría: $S = 6.75/3^{1.5} = 6.75/5.196 = 1.30$, una cola a la derecha por el residuo de 4.
3. Curtosis en exceso: $K = 34.5/9 - 3 = 0.83$.
4. Estadístico: $\text{JB} = \frac{8}{6}\big(1.30^2 + 0.83^2/4\big) = 1.333 \times 1.861 = 2.48$.
5. Valor $p$: $e^{-2.48/2} = 0.29$. No se rechaza la normalidad, pero con ocho datos la prueba tiene muy poca potencia: el residuo de 4 merece revisarse por sí mismo.

:::figura[Errores normales: con 100 observaciones normales, los puntos del gráfico QQ siguen la diagonal; asimetría -0.15, curtosis en exceso -0.21 y Jarque-Bera con valor p 0.75.]{componente="RegressionPlayground"}
```yaml
modo: normalidad
errores: normal
valores:
  n: 100
```
:::

## Propiedades

- **No afecta la insesgadez:** mínimos cuadrados es insesgado y Gauss-Markov vale sin normalidad.
- **Muestras grandes:** por el teorema central del límite, las pruebas $t$ y $F$ son aproximadamente válidas con errores no normales de varianza finita.
- **Lectura del gráfico QQ:** arco hacia abajo o arriba indica asimetría; forma de S con extremos alejados de la diagonal indica colas pesadas; extremos hacia adentro, colas ligeras.
- **Intervalos de predicción:** dependen de la forma de la distribución del error y no mejoran con $n$; con errores no normales pueden fallar aunque las pruebas sobre los coeficientes funcionen.

:::figura[Colas pesadas: con errores t de 3 grados de libertad, la curtosis en exceso de esta muestra es 0.76 y Jarque-Bera da valor p 0.30. Con 100 datos la prueba no detecta unas colas que en la población son mucho más pesadas que las de la normal: no rechazar no prueba normalidad.]{componente="RegressionPlayground"}
```yaml
modo: normalidad
errores: colas-pesadas
valores:
  n: 100
```
:::

## Errores comunes

- **Revisar la normalidad de $y$ en lugar de la de los residuos.** El supuesto es sobre los errores; $y$ puede tener cualquier forma por efecto de los predictores.
- **Rechazar el modelo por una prueba significativa con muestras enormes.** Con miles de datos, desviaciones irrelevantes dan valores $p$ diminutos, y a la vez las pruebas $t$ ya son robustas.
- **Confiar en una prueba con muestras chicas.** Es cuando la normalidad más importa y cuando las pruebas tienen menos potencia; el gráfico QQ es más informativo.
- **Confundir colas pesadas con puntos atípicos.** Un solo punto lejano dobla el extremo del gráfico QQ; hay que revisarlo como caso individual.

:::figura[Errores uniformes: las colas son más ligeras que las de la normal y los extremos del gráfico QQ se doblan hacia adentro; curtosis en exceso -1.07, cerca del valor teórico -1.2, y Jarque-Bera con valor p 0.008.]{componente="RegressionPlayground"}
```yaml
modo: normalidad
errores: uniforme
valores:
  n: 200
```
:::

## Conexiones

La normalidad es uno de los [[supuestos-del-modelo-lineal]] y sostiene las distribuciones exactas de la [[inferencia-sobre-los-coeficientes]]. Se revisa junto con los demás supuestos en los [[graficos-de-diagnostico-de-residuos]], cuyo segundo panel es el gráfico cuantil-cuantil. Las [[transformaciones-de-variables-en-regresion]] pueden reducir la asimetría de los errores.

## Formulario

:::formula[Supuesto de normalidad]
$$
\varepsilon_i \sim \mathcal{N}(0, \sigma^2)
$$

- $\varepsilon_i$: error de la observación $i$.
- $\sigma^2$: varianza del error.
:::

:::formula[Residuo estandarizado]
$$
r_i = \frac{e_i}{s\sqrt{1 - h_i}}
$$

- $e_i$: residuo de la observación $i$.
- $s$: desviación estándar residual.
- $h_i$: apalancamiento de la observación $i$.
:::

:::formula[Estadístico de Jarque-Bera]
$$
\text{JB} = \frac{n}{6}\Big(S^2 + \frac{K^2}{4}\Big)
$$

- $n$: número de residuos.
- $S = m_3 / m_2^{3/2}$: asimetría de los residuos.
- $K = m_4 / m_2^2 - 3$: curtosis en exceso.
- $m_k$: momento central de orden $k$ de los residuos.
:::

:::formula[Valor p de Jarque-Bera]
$$
p = e^{-\text{JB}/2}
$$

- $p$: probabilidad de que una ji cuadrada con 2 grados de libertad supere a JB.
:::
