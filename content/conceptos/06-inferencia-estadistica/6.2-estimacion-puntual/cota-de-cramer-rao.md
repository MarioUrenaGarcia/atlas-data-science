---
id: cota-de-cramer-rao
titulo: Cota de Cramér-Rao
titulo_en: Cramér-Rao lower bound
alias:
  - desigualdad de Cramér-Rao
  - cota inferior de Cramér-Rao
  - CRLB
modulo: 6
submodulo: '6.2'
orden: 24
nivel: intermedio
prerrequisitos:
  - informacion-de-fisher
  - sesgo-de-un-estimador
  - varianza-de-un-estimador
etiquetas:
  - inferencia
  - eficiencia
  - información
  - varianza mínima
resumen: >
  Bajo condiciones de regularidad, ningún estimador insesgado de un parámetro puede tener varianza menor que
  el inverso de la información de Fisher de la muestra. Un estimador que la alcanza es eficiente.
formula: '\operatorname{Var}_\theta(T) \ge \frac{[\tau''(\theta)]^2}{n\,I(\theta)}'
visualizacion:
  componente: LikelihoodLab
  parametros:
    modo: cramer-rao
    modelo: exponencial
    theta: 1.2
    nMaximo: 200
referencias:
  - clave: casella-berger
    capitulo: '7'
  - clave: wasserman
  - clave: degroot
publicado: true
---

## Intuición

Por mucho ingenio que se ponga en diseñar un estimador, los datos contienen una cantidad limitada de información sobre el parámetro. La cota de Cramér-Rao convierte ese límite en un número: la varianza de cualquier estimador insesgado es al menos $1/(n\,I(\theta))$. Es como la resolución máxima de un instrumento de medición: ningún método de lectura puede superar lo que el instrumento registra.

La cota sirve de vara de medir. Si un estimador insesgado la alcanza, no hay nada mejor que buscar entre los insesgados. Si queda lejos, quizá exista uno mejor, aunque no siempre: hay problemas en los que ningún estimador la alcanza.

## Definición

