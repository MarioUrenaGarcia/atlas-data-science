---
id: kappa-de-cohen
titulo: Kappa de Cohen
titulo_en: Cohen's kappa
alias:
  - coeficiente kappa
  - acuerdo corregido por azar
modulo: 13
submodulo: '13.2'
orden: 19
nivel: basico
prerrequisitos:
  - exactitud
relaciones:
  - tipo: relacionado
    id: coeficiente-de-correlacion-de-matthews
etiquetas:
  - acuerdo
  - corrección por azar
  - concordancia entre evaluadores
  - clases desbalanceadas
  - clasificación
resumen: >
  Medida de acuerdo entre la clasificación del modelo y la real que descuenta el acuerdo esperado por
  azar. Vale 1 con acuerdo perfecto, 0 si el acuerdo es el del azar y es negativa si es peor.
formula: '\kappa = \frac{p_o - p_e}{1 - p_e}, \qquad p_e = \frac{(VP + FP)(VP + FN) + (VN + FN)(VN + FP)}{n^2}'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: umbral
    metrica: kappa
    valores:
      umbral: 1.5
      separacion: 2
      prevalencia: 0.2
      n: 1000
    casos:
      - nombre: 'Lectura de radiografías'
        descripcion: 'El modelo y el diagnóstico real coinciden en la mayoría de los casos, pero parte de ese acuerdo se esperaría por azar; kappa lo descuenta.'
        valores: {umbral: 1.5, separacion: 2, prevalencia: 0.2, n: 1000}
      - nombre: 'Clase muy frecuente'
        descripcion: 'Con 95 % de casos normales, el acuerdo por azar es altísimo: una exactitud de 0.955 corresponde aquí a una kappa de apenas 0.17.'
        valores: {umbral: 3, separacion: 2, prevalencia: 0.05, n: 1000}
      - nombre: 'Sin información'
        descripcion: 'Con separación 0, la exactitud depende del umbral pero kappa ronda 0.'
        valores: {umbral: 0.5, separacion: 0, prevalencia: 0.2, n: 1000}
referencias:
  - clave: agresti
  - clave: james-isl
publicado: true
---

## Intuición

Dos radiólogos revisan las mismas cien radiografías y coinciden en 85. ¿Es mucho? Depende. Si el 90 % de las radiografías son normales y ambos dicen "normal" casi siempre, coincidirían muchísimo aunque cada uno tirara una moneda cargada con esa frecuencia. El porcentaje de acuerdo no distingue entre coincidir porque ambos ven lo mismo y coincidir por la frecuencia de las respuestas.

La kappa de Cohen descuenta la parte del acuerdo que se esperaría por azar. Primero calcula cuánto coincidirían dos evaluadores independientes con las mismas frecuencias de cada respuesta. Después mide cuánto del acuerdo posible por encima de ese nivel se logró realmente. Si el acuerdo observado es el del azar, kappa vale 0; si es perfecto, vale 1.

En aprendizaje automático se usa igual, con el modelo como un evaluador y la clase real como el otro. Es especialmente útil con clases desbalanceadas, donde la exactitud se infla por el acuerdo trivial en la clase mayoritaria.

## Definición

:::definicion[Kappa de Cohen]
Sea $p_o$ la proporción de acuerdo observado, que en clasificación es la exactitud, y $p_e$ la proporción de acuerdo esperada si las dos clasificaciones fueran independientes con sus frecuencias marginales:
$$
p_o = \frac{VP + VN}{n}, \qquad p_e = \frac{(VP + FP)(VP + FN) + (VN + FN)(VN + FP)}{n^2}.
$$
La **kappa de Cohen** es
$$
\kappa = \frac{p_o - p_e}{1 - p_e}.
$$
:::

Con $K$ clases, $p_o$ es la suma de la diagonal entre $n$ y $p_e = \sum_c \frac{n_{c\cdot}\, n_{\cdot c}}{n^2}$, con $n_{c\cdot}$ y $n_{\cdot c}$ los totales de la fila y la columna $c$.

:::nota[Qué representa cada elemento]
- $p_o$ = qué tan seguido coinciden el modelo y el diagnóstico real.
- $p_e$ = qué tan seguido coincidirían si el modelo respondiera al azar con su misma frecuencia de positivos.
- $\kappa$ = la fracción del acuerdo posible por encima del azar que se logró.
:::

:::nota[Qué hace cada parámetro]
- **$t$, umbral:** cambia la frecuencia con que el modelo dice positivo y, con ella, $p_e$; kappa tiene un máximo intermedio.
- **$\pi$, proporción de positivos:** si se aleja de 1/2, sube $p_e$ y una misma exactitud vale menos kappa.
- **$d$, separación:** si aumenta, kappa máxima sube hacia 1.
:::

:::nota[Qué significa cada símbolo]
- $p_o$: acuerdo observado; $p_e$: acuerdo esperado por azar; $\kappa$: kappa de Cohen.
- $VP$, $VN$, $FP$, $FN$: casillas de la matriz de confusión; $n$: total; $K$: número de clases.
- $n_{c\cdot}$, $n_{\cdot c}$: totales de la fila y la columna de la clase $c$.
:::

