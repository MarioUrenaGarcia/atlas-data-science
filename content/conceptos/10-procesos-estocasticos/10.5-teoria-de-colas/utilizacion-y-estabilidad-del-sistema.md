---
id: utilizacion-y-estabilidad-del-sistema
titulo: Utilización y estabilidad del sistema
titulo_en: Utilization and stability of a queue
alias:
  - intensidad de tráfico
  - condición de estabilidad
  - factor de utilización
modulo: 10
submodulo: '10.5'
orden: 7
nivel: intermedio
prerrequisitos:
  - cola-mmc
  - recurrencia-positiva-y-nula
etiquetas:
  - teoría de colas
  - utilización
  - estabilidad
  - saturación
resumen: >
  La utilización ρ = λ/(cμ) es la fracción del tiempo que cada servidor trabaja. Si ρ < 1 la cola tiene
  régimen estacionario; si ρ > 1 crece sin límite a razón de λ - cμ.
formula: '\rho = \frac{\lambda}{c\mu}, \qquad \rho < 1 \iff \text{régimen estacionario}, \qquad N(t) \approx (\lambda - c\mu)\,t \ (\rho > 1)'
visualizacion:
  componente: QueueSimulator
  parametros:
    modo: estabilidad
    lambda: 1.1
    mu: 1
    servidores: 1
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

Una línea de atención telefónica tiene un agente que resuelve en promedio una llamada por minuto. Si entran 1.1 llamadas por minuto, el agente no alcanza: por cada diez minutos se acumula, en promedio, una llamada sin atender, y la fila crece sin parar. Agregar un segundo agente cambia todo: ahora pueden atender dos por minuto y la fila se estabiliza.

La utilización $\rho$ es el cociente entre lo que llega y lo que el sistema puede atender. Si es menor que 1, los servidores alcanzan y la cola tiene un comportamiento de largo plazo: el número de clientes fluctúa alrededor de un promedio finito. Si es mayor que 1, la cola crece aproximadamente en línea recta, con pendiente igual al exceso de llegadas sobre la capacidad.

El caso frontera, $\rho = 1$, engaña: parece que el sistema alcanza justo, pero la fila tampoco se estabiliza. El servidor nunca puede recuperar el tiempo que pierde cuando está desocupado, y el número de clientes vaga sin un promedio finito, creciendo como la raíz del tiempo. Por eso los sistemas reales se diseñan con utilización claramente menor que 1.

## Definición

:::definicion[Utilización]
En una cola con llegadas de tasa $\lambda$ y $c$ servidores con tasa $\mu$ cada uno, la utilización o intensidad de tráfico es
$$
\rho = \frac{\lambda}{c\mu}.
$$
En régimen estacionario es la fracción del tiempo que cada servidor está ocupado.
:::

:::teorema[Estabilidad]
En las colas M/M/c y M/G/1, el número de clientes tiene distribución estacionaria si y solo si $\rho < 1$. Si $\rho > 1$, con probabilidad 1
$$
\lim_{t \to \infty}\frac{N(t)}{t} = \lambda - c\mu > 0,
$$
y si $\rho = 1$ la cadena es recurrente nula: vuelve a vaciarse, pero el tiempo medio entre vaciados es infinito.
:::

:::nota[Qué significa cada símbolo]
- $\rho$: utilización de cada servidor.
- $\lambda$: tasa de llegadas.
- $\mu$: tasa de servicio de un servidor.
- $c$: número de servidores; $c\mu$ es la capacidad de servicio total.
- $N(t)$: número de clientes en el sistema en el instante $t$.
- $\lambda - c\mu$: exceso de llegadas sobre la capacidad, pendiente de crecimiento de la fila.
:::

## Cómo usar la visualización

La escena muestra la fila y los servidores. La gráfica de la izquierda sigue $N(t)$; si $\rho < 1$ se compara con el número medio teórico y, si $\rho \ge 1$, con la recta $(\lambda - c\mu)t$. La de la derecha dibuja el número medio $L$ en función de $\rho$, que crece sin límite al acercarse a 1, con el punto actual marcado. El encabezado escribe $\rho$ y su consecuencia con los números actuales.

Los controles fijan $\lambda$, $\mu$ y el número de servidores.

Experimentos sugeridos:

- Con un agente y $\lambda = 1.1$, verifica que la fila crece sin estabilizarse, con una pendiente del orden de $\lambda - \mu = 0.1$.
- Sube a dos agentes y observa que la fila se estabiliza con $\rho = 0.55$ y $L$ cerca de 1.58.
- Pon $\lambda = \mu = 1$ con un agente y observa una fila que se vacía a veces pero no se estabiliza.

