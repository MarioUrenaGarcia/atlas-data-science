---
id: cola-mm-infinito
titulo: Cola M/M/infinito
titulo_en: M/M/infinity queue
alias:
  - cola con infinitos servidores
  - sistema de autoservicio
  - modelo M/G/infinito
modulo: 10
submodulo: '10.5'
orden: 4
nivel: intermedio
prerrequisitos:
  - cola-mm1
etiquetas:
  - teoría de colas
  - infinitos servidores
  - distribución de Poisson
  - insensibilidad
resumen: >
  Sistema en el que cada cliente que llega es atendido de inmediato, sin fila. El número de clientes
  presentes es Poisson con media λ/μ y la fórmula vale para cualquier ley de servicio con esa media.
formula: 'P(N = n) = e^{-\lambda/\mu}\frac{(\lambda/\mu)^n}{n!}, \qquad L = \frac{\lambda}{\mu}, \qquad W = \frac{1}{\mu}'
visualizacion:
  componente: QueueSimulator
  parametros:
    modo: mminf
    servicio: M
    lambda: 3
    mu: 0.5
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

Un servidor de páginas web recibe conexiones de usuarios: cada una se abre, transfiere datos y se cierra, y el servidor atiende todas a la vez sin hacer esperar a nadie. Lo mismo ocurre con las personas dentro de un parque, los autos en una autopista sin tráfico o los pacientes con un tratamiento de varios días. No hay fila; la pregunta es cuántos hay presentes en un momento dado.

La cola M/M/infinito modela estos sistemas: llegadas de Poisson y tantos servidores como hagan falta, de modo que cada cliente empieza su servicio en cuanto llega. El número de clientes presentes es un proceso de nacimiento y muerte con muertes proporcionales al número de clientes, porque cada uno se va por su cuenta.

Su distribución de largo plazo es Poisson con media $\lambda/\mu$: la tasa de llegadas por la duración media de la estancia. Y hay un resultado notable, la insensibilidad: si la duración de la estancia no es exponencial, la distribución sigue siendo Poisson con la misma media. Solo importa la duración media, no la forma de su distribución.

## Definición

:::definicion[Cola M/M/infinito]
Llegadas de Poisson de tasa $\lambda$ y un número ilimitado de servidores, cada uno con servicio exponencial de tasa $\mu$. El número de clientes $N(t)$ es un proceso de nacimiento y muerte con $\lambda_n = \lambda$ y $\mu_n = n\mu$, y su distribución estacionaria es
$$
P(N = n) = e^{-a}\frac{a^n}{n!}, \qquad a = \frac{\lambda}{\mu}.
$$
:::

Para la cola M/G/infinito, con servicios de cualquier ley con media $\mathbb{E}[S]$, la distribución estacionaria es Poisson con media $a = \lambda\,\mathbb{E}[S]$. Si el sistema arranca vacío, $N(t) \sim \text{Poisson}\big(\lambda \int_0^t P(S > u)\,du\big)$.

:::nota[Qué significa cada símbolo]
- $\lambda$: tasa de llegadas.
- $\mu$: tasa de servicio de cada cliente; $1/\mu$ es su estancia media.
- $\lambda_n$, $\mu_n$: tasas de llegada y de salida con $n$ clientes presentes.
- $N$, $N(t)$: número de clientes presentes en régimen estacionario y en el instante $t$.
- $n$: número de clientes; $n!$: factorial.
- $a$: número medio de clientes presentes.
- $S$: duración del servicio; $\mathbb{E}[S]$: su media.
- $P(S > u)$: probabilidad de que un servicio dure más que $u$.
:::

## Cómo usar la visualización

La escena muestra a los clientes atendidos a la vez dentro del sistema, sin fila. La gráfica de la izquierda sigue el número de clientes presentes en el tiempo y la de la derecha compara la fracción del tiempo con $n$ clientes con la distribución de Poisson de media $\lambda/\mu$.

Los controles fijan la ley del servicio, $\lambda$ y $\mu$.

Experimentos sugeridos:

- Verifica que el número medio de conexiones se acerca a 6 y que su distribución sigue a la Poisson.
- Cambia el servicio a D, duración constante, y observa que la distribución no cambia: es la insensibilidad.
- Duplica $\lambda$ y observa que la media se duplica, sin que aparezca ninguna fila.

## Ejemplo

Un servidor web recibe $\lambda = 3$ conexiones por segundo, y cada una dura en promedio $1/\mu = 2$ segundos.

