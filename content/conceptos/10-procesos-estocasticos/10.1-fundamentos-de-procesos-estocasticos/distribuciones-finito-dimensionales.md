---
id: distribuciones-finito-dimensionales
titulo: Distribuciones finito-dimensionales
titulo_en: Finite-dimensional distributions
alias:
  - distribuciones marginales finitas
  - ley de un proceso
  - teorema de extensión de Kolmogorov
modulo: 10
submodulo: '10.1'
orden: 4
nivel: intermedio
prerrequisitos:
  - trayectorias-o-realizaciones
  - distribucion-normal-multivariada
etiquetas:
  - ley de un proceso
  - distribución conjunta
  - consistencia
  - teorema de Kolmogorov
resumen: >
  Las leyes conjuntas de (Xₜ₁, ..., Xₜₖ) para toda elección finita de instantes. Determinan la ley
  del proceso, y dos procesos con las mismas marginales pueden tener dependencias muy distintas.
formula: 'F_{t_1, \dots, t_k}(x_1, \dots, x_k) = P(X_{t_1} \le x_1, \dots, X_{t_k} \le x_k)'
visualizacion:
  componente: ProcessFoundations
  parametros:
    modo: finito-dimensional
    s: 0.3
    t: 0.8
    realizaciones: 300
referencias:
  - clave: karlin-taylor
  - clave: durrett
publicado: true
---

## Intuición

Saber cómo se distribuye la estatura de un niño a los 5 años y cómo se distribuye a los 10 no basta para saber si los niños altos a los 5 siguen siendo altos a los 10. Para eso hace falta la distribución conjunta de ambas estaturas.

Con un proceso pasa lo mismo, multiplicado por todos los instantes. La distribución de cada $X_t$ por separado describe la dispersión en cada momento, pero no dice nada de cómo se relacionan los momentos entre sí. Lo que sí captura esa relación son las distribuciones conjuntas de los valores en dos, tres o cualquier número finito de instantes. A esas leyes se les llama distribuciones finito-dimensionales.

Su importancia es doble. Por un lado, son lo que se puede medir y calcular: cualquier pregunta que involucre finitos instantes se responde con ellas. Por otro, un resultado de Kolmogorov garantiza que bastan para fijar la ley del proceso completo, siempre que sean compatibles entre sí. Así, para construir un proceso basta con proponer de manera coherente cómo se distribuyen sus valores en cada colección finita de instantes.

## Definición

:::definicion[Distribuciones finito-dimensionales]
Para un proceso real $\{X_t\}_{t \in T}$, las distribuciones finito-dimensionales son las leyes de los vectores $(X_{t_1}, \dots, X_{t_k})$ para todo $k \ge 1$ y toda elección de instantes distintos $t_1, \dots, t_k \in T$:
$$
F_{t_1, \dots, t_k}(x_1, \dots, x_k) = P(X_{t_1} \le x_1, \dots, X_{t_k} \le x_k).
$$
:::

Esta familia es **consistente**: permutar los instantes permuta las coordenadas, y eliminar un instante corresponde a mandar su argumento a infinito,
$$
\lim_{x_k \to \infty} F_{t_1, \dots, t_k}(x_1, \dots, x_k) = F_{t_1, \dots, t_{k-1}}(x_1, \dots, x_{k-1}).
$$

:::teorema[Teorema de extensión de Kolmogorov]
Si una familia de distribuciones $\{F_{t_1, \dots, t_k}\}$ indexada por las colecciones finitas de $T$ es consistente, existe un proceso $\{X_t\}_{t \in T}$ que la tiene como distribuciones finito-dimensionales, y su ley sobre el espacio de trayectorias $\mathbb{R}^T$ es única.
:::

:::nota[Qué significa cada símbolo]
- $t_1, \dots, t_k$: una colección finita de instantes de $T$.
- $k$: cuántos instantes se consideran a la vez.
- $X_{t_i}$: valor del proceso en el instante $t_i$.
- $x_1, \dots, x_k$: umbrales reales.
- $F_{t_1, \dots, t_k}$: función de distribución acumulada conjunta del vector $(X_{t_1}, \dots, X_{t_k})$.
- $\mathbb{R}^T$: conjunto de todas las funciones de $T$ en $\mathbb{R}$, el espacio de trayectorias.
:::

