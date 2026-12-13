---
id: lema-de-neyman-pearson
titulo: Lema de Neyman-Pearson
titulo_en: Neyman-Pearson lemma
alias:
  - prueba más potente
  - prueba de razón de verosimilitudes simple
modulo: 6
submodulo: '6.4'
orden: 12
nivel: avanzado
prerrequisitos:
  - potencia-estadistica
  - funcion-de-verosimilitud
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - optimalidad
  - razón de verosimilitudes
resumen: >
  Para contrastar dos hipótesis simples, la prueba más potente de nivel alfa rechaza cuando el cociente de
  verosimilitudes de la alternativa entre la nula supera un umbral. Ninguna otra prueba del mismo nivel la supera.
formula: '\text{rechazar } H_0 \iff \Lambda(\mathbf{x}) = \frac{L(\theta_1;\, \mathbf{x})}{L(\theta_0;\, \mathbf{x})} > k,\quad P_{\theta_0}(\Lambda > k) = \alpha'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: neyman-pearson
    delta: 0.5
    n: 10
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: wasserman
publicado: true
---

## Intuición

Cuando solo hay dos explicaciones posibles de los datos, una nula y una alternativa, ¿qué muestras deben llevar a rechazar la nula? Las que la alternativa hace mucho más probables que la nula. El lema de Neyman-Pearson formaliza esa idea: se ordenan las muestras posibles por su cociente de verosimilitudes $L(\theta_1)/L(\theta_0)$ y se rechaza para las de cociente más alto, hasta acumular probabilidad $\alpha$ bajo la nula.

Es como llenar una mochila con capacidad $\alpha$: cada muestra "cuesta" su probabilidad bajo $H_0$ y "rinde" su probabilidad bajo $H_1$. La mejor estrategia es meter primero las de mayor rendimiento por unidad de costo, que son justamente las de mayor cociente. Cualquier otra elección, con el mismo costo, rinde menos potencia.

## Definición

:::teorema[Lema de Neyman-Pearson]
Para $H_0: \theta = \theta_0$ frente a $H_1: \theta = \theta_1$, la prueba que rechaza cuando
$$
\Lambda(\mathbf{x}) = \frac{L(\theta_1;\, \mathbf{x})}{L(\theta_0;\, \mathbf{x})} > k,
$$
con $k$ tal que $P_{\theta_0}(\Lambda > k) = \alpha$, es la más potente entre todas las pruebas de nivel $\alpha$.
:::

:::demostracion[Idea de la prueba]
Sea $\phi$ la prueba de Neyman-Pearson y $\psi$ otra de nivel $\alpha$. En todo punto, $(\phi - \psi)(L_1 - kL_0) \ge 0$, porque $\phi = 1$ donde $L_1 > kL_0$ y $\phi = 0$ donde $L_1 < kL_0$. Integrando, $\pi_\phi(\theta_1) - \pi_\psi(\theta_1) \ge k\big(\pi_\phi(\theta_0) - \pi_\psi(\theta_0)\big) \ge 0$.
:::

Para datos normales con $\sigma = 1$, $\Lambda = \exp(n\delta\bar{x} - n\delta^2/2)$ es creciente en $\bar{x}$ si $\delta > 0$: la prueba más potente rechaza cuando $\bar{x} > z_{1-\alpha}/\sqrt{n}$.

:::nota[Qué significa cada símbolo]
- $\theta_0$, $\theta_1$: valores del parámetro bajo $H_0$ y $H_1$; $L$: verosimilitud.
- $\Lambda$: cociente de verosimilitudes; $k$: umbral; $\alpha$: nivel.
- $\phi$, $\psi$: pruebas (probabilidad de rechazar en cada muestra); $\pi$: potencia.
- $\delta$: media bajo $H_1$; $\bar{x}$: media muestral; $n$: tamaño.
:::

## Cómo usar la visualización

Potencia contra el nivel $\alpha$ para cuatro pruebas de $\mu = 0$ frente a $\mu = 0.5$ con 10 datos normales: la de razón de verosimilitudes (media, una cola), la de dos colas, la basada en la mediana y la que usa solo la primera observación. Un punto recorre los niveles.

