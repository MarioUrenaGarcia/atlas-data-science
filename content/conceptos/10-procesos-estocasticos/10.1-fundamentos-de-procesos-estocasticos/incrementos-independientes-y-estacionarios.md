---
id: incrementos-independientes-y-estacionarios
titulo: Incrementos independientes y estacionarios
titulo_en: Independent and stationary increments
alias:
  - incrementos independientes
  - incrementos estacionarios
  - proceso de Lévy
modulo: 10
submodulo: '10.1'
orden: 8
nivel: intermedio
prerrequisitos:
  - distribuciones-finito-dimensionales
  - independencia-de-eventos
etiquetas:
  - incrementos
  - independencia
  - proceso de Poisson
  - movimiento browniano
resumen: >
  Un proceso tiene incrementos independientes si los cambios en intervalos disjuntos son
  independientes, y estacionarios si la ley del cambio en [s, s + h] solo depende de la longitud h.
formula: 'X_{t_1} - X_{t_0},\ \dots,\ X_{t_k} - X_{t_{k-1}} \text{ independientes}; \quad X_{s+h} - X_s \overset{d}{=} X_h - X_0'
visualizacion:
  componente: ProcessFoundations
  parametros:
    modo: incrementos
    proceso: browniano
    inicio1: 0.2
    inicio2: 1.4
    largo: 0.5
    realizaciones: 300
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

En una autopista, el número de autos que pasan por una caseta entre las 10 h y las 10 h 15 min no dice nada sobre cuántos pasarán entre las 11 h y las 11 h 15 min, si el tráfico llega sin coordinarse. Además, si el flujo es igual toda la mañana, el conteo de cualquier ventana de 15 minutos tiene la misma distribución, empiece cuando empiece.

Estas dos ideas son las propiedades de incrementos de un proceso. Un incremento es el cambio del proceso en un intervalo: $X_t - X_s$. Que los incrementos sean independientes significa que los cambios en intervalos que no se traslapan no se influyen entre sí; que sean estacionarios, que la ley del cambio depende de la duración del intervalo y no de su posición.

Juntas, estas propiedades hacen que un proceso "vuelva a empezar" en cada instante: lo que ocurre después de $s$, medido desde el valor en $s$, es una copia independiente del proceso original. El proceso de Poisson y el movimiento browniano son los dos ejemplos fundamentales, y cada uno se caracteriza por estas propiedades junto con una condición sobre la forma de sus trayectorias.

## Definición

:::definicion[Incrementos independientes]
Un proceso $\{X_t\}_{t \ge 0}$ tiene incrementos independientes si para toda colección de instantes $0 \le t_0 < t_1 < \dots < t_k$ las variables
$$
X_{t_1} - X_{t_0},\ X_{t_2} - X_{t_1},\ \dots,\ X_{t_k} - X_{t_{k-1}}
$$
son independientes.
:::

:::definicion[Incrementos estacionarios]
Un proceso tiene incrementos estacionarios si para todo $s \ge 0$ y $h > 0$
$$
X_{s+h} - X_s \overset{d}{=} X_h - X_0,
$$
es decir, la ley del incremento solo depende de la longitud $h$ del intervalo.
:::

Un proceso con $X_0 = 0$, incrementos independientes y estacionarios, y trayectorias continuas por la derecha con límites por la izquierda se llama proceso de Lévy.

:::nota[Qué significa cada símbolo]
- $X_t - X_s$: incremento del proceso entre los instantes $s$ y $t$.
- $t_0 < t_1 < \dots < t_k$: instantes ordenados que delimitan intervalos disjuntos.
- $k$: número de intervalos.
- $s$: inicio de un intervalo.
- $h$: longitud del intervalo.
- $\overset{d}{=}$: igualdad en distribución.
- $X_0$: valor inicial del proceso.
:::

## Cómo usar la visualización

