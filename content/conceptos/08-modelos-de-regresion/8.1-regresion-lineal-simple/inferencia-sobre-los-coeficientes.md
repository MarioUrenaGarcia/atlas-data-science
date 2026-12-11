---
id: inferencia-sobre-los-coeficientes
titulo: Inferencia sobre los coeficientes
titulo_en: Inference for regression coefficients
alias:
  - prueba t de la pendiente
  - intervalo de confianza de la pendiente
  - error estándar de la pendiente
modulo: 8
submodulo: '8.1'
orden: 7
nivel: basico
prerrequisitos:
  - residuos
  - distribucion-t-de-student
relaciones:
  - tipo: relacionado
    id: bandas-de-confianza-y-de-prediccion-de-la-recta
etiquetas:
  - error estándar
  - prueba t
  - intervalo de confianza
  - valor p
  - regresión lineal
resumen: >
  Los coeficientes estimados cambian de una muestra a otra. Su error estándar mide esa variación y permite
  construir intervalos de confianza y probar si la pendiente verdadera es cero.
formula: 't = \frac{\hat{\beta}_1 - \beta_1^{(0)}}{\widehat{\text{se}}(\hat{\beta}_1)}, \qquad \widehat{\text{se}}(\hat{\beta}_1) = \frac{s}{\sqrt{S_{xx}}}, \qquad \hat{\beta}_1 \pm t_{1-\alpha/2,\,n-2}\,\widehat{\text{se}}(\hat{\beta}_1)'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: inferencia
    nombres:
      x: dosis de fertilizante (kg por parcela)
      y: rendimiento (kg)
    valores:
      pendiente: 0.5
      ruido: 2
      n: 15
    casos:
      - nombre: 'Experimento del agrónomo'
        descripcion: 'Quince parcelas con pendiente verdadera 0.5 y ruido de 2 kg: el error estándar teórico de la pendiente es cercano a 0.17.'
        valores: {pendiente: 0.5, ruido: 2, n: 15}
      - nombre: 'Sin efecto real'
        descripcion: 'Con pendiente verdadera 0, el histograma se centra en 0 y cerca del 5 % de las muestras dan un valor p menor que 0.05 por puro azar.'
        valores: {pendiente: 0, ruido: 2, n: 15}
      - nombre: 'Medición más precisa'
        descripcion: 'Con ruido de 0.5 kg el error estándar baja a la cuarta parte y el histograma se angosta en la misma proporción.'
        valores: {pendiente: 0.5, ruido: 0.5, n: 15}
referencias:
  - clave: james-isl
    capitulo: '3.1'
  - clave: casella-berger
    capitulo: '11'
publicado: true
---

## Intuición

Un agrónomo prueba 15 dosis de fertilizante y obtiene una pendiente de 0.6 kilogramos de rendimiento por kilogramo de fertilizante. Si repitiera el experimento con otras 15 parcelas, la pendiente saldría distinta, por ejemplo 0.4 o 0.7, porque cada parcela tiene su propio ruido. La pendiente estimada es una variable aleatoria.

La inferencia responde dos preguntas con esa variabilidad. Primero, qué tan precisa es la estimación: el **error estándar** es la desviación típica de la pendiente entre muestras posibles, y con él se construye un intervalo que cubre la pendiente verdadera en el 95 % de las repeticiones. Segundo, si la relación podría ser nula: si una pendiente de 0.6 es mucho más grande que su error estándar, es difícil explicarla como puro azar con una pendiente verdadera de cero.

El error estándar baja con menos ruido, con más datos y con valores de $x$ más dispersos: una regla larga y bien sostenida por sus extremos se inclina con más precisión.

## Definición

