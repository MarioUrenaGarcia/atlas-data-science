---
id: prueba-z
titulo: Prueba z
titulo_en: Z-test
alias:
  - prueba z de una media
  - prueba normal
modulo: 6
submodulo: '6.4'
orden: 18
nivel: basico
prerrequisitos:
  - valor-p
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - normal
  - media
resumen: >
  Prueba sobre una media cuando la desviación de la población es conocida, o sobre cualquier estimador
  aproximadamente normal con error estándar conocido. Compara el estadístico z con la normal estándar.
formula: 'Z = \frac{\bar{X} - \mu_0}{\sigma/\sqrt{n}} \sim \mathcal{N}(0, 1)\quad \text{bajo}\ H_0: \mu = \mu_0'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: dualidad
    n: 16
    mu: 498.5
    sigma: 4
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: degroot
publicado: true
---

## Intuición

Una llenadora de botellas tiene una variabilidad conocida por años de registros, $\sigma = 4$ ml. Para saber si el promedio se ha desajustado, se toman 16 botellas y se compara su media con los 500 ml nominales. Como la desviación es conocida, el error estándar de la media es exacto, $4/\sqrt{16} = 1$ ml, y la distancia en errores estándar sigue una normal estándar si la máquina está bien calibrada.

La **prueba z** es la más simple de las pruebas y sirve de modelo para las demás. En la práctica es raro conocer $\sigma$, pero el mismo esquema se usa siempre que un estimador es aproximadamente normal con error estándar conocido o estimado con mucha precisión: proporciones con muestras grandes, coeficientes de modelos con muchos datos o estadísticos de Wald.

## Definición

:::definicion[Prueba z para una media]
Con $X_1, \dots, X_n$ de una $\mathcal{N}(\mu, \sigma^2)$ con $\sigma$ conocida y $H_0: \mu = \mu_0$,
$$
Z = \frac{\bar{X} - \mu_0}{\sigma/\sqrt{n}} \sim \mathcal{N}(0, 1)\ \text{bajo}\ H_0.
$$
Se rechaza al nivel $\alpha$ si $|Z| > z_{1-\alpha/2}$ (bilateral); el valor p es $2(1 - \Phi(|z|))$.
:::

Sin normalidad de los datos, la prueba es aproximadamente válida con $n$ grande por el teorema central del límite.

:::nota[Qué significa cada símbolo]
- $\bar{X}$: media muestral; $\mu_0$: media bajo $H_0$; $\sigma$: desviación conocida; $n$: tamaño.
- $Z$: estadístico; $z_{1-\alpha/2}$: valor crítico; $\Phi$: normal estándar.
:::

## Cómo usar la visualización

Muestra de 16 botellas de una población con media 498.5 ml y $\sigma = 4$. Un valor $\mu_0$ recorre el eje con la distribución de la media bajo $H_0$; el valor p y la decisión se actualizan, y se ve que la prueba rechaza justo cuando $\mu_0$ sale del intervalo.

Experimentos sugeridos:

1. Detener el recorrido cerca de 500: con la semilla inicial la media muestral es 499.9, el valor p es grande y no se rechaza.
2. Cambiar la semilla: con otra muestra la media y la decisión cambian.
3. Subir $n$ a 100: el intervalo se estrecha y 500 queda fuera.

## Ejemplo

Botellas: $n = 16$, $\bar{x} = 498.5$ ml, $\sigma = 4$ ml, $H_0: \mu = 500$.

1. Error estándar: $4/4 = 1$ ml.
2. $z = (498.5 - 500)/1 = -1.5$.
3. $p = 2(1 - \Phi(1.5)) = 0.134$.
4. No se rechaza al 5 %: un desvío de 1.5 ml en el promedio es compatible con una máquina bien calibrada.

:::figura[Prueba z para botellas con media real 498.6, un efecto de -0.35 desviaciones: el estadístico se reparte alrededor de -1.4 cuando la nula es 500.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: -0.35
n: 16
verdad: alternativa
```
:::

## Propiedades

- **Exacta bajo normalidad** con $\sigma$ conocida.
- **Potencia:** $1 - \Phi(z_{1-\alpha/2} - \delta\sqrt{n}) + \Phi(-z_{1-\alpha/2} - \delta\sqrt{n})$.
- **Base de las pruebas asintóticas:** Wald, score y proporciones son pruebas z.
- **Unilateral UMP:** la versión de una cola es uniformemente más potente.

:::figura[Valores p de la prueba z con efecto 0.25 y 128 datos: la potencia ronda el 80 %.]{componente="HypothesisTestViz"}
```yaml
modo: valor-p
efecto: 0.25
n: 128
```
:::

## Errores comunes

- **Usar z con la desviación muestral y pocos datos.** Corresponde la $t$ de Student.
- **Aplicarla a datos muy asimétricos con $n$ pequeño.** La normalidad de la media no está garantizada.
- **Olvidar que $\sigma$ "conocida" debe venir de información externa**, no de la misma muestra.

:::figura[Intervalos z con la desviación muestral y 4 datos: su cobertura es menor que la nominal, igual que el nivel real de la prueba.]{componente="IntervalCoverage"}
```yaml
modo: media
metodo: z-con-s
n: 4
mu: 20
sigma: 3
```
:::

## Conexiones

Aplica el [[valor-p]] y la [[region-de-rechazo-y-valor-critico]] a la [[distribucion-de-la-media-muestral]]. Con $\sigma$ desconocida se reemplaza por la [[prueba-t-de-una-muestra]]; para proporciones, por la [[prueba-de-proporciones]].

## Formulario

:::formula[Estadístico z]
$$
Z = \frac{\bar{X} - \mu_0}{\sigma/\sqrt{n}}
$$

- $Z$: estadístico; $\bar{X}$: media; $\mu_0$: media nula; $\sigma$: desviación conocida; $n$: tamaño.
:::

:::formula[Valor p bilateral]
$$
p = 2\big(1 - \Phi(|z|)\big)
$$

- $p$: valor p; $z$: estadístico observado; $\Phi$: normal estándar.
:::
