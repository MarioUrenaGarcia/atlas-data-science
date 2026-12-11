---
id: recurrencia-y-transitoriedad
titulo: Recurrencia y transitoriedad (teorema de Pólya)
titulo_en: Recurrence and transience (Pólya's theorem)
alias:
  - teorema de Pólya
  - caminata recurrente
  - caminata transitoria
modulo: 10
submodulo: '10.2'
orden: 3
nivel: intermedio
prerrequisitos:
  - caminata-simetrica-y-asimetrica
etiquetas:
  - recurrencia
  - transitoriedad
  - dimensión
  - regreso al origen
resumen: >
  Una caminata es recurrente si regresa a su punto de partida con probabilidad 1 y transitoria si
  no. Pólya probó que la simétrica es recurrente en una y dos dimensiones y transitoria en tres o más.
formula: '\text{recurrente} \iff \sum_{n=0}^{\infty} P(\mathbf{S}_n = \mathbf{0}) = \infty; \qquad P(\text{regreso}) = 1, 1, 0.34 \text{ en } d = 1, 2, 3'
visualizacion:
  componente: RandomWalkLab
  parametros:
    modo: recurrencia
    pasos: 2000
    caminantes: 400
referencias:
  - clave: durrett
  - clave: norris
publicado: true
---

## Intuición

Un borracho que camina al azar por una calle larga, dando un paso hacia adelante o hacia atrás, regresará tarde o temprano a la puerta de la cantina. Si camina por las calles de una ciudad con cuadras perfectas, también regresará, aunque tardará mucho más. Pero un pájaro que vuela al azar en un espacio tridimensional, moviéndose una unidad en alguna de seis direcciones, tiene una probabilidad cercana a dos tercios de no volver nunca a su nido.

Esta es la frase con la que suele resumirse el teorema de Pólya: un borracho siempre encuentra el camino a casa, un pájaro borracho puede perderse para siempre.

La explicación es una cuestión de espacio disponible. Tras $n$ pasos, la caminata está a una distancia del orden de $\sqrt{n}$, y la probabilidad de estar justo en el origen se reparte entre los sitios de una bola de ese radio: en una dimensión hay unos $\sqrt{n}$ sitios, en dos unos $n$ y en tres unos $n^{3/2}$. La probabilidad de estar en el origen en el paso $n$ es entonces del orden de $n^{-1/2}$, $n^{-1}$ o $n^{-3/2}$, y el número esperado de visitas es la suma de esas probabilidades: infinita en los dos primeros casos y finita en el tercero.

## Definición

:::definicion[Recurrencia y transitoriedad]
Sea $\mathbf{S}_n$ una caminata en $\mathbb{Z}^d$ que parte del origen y sea $\tau_0 = \min\{n \ge 1 : \mathbf{S}_n = \mathbf{0}\}$ el tiempo del primer regreso. La caminata es **recurrente** si $P(\tau_0 < \infty) = 1$ y **transitoria** si $P(\tau_0 < \infty) < 1$.
:::

:::teorema[Criterio de la serie]
La caminata es recurrente si y solo si el número esperado de visitas al origen es infinito:
$$
\sum_{n=0}^{\infty} P(\mathbf{S}_n = \mathbf{0}) = \infty.
$$
Además, $P(\tau_0 < \infty) = 1 - 1/\sum_{n \ge 0} P(\mathbf{S}_n = \mathbf{0})$.
:::

:::teorema[Teorema de Pólya]
La caminata aleatoria simple simétrica en $\mathbb{Z}^d$, que en cada paso se mueve una unidad en una de las $2d$ direcciones con probabilidad $1/(2d)$, es recurrente si $d = 1$ o $d = 2$ y transitoria si $d \ge 3$. En $d = 3$ la probabilidad de regresar es aproximadamente 0.3405.
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{S}_n$: posición en la red $\mathbb{Z}^d$ después de $n$ pasos (vector de enteros).
- $\mathbf{0}$: el origen.
- $d$: dimensión de la red.
- $\tau_0$: primer instante $n \ge 1$ en que la caminata está de nuevo en el origen; vale $\infty$ si nunca regresa.
- $P(\tau_0 < \infty)$: probabilidad de regresar alguna vez.
- $\sum_n P(\mathbf{S}_n = \mathbf{0})$: número esperado de visitas al origen, contando el instante 0.
:::

## Cómo usar la visualización

Para cada dimensión, 1, 2 y 3, cientos de caminantes salen del origen y se registra el primer instante en que regresan. Las curvas sólidas muestran la fracción de caminantes que ya regresó antes del paso $n$; las punteadas, la probabilidad exacta calculada con la ecuación de renovación. El eje horizontal es logarítmico. La línea punteada horizontal marca 0.3405, el límite en tres dimensiones.

Los controles fijan el número máximo de pasos y el número de caminantes por dimensión.

Experimentos sugeridos:

- Observa que la curva de dimensión 3 se aplana pronto cerca de 0.34, mientras las otras dos siguen subiendo.
- Aumenta los pasos a 4000 y observa que la curva de dimensión 2 sigue lejos de 1 (cerca de 0.72): sube como $\log n$, tan despacio que la recurrencia no se aprecia en simulaciones cortas.

## Ejemplo

Un robot de limpieza se mueve al azar en una bodega cuadriculada, una celda por segundo en una de las cuatro direcciones. ¿Volverá a su base?

1. En dos dimensiones, $P(\mathbf{S}_{2m} = \mathbf{0}) = \left(\binom{2m}{m} / 4^m\right)^2 \approx \frac{1}{\pi m}$, porque la caminata plana equivale a dos caminatas unidimensionales independientes en ejes girados 45 grados.
2. La serie $\sum_m \frac{1}{\pi m}$ diverge como $\frac{1}{\pi}\log m$: el robot regresa con probabilidad 1.
3. Pero el número esperado de visitas a la base en los primeros 1000 segundos es solo 2.05 (sin contar el instante 0), y la probabilidad de haber regresado al menos una vez antes de 1000 segundos es 0.678.
4. Un dron que se mueve al azar en una red tridimensional, en cambio, tiene en total un número esperado de visitas a su base igual a 1.516, y regresa con probabilidad $1 - 1/1.516 = 0.34$.

:::figura[El ejemplo del robot y el dron: hasta 1000 pasos, la fracción que regresó en dimensión 2 llega a 0.68 y en dimensión 3 se estanca cerca de 0.33.]{componente="RandomWalkLab"}
```yaml
modo: recurrencia
pasos: 1000
caminantes: 600
```
:::

## Propiedades

- **Infinitas visitas.** Una caminata recurrente regresa al origen infinitas veces con probabilidad 1; una transitoria lo visita solo un número finito de veces y $|\mathbf{S}_n| \to \infty$.
- **Probabilidades de regreso.** En $d = 1$, $P(S_{2m} = 0) = \binom{2m}{m}4^{-m} \sim 1/\sqrt{\pi m}$. En $d = 2$, $\sim 1/(\pi m)$. En $d = 3$, $\sim c\,m^{-3/2}$.
- **Asimetría.** La caminata unidimensional asimétrica es transitoria: con $p \ne \tfrac12$ la probabilidad de regresar es $1 - |p - q|$.
- **Recurrencia nula.** Aunque la caminata simétrica en una y dos dimensiones regresa con probabilidad 1, el tiempo esperado de regreso es infinito.
- **Recurrencia de todos los sitios.** Si la caminata es recurrente, visita todos los sitios de la red infinitas veces.

:::figura[Propiedad de las probabilidades de regreso: en los primeros 100 pasos la curva de una dimensión ya pasa de 0.9, la de dos dimensiones apenas de 0.58.]{componente="RandomWalkLab"}
```yaml
modo: recurrencia
pasos: 100
caminantes: 1000
```
:::

:::figura[Propiedad de la recurrencia nula: con 4000 pasos la curva de una dimensión sigue acercándose a 1 sin alcanzarlo, porque el tiempo de regreso tiene cola pesada.]{componente="RandomWalkLab"}
```yaml
modo: recurrencia
pasos: 4000
caminantes: 300
```
:::

## Errores comunes

- **Concluir transitoriedad en dos dimensiones a partir de una simulación.** La convergencia es logarítmica: tras miles de pasos aún falta alrededor de un tercio de caminantes por regresar.
- **Confundir "regresa con probabilidad 1" con "regresa pronto".** El tiempo esperado de regreso es infinito en una y dos dimensiones.
- **Pensar que el resultado depende de la forma exacta de la red.** Cualquier caminata simétrica con pasos acotados y sin restricciones de dimensión menor tiene el mismo comportamiento.

:::figura[Error común: transitoriedad aparente en el plano. Con 400 pasos la curva de dos dimensiones está cerca de 0.65 y todavía no parece tender a 1.]{componente="RandomWalkLab"}
```yaml
modo: recurrencia
pasos: 400
caminantes: 800
```
:::

## Conexiones

Se demuestra con el criterio de convergencia de [[series-y-convergencia-de-series]] aplicado a las probabilidades de regreso de la [[caminata-simetrica-y-asimetrica]]. Los [[lemas-de-borel-cantelli]] traducen una serie finita de probabilidades en un número finito de visitas. El cálculo en una dimensión usa el coeficiente binomial central, y la aproximación $\binom{2m}{m}4^{-m} \sim 1/\sqrt{\pi m}$ es la misma que aparece en la [[distribucion-binomial]] simétrica cerca de su moda.

## Formulario

:::formula[Primer regreso]
$$
\tau_0 = \min\{n \ge 1 : \mathbf{S}_n = \mathbf{0}\}
$$

- $\tau_0$: primer instante, después del inicial, en que la caminata está en el origen.
- $n$: número de pasos.
- $\mathbf{S}_n$: posición en $\mathbb{Z}^d$ tras $n$ pasos.
- $\mathbf{0}$: el origen.
:::

:::formula[Criterio de la serie]
$$
P(\tau_0 < \infty) = 1 \iff \sum_{n=0}^{\infty} P(\mathbf{S}_n = \mathbf{0}) = \infty
$$

- $P(\tau_0 < \infty)$: probabilidad de regresar alguna vez.
- $\mathbf{S}_n$: posición tras $n$ pasos.
- $\mathbf{0}$: el origen.
- La suma es el número esperado de visitas al origen.
:::

:::formula[Probabilidad de regresar]
$$
P(\tau_0 < \infty) = 1 - \frac{1}{\sum_{n \ge 0} P(\mathbf{S}_n = \mathbf{0})}
$$

- $\tau_0$: primer regreso al origen.
- $\mathbf{S}_n$: posición tras $n$ pasos.
- Con suma infinita la probabilidad es 1.
:::

:::formula[Regreso en una dimensión]
$$
P(S_{2m} = 0) = \binom{2m}{m}\frac{1}{4^m} \approx \frac{1}{\sqrt{\pi m}}
$$

- $S_{2m}$: posición de la caminata unidimensional tras $2m$ pasos.
- $m$: mitad del número de pasos.
- $\binom{2m}{m}$: caminos con tantos pasos arriba como abajo.
- $\pi$: la constante 3.1416.
:::

:::formula[Regreso en dos dimensiones]
$$
P(\mathbf{S}_{2m} = \mathbf{0}) = \left(\binom{2m}{m}\frac{1}{4^m}\right)^2 \approx \frac{1}{\pi m}
$$

- $\mathbf{S}_{2m}$: posición en el plano tras $2m$ pasos.
- $m$: mitad del número de pasos.
- El cuadrado viene de las dos caminatas unidimensionales independientes en ejes girados.
:::

:::formula[Caminata asimétrica en una dimensión]
$$
P(\tau_0 < \infty) = 1 - |p - q|
$$

- $\tau_0$: primer regreso al origen.
- $p$, $q$: probabilidades de subir y bajar.
:::