:::definicion[Inferencia sobre la pendiente]
En el modelo $Y_i = \beta_0 + \beta_1 x_i + \varepsilon_i$ con errores independientes $\mathcal{N}(0, \sigma^2)$, la pendiente estimada cumple
$$
\hat{\beta}_1 \sim \mathcal{N}\!\left(\beta_1, \frac{\sigma^2}{S_{xx}}\right), \qquad
\frac{\hat{\beta}_1 - \beta_1}{\widehat{\text{se}}(\hat{\beta}_1)} \sim t_{n-2}, \qquad
\widehat{\text{se}}(\hat{\beta}_1) = \frac{s}{\sqrt{S_{xx}}},
$$
con $s^2 = \text{SSE}/(n - 2)$. Un intervalo de confianza de nivel $1 - \alpha$ es $\hat{\beta}_1 \pm t_{1 - \alpha/2,\, n-2}\,\widehat{\text{se}}(\hat{\beta}_1)$, y la prueba de $H_0\colon \beta_1 = 0$ usa $t = \hat{\beta}_1 / \widehat{\text{se}}(\hat{\beta}_1)$.
:::

donde $\beta_1$ es la pendiente verdadera, $\hat{\beta}_1$ la estimada, $\sigma^2$ la varianza del error, $S_{xx} = \sum (x_i - \bar{x})^2$, $s$ la desviación residual, SSE la suma de cuadrados residual, $n$ el número de observaciones, $t_{n-2}$ la distribución t de Student con $n - 2$ grados de libertad y $t_{1-\alpha/2,\,n-2}$ su cuantil.

Para la ordenada, $\widehat{\text{se}}(\hat{\beta}_0) = s\sqrt{1/n + \bar{x}^2/S_{xx}}$ y se procede igual. Con muestras grandes, la normalidad de los errores puede relajarse.

## Cómo usar la visualización

Arriba, cada paso de la reproducción saca una muestra nueva de parcelas de la misma recta verdadera, punteada, y ajusta su recta, en naranja. Abajo, cada pendiente estimada cae en el histograma; la curva es la distribución normal que predice la teoría, centrada en la pendiente verdadera con desviación $\sigma/\sqrt{S_{xx}}$. El panel da el error estándar, el estadístico t, el valor p y el intervalo de 95 % de la última muestra, y cuenta cuántos intervalos cubren la pendiente verdadera. El botón agrega 100 muestras de golpe.

Agrega muestras y observa que cerca del 95 % de los intervalos cubre el valor verdadero. Carga el caso sin efecto real y cuenta los valores p pequeños. Reduce el ruido y compara el ancho del histograma.

## Ejemplo

Con las ventas de helado ($n = 5$, $\hat{\beta}_1 = 8$, $\text{SSE} = 90$, $S_{xx} = 90$):

1. Desviación residual: $s = \sqrt{90/3} = \sqrt{30} \approx 5.48$ helados.
2. Error estándar de la pendiente: $\widehat{\text{se}}(\hat{\beta}_1) = 5.48/\sqrt{90} \approx 0.577$ helados por grado.
3. Estadístico: $t = 8/0.577 \approx 13.86$ con 3 grados de libertad; el valor p bilateral es cercano a 0.0008.
4. Intervalo de 95 %: $t_{0.975,3} \approx 3.18$, así que $8 \pm 3.18 \cdot 0.577 = [6.16,\ 9.84]$ helados por grado.
5. Para la ordenada, $\widehat{\text{se}}(\hat{\beta}_0) = 5.48\sqrt{1/5 + 576/90} \approx 14.07$ y su intervalo, $[-66.8,\ 22.8]$, es muy ancho porque $x = 0$ está lejos de los datos.

:::figura[Pocas observaciones, como en el ejemplo: con 5 parcelas por muestra hay solo 3 grados de libertad; el error estándar teórico es 0.25, las pendientes varían mucho y aun así 39 de los 40 intervalos iniciales cubren el 0.5 verdadero.]{componente="RegressionPlayground"}
```yaml
modo: inferencia
nombres:
  x: dosis de fertilizante (kg por parcela)
  y: rendimiento (kg)
valores:
  pendiente: 0.5
  ruido: 2
  n: 5
```
:::

## Propiedades

