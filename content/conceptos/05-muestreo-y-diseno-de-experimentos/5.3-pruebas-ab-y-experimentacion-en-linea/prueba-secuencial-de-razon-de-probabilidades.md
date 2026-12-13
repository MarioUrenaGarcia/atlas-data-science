---
id: prueba-secuencial-de-razon-de-probabilidades
titulo: Prueba secuencial de razón de probabilidades (SPRT)
titulo_en: Sequential probability ratio test
alias:
  - SPRT
  - prueba de Wald
  - razón de verosimilitudes secuencial
modulo: 5
submodulo: '5.3'
orden: 7
nivel: avanzado
prerrequisitos:
  - pruebas-secuenciales
relaciones:
  - tipo: relacionado
    id: teorema-de-bayes
etiquetas:
  - razón de verosimilitudes
  - Wald
  - monitoreo continuo
  - tamaño de muestra promedio
resumen: >
  Prueba que acumula la razón de verosimilitudes de dos hipótesis observación por observación y se
  detiene en cuanto cruza uno de dos umbrales. Para errores α y β dados, usa en promedio menos
  observaciones que cualquier prueba de tamaño fijo.
formula: '\Lambda_n = \sum_{i=1}^{n} \log\frac{f_1(x_i)}{f_0(x_i)}, \qquad A = \log\frac{1-\beta}{\alpha},\ \ B = \log\frac{\beta}{1-\alpha}'
visualizacion:
  componente: ABTestSimulator
  parametros:
    modo: sprt
    tasaNula: 0.1
    tasaAlternativa: 0.12
    tasaReal: 0.12
    alfa: 0.05
    beta: 0.2
    experimentos: 40
    maximo: 20000
referencias:
  - clave: casella-berger
  - clave: wasserman
publicado: true
---

## Intuición

Un equipo quiere decidir si una nueva página tiene una conversión de 10 % (como siempre) o de 12 % (la mejora que buscan). En lugar de fijar de antemano mil usuarios y analizar al final, evalúa cada usuario conforme llega. Cada compra es una evidencia a favor del 12 %, porque es más probable con esa tasa; cada usuario que no compra es una evidencia ligeramente a favor del 10 %. Se lleva una cuenta acumulada de la evidencia y se decide en cuanto la cuenta es suficientemente clara en un sentido o en el otro.

Esa cuenta es el logaritmo de la **razón de verosimilitudes**, y la **prueba secuencial de razón de probabilidades** de Wald fija dos umbrales: si la cuenta sube hasta el superior, se acepta el 12 %; si baja hasta el inferior, se acepta el 10 %. Los umbrales se eligen a partir de los errores que se toleran. Como la prueba se detiene en cuanto la evidencia basta, casos claros se resuelven con pocos usuarios, y en promedio necesita bastantes menos que una prueba de tamaño fijo con los mismos errores.

## Definición

:::definicion[Prueba secuencial de razón de probabilidades]
Para contrastar $H_0: \theta = \theta_0$ contra $H_1: \theta = \theta_1$ con observaciones independientes de densidad o masa $f_\theta$, se calcula después de cada observación
$$
\Lambda_n = \sum_{i=1}^{n} \log\frac{f_{\theta_1}(x_i)}{f_{\theta_0}(x_i)}.
$$
Se acepta $H_1$ si $\Lambda_n \ge A$, se acepta $H_0$ si $\Lambda_n \le B$ y se continúa si $B < \Lambda_n < A$, con las aproximaciones de Wald
$$
A = \log\frac{1-\beta}{\alpha}, \qquad B = \log\frac{\beta}{1-\alpha}.
$$
:::

Para observaciones de Bernoulli con tasas $p_0$ y $p_1$, cada éxito suma $\log(p_1/p_0)$ y cada fracaso suma $\log\big((1-p_1)/(1-p_0)\big)$. Con estos umbrales, los errores reales $\alpha'$ y $\beta'$ cumplen $\alpha' \le \alpha/(1-\beta)$, $\beta' \le \beta/(1-\alpha)$ y $\alpha' + \beta' \le \alpha + \beta$: la suma no supera la nominal, aunque uno de los dos puede quedar algo por encima de su valor. El número esperado de observaciones bajo $H_1$ es aproximadamente
$$
\mathbb{E}_1[N] \approx \frac{(1-\beta)A + \beta B}{\mathbb{E}_1\big[\log\frac{f_1(X)}{f_0(X)}\big]},
$$
y el teorema de Wald y Wolfowitz establece que ninguna prueba con los mismos errores tiene menor tamaño esperado bajo $H_0$ y bajo $H_1$.

