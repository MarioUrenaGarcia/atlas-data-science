---
id: simulacion-de-eventos-discretos
titulo: Simulación de eventos discretos
titulo_en: Discrete-event simulation
alias:
  - simulación por eventos
  - calendario de eventos
  - lista de eventos futuros
modulo: 10
submodulo: '10.9'
orden: 1
nivel: intermedio
prerrequisitos:
  - cola-mm1
  - muestreo-por-transformada-inversa
etiquetas:
  - simulación
  - eventos discretos
  - reloj de simulación
  - colas
resumen: >
  Método que simula un sistema saltando de un evento al siguiente: el reloj avanza al evento más próximo
  del calendario, se actualiza el estado y se programan los eventos que éste provoca.
formula: 't \leftarrow \min\{\text{tiempos del calendario}\}, \qquad \bar N(T) = \frac{1}{T}\sum_{k} N_k\,(t_{k+1} - t_k)'
visualizacion:
  componente: SimulationLab
  parametros:
    modo: eventos
    lambda: 1
    mu: 1.25
    servidores: 1
    clientes: 20
referencias:
  - clave: ross-procesos
publicado: true
---

## Intuición

Para estimar cuánto esperan los clientes de una barbería no hace falta simular cada segundo del día. Entre la llegada de un cliente y el siguiente acontecimiento, nada cambia: el barbero sigue cortando, la fila sigue igual. Lo único que importa son los instantes en que algo cambia, los eventos: una llegada, un fin de servicio.

La simulación de eventos discretos aprovecha esto. Lleva un reloj y un calendario con los eventos ya programados, cada uno con su hora. En cada paso toma el evento más próximo, adelanta el reloj hasta su hora, cambia el estado (un cliente más en la fila, un barbero que se libera) y agrega al calendario los eventos que este provoca: cada llegada programa la siguiente llegada y, si el barbero estaba libre, el fin de su servicio.

Como el estado es constante entre eventos, los promedios de tiempo se calculan exactamente: el número de clientes por la duración del intervalo, sumado sobre todos los intervalos. Este esquema simula colas, inventarios, redes de transporte y fábricas, y es la base del software de simulación industrial.

## Definición

:::definicion[Simulación de eventos discretos]
Un modelo de eventos discretos se describe por un estado $X$ que solo cambia en instantes aislados, un reloj $t$ y un calendario $\mathcal{C}$ de eventos pendientes con sus tiempos. El algoritmo repite:

1. Tomar el evento $e$ de menor tiempo $t_e$ en $\mathcal{C}$ y quitarlo.
2. Acumular las estadísticas del intervalo $[t, t_e)$ con el estado actual y hacer $t \leftarrow t_e$.
3. Actualizar el estado según el tipo de $e$.
4. Programar en $\mathcal{C}$ los eventos nuevos que provoca $e$, con tiempos generados a partir de sus leyes.

Termina cuando el calendario se vacía o se alcanza un tiempo o número de eventos fijado.
:::

El promedio temporal de una cantidad $N$ que vale $N_k$ entre los eventos $t_k$ y $t_{k+1}$ es exactamente $\bar N(T) = \frac{1}{T}\sum_k N_k\,(t_{k+1} - t_k)$.

:::nota[Qué significa cada símbolo]
- $X$: estado del sistema, por ejemplo clientes en fila y servidores ocupados.
- $t$: reloj de la simulación.
- $\mathcal{C}$: calendario o lista de eventos futuros.
- $e$: evento; $t_e$: su tiempo.
- $t_k$: instante del evento $k$.
- $N_k$: valor de la cantidad que se promedia entre $t_k$ y $t_{k+1}$.
- $T$: tiempo total simulado.
- $\bar N(T)$: promedio temporal de $N$ hasta $T$.
:::

## Cómo usar la visualización

Cada paso procesa un evento. La escena muestra la fila y al barbero con el cliente en servicio; la tabla es el calendario de eventos pendientes, con el próximo resaltado. La gráfica sigue el número de clientes en el sistema hasta el reloj, marcado con una línea punteada. El encabezado dice qué evento ocurrió, cómo cambió el número de clientes y cuánto área agregó el intervalo.

La barra de pasos permite avanzar, retroceder o saltar a cualquier evento; los controles fijan las tasas de llegada y de servicio y el número de servidores.

Experimentos sugeridos:

- Avanza paso a paso y verifica que el reloj siempre salta al primer evento de la tabla.
- Observa que cada llegada programa la siguiente llegada, y que solo programa un fin de servicio si hay un servidor libre.
- Compara el promedio temporal de $N(t)$ al final con el valor teórico de M/M/1, $\rho/(1 - \rho) = 4$, y nota que con 20 clientes aún está lejos.

## Ejemplo

