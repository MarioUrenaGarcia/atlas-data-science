---
id: cola-mm1
titulo: Cola M/M/1
titulo_en: M/M/1 queue
alias:
  - cola de un servidor
  - modelo M/M/1
modulo: 10
submodulo: '10.5'
orden: 2
nivel: intermedio
prerrequisitos:
  - notacion-de-kendall
  - procesos-de-nacimiento-y-muerte
etiquetas:
  - teoría de colas
  - un servidor
  - distribución geométrica
  - tiempos de espera
resumen: >
  Cola con llegadas de Poisson de tasa λ, servicio exponencial de tasa μ y un servidor. Si ρ = λ/μ < 1,
  el número en el sistema es geométrico y L = ρ/(1 - ρ).
formula: 'P(N = n) = (1 - \rho)\rho^n, \qquad L = \frac{\rho}{1 - \rho}, \qquad W = \frac{1}{\mu - \lambda}'
visualizacion:
  componente: QueueSimulator
  parametros:
    modo: mm1
    lambda: 0.8
    mu: 1
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

En la barra de una cafetería, un solo barista prepara las bebidas. Los clientes llegan sin coordinarse, en promedio 48 por hora, y cada bebida tarda en promedio un minuto, con tiempos muy variables: un café americano sale en segundos y un frappé con extras tarda varios minutos. El barista puede atender 60 clientes por hora, más de los 48 que llegan, así que la fila no crece sin límite. Pero tampoco desaparece.

La cola M/M/1 es el modelo de esta situación: llegadas de Poisson, servicio exponencial y un servidor. Su gran ventaja es que el número de clientes en el sistema es una cadena de nacimiento y muerte, con llegadas que suman uno y servicios que restan uno, de modo que todo se calcula con fórmulas cerradas.

El resultado central sorprende a quien lo ve por primera vez: aunque el barista está libre 20 % del tiempo, en promedio hay cuatro clientes en el sistema y cada uno pasa cinco minutos entre que llega y se va. La razón es el azar: hay rachas de llegadas juntas y de pedidos largos que forman filas, y el tiempo libre del barista no se puede guardar para después.

## Definición

:::definicion[Cola M/M/1]
Clientes llegan según un proceso de Poisson de tasa $\lambda$; un único servidor atiende en orden de llegada con tiempos de servicio exponenciales de tasa $\mu$, independientes de las llegadas. El número $N(t)$ de clientes en el sistema es un proceso de nacimiento y muerte con $\lambda_n = \lambda$ y $\mu_n = \mu$ para $n \ge 1$.
:::

Si la intensidad de tráfico $\rho = \lambda/\mu$ cumple $\rho < 1$, existe régimen estacionario y
$$
P(N = n) = (1 - \rho)\rho^n,\quad L = \frac{\rho}{1 - \rho},\quad L_q = \frac{\rho^2}{1 - \rho},\quad W = \frac{1}{\mu - \lambda},\quad W_q = \frac{\rho}{\mu - \lambda}.
$$

:::nota[Qué significa cada símbolo]
- $\lambda$: tasa de llegadas, clientes por unidad de tiempo.
- $\mu$: tasa de servicio, clientes que el servidor atiende por unidad de tiempo; $1/\mu$ es la duración media de un servicio.
- $\rho = \lambda/\mu$: intensidad de tráfico, fracción del tiempo que el servidor está ocupado.
- $N$: número de clientes en el sistema en régimen estacionario; $n$: un valor posible.
- $L$, $L_q$: número medio en el sistema y en la fila.
- $W$, $W_q$: tiempo medio en el sistema y esperando en la fila.
:::

## Cómo usar la visualización

La escena muestra a las personas que esperan y al servidor con el cliente en servicio y una barra con el avance de su atención. La gráfica de la izquierda sigue el número de clientes en el tiempo y la de la derecha compara la fracción del tiempo con $n$ clientes con la distribución geométrica $(1 - \rho)\rho^n$. El panel compara $L$, $W$ y $W_q$ simulados con los teóricos.

Los controles fijan $\lambda$ y $\mu$.

Experimentos sugeridos:

- Con $\lambda = 0.8$ y $\mu = 1$, verifica que el número medio simulado se acerca a 4 y el tiempo medio a 5.
- Sube $\lambda$ a 0.9 y observa que $L$ salta a 9: diez por ciento más de tráfico duplica la fila.
- Iguala $\lambda$ y $\mu$ y observa que la fila deja de estabilizarse.

## Ejemplo

En la cafetería llegan $\lambda = 0.8$ clientes por minuto y el barista atiende a $\mu = 1$ por minuto.

