---
id: cola-mmc
titulo: Cola M/M/c
titulo_en: M/M/c queue
alias:
  - cola de varios servidores
  - modelo de Erlang C
  - modelo M/M/s
modulo: 10
submodulo: '10.5'
orden: 3
nivel: intermedio
prerrequisitos:
  - cola-mm1
etiquetas:
  - teoría de colas
  - varios servidores
  - fórmula de Erlang C
  - centros de atención
resumen: >
  Cola con llegadas de Poisson, c servidores exponenciales en paralelo y una sola fila. La probabilidad
  de esperar la da la fórmula de Erlang C y el sistema es estable si λ < cμ.
formula: 'C(c, a) = \frac{\frac{a^c}{c!}\frac{c}{c - a}}{\sum_{k=0}^{c-1}\frac{a^k}{k!} + \frac{a^c}{c!}\frac{c}{c - a}}, \qquad a = \frac{\lambda}{\mu}, \qquad W_q = \frac{C(c, a)}{c\mu - \lambda}'
visualizacion:
  componente: QueueSimulator
  parametros:
    modo: mmc
    servidores: 3
    lambda: 2.4
    mu: 1
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

En una sucursal bancaria hay tres cajeros y una sola fila con un letrero de "pase al cajero disponible". Llegan en promedio 2.4 clientes por minuto y cada cajero atiende a uno por minuto en promedio. Entre los tres pueden atender 3 por minuto, así que el sistema alcanza, pero queda la pregunta práctica: ¿cuántos clientes esperan y cuánto?

La cola M/M/c generaliza la M/M/1 a varios servidores. Mientras haya cajeros libres, un cliente que llega pasa directo; solo espera si los $c$ están ocupados. Por eso la tasa de salida depende del número de clientes: con dos clientes atendidos, solo dos cajeros trabajan. El número de clientes es un proceso de nacimiento y muerte con tasa de muerte $\min(n, c)\mu$.

La pregunta clave, la probabilidad de que un cliente tenga que esperar, la responde la fórmula de Erlang C, publicada por Agner Erlang hace un siglo para dimensionar centrales telefónicas y que hoy se usa para decidir cuántos agentes poner en un centro de atención. Un resultado importante es que una sola fila compartida funciona mucho mejor que una fila por cajero.

## Definición

:::definicion[Cola M/M/c]
Llegadas de Poisson de tasa $\lambda$, $c$ servidores idénticos con servicio exponencial de tasa $\mu$ cada uno y una sola fila de capacidad ilimitada. El número de clientes es un proceso de nacimiento y muerte con $\lambda_n = \lambda$ y $\mu_n = \min(n, c)\,\mu$. Hay régimen estacionario si $\rho = \lambda/(c\mu) < 1$.
:::

Con la carga ofrecida $a = \lambda/\mu$, la probabilidad de que un cliente espere es la fórmula de Erlang C,
$$
C(c, a) = \frac{\frac{a^c}{c!}\frac{c}{c - a}}{\sum_{k=0}^{c-1}\frac{a^k}{k!} + \frac{a^c}{c!}\frac{c}{c - a}},
$$
y de ella salen $W_q = \dfrac{C(c, a)}{c\mu - \lambda}$, $L_q = \lambda W_q$, $W = W_q + 1/\mu$ y $L = \lambda W$.

:::nota[Qué significa cada símbolo]
- $\lambda$: tasa de llegadas.
- $\mu$: tasa de servicio de cada servidor.
- $c$: número de servidores.
- $\lambda_n$, $\mu_n$: tasas de llegada y de salida con $n$ clientes.
- $\rho = \lambda/(c\mu)$: utilización de cada servidor.
- $a = \lambda/\mu$: carga ofrecida, número medio de servidores ocupados.
- $C(c, a)$: probabilidad de que un cliente que llega tenga que esperar.
- $k$: índice de la suma; $k!$, $c!$: factoriales.
- $L$, $L_q$, $W$, $W_q$: número medio en el sistema y en la fila, tiempo medio en el sistema y en la fila.
:::

## Cómo usar la visualización

La escena muestra la fila única y los $c$ servidores, cada uno con la persona que atiende y la barra de avance de su servicio. Abajo, el número de clientes en el tiempo y la fracción del tiempo con $n$ clientes contra la teoría, con una marca donde empieza la fila ($n = c$). El panel compara $L$, $W$, $W_q$ y la probabilidad de esperar simulados con los teóricos.

Los controles fijan el número de servidores, $\lambda$ y $\mu$.

Experimentos sugeridos:

- Con tres cajeros, verifica que la fracción de clientes que esperan ronda el 65 % que predice Erlang C.
- Baja a dos cajeros con las mismas tasas y observa que la fila crece sin control, porque $\lambda > 2\mu$.
- Sube a cuatro cajeros y observa cuánto cae la espera con un solo cajero más.

## Ejemplo

La sucursal tiene $c = 3$ cajeros, $\lambda = 2.4$ clientes por minuto y $\mu = 1$ por minuto por cajero.

