---
id: prueba-de-anderson-darling
titulo: Prueba de Anderson-Darling
titulo_en: Anderson-Darling test
alias:
  - Anderson-Darling
  - estadístico A cuadrada
modulo: 6
submodulo: '6.4'
orden: 33
nivel: avanzado
prerrequisitos:
  - prueba-de-kolmogorov-smirnov
etiquetas:
  - inferencia
  - bondad de ajuste
  - normalidad
  - colas
resumen: >
  Mide la distancia entre la distribución empírica y la propuesta integrando las diferencias al cuadrado con un
  peso que crece en las colas. Detecta desviaciones en los extremos mejor que Kolmogorov-Smirnov.
formula: 'A^2 = -n - \frac{1}{n}\sum_{i=1}^{n}(2i - 1)\Big[\log F_0(x_{(i)}) + \log\big(1 - F_0(x_{(n+1-i)})\big)\Big]'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: normalidad
    poblacion: colas-pesadas
    n: 40
    resaltar: anderson-darling
referencias:
  - clave: wasserman
publicado: true
---

## Intuición

Kolmogorov-Smirnov solo mira la mayor separación entre la distribución empírica y la propuesta, y en las colas ambas están pegadas a 0 o a 1, así que ahí casi nunca encuentra diferencias grandes. Pero muchas veces lo importante está en las colas: un modelo de riesgo que subestima los valores extremos es peligroso aunque ajuste bien en el centro.

La **prueba de Anderson-Darling** suma las diferencias al cuadrado en todo el rango y las divide entre $F_0(1 - F_0)$, que es pequeño en los extremos. Así, una discrepancia modesta en una cola pesa tanto como una grande en el centro. Con parámetros estimados (por ejemplo, media y desviación de una normal) se usan tablas o aproximaciones específicas.

## Definición

:::definicion[Estadístico de Anderson-Darling]
$$
A^2 = n\int_{-\infty}^{\infty}\frac{\big(\hat{F}_n(x) - F_0(x)\big)^2}{F_0(x)\big(1 - F_0(x)\big)}\,dF_0(x),
$$
que con los datos ordenados se calcula como
$$
A^2 = -n - \frac{1}{n}\sum_{i=1}^{n}(2i - 1)\Big[\log F_0(x_{(i)}) + \log\big(1 - F_0(x_{(n+1-i)})\big)\Big].
$$
:::

Para normalidad con media y desviación estimadas, se usa $A^{*2} = A^2(1 + 0.75/n + 2.25/n^2)$ y aproximaciones de D'Agostino y Stephens para el valor p.

:::nota[Qué significa cada símbolo]
- $\hat{F}_n$: distribución empírica; $F_0$: distribución propuesta; $n$: tamaño.
- $x_{(i)}$: dato ordenado $i$; $\log$: logaritmo natural.
- $A^2$: estadístico; $A^{*2}$: versión corregida para parámetros estimados.
:::

## Cómo usar la visualización

Muestras de 40 datos de una población con colas pesadas, estandarizada para tener media 0 y varianza 1. A la izquierda, la gráfica cuantil-cuantil de la última muestra, cuyos extremos se apartan de la recta; a la derecha, las tasas de rechazo de las cinco pruebas, con Anderson-Darling resaltada.

Experimentos sugeridos:

1. Frente a colas pesadas, Anderson-Darling rechaza mucho más que Kolmogorov-Smirnov.
2. Comparar con Shapiro-Wilk: ambas son potentes y suelen ir parejas.
3. Cambiar a población normal: todas vuelven cerca del 5 %.

## Ejemplo

La lluvia de 12 días húmedos (2.1, 3.4, 1.2, 2.8, 0.5, 2.2, 2.9, 5.8, 1.9, 2.4, 3.1 y 7.2 milímetros), probando normalidad con media y desviación estimadas.

1. Se estandarizan los datos con $\bar{x} = 2.96$ y $s = 1.86$ y se evalúa $\Phi$ en cada uno.
2. $A^2$ corregido: $A^{*2} = 0.75$.
3. Valor p aproximado: 0.051.
4. Prácticamente en el umbral del 5 %: los dos valores altos pesan mucho, porque están en la cola.

:::figura[Doce datos con colas pesadas: Anderson-Darling detecta los extremos con más frecuencia que Kolmogorov-Smirnov.]{componente="HypothesisTestViz"}
```yaml
modo: normalidad
poblacion: colas-pesadas
n: 12
resaltar: anderson-darling
```
:::

## Propiedades

- **Peso en las colas** mediante $1/(F_0(1 - F_0))$.
- **Alta potencia** frente a muchas alternativas, comparable a Shapiro-Wilk.
- **Distribución nula** que depende de $F_0$ cuando se estiman parámetros; hay tablas para normal, exponencial y otras.
- **Aplicable a otras distribuciones**, no solo a la normal.

:::figura[Población uniforme con 60 datos: Anderson-Darling también detecta colas demasiado ligeras.]{componente="HypothesisTestViz"}
```yaml
modo: normalidad
poblacion: uniforme
n: 60
resaltar: anderson-darling
```
:::

## Errores comunes

- **Usar tablas de parámetros conocidos con parámetros estimados.** Hay que usar la versión corregida.
- **Olvidar que con muestras grandes detecta diferencias mínimas.**
- **Confundir su peso en las colas con robustez.** Es justamente lo contrario: los extremos influyen mucho.

:::figura[Muestras normales de 300: todas las pruebas, incluida Anderson-Darling, rechazan alrededor del 5 %.]{componente="HypothesisTestViz"}
```yaml
modo: normalidad
poblacion: normal
n: 300
resaltar: anderson-darling
```
:::

## Conexiones

Refina la [[prueba-de-kolmogorov-smirnov]] con un peso en las colas y compite con la [[prueba-de-shapiro-wilk]]. Se basa en la [[funcion-de-distribucion-empirica]].

## Formulario

:::formula[Estadístico de Anderson-Darling]
$$
A^2 = -n - \frac{1}{n}\sum_{i=1}^{n}(2i - 1)\Big[\log F_0(x_{(i)}) + \log\big(1 - F_0(x_{(n+1-i)})\big)\Big]
$$

- $A^2$: estadístico; $n$: tamaño; $x_{(i)}$: dato ordenado $i$; $F_0$: distribución propuesta; $\log$: logaritmo natural.
:::

:::formula[Corrección para normalidad con parámetros estimados]
$$
A^{*2} = A^2\Big(1 + \frac{0.75}{n} + \frac{2.25}{n^2}\Big)
$$

- $A^{*2}$: estadístico corregido; $A^2$: estadístico calculado con la media y la desviación estimadas; $n$: tamaño.
:::
