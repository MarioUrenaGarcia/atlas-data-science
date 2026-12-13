---
id: dualidad-entre-pruebas-e-intervalos
titulo: Dualidad entre pruebas e intervalos
titulo_en: Duality between tests and confidence intervals
alias:
  - inversión de pruebas
  - correspondencia entre pruebas e intervalos
modulo: 6
submodulo: '6.4'
orden: 11
nivel: intermedio
prerrequisitos:
  - valor-p
  - intervalo-de-confianza
etiquetas:
  - inferencia
  - intervalos
  - pruebas de hipótesis
  - dualidad
resumen: >
  Un intervalo de confianza al nivel 1 - alfa contiene exactamente los valores del parámetro que una prueba al
  nivel alfa no rechazaría. Toda prueba produce un intervalo y todo intervalo, una prueba.
formula: '\theta_0 \in C(\mathbf{x}) \iff H_0: \theta = \theta_0\ \text{no se rechaza al nivel}\ \alpha'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: dualidad
    n: 20
    mu: 100
    sigma: 15
referencias:
  - clave: casella-berger
    capitulo: '9'
  - clave: wasserman
publicado: true
---

## Intuición

Una prueba responde una pregunta de sí o no sobre un valor concreto: ¿es compatible $\mu = 500$ con los datos? Si se repite la pregunta para todos los valores posibles de $\mu$, los que pasan la prueba forman un conjunto. Ese conjunto es un intervalo de confianza. Al revés, con un intervalo a la mano se responde cualquier prueba bilateral: se rechaza el valor si queda fuera.

La dualidad hace del intervalo un resumen más rico que una sola prueba. Reporta de un golpe todos los valores rechazados y no rechazados, y su ancho muestra la precisión. Un intervalo que excluye el cero pero apenas lo roza y otro que lo excluye por mucho dan la misma decisión y transmiten cosas muy distintas.

## Definición

:::teorema[Inversión de pruebas]
Para cada $\theta_0$, sea $A(\theta_0)$ la región de aceptación de una prueba de nivel $\alpha$ de $H_0: \theta = \theta_0$. Entonces
$$
C(\mathbf{x}) = \{\theta_0 : \mathbf{x} \in A(\theta_0)\}
$$
es un conjunto de confianza al nivel $1 - \alpha$. Recíprocamente, si $C$ es un conjunto de confianza al nivel $1 - \alpha$, la prueba que rechaza $H_0: \theta = \theta_0$ cuando $\theta_0 \notin C(\mathbf{x})$ tiene nivel $\alpha$.
:::

Para la media normal con $\sigma$ conocida: no se rechaza $\mu_0$ al 5 % si y solo si $\mu_0 \in \bar{x} \pm 1.96\,\sigma/\sqrt{n}$.

:::nota[Qué significa cada símbolo]
- $\theta_0$: valor probado; $A(\theta_0)$: muestras que no rechazan $H_0: \theta = \theta_0$.
- $C(\mathbf{x})$: conjunto de confianza con los datos $\mathbf{x}$; $1 - \alpha$: nivel de confianza.
- $\bar{x}$: media muestral; $\sigma$: desviación conocida; $n$: tamaño.
:::

## Cómo usar la visualización

Una muestra fija de 20 datos con su intervalo al 95 % (barra superior). Un valor $\mu_0$ recorre el eje; para cada uno se dibuja la distribución de la media bajo $H_0: \mu = \mu_0$ con su región de rechazo. El marcador cambia de color cuando $\mu_0$ sale del intervalo, en el mismo momento en que la prueba empieza a rechazar.

Experimentos sugeridos:

1. Seguir el recorrido: el valor p cruza 0.05 justo en los extremos del intervalo.
2. Bajar el nivel de confianza a 0.80: el intervalo se estrecha y la prueba rechaza más valores.
3. Subir $n$: intervalo más angosto y prueba más estricta a la vez.

## Ejemplo

