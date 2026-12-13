---
id: prueba-t-de-una-muestra
titulo: Prueba t de una muestra
titulo_en: One-sample t-test
alias:
  - prueba t de Student
  - prueba t para una media
modulo: 6
submodulo: '6.4'
orden: 19
nivel: basico
prerrequisitos:
  - prueba-z
  - distribucion-t-de-student
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - media
  - distribución t
resumen: >
  Prueba sobre la media de una población normal cuando la desviación se estima con la muestra. El estadístico
  sigue una t de Student con n - 1 grados de libertad, de colas más pesadas que la normal.
formula: 'T = \frac{\bar{X} - \mu_0}{S/\sqrt{n}} \sim t_{n-1}\quad \text{bajo}\ H_0: \mu = \mu_0'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: t
    prueba: una-muestra
    n1: 12
    diferencia: 0.8
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: degroot
  - clave: blitzstein-hwang
publicado: true
---

## Intuición

Casi nunca se conoce la desviación de la población; se estima con la misma muestra. Esa estimación también tiene error: con pocos datos, $s$ puede salir pequeña por azar y el estadístico se infla. William Gosset, que trabajaba en una cervecería con muestras muy pequeñas, encontró en 1908 la distribución correcta del estadístico con $s$: la **$t$ de Student**, con colas más pesadas que la normal.

La **prueba $t$** compara la media muestral con el valor de la nula en unidades del error estándar estimado y usa la $t$ con $n - 1$ grados de libertad para juzgarla. Con más datos, $s$ se estabiliza y la $t$ se confunde con la normal; con pocos, sus valores críticos son bastante mayores que 1.96.

## Definición

:::definicion[Prueba t de una muestra]
Con $X_1, \dots, X_n$ de $\mathcal{N}(\mu, \sigma^2)$, $\sigma$ desconocida, y $H_0: \mu = \mu_0$,
$$
T = \frac{\bar{X} - \mu_0}{S/\sqrt{n}} \sim t_{n-1}\ \text{bajo}\ H_0.
$$
Bilateral: se rechaza si $|T| > t_{n-1,\,1-\alpha/2}$; el valor p es $2\,P(t_{n-1} > |t_{\text{obs}}|)$.
:::

Es exacta con datos normales y razonablemente robusta a desviaciones moderadas de la normalidad, sobre todo si la distribución es simétrica o $n$ es grande.

:::nota[Qué significa cada símbolo]
- $\bar{X}$: media muestral; $S$: desviación muestral; $n$: tamaño; $\mu_0$: media bajo $H_0$.
- $T$: estadístico; $t_{n-1}$: $t$ de Student con $n - 1$ grados de libertad; $t_{n-1,\,q}$: su cuantil.
:::

## Cómo usar la visualización

Estudios con 12 datos y diferencia real 0.8 desviaciones respecto a $\mu_0 = 0$. A la izquierda, los datos del último estudio con su media; a la derecha, su estadístico $t$ sobre la densidad $t_{11}$ con el valor p sombreado. Las lecturas acumulan la proporción de rechazos.

Experimentos sugeridos:

1. Con diferencia 0.8, la proporción de rechazos (potencia) ronda 0.7.
2. Poner la diferencia en 0: la proporción baja a cerca de 0.05, el error tipo I.
3. Bajar $n$ a 4: la densidad $t_3$ tiene colas pesadas y la potencia cae mucho.

## Ejemplo

Tiempos de entrega (minutos): 32, 28, 35, 30, 41, 27, 33, 38, 29 y 37; la empresa promete 30 minutos.

1. $\bar{x} = 33$, $s = 4.667$, $n = 10$.
2. $t = (33 - 30)/(4.667/\sqrt{10}) = 2.03$.
3. Grados de libertad: 9; $t_{9,\,0.975} = 2.262$.
4. $p = 0.073$: al 5 % no se rechaza que el promedio sea 30, aunque los datos apuntan a algo más.

:::figura[Diez entregas con una diferencia real de 0.6 desviaciones, parecida a la del ejemplo: la prueba detecta el efecto en algo más de un tercio de los estudios.]{componente="HypothesisTestViz"}
```yaml
modo: t
prueba: una-muestra
n1: 10
diferencia: 0.6
```
:::

## Propiedades

- **Exacta bajo normalidad** para cualquier $n \ge 2$.
- **Converge a la prueba z** cuando $n$ crece.
- **Robustez:** tolera no normalidad moderada; es sensible a atípicos y a asimetría fuerte con $n$ pequeño.
- **Dualidad:** no rechazar $\mu_0$ equivale a que esté en el intervalo $t$.

:::figura[Sin diferencia real: la prueba rechaza en promedio en el 5 % de los estudios; en estos 500, en el 2.6 %.]{componente="HypothesisTestViz"}
```yaml
modo: t
prueba: una-muestra
n1: 12
diferencia: 0
```
:::

## Errores comunes

- **Usar $n$ grados de libertad.** Son $n - 1$.
- **Aplicarla con datos muy asimétricos y pocos datos.** El nivel real se aleja del nominal.
- **Interpretar la no significancia como igualdad a $\mu_0$.** Con 10 datos la potencia suele ser baja.

:::figura[Intervalos t con 8 datos de una población asimétrica: su cobertura, y el nivel de la prueba asociada, se alejan del nominal.]{componente="IntervalCoverage"}
```yaml
modo: media
metodo: t
n: 8
mu: 10
sigma: 2
poblacion: asimetrica
```
:::

## Conexiones

Generaliza la [[prueba-z]] con la [[distribucion-t-de-student]]. Se extiende a la [[prueba-t-de-dos-muestras]] y a la [[prueba-t-pareada]], y corresponde al [[intervalo-de-confianza-para-la-media-z-y-t]].

## Formulario

:::formula[Estadístico t]
$$
T = \frac{\bar{X} - \mu_0}{S/\sqrt{n}}
$$

- $T$: estadístico; $\bar{X}$: media muestral; $\mu_0$: media bajo $H_0$; $S$: desviación muestral; $n$: tamaño; $n - 1$: grados de libertad.
:::

:::formula[Valor p bilateral]
$$
p = 2\,P\big(t_{n-1} > |t_{\text{obs}}|\big)
$$

- $p$: valor p; $t_{n-1}$: variable $t$ de Student con $n - 1$ grados de libertad; $t_{\text{obs}}$: estadístico observado.
:::