Arriba aparecen trayectorias de un proceso con dos ventanas sombreadas, $[a, a+h]$ y $[b, b+h]$. Cada realización aporta un punto abajo: su incremento en la primera ventana contra su incremento en la segunda, ambos centrados en su media. La elipse punteada es la de la covarianza exacta. Las lecturas comparan la correlación y las varianzas observadas con las teóricas.

El selector cambia el proceso: browniano, Poisson con tasa 3, browniano con reloj cuadrático $W(t^2)$ y Ornstein-Uhlenbeck estacionario. Los controles mueven las ventanas y su largo.

Experimentos sugeridos:

- Con el browniano, encima las ventanas ($a = b$) y observa que la nube se vuelve una recta: los intervalos traslapados comparten incremento.
- Cambia al reloj cuadrático y mueve la segunda ventana a la derecha: la nube sigue sin inclinación (correlación 0), pero se estira en vertical porque la varianza del incremento crece con la posición.
- Con Ornstein-Uhlenbeck y ventanas contiguas, observa una correlación negativa: tras subir, el proceso tiende a regresar.

## Ejemplo

Los autos llegan a una caseta según un proceso de Poisson con tasa $\lambda = 3$ por minuto. Sea $N_t$ el número de llegadas hasta el minuto $t$.

1. Estacionariedad de incrementos: el número de llegadas en cualquier ventana de medio minuto tiene ley $\text{Poisson}(3 \cdot 0.5) = \text{Poisson}(1.5)$, con media y varianza 1.5, sin importar dónde empiece.
2. Independencia: las ventanas $[0.2, 0.7]$ y $[1.4, 1.9]$ no se traslapan, así que sus conteos son independientes y $\operatorname{Cov} = 0$.
3. Probabilidad conjunta: $P(\text{ninguna llegada en ambas}) = e^{-1.5} \cdot e^{-1.5} = e^{-3} = 0.0498$.
4. Ventanas traslapadas: si la segunda ventana fuera $[0.5, 1.0]$, compartiría $[0.5, 0.7]$ con la primera, y $\operatorname{Cov} = \lambda \cdot 0.2 = 0.6$, con correlación $0.6/1.5 = 0.4$.

:::figura[El ejemplo de la caseta: conteos de Poisson con tasa 3 en dos ventanas disjuntas de medio minuto; la nube centrada es redonda.]{componente="ProcessFoundations"}
```yaml
modo: incrementos
proceso: poisson
inicio1: 0.2
inicio2: 1.4
largo: 0.5
realizaciones: 400
```
:::

:::figura[El ejemplo de la caseta con ventanas traslapadas, [0.2, 0.7] y [0.5, 1.0]: el tramo común produce correlación 0.4.]{componente="ProcessFoundations"}
```yaml
modo: incrementos
proceso: poisson
inicio1: 0.2
inicio2: 0.5
largo: 0.5
realizaciones: 400
```
:::

## Propiedades

- **Varianza lineal.** Con incrementos independientes y estacionarios y segundo momento finito, $\operatorname{Var}(X_t - X_0) = t \operatorname{Var}(X_1 - X_0)$.
- **Covarianza mínima.** Si además $X_0 = 0$ y la media es cero, $\operatorname{Cov}(X_s, X_t) = \sigma^2 \min(s, t)$.
- **Reinicio.** Para todo $s$, el proceso $\{X_{s+t} - X_s\}_{t \ge 0}$ tiene la misma ley que $\{X_t - X_0\}$ y es independiente de la historia hasta $s$.
- **Propiedades separables.** Un proceso puede tener una sin la otra: $W(t^2)$ tiene incrementos independientes pero no estacionarios, y el proceso de Ornstein-Uhlenbeck estacionario tiene incrementos estacionarios pero no independientes.
- **Infinita divisibilidad.** $X_1 - X_0$ es suma de $n$ incrementos independientes e idénticos para todo $n$.

:::figura[Propiedad: el browniano con reloj cuadrático W(t²) tiene incrementos independientes pero no estacionarios; la ventana posterior tiene más varianza.]{componente="ProcessFoundations"}
```yaml
modo: incrementos
proceso: browniano-reloj-cuadratico
inicio1: 0.1
inicio2: 1.6
largo: 0.4
realizaciones: 400
```
:::