- **Insesgado:** $\mathbb{E}[\hat{\beta}_1] = \beta_1$ si el modelo lineal es correcto.
- **Precisión:** $\operatorname{Var}(\hat{\beta}_1) = \sigma^2/S_{xx}$ baja con menos ruido, más datos y más dispersión de $x$.

:::figura[Más parcelas: con 60 por muestra, la desviación de las 40 pendientes iniciales es 0.087, igual a la teórica 0.088, cerca de la mitad que con 15 parcelas.]{componente="RegressionPlayground"}
```yaml
modo: inferencia
nombres:
  x: dosis de fertilizante (kg por parcela)
  y: rendimiento (kg)
valores:
  pendiente: 0.5
  ruido: 2
  n: 60
```
:::
- **Cobertura:** en muchas repeticiones, cerca del 95 % de los intervalos de 95 % contienen a $\beta_1$.
- **Prueba t y prueba F:** en la regresión simple, $t^2$ es el estadístico F de la tabla de análisis de varianza.
- **Correlación entre coeficientes:** $\hat{\beta}_0$ y $\hat{\beta}_1$ están correlacionados salvo que $\bar{x} = 0$; centrar $x$ los separa.

## Errores comunes

- **Decir que hay 95 % de probabilidad de que la pendiente esté en el intervalo calculado.** El 95 % se refiere al procedimiento en muchas muestras, no a un intervalo ya calculado.
- **Confundir significativo con importante.** Con miles de datos, una pendiente diminuta resulta significativa.
- **Leer un valor p grande como prueba de que no hay relación.** Puede deberse a pocos datos o mucho ruido.

:::figura[Efecto real pero pequeño: la pendiente verdadera es 0.1, no cero, pero con 8 parcelas y ruido de 2 kg, 38 de las 40 muestras iniciales dan un valor p mayor que 0.05.]{componente="RegressionPlayground"}
```yaml
modo: inferencia
nombres:
  x: dosis de fertilizante (kg por parcela)
  y: rendimiento (kg)
valores:
  pendiente: 0.1
  ruido: 2
  n: 8
```
:::
- **Ignorar los supuestos.** Con errores dependientes o con varianza que cambia, el error estándar usual subestima la incertidumbre.

## Conexiones

Se basa en los [[residuos]], que estiman $\sigma$, y en la [[distribucion-t-de-student]]. Aplica a la pendiente las ideas de los [[estimadores-de-minimos-cuadrados]]. Para la respuesta media y para observaciones nuevas da lugar a las [[bandas-de-confianza-y-de-prediccion-de-la-recta]].

## Formulario

:::formula[Error estándar de la pendiente]
$$
\widehat{\text{se}}(\hat{\beta}_1) = \frac{s}{\sqrt{S_{xx}}}, \qquad s = \sqrt{\frac{\text{SSE}}{n - 2}}
$$

- $s$: desviación residual; $S_{xx}$: suma de cuadrados de $x$; SSE: suma residual; $n$: observaciones.
:::

:::formula[Estadístico t]
$$
t = \frac{\hat{\beta}_1 - \beta_1^{(0)}}{\widehat{\text{se}}(\hat{\beta}_1)} \sim t_{n-2}
$$

- $\beta_1^{(0)}$: valor de la pendiente bajo la hipótesis nula, usualmente 0; $t_{n-2}$: t de Student con $n - 2$ grados de libertad.
:::

:::formula[Intervalo de confianza]
$$
\hat{\beta}_1 \pm t_{1-\alpha/2,\,n-2}\,\widehat{\text{se}}(\hat{\beta}_1)
$$

- $1 - \alpha$: nivel de confianza; $t_{1-\alpha/2,\,n-2}$: cuantil de la t de Student.
:::

:::formula[Error estándar de la ordenada]
$$
\widehat{\text{se}}(\hat{\beta}_0) = s\sqrt{\frac{1}{n} + \frac{\bar{x}^2}{S_{xx}}}
$$

- $\bar{x}$: media de $x$.
:::
