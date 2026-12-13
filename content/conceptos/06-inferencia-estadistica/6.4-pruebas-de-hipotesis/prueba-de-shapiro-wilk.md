---
id: prueba-de-shapiro-wilk
titulo: Prueba de Shapiro-Wilk
titulo_en: Shapiro-Wilk test
alias:
  - Shapiro-Wilk
  - estadístico W
modulo: 6
submodulo: '6.4'
orden: 31
nivel: intermedio
prerrequisitos:
  - valor-p
  - distribucion-normal
etiquetas:
  - inferencia
  - normalidad
  - pruebas de bondad de ajuste
  - estadísticos de orden
resumen: >
  Prueba de normalidad que mide qué tan bien se alinean los datos ordenados con los cuantiles esperados de una
  normal. El estadístico W es cercano a 1 con datos normales; es una de las pruebas de normalidad más potentes.
formula: 'W = \frac{\big(\sum_{i=1}^{n} a_i x_{(i)}\big)^2}{\sum_{i=1}^{n}(x_i - \bar{x})^2}'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: normalidad
    poblacion: asimetrica
    n: 30
    resaltar: shapiro-wilk
referencias:
  - clave: wasserman
  - clave: hastie-esl
publicado: true
---

## Intuición

En una gráfica cuantil-cuantil, los datos ordenados se colocan frente a los cuantiles de una normal; si los datos son normales, los puntos forman casi una recta. La **prueba de Shapiro-Wilk** convierte esa impresión visual en un número: compara una estimación de la desviación basada en la pendiente de esa recta con la desviación habitual. Si los datos son normales, ambas coinciden y su cociente $W$ es cercano a 1; si la gráfica se curva, $W$ baja.

Los coeficientes $a_i$ dan más peso a los extremos, donde suelen aparecer las desviaciones de la normalidad. Por eso la prueba es especialmente sensible a la asimetría y a las colas.

## Definición

:::definicion[Estadístico de Shapiro-Wilk]
Con los datos ordenados $x_{(1)} \le \dots \le x_{(n)}$,
$$
W = \frac{\big(\sum_{i=1}^{n} a_i x_{(i)}\big)^2}{\sum_{i=1}^{n}(x_i - \bar{x})^2},
$$
donde los coeficientes $a_i$ dependen de las medias y covarianzas de los estadísticos de orden de una normal estándar, normalizados para que $\sum a_i^2 = 1$. Se rechaza la normalidad para valores pequeños de $W$.
:::

El valor p se obtiene con aproximaciones (como la de Royston) válidas para $3 \le n \le 5000$.

:::nota[Qué significa cada símbolo]
- $x_{(i)}$: dato en la posición $i$ al ordenar; $\bar{x}$: media; $n$: tamaño.
- $a_i$: coeficientes que dependen solo de $n$; $W$: estadístico, entre 0 y 1.
:::

## Cómo usar la visualización

Muestras de 30 datos de una población asimétrica. A la izquierda, la gráfica cuantil-cuantil de la última muestra; a la derecha, la proporción de rechazos de cinco pruebas de normalidad, con Shapiro-Wilk resaltada.

Experimentos sugeridos:

1. La gráfica se curva hacia arriba en el extremo derecho y Shapiro-Wilk rechaza en la mayoría de las muestras.
2. Cambiar a población normal: todas las pruebas rechazan cerca del 5 %.
3. Bajar $n$ a 10: aun con asimetría fuerte, la potencia cae mucho.

## Ejemplo

Tiempos de espera (minutos): 2.1, 3.4, 1.2, 2.8, 0.5, 2.2, 2.9, 5.8, 1.9, 2.4, 3.1 y 7.2.

1. Media 2.96, desviación 1.86; los dos valores más altos se separan del resto.
2. $W = 0.876$.
3. $p = 0.079$ (aproximación de Royston): al 5 % no se rechaza la normalidad.
4. Con solo 12 datos la prueba tiene poca potencia; la gráfica cuantil-cuantil sugiere asimetría a la derecha.

:::figura[Doce datos de una población asimétrica, como los tiempos de espera: Shapiro-Wilk rechaza en cerca de la mitad de las muestras.]{componente="HypothesisTestViz"}
```yaml
modo: normalidad
poblacion: asimetrica
n: 12
resaltar: shapiro-wilk
```
:::

## Propiedades

- **Alta potencia** frente a asimetría y colas, comparada con Kolmogorov-Smirnov.
- **Invariante** a cambios de localización y escala.
- **Depende de $n$:** con muestras enormes rechaza desviaciones insignificantes.
- **Complemento visual:** conviene acompañarla de la gráfica cuantil-cuantil.

:::figura[Población uniforme con 50 datos: colas más ligeras que la normal, que Shapiro-Wilk detecta con frecuencia.]{componente="HypothesisTestViz"}
```yaml
modo: normalidad
poblacion: uniforme
n: 50
resaltar: shapiro-wilk
```
:::

## Errores comunes

- **Concluir que los datos son normales porque no se rechazó.** Con pocos datos la prueba casi nunca rechaza.
- **Exigir normalidad perfecta con muestras grandes.** Muchos métodos son robustos a desviaciones pequeñas que la prueba sí detecta.
- **Probar normalidad de los datos crudos cuando el supuesto es sobre residuos.** En regresión importa la normalidad de los errores.

:::figura[Ocho datos de una población asimétrica: la prueba rechaza solo en poco más de un tercio de las muestras, aunque la población no sea normal.]{componente="HypothesisTestViz"}
```yaml
modo: normalidad
poblacion: asimetrica
n: 8
resaltar: shapiro-wilk
```
:::

## Conexiones

Se compara con la [[prueba-de-kolmogorov-smirnov]], la [[prueba-de-lilliefors]], la [[prueba-de-anderson-darling]] y la [[prueba-de-jarque-bera]]. Formaliza la lectura de una gráfica cuantil-cuantil y usa la [[distribucion-normal]].

## Formulario

:::formula[Estadístico W]
$$
W = \frac{\big(\sum_{i=1}^{n} a_i x_{(i)}\big)^2}{\sum_{i=1}^{n}(x_i - \bar{x})^2}
$$

- $W$: estadístico; $n$: tamaño; $x_{(i)}$: dato ordenado $i$; $x_i$: datos; $\bar{x}$: media; $a_i$: coeficientes con $\sum a_i^2 = 1$.
:::

:::formula[Cuantiles aproximados de Blom]
$$
m_i = \Phi^{-1}\Big(\frac{i - 0.375}{n + 0.25}\Big)
$$

- $m_i$: cuantil normal esperado del dato ordenado $i$; $\Phi^{-1}$: cuantil de la normal estándar; $n$: tamaño. Son la base de los coeficientes $a_i$ en la aproximación de Royston.
:::