Experimentos sugeridos:

1. En cada nivel, la curva de razón de verosimilitudes está por encima de todas las demás.
2. Subir $n$ a 40: todas mejoran, pero el orden se mantiene.
3. Bajar $\delta$ a 0.1: las curvas se acercan a la diagonal, donde la potencia es igual a $\alpha$.

## Ejemplo

$H_0: \mu = 0$ frente a $H_1: \mu = 0.5$, $\sigma = 1$, $n = 10$, $\alpha = 0.05$.

1. Cociente: $\Lambda = \exp(10 \times 0.5\,\bar{x} - 10 \times 0.125) = \exp(5\bar{x} - 1.25)$, creciente en $\bar{x}$.
2. Región: $\bar{x} > 1.645/\sqrt{10} = 0.52$.
3. Potencia: $1 - \Phi(1.645 - 0.5\sqrt{10}) = 1 - \Phi(0.064) = 0.47$.
4. La prueba de dos colas al mismo nivel tiene potencia 0.35: pierde por repartir $\alpha$ en una cola inútil.

:::figura[Con 40 datos las cuatro pruebas mejoran, pero la de razón de verosimilitudes sigue arriba.]{componente="HypothesisTestViz"}
```yaml
modo: neyman-pearson
delta: 0.5
n: 40
```
:::

## Propiedades

- **Optimalidad exacta** para hipótesis simples.
- **Depende de los datos solo a través de un suficiente**, porque la verosimilitud lo hace.
- **Generalización:** si la región no depende de $\theta_1$ dentro de una alternativa compuesta, la prueba es uniformemente más potente.
- **Datos discretos:** para alcanzar $\alpha$ exacto puede requerirse aleatorizar en la frontera.

:::figura[Efecto pequeño, 0.1: todas las curvas se pegan a la diagonal y ninguna prueba distingue bien.]{componente="HypothesisTestViz"}
```yaml
modo: neyman-pearson
delta: 0.1
n: 10
```
:::

## Errores comunes

- **Aplicarlo a alternativas compuestas sin más.** Solo garantiza optimalidad para dos hipótesis simples.
- **Creer que la prueba de dos colas es más potente porque "cubre más".** Contra una alternativa específica pierde potencia.
- **Olvidar fijar el umbral bajo $H_0$.** El valor de $k$ se elige para que el nivel sea $\alpha$.

:::figura[Con 3 observaciones la ventaja de la prueba óptima sobre usar un solo dato se reduce, pero no desaparece.]{componente="HypothesisTestViz"}
```yaml
modo: neyman-pearson
delta: 0.5
n: 3
```
:::

## Conexiones

El lema maximiza la [[potencia-estadistica]] usando la [[funcion-de-verosimilitud]]. Su extensión a alternativas compuestas son las [[pruebas-uniformemente-mas-potentes]] y su versión general la [[prueba-de-razon-de-verosimilitud]].

## Formulario

:::formula[Prueba de Neyman-Pearson]
$$
\Lambda(\mathbf{x}) = \frac{L(\theta_1;\, \mathbf{x})}{L(\theta_0;\, \mathbf{x})} > k,\qquad P_{\theta_0}(\Lambda > k) = \alpha
$$

- $\Lambda(\mathbf{x})$: razón de verosimilitudes; $L(\theta;\, \mathbf{x})$: verosimilitud de $\theta$ con los datos $\mathbf{x}$; $\theta_0$, $\theta_1$: valores de la nula y la alternativa simples; $k$: umbral; $P_{\theta_0}$: probabilidad bajo la nula; $\alpha$: nivel.
:::

:::formula[Caso normal]
$$
\Lambda = e^{n\delta\bar{x} - n\delta^2/2} > k \iff \bar{x} > \frac{z_{1-\alpha}}{\sqrt{n}}
$$

- $\Lambda$: razón de verosimilitudes; $n$: tamaño; $\bar{x}$: media muestral; $\delta > 0$: media bajo la alternativa, con media 0 bajo la nula y $\sigma = 1$; $k$: umbral; $z_{1-\alpha}$: cuantil normal; $e$: base del logaritmo natural.
:::