## Cómo usar la visualización

La fórmula de arriba muestra el acuerdo observado $p_o$, que es la exactitud, y la kappa resultante. El panel la compara con la exactitud y el MCC. Los histogramas y la tabla funcionan como en la matriz de confusión; la reproducción recorre los umbrales.

Reproduce y compara cómo cambian la exactitud y kappa con el umbral. Carga la clase muy frecuente y observa que una exactitud alta puede tener kappa baja. Baja la separación a 0 y comprueba que kappa ronda 0.

## Ejemplo

Un modelo y el diagnóstico real de 100 radiografías dan $VP = 40$, $FP = 10$, $VN = 45$ y $FN = 5$.

1. Acuerdo observado: $p_o = (40 + 45)/100 = 0.85$.
2. El modelo dijo "anormal" en $40 + 10 = 50$ casos y la realidad tuvo $40 + 5 = 45$ anormales; el modelo dijo "normal" en $45 + 5 = 50$ y hubo $45 + 10 = 55$ normales.
3. Acuerdo esperado por azar: $p_e = \frac{50 \cdot 45 + 50 \cdot 55}{100^2} = \frac{2250 + 2750}{10{,}000} = 0.5$.
4. Kappa: $\kappa = \frac{0.85 - 0.5}{1 - 0.5} = 0.7$.
5. Si el 95 % de los casos fuera normal y el modelo dijera siempre "normal", $p_o = 0.95$ y $p_e = 0.95$, así que $\kappa = 0$: todo el acuerdo es el del azar.

:::figura[Clase muy frecuente: con 5 % de anormales y umbral alto, la exactitud ronda 0.95 mientras kappa es mucho menor.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: kappa
valores:
  umbral: 3
  separacion: 2
  prevalencia: 0.05
  n: 1000
```
:::

## Propiedades

- **Rango:** 1 es acuerdo perfecto, 0 el del azar y valores negativos indican acuerdo peor que el azar.
- **Depende de las marginales:** con las mismas tasas de acierto por clase, kappa cambia si cambian las frecuencias de las clases.
- **Escalas de interpretación:** se suelen usar umbrales como 0.6 para "acuerdo sustancial", pero son convenciones, no propiedades matemáticas.
- **Versión ponderada:** con clases ordenadas, la kappa ponderada penaliza más los desacuerdos lejanos.
- **Cercana al MCC:** con marginales parecidas, kappa y MCC dan valores similares.

:::figura[Clases equilibradas: con 50 % de cada clase el acuerdo por azar es 0.5 y kappa queda cerca de dos veces la exactitud menos uno.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: kappa
valores:
  umbral: 1
  separacion: 2
  prevalencia: 0.5
  n: 1000
```
:::

## Errores comunes

- **Interpretarla como porcentaje de acuerdo.** Una kappa de 0.7 no significa 70 % de coincidencias.
- **Comparar kappas de poblaciones con distinta prevalencia.** El acuerdo por azar cambia y con él la escala.
- **Aplicar escalas cualitativas como si fueran leyes.** Las etiquetas de "moderado" o "sustancial" son guías arbitrarias.
- **Usarla para clases ordenadas sin ponderar.** Confundir "leve" con "moderado" se castiga igual que confundir "leve" con "grave".

:::figura[Sin información: con separación 0 kappa ronda 0 aunque la exactitud cambie con el umbral.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: kappa
valores:
  umbral: 3
  separacion: 0
  prevalencia: 0.2
  n: 1000
```
:::

## Conexiones

Corrige la [[exactitud]] por el acuerdo que se esperaría por azar, calculado con las marginales de la [[matriz-de-confusion]]. El acuerdo por azar es la probabilidad de coincidir de dos clasificaciones independientes, como en la [[independencia-de-eventos]]. Se parece al [[coeficiente-de-correlacion-de-matthews]], otra métrica que vale 0 para predicciones sin información.

## Formulario

:::formula[Kappa de Cohen]
$$
\kappa = \frac{p_o - p_e}{1 - p_e}
$$

- $p_o$: acuerdo observado; $p_e$: acuerdo esperado por azar.
:::

:::formula[Acuerdo observado y esperado]
$$
p_o = \frac{VP + VN}{n}, \qquad p_e = \frac{(VP + FP)(VP + FN) + (VN + FN)(VN + FP)}{n^2}
$$

- $(VP + FP)$ y $(VN + FN)$: totales de predicciones; $(VP + FN)$ y $(VN + FP)$: totales reales; $n$: total.
:::

:::formula[Acuerdo por azar con K clases]
$$
p_e = \sum_{c=1}^{K} \frac{n_{c\cdot}\, n_{\cdot c}}{n^2}
$$

- $n_{c\cdot}$: total de la fila $c$; $n_{\cdot c}$: total de la columna $c$.
:::