1. Número medio de conexiones abiertas: $L = \lambda/\mu = 3 \times 2 = 6$.
2. Tiempo medio en el sistema: $W = 2$ segundos; no hay espera, $W_q = 0$.
3. Probabilidad de que no haya ninguna conexión abierta: $e^{-6} = 0.0025$.
4. Probabilidad de más de 10 conexiones simultáneas: $P(N > 10) = 0.043$.
5. Si el servidor admite como máximo 12 conexiones, la probabilidad de excederlas es $P(N > 12) = 0.009$; para dimensionar se usa la cola de la Poisson.

:::figura[El ejemplo del servidor web: el número de conexiones abiertas oscila alrededor de 6 y su distribución sigue a la Poisson de media 6.]{componente="QueueSimulator"}
```yaml
modo: mminf
servicio: M
lambda: 3
mu: 0.5
clientes: 6000
```
:::

## Propiedades

- **Distribución de Poisson.** $\mathbb{E}[N] = \operatorname{Var}(N) = \lambda/\mu$.
- **Insensibilidad.** En M/G/infinito la distribución estacionaria solo depende de la media del servicio.
- **Sin espera.** $W_q = 0$ y $W = 1/\mu$; la ley de Little da $L = \lambda W$.
- **Salidas de Poisson.** En régimen estacionario, las salidas forman un proceso de Poisson de tasa $\lambda$.
- **Límite de M/M/c.** Cuando $c$ crece con $\lambda$ y $\mu$ fijos, M/M/c se acerca a M/M/infinito.

:::figura[Propiedad de insensibilidad: un estacionamiento con estancias de duración constante (λ = 3, media 2) tiene el mismo número medio de autos y la misma distribución de Poisson.]{componente="QueueSimulator"}
```yaml
modo: mminf
servicio: D
lambda: 3
mu: 0.5
clientes: 6000
```
:::

## Errores comunes

- **Creer que la forma del servicio cambia la distribución.** Con servicios más variables, la distribución de $N$ en régimen estacionario no cambia; solo cambia cómo se mueve $N(t)$ en el tiempo.
- **Confundir sin espera con sin congestión.** No hay fila, pero el número de clientes presentes puede ser grande y exceder la capacidad física.
- **Usarlo cuando los recursos son limitados.** Si solo hay $c$ servidores y $\lambda/\mu$ se acerca a $c$, la aproximación de infinitos servidores subestima la congestión.

:::figura[Error común: la forma del servicio. Con estancias hiperexponenciales, muy variables (λ = 3, media 2), el número de clientes sigue siendo Poisson de media 6, aunque la trayectoria tiene subidas más largas.]{componente="QueueSimulator"}
```yaml
modo: mminf
servicio: H
lambda: 3
mu: 0.5
clientes: 6000
```
:::

## Conexiones

Es el límite de la [[cola-mmc]] con infinitos servidores y un [[procesos-de-nacimiento-y-muerte|proceso de nacimiento y muerte]] con muertes proporcionales, cuya estacionaria es la [[distribucion-de-poisson]]. Sus llegadas son un [[proceso-de-poisson]], y la [[ley-de-little]] da $L = \lambda W$ de inmediato. Comparte con el [[proceso-de-poisson-no-homogeneo]] la idea de contar eventos que siguen activos en un instante.

## Formulario

:::formula[Distribución estacionaria]
$$
P(N = n) = e^{-a}\frac{a^n}{n!}, \qquad a = \frac{\lambda}{\mu}
$$

- $N$: clientes presentes; $n$: un valor posible; $n!$: factorial.
- $a$: número medio de clientes presentes.
- $\lambda$: tasa de llegadas; $\mu$: tasa de servicio.
:::

:::formula[Medidas de desempeño]
$$
L = \frac{\lambda}{\mu}, \qquad W = \frac{1}{\mu}, \qquad W_q = 0
$$

- $L$: número medio de clientes presentes.
- $W$: tiempo medio en el sistema; $W_q$: espera en la fila.
- $\lambda$, $\mu$: tasas de llegadas y de servicio.
:::

:::formula[Insensibilidad en M/G/infinito]
$$
N \sim \text{Poisson}\big(\lambda\,\mathbb{E}[S]\big)
$$

- $N$: clientes presentes en régimen estacionario.
- $\lambda$: tasa de llegadas.
- $S$: duración del servicio, de cualquier ley; $\mathbb{E}[S]$: su media.
:::

:::formula[Sistema que arranca vacío]
$$
N(t) \sim \text{Poisson}\Big(\lambda\int_0^t P(S > u)\,du\Big)
$$

- $N(t)$: clientes presentes en el instante $t$.
- $P(S > u)$: probabilidad de que un servicio dure más que $u$.
- $u$: variable de integración.
:::