:::nota[Qué significa cada símbolo]
- $\theta_0$, $\theta_1$: valores del parámetro bajo cada hipótesis; $p_0$, $p_1$ para tasas de conversión.
- $f_\theta$: densidad o función de masa de una observación.
- $\Lambda_n$: logaritmo de la razón de verosimilitudes tras $n$ observaciones.
- $A$, $B$: umbrales superior e inferior.
- $\alpha$, $\beta$: probabilidades toleradas de error tipo I y tipo II.
- $\alpha'$, $\beta'$: probabilidades reales de error tipo I y tipo II de la prueba con los umbrales de Wald.
- $N$: número de observaciones hasta decidir; $\mathbb{E}_1$: esperanza bajo $H_1$.
:::

## Cómo usar la visualización

Cada camino es un experimento: la cuenta acumulada sube con cada compra y baja un poco con cada usuario que no compra. Las líneas punteadas son los umbrales $A$ (arriba) y $B$ (abajo). Al tocar uno, el camino se detiene y se colorea según la decisión. Las lecturas cuentan las decisiones y el número promedio de usuarios hasta decidir.

Experimentos sugeridos:

- Con tasa real de 12 %, observa que la mayoría de los caminos sube y que algunos, por azar, bajan al umbral inferior: son los errores tipo II.
- Pon la tasa real en 10 %: la mayoría baja y la proporción que sube ronda el 5 % de error tipo I.
- Pon la tasa real en 11 %, entre ambas hipótesis: los caminos tardan más en decidir y las decisiones se reparten de forma más pareja entre los dos umbrales.

## Ejemplo

Con $p_0 = 0.10$, $p_1 = 0.12$, $\alpha = 0.05$ y $\beta = 0.20$:

1. Umbrales: $A = \log(0.8/0.05) = \log 16 = 2.773$ y $B = \log(0.2/0.95) = -1.558$.
2. Cada compra suma $\log(0.12/0.10) = 0.182$; cada no compra suma $\log(0.88/0.90) = -0.0225$.
3. Si la tasa real es 12 %, la cuenta crece en promedio $0.12 \cdot 0.182 - 0.88 \cdot 0.0225 = 0.0021$ por usuario.
4. Usuarios esperados hasta decidir: $(0.8 \cdot 2.773 + 0.2 \cdot (-1.558))/0.0021 \approx 900$.
5. Una prueba de tamaño fijo con los mismos errores (unilateral) necesitaría unos 1470 usuarios: la prueba secuencial ahorra cerca de 40 % en promedio.

:::figura[La misma prueba cuando la nueva página no mejora nada (tasa real de 10 %): la gran mayoría de los caminos baja al umbral de la hipótesis nula.]{componente="ABTestSimulator"}
```yaml
modo: sprt
tasaNula: 0.1
tasaAlternativa: 0.12
tasaReal: 0.1
alfa: 0.05
beta: 0.2
experimentos: 40
maximo: 20000
```
:::

## Propiedades

- **Optimalidad:** entre todas las pruebas con errores $\alpha$ y $\beta$, minimiza el número esperado de observaciones bajo las dos hipótesis simples.
- **Termina con probabilidad 1**, aunque un experimento particular puede tardar mucho; en la práctica se fija un máximo.
- **Es más lenta cuando la verdad está entre las hipótesis**: la cuenta deriva poco y tarda en tocar un umbral.
- **Permite revisar después de cada observación** sin inflar el error tipo I, porque los umbrales ya consideran la revisión continua.

:::figura[Propiedad de la lentitud entre hipótesis: con tasa real de 11 %, a medio camino entre 10 % y 12 %, los caminos vagan sin rumbo claro, tardan más en decidir y terminan repartidos entre los dos umbrales.]{componente="ABTestSimulator"}
```yaml
modo: sprt
tasaNula: 0.1
tasaAlternativa: 0.12
tasaReal: 0.11
alfa: 0.05
beta: 0.2
experimentos: 40
maximo: 20000
```
:::