Cajas de cereal de 500 g: $\bar{x} = 497.8$ g, $\sigma = 6$ g, $n = 25$.

1. Intervalo al 95 %: $497.8 \pm 1.96 \times 1.2 = (495.45,\ 500.15)$.
2. $\mu_0 = 500$ está dentro, así que la prueba bilateral al 5 % no rechaza ($p = 0.067$).
3. $\mu_0 = 500.5$ está fuera: $z = (497.8 - 500.5)/1.2 = -2.25$ y $p = 0.024$, se rechaza.
4. El intervalo resume las infinitas pruebas: rechaza todo valor menor que 495.45 o mayor que 500.15.

:::figura[Veinticinco cajas simuladas con media real 498: esta muestra da 497.5 y el intervalo, de 495.2 a 499.9, deja fuera al 500, así que la prueba de 500 rechaza; con la media 497.8 del ejemplo, el 500 quedaba apenas dentro.]{componente="HypothesisTestViz"}
```yaml
modo: dualidad
n: 25
mu: 498
sigma: 6
```
:::

## Propiedades

- **Niveles correspondientes:** prueba al nivel $\alpha$ e intervalo al $1 - \alpha$.
- **Una cola y cotas:** las pruebas unilaterales corresponden a intervalos de un solo lado.
- **Cualquier prueba se invierte:** razón de verosimilitudes, score o exactas dan sus propios intervalos.
- **El intervalo informa más:** además de la decisión, muestra magnitud y precisión.

:::figura[Nivel 0.80: un intervalo más estrecho corresponde a una prueba que rechaza más valores.]{componente="HypothesisTestViz"}
```yaml
modo: dualidad
n: 20
mu: 100
sigma: 15
nivel: 0.8
```
:::

## Errores comunes

- **Comparar dos intervalos que se traslapan y concluir que no hay diferencia.** La prueba de la diferencia usa su propio error estándar; intervalos traslapados pueden corresponder a una diferencia significativa.
- **Usar niveles que no corresponden.** Un intervalo al 90 % corresponde a una prueba bilateral al 10 %.
- **Olvidar que la dualidad vale para el método.** Un intervalo de Wald corresponde a la prueba de Wald, no a la exacta.

:::figura[Intervalos para la diferencia de dos medias con 20 datos por grupo y diferencia real 0.7: cada intervalo que excluye el 0 corresponde a una prueba que declara significativa la diferencia al 5 %. Como su error estándar es menor que la suma de los de cada grupo, eso puede ocurrir aunque los intervalos de los grupos se traslapen.]{componente="IntervalCoverage"}
```yaml
modo: diferencia
combinada: false
n1: 20
n2: 20
sigma1: 1
sigma2: 1
diferencia: 0.7
```
:::

## Conexiones

La dualidad une el [[intervalo-de-confianza]] con el [[valor-p]] y la [[region-de-rechazo-y-valor-critico]]. Explica los [[intervalos-basados-en-verosimilitud]] y se usa en las [[pruebas-de-equivalencia-tost]].

## Formulario

:::formula[Inversión]
$$
C(\mathbf{x}) = \{\theta_0 : \mathbf{x} \in A(\theta_0)\}
$$

- $C(\mathbf{x})$: región de confianza calculada con los datos $\mathbf{x}$; $\theta_0$: valor probado; $A(\theta_0)$: región de aceptación de la prueba de nivel $\alpha$ para $\theta_0$.
:::

:::formula[Caso de la media normal]
$$
\text{no rechazar } \mu_0 \iff |\bar{x} - \mu_0| \le z_{1-\alpha/2}\frac{\sigma}{\sqrt{n}}
$$

- $\mu_0$: media probada; $\bar{x}$: media muestral; $\sigma$: desviación conocida; $n$: tamaño; $z_{1-\alpha/2}$: cuantil normal que deja $\alpha/2$ en la cola derecha; $\sigma/\sqrt{n}$: error estándar.
:::
