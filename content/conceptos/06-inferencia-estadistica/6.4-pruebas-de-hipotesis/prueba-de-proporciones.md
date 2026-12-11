---
id: prueba-de-proporciones
titulo: Prueba de proporciones
titulo_en: Test for proportions
alias:
  - prueba z de proporciones
  - prueba de dos proporciones
modulo: 6
submodulo: '6.4'
orden: 23
nivel: basico
prerrequisitos:
  - prueba-z
  - distribucion-muestral-de-una-proporcion
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - proporciones
  - binomial
resumen: >
  Compara una proporción con un valor de referencia, o dos proporciones entre sí, con un estadístico z que usa
  el error estándar calculado bajo la hipótesis nula. Para dos grupos equivale a la ji cuadrada de una tabla 2 x 2.
formula: 'Z = \frac{\hat{p}_1 - \hat{p}_2}{\sqrt{\hat{p}(1 - \hat{p})(1/n_1 + 1/n_2)}},\qquad \hat{p} = \frac{x_1 + x_2}{n_1 + n_2}'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: conteos
    prueba: proporciones
    n: 80
    efecto: 0.1
referencias:
  - clave: agresti
  - clave: casella-berger
    capitulo: '8'
publicado: true
---

## Intuición

Una tienda en línea prueba un nuevo diseño de su página: 45 de 100 visitantes compran con el diseño nuevo y 30 de 100 con el actual. ¿La diferencia de 15 puntos es real o azar? Si los dos diseños fueran igual de efectivos, la mejor estimación de la tasa común sería la proporción combinada, 75 de 200. Con ella se calcula cuánto variaría la diferencia por azar y se compara la observada.

La **prueba de proporciones** es una prueba $z$: la diferencia entre proporciones dividida entre su error estándar bajo la nula. Para una sola proporción, se compara $\hat{p}$ con un valor de referencia $p_0$ usando $\sqrt{p_0(1 - p_0)/n}$. Con muestras grandes la aproximación normal funciona bien; con pocos éxitos conviene la prueba exacta.

## Definición

:::definicion[Pruebas z de proporciones]
- **Una proporción**, $H_0: p = p_0$: $Z = (\hat{p} - p_0)/\sqrt{p_0(1 - p_0)/n}$.
- **Dos proporciones**, $H_0: p_1 = p_2$: $Z = (\hat{p}_1 - \hat{p}_2)/\sqrt{\hat{p}(1 - \hat{p})(1/n_1 + 1/n_2)}$, con $\hat{p}$ la proporción combinada.
:::

Ambas son aproximadamente $\mathcal{N}(0, 1)$ bajo $H_0$ si los conteos esperados de éxitos y fracasos son al menos 5 a 10. Para dos grupos, $Z^2$ es el estadístico ji cuadrada de la tabla 2 x 2.

:::nota[Qué significa cada símbolo]
- $\hat{p}$, $\hat{p}_1$, $\hat{p}_2$: proporciones muestrales; $p_0$: valor bajo $H_0$.
- $x_1$, $x_2$: éxitos; $n$, $n_1$, $n_2$: tamaños.
- $Z$: estadístico; $\mathcal{N}(0, 1)$: normal estándar.
:::

## Cómo usar la visualización

Dos grupos de 80 personas con proporciones 0.3 y 0.4. La tabla muestra los conteos y los esperados bajo independencia; el panel derecho coloca $z^2$ sobre la ji cuadrada con 1 grado de libertad.

Experimentos sugeridos:

1. Con efecto 0.1 la prueba rechaza en menos de un tercio de los estudios: la potencia es baja.
2. Subir $n$ a 300: la potencia sube a cerca de 75 %.
3. Poner el efecto en 0: los rechazos rondan el 5 %.

## Ejemplo

Página nueva: 45 de 100 compran; actual: 30 de 100.

1. $\hat{p}_1 = 0.45$, $\hat{p}_2 = 0.30$, combinada $\hat{p} = 0.375$.
2. Error estándar: $\sqrt{0.375 \times 0.625 \times 0.02} = 0.0685$.
3. $z = 0.15/0.0685 = 2.19$; $p = 0.028$.
4. Una proporción: si 60 de 100 prefieren el diseño nuevo, $z = (0.6 - 0.5)/0.05 = 2$ y $p = 0.046$.

:::figura[Grupos de 100 con proporciones 0.3 y 0.45, como en la tienda.]{componente="HypothesisTestViz"}
```yaml
modo: conteos
prueba: proporciones
n: 100
efecto: 0.15
```
:::

## Propiedades

- **Equivalencia:** $z^2$ de dos proporciones es la ji cuadrada de independencia de la tabla 2 x 2.
- **Error estándar bajo la nula:** usar $p_0$ (o la combinada) da la prueba score, con mejor nivel que usar $\hat{p}$.
- **Muestras grandes:** con conteos pequeños se usa la prueba binomial exacta o la de Fisher.
- **Potencia:** depende del tamaño de las proporciones, no solo de su diferencia.

:::figura[Sin diferencia entre grupos: la prueba rechaza en cerca del 5 % de los estudios.]{componente="HypothesisTestViz"}
```yaml
modo: conteos
prueba: proporciones
n: 80
efecto: 0
```
:::

## Errores comunes

- **Usar el error estándar de Wald ($\hat{p}$) en la prueba.** Da peor nivel con muestras pequeñas.
- **Aplicarla con pocos éxitos esperados.** La aproximación normal falla.
- **Comparar proporciones de grupos pareados como independientes.** Corresponde la prueba de McNemar.

:::figura[Intervalos de Wald con proporción 0.04 y 25 ensayos: con tan pocos éxitos esperados la aproximación normal falla.]{componente="IntervalCoverage"}
```yaml
modo: proporcion
metodo: wald
n: 25
p: 0.04
```
:::

## Conexiones

Es una [[prueba-z]] para la [[distribucion-muestral-de-una-proporcion]] y coincide con la [[prueba-score]]. Para tablas equivale a la [[prueba-chi-cuadrada-de-independencia]]; con conteos pequeños se usa la [[prueba-exacta-de-fisher]] y con pares la [[prueba-de-mcnemar]].

## Formulario

:::formula[Una proporción]
$$
Z = \frac{\hat{p} - p_0}{\sqrt{p_0(1 - p_0)/n}}
$$

- $Z$: estadístico; $\hat{p}$: proporción muestral; $p_0$: valor nulo; $n$: tamaño.
:::

:::formula[Dos proporciones]
$$
Z = \frac{\hat{p}_1 - \hat{p}_2}{\sqrt{\hat{p}(1 - \hat{p})(1/n_1 + 1/n_2)}}
$$

- $Z$: estadístico; $\hat{p}_1$, $\hat{p}_2$: proporciones de cada grupo; $n_1$, $n_2$: tamaños; $x_1$, $x_2$: éxitos; $\hat{p} = (x_1 + x_2)/(n_1 + n_2)$: proporción combinada.
:::