1. Carga ofrecida $a = 2.4$ y utilización $\rho = 2.4/3 = 0.8$.
2. Probabilidad de esperar: $C(3, 2.4) = 0.647$.
3. Espera media en la fila: $W_q = 0.647/(3 - 2.4) = 1.08$ minutos.
4. Tiempo medio en el sistema: $W = 1.08 + 1 = 2.08$ minutos; número medio $L = 2.4 \times 2.08 = 4.99$.
5. Si cada cajero tuviera su propia fila con 0.8 clientes por minuto, cada una sería M/M/1 con $W = 5$ minutos: la fila única reduce el tiempo a menos de la mitad.

:::figura[El ejemplo del banco: con tres cajeros y ρ = 0.8, cerca de 65 % de los clientes esperan y el tiempo medio en el sistema se acerca a 2.08 minutos.]{componente="QueueSimulator"}
```yaml
modo: mmc
servidores: 3
lambda: 2.4
mu: 1
clientes: 6000
```
:::

## Propiedades

- **Estabilidad.** Hay régimen estacionario si y solo si $\lambda < c\mu$.
- **Fila única contra filas separadas.** Con la misma utilización, una fila compartida por $c$ servidores tiene mucha menos espera que $c$ filas M/M/1 independientes.
- **Economía de escala.** Con $\rho$ fija, $W_q$ y la probabilidad de esperar bajan al crecer $c$: con $c = 10$, $\lambda = 8$ y $\mu = 1$, $C = 0.41$ y $W_q = 0.20$.
- **Casos límite.** Con $c = 1$ se recupera M/M/1; con $c \to \infty$ nadie espera y se obtiene M/M/infinito.

:::figura[Propiedad de economía de escala: un centro de llamadas con 10 agentes, λ = 8 y μ = 1 tiene la misma utilización que el banco, pero solo cerca de 41 % de las llamadas esperan.]{componente="QueueSimulator"}
```yaml
modo: mmc
servidores: 10
lambda: 8
mu: 1
clientes: 8000
```
:::

:::figura[Propiedad de la fila única: cada cajero con su propia fila es una M/M/1 con λ = 0.8 y μ = 1, y el tiempo medio en el sistema sube a 5 minutos.]{componente="QueueSimulator"}
```yaml
modo: mm1
lambda: 0.8
mu: 1
clientes: 4000
```
:::

## Errores comunes

- **Pensar que $c$ servidores lentos equivalen a uno $c$ veces más rápido.** Un solo servidor con $\mu = 3$ da $W = 1.67$, menor que el $W = 2.08$ de tres servidores con $\mu = 1$, aunque su fila sea más larga.
- **Dimensionar con la utilización.** Con 80 % de utilización, tres cajeros dejan esperar a 65 % de los clientes; diez agentes, solo a 41 %.
- **Usar $\rho = \lambda/\mu$ como utilización.** Con varios servidores la utilización de cada uno es $\lambda/(c\mu)$.

:::figura[Error común: tres lentos contra uno rápido. Un solo cajero tres veces más rápido (μ = 3, λ = 2.4) da tiempo medio en el sistema de 1.67 minutos, aunque los clientes esperan más en la fila.]{componente="QueueSimulator"}
```yaml
modo: mm1
lambda: 2.4
mu: 3
clientes: 6000
```
:::

## Conexiones

Generaliza la [[cola-mm1]] a varios servidores y es un [[procesos-de-nacimiento-y-muerte|proceso de nacimiento y muerte]] con tasas de muerte que dependen del estado. Su condición de estabilidad se estudia en [[utilizacion-y-estabilidad-del-sistema]] y con $c$ infinito se convierte en la [[cola-mm-infinito]]. La [[ley-de-little]] da $L$ a partir de $W$, y las [[redes-de-colas-de-jackson]] combinan varias estaciones M/M/c.

## Formulario

:::formula[Tasas del proceso]
$$
\lambda_n = \lambda, \qquad \mu_n = \min(n, c)\,\mu
$$

- $\lambda_n$, $\mu_n$: tasas de llegada y de salida con $n$ clientes.
- $\lambda$: tasa de llegadas; $\mu$: tasa de cada servidor.
- $c$: número de servidores; $n$: clientes en el sistema.
:::

:::formula[Utilización y carga]
$$
\rho = \frac{\lambda}{c\mu} < 1, \qquad a = \frac{\lambda}{\mu}
$$

- $\rho$: utilización de cada servidor.
- $a$: carga ofrecida, número medio de servidores ocupados.
- $\lambda$, $\mu$, $c$: llegadas, servicio por servidor y número de servidores.
:::

:::formula[Erlang C]
$$
C(c, a) = \frac{\frac{a^c}{c!}\frac{c}{c - a}}{\sum_{k=0}^{c-1}\frac{a^k}{k!} + \frac{a^c}{c!}\frac{c}{c - a}}
$$

- $C(c, a)$: probabilidad de esperar.
- $a$: carga ofrecida; $c$: servidores.
- $k$: índice de la suma; $k!$, $c!$: factoriales.
:::

:::formula[Medidas de desempeño]
$$
W_q = \frac{C(c, a)}{c\mu - \lambda}, \quad L_q = \lambda W_q, \quad W = W_q + \frac{1}{\mu}, \quad L = \lambda W
$$

- $W_q$, $W$: tiempo medio en la fila y en el sistema.
- $L_q$, $L$: número medio en la fila y en el sistema.
- $1/\mu$: duración media de un servicio.
:::