En la barbería llegan clientes en $t = 0.8$, $1.5$ y $3.1$, con servicios de $1.2$, $0.5$ y $0.9$ minutos.

1. Calendario inicial: llegada en 0.8. El reloj salta a 0.8; el barbero está libre, así que se programa el fin de servicio en $0.8 + 1.2 = 2.0$ y la siguiente llegada en 1.5.
2. Reloj a 1.5: llega el segundo cliente y espera; $N = 2$.
3. Reloj a 2.0: sale el primero, el segundo empieza y se programa su salida en $2.0 + 0.5 = 2.5$.
4. Reloj a 2.5: sale el segundo; reloj a 3.1: llega el tercero y se programa su salida en 4.0; reloj a 4.0: sale.
5. Área bajo $N(t)$: $1 \times 0.7 + 2 \times 0.5 + 1 \times 0.5 + 1 \times 0.9 = 3.1$, así que $\bar N(4) = 3.1/4 = 0.775$; la suma de los tiempos en el sistema, $1.2 + 1.0 + 0.9$, también es 3.1.

:::figura[El ejemplo de la barbería con 20 clientes: cada paso es un evento, el reloj salta al primero del calendario y el área bajo N(t) crece por intervalos.]{componente="SimulationLab"}
```yaml
modo: eventos
lambda: 1
mu: 1.25
servidores: 1
clientes: 20
```
:::

## Propiedades

- **Exactitud entre eventos.** Los promedios temporales se calculan sin error de discretización, porque el estado es constante entre eventos.
- **Costo proporcional a los eventos.** El trabajo depende del número de eventos, no de la duración simulada; con un calendario en montículo cada evento cuesta $O(\log m)$, con $m$ eventos pendientes.
- **Variables aleatorias por transformada.** Los tiempos de llegada y de servicio se generan con números pseudoaleatorios, por ejemplo $-\log(U)/\lambda$ para una exponencial.
- **Identidad de Little en la muestra.** Si el sistema empieza y termina vacío, el área bajo $N(t)$ es la suma de los tiempos en el sistema.

:::figura[Propiedad de exactitud con varios servidores: en una barbería con dos barberos (λ = 2, μ = 1.25), cada salida libera un barbero y el siguiente cliente de la fila empieza sin perder tiempo.]{componente="SimulationLab"}
```yaml
modo: eventos
lambda: 2
mu: 1.25
servidores: 2
clientes: 25
```
:::

## Errores comunes

- **Simular con un paso de tiempo fijo.** Un paso fijo desperdicia trabajo cuando no pasa nada y pierde el orden de eventos cercanos cuando pasan varios a la vez.
- **Olvidar programar el siguiente evento.** Cada llegada debe programar la siguiente; si no, la simulación se detiene.
- **Sacar conclusiones de una corrida corta.** Unas decenas de eventos están dominadas por el estado inicial y el azar; se necesitan corridas largas o varias réplicas.

:::figura[Error común: eventos muy juntos. En una caseta con λ = 2.5 y μ = 3, muchos eventos ocurren en fracciones de minuto; un paso fijo de un minuto los mezclaría, mientras el reloj de eventos los ordena.]{componente="SimulationLab"}
```yaml
modo: eventos
lambda: 2.5
mu: 3
servidores: 1
clientes: 30
```
:::

## Conexiones

Simula modelos como la [[cola-mm1]] y la [[cola-mmc]] generando tiempos con [[muestreo-por-transformada-inversa]] a partir de [[generadores-de-numeros-pseudoaleatorios]]. Sus promedios temporales cumplen la [[ley-de-little]], y el [[analisis-de-salida-de-simulaciones]] decide cuánto simular y cómo construir intervalos. El [[algoritmo-de-gillespie]] es una simulación de eventos para sistemas de reacciones.

## Formulario

:::formula[Avance del reloj]
$$
t \leftarrow t_e = \min\{\text{tiempos de } \mathcal{C}\}
$$

- $t$: reloj de la simulación.
- $t_e$: tiempo del evento más próximo.
- $\mathcal{C}$: calendario de eventos pendientes.
:::

:::formula[Promedio temporal exacto]
$$
\bar N(T) = \frac{1}{T}\sum_{k} N_k\,(t_{k+1} - t_k)
$$

- $\bar N(T)$: promedio de $N$ hasta el tiempo $T$.
- $N_k$: valor de $N$ entre los eventos $k$ y $k + 1$.
- $t_k$, $t_{k+1}$: instantes de esos eventos.
:::

:::formula[Tiempo exponencial por transformada inversa]
$$
\tau = -\frac{\log U}{\lambda}
$$

- $\tau$: tiempo hasta el siguiente evento de tasa $\lambda$.
- $U$: número uniforme en $(0, 1)$.
- $\log$: logaritmo natural.
:::