## Cómo usar la visualización

Dos procesos se simulan lado a lado: el movimiento browniano $W_t$ y el proceso $X_t = \sqrt{t}\,Z$, que usa una sola normal estándar $Z$ para toda la trayectoria. Ambos cumplen que su valor en cada instante $t$ tiene distribución $\mathcal{N}(0, t)$. Arriba se ven las trayectorias con los instantes $s$ y $t$ marcados; abajo, la nube de pares $(X_s, X_t)$ con la elipse de la normal bivariada exacta.

Los controles mueven $s$ y $t$ y fijan el número de realizaciones.

Experimentos sugeridos:

- Observa que las varianzas en $s$ y en $t$ coinciden en ambos procesos, pero la nube del browniano es una elipse ancha y la del segundo proceso es una recta: sus leyes conjuntas son distintas.
- Acerca $s$ a $t$ y observa que la correlación del browniano, $\sqrt{s/t}$, sube hacia 1.

## Ejemplo

Un analista de finanzas modela el rendimiento acumulado de un fondo, en puntos porcentuales, con dos propuestas que coinciden en cada instante: $W_t$ (browniano) y $X_t = \sqrt{t}\,Z$. Quiere la probabilidad de que el rendimiento sea positivo tanto al año 1 como al año 2.

1. Marginales: en ambos modelos el rendimiento al año 1 es $\mathcal{N}(0, 1)$ y al año 2 es $\mathcal{N}(0, 2)$; cada uno es positivo con probabilidad 0.5.
2. Modelo $X_t = \sqrt{t}\,Z$: ambos son positivos exactamente cuando $Z > 0$, así que $P(X_1 > 0, X_2 > 0) = 0.5$.
3. Modelo browniano: $(W_1, W_2)$ es normal bivariada con $\operatorname{Cov}(W_1, W_2) = \min(1, 2) = 1$ y correlación $\rho = 1/\sqrt{2} = 0.707$.
4. Para una normal bivariada centrada, $P(\text{ambas} > 0) = \tfrac14 + \tfrac{\arcsin \rho}{2\pi}$. Con $\arcsin(0.707) = \pi/4$ queda $\tfrac14 + \tfrac18 = 0.375$.

La misma pregunta da 0.5 o 0.375 según la ley conjunta, aunque las marginales sean idénticas. La visualización usa el horizonte $[0, 1]$; los instantes $s = 0.5$ y $t = 1$ tienen la misma correlación $\sqrt{s/t} = 0.707$ que los años 1 y 2.

:::figura[El ejemplo del fondo con s = 0.5 y t = 1: misma marginal en cada instante, correlaciones 0.707 y 1 entre los dos instantes.]{componente="ProcessFoundations"}
```yaml
modo: finito-dimensional
s: 0.5
t: 1
realizaciones: 400
```
:::

## Propiedades

- **Determinan la ley.** Dos procesos con las mismas distribuciones finito-dimensionales tienen la misma ley sobre $\mathbb{R}^T$; ninguna pregunta sobre finitos instantes los distingue.
- **No determinan la regularidad.** Con $T$ no numerable, propiedades como "la trayectoria es continua" no dependen de finitos instantes; dos procesos con las mismas leyes finito-dimensionales pueden tener trayectorias de regularidad distinta, y se elige una versión regular.
- **Casos gaussianos.** Si todas son normales multivariadas, quedan fijadas por la media $\mu(t)$ y la covarianza $K(s, t)$.
- **Marginales insuficientes.** Las leyes unidimensionales de cada $X_t$ no determinan las de orden dos, como muestra el ejemplo.