1. Intensidad de tráfico: $\rho = 0.8/1 = 0.8$; el barista trabaja 80 % del tiempo.
2. Número medio en el sistema: $L = 0.8/0.2 = 4$ clientes; en la fila, $L_q = 0.64/0.2 = 3.2$.
3. Tiempo medio en el sistema: $W = 1/(1 - 0.8) = 5$ minutos, de los cuales $W_q = 0.8/0.2 = 4$ son de espera.
4. Probabilidad de llegar y no esperar: $P(N = 0) = 1 - \rho = 0.2$.
5. Probabilidad de encontrar 5 o más clientes: $P(N \ge 5) = \rho^5 = 0.33$.

:::figura[El ejemplo de la cafetería: con ρ = 0.8, el número medio simulado se acerca a 4 y la fracción del tiempo con n clientes sigue la geométrica 0.2 × 0.8ⁿ.]{componente="QueueSimulator"}
```yaml
modo: mm1
lambda: 0.8
mu: 1
clientes: 4000
semilla: 20
```
:::

## Propiedades

- **Distribución geométrica.** $P(N \ge n) = \rho^n$: la probabilidad de una fila larga decae geométricamente.
- **Tiempo en el sistema exponencial.** $W \sim \operatorname{Exp}(\mu - \lambda)$, de modo que $P(\text{tiempo} > t) = e^{-(\mu - \lambda)t}$.
- **Ley de Little.** $L = \lambda W$ y $L_q = \lambda W_q$ se cumplen con las fórmulas anteriores.
- **Crecimiento cerca de la saturación.** $L = \rho/(1 - \rho)$ crece sin límite cuando $\rho \to 1$.
- **Salidas de Poisson.** En régimen estacionario, las salidas también forman un proceso de Poisson de tasa $\lambda$ (teorema de Burke).

:::figura[Propiedad de la distribución geométrica: una caseta de información con λ = 0.5 y μ = 1 pasa la mitad del tiempo vacía y tiene en promedio 1 persona.]{componente="QueueSimulator"}
```yaml
modo: mm1
lambda: 0.5
mu: 1
clientes: 4000
```
:::

## Errores comunes

- **Pensar que 80 % de utilización deja fila corta.** Con $\rho = 0.8$ ya hay 4 clientes en promedio, y con $\rho = 0.9$ hay 9.
- **Usar $1/\mu$ como tiempo de espera.** El tiempo medio en el sistema es $1/(\mu - \lambda)$, mucho mayor que la duración media del servicio cuando $\rho$ es grande.
- **Aplicarla con servicio poco variable.** Si los servicios son casi constantes, M/M/1 sobrestima la espera; el modelo adecuado es M/D/1 o M/G/1.

:::figura[Error común: utilización alta con fila corta. Con λ = 0.9 y μ = 1, una ventanilla de trámites tiene 9 personas en promedio y cada una tarda 10 minutos en salir.]{componente="QueueSimulator"}
```yaml
modo: mm1
lambda: 0.9
mu: 1
clientes: 6000
semilla: 19
```
:::

## Conexiones

Es el caso más simple descrito por la [[notacion-de-kendall]] y un [[procesos-de-nacimiento-y-muerte|proceso de nacimiento y muerte]] con tasas constantes, cuya estacionaria es la [[distribucion-geometrica]]. Sus llegadas son un [[proceso-de-poisson]] y sus servicios siguen la [[distribucion-exponencial]]. La [[ley-de-little]] relaciona $L$ y $W$, la [[utilizacion-y-estabilidad-del-sistema|condición de estabilidad]] es $\rho < 1$ y la [[cola-mmc]] generaliza a varios servidores.

## Formulario

:::formula[Intensidad de tráfico]
$$
\rho = \frac{\lambda}{\mu} < 1
$$

- $\rho$: fracción del tiempo que el servidor está ocupado.
- $\lambda$: tasa de llegadas.
- $\mu$: tasa de servicio.
:::

:::formula[Distribución estacionaria]
$$
P(N = n) = (1 - \rho)\rho^n, \qquad P(N \ge n) = \rho^n
$$

- $N$: número de clientes en el sistema.
- $n$: número de clientes, $n = 0, 1, 2, \dots$
- $\rho$: intensidad de tráfico.
:::

:::formula[Medidas de desempeño]
$$
L = \frac{\rho}{1 - \rho}, \quad L_q = \frac{\rho^2}{1 - \rho}, \quad W = \frac{1}{\mu - \lambda}, \quad W_q = \frac{\rho}{\mu - \lambda}
$$

- $L$, $L_q$: número medio en el sistema y en la fila.
- $W$, $W_q$: tiempo medio en el sistema y en la fila.
- $\rho$: intensidad de tráfico; $\lambda$, $\mu$: tasas de llegadas y de servicio.
:::

:::formula[Tiempo en el sistema]
$$
P(T > t) = e^{-(\mu - \lambda)t}
$$

- $T$: tiempo que un cliente pasa en el sistema.
- $t$: tiempo.
- $\mu - \lambda$: tasa de la exponencial que sigue $T$.
:::