:::figura[Propiedad: el proceso de Ornstein-Uhlenbeck estacionario tiene incrementos estacionarios pero correlacionados; con ventanas contiguas la correlación es negativa.]{componente="ProcessFoundations"}
```yaml
modo: incrementos
proceso: ornstein-uhlenbeck
inicio1: 0.5
inicio2: 1
largo: 0.5
realizaciones: 400
```
:::

## Errores comunes

- **Confundir incrementos independientes con valores independientes.** En el browniano, $W_1$ y $W_2$ están correlacionados (comparten el incremento de $[0, 1]$); lo independiente son $W_1 - W_0$ y $W_2 - W_1$.
- **Confundir incrementos estacionarios con proceso estacionario.** El browniano tiene incrementos estacionarios y su varianza crece con $t$: no es estacionario.
- **Aplicar independencia a intervalos traslapados.** Los incrementos sobre intervalos que se enciman comparten un tramo y están correlacionados.

:::figura[Error común: intervalos traslapados. Con el browniano y ventanas [0.2, 0.7] y [0.4, 0.9] la correlación es 0.3/0.5 = 0.6.]{componente="ProcessFoundations"}
```yaml
modo: incrementos
proceso: browniano
inicio1: 0.2
inicio2: 0.4
largo: 0.5
realizaciones: 400
```
:::

## Conexiones

Se formulan con las [[distribuciones-finito-dimensionales]] de los incrementos y con la noción de [[independencia-de-eventos]] extendida a variables. La [[distribucion-de-poisson]] es la ley de los incrementos del proceso de Poisson y la [[distribucion-normal]] la del browniano. La infinita divisibilidad conecta con las [[distribuciones-estables]], que son leyes de incrementos de ciertos procesos de Lévy, y la varianza lineal en $t$ es la razón de la escala $\sqrt{n}$ del [[teorema-central-del-limite]].

## Formulario

:::formula[Incrementos independientes]
$$
X_{t_1} - X_{t_0},\ \dots,\ X_{t_k} - X_{t_{k-1}} \ \text{independientes}
$$

- $X_{t_i} - X_{t_{i-1}}$: incremento del proceso en el intervalo $[t_{i-1}, t_i]$.
- $t_0 < t_1 < \dots < t_k$: instantes que delimitan intervalos disjuntos.
- $k$: número de intervalos.
:::

:::formula[Incrementos estacionarios]
$$
X_{s+h} - X_s \overset{d}{=} X_h - X_0
$$

- $X_{s+h} - X_s$: incremento en $[s, s + h]$.
- $s$: inicio del intervalo.
- $h$: longitud del intervalo.
- $X_0$: valor inicial.
- $\overset{d}{=}$: igualdad en distribución.
:::

:::formula[Covarianza de incrementos]
$$
\operatorname{Cov}(X_b - X_a, X_d - X_c) = K(b, d) - K(b, c) - K(a, d) + K(a, c)
$$

- $[a, b]$, $[c, d]$: los dos intervalos.
- $X_b - X_a$, $X_d - X_c$: incrementos en esos intervalos.
- $K(s, t)$: función de covarianza del proceso.
- $\operatorname{Cov}$: covarianza.
:::

:::formula[Varianza lineal]
$$
\operatorname{Var}(X_t - X_0) = t\,\sigma^2
$$

- $\operatorname{Var}$: varianza.
- $X_t - X_0$: cambio total hasta $t$.
- $t$: tiempo transcurrido.
- $\sigma^2$: varianza del incremento en un intervalo de longitud 1.
:::

:::formula[Incremento de Poisson]
$$
N_{s+h} - N_s \sim \text{Poisson}(\lambda h)
$$

- $N_t$: conteo de llegadas hasta $t$.
- $s$: inicio de la ventana; $h$: su longitud.
- $\lambda$: tasa de llegadas.
- $\sim$: tiene distribución.
:::