## Ejemplo

La línea telefónica recibe $\lambda = 1.1$ llamadas por minuto y cada agente resuelve $\mu = 1$ por minuto.

1. Con un agente: $\rho = 1.1 > 1$; el sistema es inestable.
2. La fila crece en promedio a razón de $\lambda - \mu = 0.1$ llamadas por minuto: tras una jornada de 8 horas habría unas 48 llamadas acumuladas.
3. Con dos agentes: $\rho = 1.1/2 = 0.55 < 1$; existe régimen estacionario.
4. Número medio en el sistema con dos agentes: $L = 1.58$; tiempo medio $W = L/\lambda = 1.43$ minutos.
5. La fracción del tiempo que cada agente trabaja es 0.55, aunque los clientes casi nunca esperan mucho.

:::figura[El ejemplo de la línea con un agente: ρ = 1.1 y el número de llamadas en el sistema crece cerca de la recta 0.1 t.]{componente="QueueSimulator"}
```yaml
modo: estabilidad
lambda: 1.1
mu: 1
servidores: 1
clientes: 3000
```
:::

## Propiedades

- **Utilización como fracción del tiempo ocupado.** Si $\rho < 1$, cada servidor trabaja una fracción $\rho$ del tiempo; si $\rho \ge 1$, trabaja todo el tiempo.
- **Crecimiento lineal.** Con $\rho > 1$, $N(t) \approx (\lambda - c\mu)t$.
- **Explosión cerca de 1.** En M/M/1, $L = \rho/(1 - \rho)$: pasar de $\rho = 0.9$ a $0.95$ duplica $L$.
- **Caso crítico.** Con $\rho = 1$, $N(t)$ crece como $\sqrt{t}$ y es recurrente nulo.
- **Capacidad finita.** Con capacidad $K$ siempre hay régimen estacionario; el exceso se convierte en clientes rechazados.

:::figura[Propiedad de estabilidad: con dos agentes (λ = 1.1, μ = 1), la utilización baja a 0.55 y el número de llamadas fluctúa alrededor de 1.58.]{componente="QueueSimulator"}
```yaml
modo: estabilidad
lambda: 1.1
mu: 1
servidores: 2
clientes: 3000
```
:::

## Errores comunes

- **Pensar que $\rho = 1$ es suficiente.** Con utilización exactamente 1 la fila no tiene promedio finito.
- **Dimensionar para la demanda media sin margen.** Una utilización de 0.95 ya implica filas muy largas y esperas muy variables.
- **Confundir la utilización con la probabilidad de esperar.** En M/M/c con $c > 1$, la probabilidad de esperar es la de Erlang C, distinta de $\rho$.

:::figura[Error común: ρ = 1 es suficiente. Con un agente y λ = μ = 1, la fila se vacía de vez en cuando, pero crece en tamaño típico como la raíz del tiempo.]{componente="QueueSimulator"}
```yaml
modo: estabilidad
lambda: 1
mu: 1
servidores: 1
clientes: 3000
```
:::

## Conexiones

La condición $\rho < 1$ es la [[recurrencia-positiva-y-nula|recurrencia positiva]] del [[procesos-de-nacimiento-y-muerte|proceso de nacimiento y muerte]] que describe la [[cola-mm1]] y la [[cola-mmc]]. Es necesaria para la [[ley-de-little]] y para la [[cola-mg1-y-formula-de-pollaczek-khinchine|fórmula de Pollaczek-Khinchine]], y en las [[redes-de-colas-de-jackson]] se exige en cada estación. El caso crítico se parece a la [[caminata-aleatoria-simple]] simétrica.

## Formulario

:::formula[Utilización]
$$
\rho = \frac{\lambda}{c\mu}
$$

- $\rho$: fracción del tiempo que cada servidor está ocupado.
- $\lambda$: tasa de llegadas.
- $c$: número de servidores; $\mu$: tasa de cada uno.
:::

:::formula[Condición de estabilidad]
$$
\rho < 1 \iff \lambda < c\mu
$$

- $\lambda$: tasa de llegadas.
- $c\mu$: capacidad de servicio total.
:::

:::formula[Crecimiento sin estabilidad]
$$
\lim_{t \to \infty}\frac{N(t)}{t} = \lambda - c\mu, \qquad \rho > 1
$$

- $N(t)$: clientes en el sistema en el instante $t$.
- $\lambda - c\mu$: exceso de llegadas sobre la capacidad.
:::

:::formula[Explosión en M/M/1]
$$
L = \frac{\rho}{1 - \rho}
$$

- $L$: número medio en el sistema.
- $\rho$: utilización, menor que 1.
:::