## Errores comunes

- **Usar la SPRT con hipótesis mal elegidas:** si $p_1$ es demasiado optimista, la prueba favorece $H_0$ cuando el efecto real es menor pero importante.
- **Creer que los umbrales de Wald garantizan cada error por separado.** Lo que garantizan es $\alpha' + \beta' \le \alpha + \beta$, donde $\alpha'$ y $\beta'$ son los errores reales; uno de los dos puede superar un poco su valor nominal mientras el otro queda por debajo.
- **Interpretar la cuenta acumulada como un valor p:** es una razón de verosimilitudes, no una probabilidad de la hipótesis.

:::figura[Error de elegir una alternativa demasiado optimista: la prueba contrasta 10 % contra 15 %, pero la tasa real es 12 %, una mejora importante. Muchos caminos terminan en el umbral de la hipótesis nula y la mejora se descarta.]{componente="ABTestSimulator"}
```yaml
modo: sprt
tasaNula: 0.1
tasaAlternativa: 0.15
tasaReal: 0.12
alfa: 0.05
beta: 0.2
experimentos: 40
maximo: 20000
```
:::

## Conexiones

La SPRT es el caso extremo de las [[pruebas-secuenciales]], con una revisión por observación. Con datos de [[distribucion-de-bernoulli|Bernoulli]], la cuenta acumulada es una caminata aleatoria con deriva. Sumar logaritmos de razones de verosimilitudes es la misma operación que actualizar probabilidades con el [[teorema-de-bayes]] en escala de momios, y el lema de Neyman y Pearson justifica usar la razón de verosimilitudes para decidir.

## Formulario

:::formula[Logaritmo de la razón de verosimilitudes]
$$
\Lambda_n = \sum_{i=1}^{n} \log\frac{f_{\theta_1}(x_i)}{f_{\theta_0}(x_i)}
$$

- $\Lambda_n$: cuenta acumulada tras $n$ observaciones; $\log$: logaritmo natural.
- $f_{\theta_0}$, $f_{\theta_1}$: distribuciones bajo cada hipótesis; $x_i$: observación $i$.
:::

:::formula[Umbrales de Wald]
$$
A = \log\frac{1-\beta}{\alpha}, \qquad B = \log\frac{\beta}{1-\alpha}
$$

- $A$: umbral superior, que lleva a aceptar $H_1$; $B$: umbral inferior, que lleva a aceptar $H_0$.
- $\alpha$, $\beta$: errores tipo I y tipo II tolerados.
:::

:::formula[Cotas de los errores reales]
$$
\alpha' \le \frac{\alpha}{1-\beta}, \qquad \beta' \le \frac{\beta}{1-\alpha}, \qquad \alpha' + \beta' \le \alpha + \beta
$$

- $\alpha'$, $\beta'$: errores reales tipo I y tipo II.
- $\alpha$, $\beta$: errores nominales usados para fijar los umbrales.
:::

:::formula[Incrementos con datos de Bernoulli]
$$
\log\frac{p_1}{p_0} \ \text{por éxito}, \qquad \log\frac{1-p_1}{1-p_0} \ \text{por fracaso}
$$

- $p_0$, $p_1$: tasas bajo $H_0$ y $H_1$; $\log$: logaritmo natural.
- El primero se suma con cada éxito y el segundo con cada fracaso.
:::

:::formula[Tamaño esperado bajo la alternativa]
$$
\mathbb{E}_1[N] \approx \frac{(1-\beta)A + \beta B}{\mathbb{E}_1\big[\log\frac{f_1(X)}{f_0(X)}\big]}
$$

- $\mathbb{E}_1[N]$: número esperado de observaciones hasta decidir cuando $H_1$ es cierta; $N$: ese número.
- $A$, $B$: umbrales; $\beta$: error tipo II.
- $f_0$, $f_1$: distribuciones bajo $H_0$ y $H_1$; $X$: una observación.
- El denominador es la deriva media de la cuenta por observación bajo $H_1$.
:::