:::teorema[Cota de Cramér-Rao]
Sea $X_1, \dots, X_n$ una muestra con densidad $f(x;\, \theta)$ que cumple condiciones de regularidad, y sea $T$ un estimador con $\mathbb{E}_\theta[T] = \tau(\theta)$ y varianza finita. Entonces
$$
\operatorname{Var}_\theta(T) \ge \frac{[\tau'(\theta)]^2}{n\,I(\theta)}.
$$
En particular, si $T$ es insesgado para $\theta$, $\operatorname{Var}_\theta(T) \ge 1/(n\,I(\theta))$.
:::

Condiciones de regularidad: el soporte de $f$ no depende de $\theta$, y se puede derivar respecto a $\theta$ dentro de las integrales que definen $\mathbb{E}_\theta[T]$ y $\int f = 1$.

:::demostracion[Idea de la prueba]
Derivando $\mathbb{E}_\theta[T] = \tau(\theta)$ se obtiene $\operatorname{Cov}(T, U) = \tau'(\theta)$, donde $U$ es la score de la muestra, con $\mathbb{E}[U] = 0$ y $\operatorname{Var}(U) = n\,I(\theta)$. La desigualdad de Cauchy-Schwarz da $\tau'(\theta)^2 = \operatorname{Cov}(T, U)^2 \le \operatorname{Var}(T)\operatorname{Var}(U)$.
:::

:::nota[Qué significa cada símbolo]
- $T$: estimador; $\tau(\theta)$: su valor esperado; $\tau'(\theta)$: su derivada.
- $\operatorname{Var}_\theta$: varianza cuando el parámetro vale $\theta$.
- $I(\theta)$: información de Fisher de una observación; $n$: tamaño de muestra.
- $U$: score de la muestra; $\operatorname{Cov}$: covarianza.
:::

## Cómo usar la visualización

Para cada tamaño de muestra se simulan 400 muestras exponenciales con tasa 1.2 y se calcula la varianza del estimador de máxima verosimilitud $\hat{\lambda} = n/\sum X_i$. Ese estimador está sesgado: su media es $n\lambda/(n - 1)$, así que la cota que le corresponde es $[\tau'(\lambda)]^2/(nI) = n\lambda^2/(n - 1)^2$, que es la recta dibujada. Ambos ejes están en escala logarítmica y la lectura de eficiencia es el cociente entre la cota y la varianza simulada, que tiene error de simulación.

Experimentos sugeridos:

1. Observar los tamaños pequeños: la varianza queda por encima de la cota; con $\lambda = 1.2$ y $n = 5$, la cota es 0.45 y la varianza exacta 0.75, así que la eficiencia exacta es $0.45/0.75 = 0.60$; la simulación da un valor algo distinto, porque con muestras de 5 la varianza estimada tiene mucho error de simulación.
2. Reproducir hasta 200: los puntos se pegan a la recta y la eficiencia tiende a 1.
3. Cambiar la tasa: la cota escala con $\lambda^2$, pero la eficiencia no cambia.

## Ejemplo

Número de pacientes que llegan a urgencias por hora, Poisson con tasa $\lambda$, con $n = 24$ horas observadas.

1. Información: $I(\lambda) = 1/\lambda$.
2. Cota para estimadores insesgados de $\lambda$: $\lambda/n = \lambda/24$.
3. El estimador $\bar{X}$ es insesgado y $\operatorname{Var}(\bar{X}) = \lambda/24$: alcanza la cota y es eficiente.
4. Con $\lambda = 6$, la cota es $0.25$ y el error estándar mínimo posible es $0.5$ pacientes por hora.
5. Para estimar $\tau(\lambda) = e^{-\lambda}$, la probabilidad de una hora sin pacientes, la cota es $e^{-2\lambda}\lambda/24$.

:::figura[Poisson con tasa 3: la varianza simulada de la media muestral queda alrededor de la cota en todos los tamaños, con el error propio de 400 simulaciones.]{componente="LikelihoodLab"}
```yaml
modo: cramer-rao
modelo: poisson
theta: 3
nMaximo: 100
```
:::

## Propiedades

- **Alcanzabilidad:** un estimador insesgado alcanza la cota si y solo si la score es función lineal de él, lo que ocurre esencialmente en familias exponenciales.
- **Alcanzarla implica UMVUE**, pero hay UMVUE que no la alcanzan.
- **Versión asintótica:** el estimador de máxima verosimilitud la alcanza en el límite.
- **Versión multiparamétrica:** $\operatorname{Var}(\mathbf{T}) - \mathbf{I}(\boldsymbol{\theta})^{-1}/n$ es semidefinida positiva, con $\mathbf{T}$ un vector de estimadores insesgados e $\mathbf{I}(\boldsymbol{\theta})$ la matriz de información.

:::figura[Media normal con desviación 1: la media muestral alcanza la cota 1/n; los puntos simulados la rodean con error de simulación.]{componente="LikelihoodLab"}
```yaml
modo: cramer-rao
modelo: normal-media
theta: 0.5
nMaximo: 300
```
:::

## Errores comunes

- **Aplicarla sin regularidad.** En la uniforme en $(0, \theta)$ el soporte depende de $\theta$; el estimador $\frac{n+1}{n}X_{(n)}$ es insesgado con varianza $\theta^2/(n(n+2))$, muy por debajo de la "cota" $\theta^2/n$ que daría la fórmula.
- **Usarla para estimadores sesgados sin corregir.** Para un estimador sesgado el numerador es $[\tau'(\theta)]^2$, no 1.
- **Concluir que un estimador sesgado no puede tener menor error cuadrático medio.** La cota limita la varianza de los insesgados, no el error cuadrático medio de todos.

:::figura[Uniforme en (0, 4) con muestras de 10: la varianza del máximo corregido, 16/120, queda muy por debajo de 16/10.]{componente="EstimatorLab"}
```yaml
modo: comparar
problema: maximo-uniforme
estimadores: [maximo-corregido]
n: 10
theta: 4
```
:::

## Conexiones

La cota usa la [[informacion-de-fisher]] y la [[funcion-score]], y se refiere a estimadores sin [[sesgo-de-un-estimador|sesgo]] y a su [[varianza-de-un-estimador|varianza]]. Un estimador que la alcanza es uno de los [[estimadores-insesgados-de-varianza-minima]]. Las [[propiedades-asintoticas-del-estimador-de-maxima-verosimilitud]] muestran que la [[maxima-verosimilitud]] la alcanza en el límite.

## Formulario

:::formula[Cota de Cramér-Rao]
$$
\operatorname{Var}_\theta(T) \ge \frac{[\tau'(\theta)]^2}{n\,I(\theta)}
$$

- $T$: estimador con media $\tau(\theta)$; $I$: información de Fisher; $n$: tamaño.
:::

:::formula[Caso insesgado]
$$
\operatorname{Var}_\theta(T) \ge \frac{1}{n\,I(\theta)}
$$

- $T$: estimador insesgado de $\theta$.
:::

:::formula[Eficiencia]
$$
\operatorname{ef}(T) = \frac{1/(n\,I(\theta))}{\operatorname{Var}_\theta(T)} \le 1
$$

- $\operatorname{ef}(T)$: eficiencia del estimador insesgado $T$; vale 1 si alcanza la cota.
:::

:::formula[Cota para una función del parámetro en la Poisson]
$$
\operatorname{Var}(T) \ge \frac{e^{-2\lambda}\lambda}{n}
$$

- $T$: estimador insesgado de $e^{-\lambda}$; $\lambda$: tasa; $n$: horas observadas (24 en el ejemplo).
:::

:::formula[Varianza del UMVUE de la uniforme]
$$
\operatorname{Var}\Big(\frac{n + 1}{n}X_{(n)}\Big) = \frac{\theta^2}{n(n + 2)}
$$

- $X_{(n)}$: máximo; $\theta$: extremo superior; la uniforme no cumple la regularidad.
:::

:::formula[Cota matricial]
$$
\operatorname{Var}(\mathbf{T}) - \frac{\mathbf{I}(\boldsymbol{\theta})^{-1}}{n}\ \text{semidefinida positiva}
$$

- $\mathbf{T}$: vector de estimadores insesgados; $\mathbf{I}(\boldsymbol{\theta})$: matriz de información de Fisher.
:::

:::formula[Cota para el estimador sesgado de la tasa exponencial]
$$
\operatorname{Var}\Big(\frac{n}{\sum X_i}\Big) \ge \frac{[\tau'(\lambda)]^2}{n\,I(\lambda)} = \frac{n\lambda^2}{(n - 1)^2},\qquad \tau(\lambda) = \frac{n\lambda}{n - 1}
$$

- $\tau(\lambda)$: media del estimador; $I(\lambda) = 1/\lambda^2$.
:::