:::figura[Propiedad: con instantes cercanos (s = 0.7 y t = 0.8) la nube del browniano se vuelve casi una recta; la dependencia depende de la distancia entre instantes.]{componente="ProcessFoundations"}
```yaml
modo: finito-dimensional
s: 0.7
t: 0.8
realizaciones: 300
```
:::

:::figura[Propiedad de los casos gaussianos: con instantes lejanos (s = 0.1 y t = 1) la correlación del browniano baja a √0.1 = 0.32, mientras la del otro proceso sigue en 1.]{componente="ProcessFoundations"}
```yaml
modo: finito-dimensional
s: 0.1
t: 1
realizaciones: 300
```
:::

## Errores comunes

- **Creer que la distribución de cada $X_t$ define el proceso.** Las marginales son una parte mínima de la información; el ejemplo muestra dos procesos con marginales idénticas y probabilidades conjuntas distintas.
- **Proponer leyes finito-dimensionales sin revisar consistencia.** Si la ley de $(X_1, X_2)$ no tiene como marginal la ley propuesta para $X_1$, no existe ningún proceso con esas distribuciones.
- **Confundir correlación cero con independencia en general.** Para procesos gaussianos sí equivalen; para otros procesos no.

:::figura[Error común: la misma marginal en cada instante, distinta ley conjunta. Con s = 0.3 y t = 0.6 las varianzas observadas coinciden en ambos procesos, pero las nubes no.]{componente="ProcessFoundations"}
```yaml
modo: finito-dimensional
s: 0.3
t: 0.6
realizaciones: 500
```
:::

## Conexiones

Formaliza la ley de un [[proceso-estocastico]] a partir de sus [[trayectorias-o-realizaciones]] observadas en finitos instantes. Cada distribución finito-dimensional es una [[funcion-de-distribucion-acumulada]] multivariada; en el caso gaussiano es una [[distribucion-normal-multivariada]], cuyas [[marginales-y-condicionales-de-la-normal-multivariada]] dan la consistencia de manera automática. Las [[elipses-de-confianza]] de la normal bivariada son las que se dibujan sobre las nubes de pares.

## Formulario

:::formula[Distribución finito-dimensional]
$$
F_{t_1, \dots, t_k}(x_1, \dots, x_k) = P(X_{t_1} \le x_1, \dots, X_{t_k} \le x_k)
$$

- $t_1, \dots, t_k$: instantes elegidos.
- $k$: número de instantes.
- $x_1, \dots, x_k$: umbrales reales.
- $X_{t_i}$: valor del proceso en el instante $t_i$.
- $F_{t_1, \dots, t_k}$: distribución acumulada conjunta de esos valores.
:::

:::formula[Consistencia por marginalización]
$$
\lim_{x_k \to \infty} F_{t_1, \dots, t_k}(x_1, \dots, x_k) = F_{t_1, \dots, t_{k-1}}(x_1, \dots, x_{k-1})
$$

- $x_k \to \infty$: dejar sin restricción el valor en el instante $t_k$.
- $F_{t_1, \dots, t_k}$: distribución de los $k$ instantes.
- $F_{t_1, \dots, t_{k-1}}$: distribución sin el último instante.
- $x_1, \dots, x_{k-1}$: umbrales de los instantes restantes.
:::

:::formula[Covarianza del browniano]
$$
\operatorname{Cov}(W_s, W_t) = \min(s, t), \qquad \rho = \sqrt{s/t} \quad (s \le t)
$$

- $W_s$, $W_t$: movimiento browniano en los instantes $s$ y $t$.
- $\operatorname{Cov}$: covarianza.
- $\min(s, t)$: el menor de los dos instantes.
- $\rho$: correlación entre $W_s$ y $W_t$.
:::

:::formula[Ortante positivo de la normal bivariada]
$$
P(Y_1 > 0, Y_2 > 0) = \frac14 + \frac{\arcsin \rho}{2\pi}
$$

- $(Y_1, Y_2)$: vector normal bivariado con media cero.
- $\rho$: correlación entre $Y_1$ y $Y_2$.
- $\arcsin$: función inversa del seno.
- $\pi$: la constante 3.1416.
:::
