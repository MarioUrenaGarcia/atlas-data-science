---
id: notacion-de-kendall
titulo: Notación de Kendall
titulo_en: Kendall's notation
alias:
  - notación A/S/c
  - notación A/S/c/K
  - clasificación de colas
modulo: 10
submodulo: '10.5'
orden: 1
nivel: intermedio
prerrequisitos:
  - proceso-de-poisson
  - distribucion-exponencial
etiquetas:
  - teoría de colas
  - modelos de colas
  - llegadas y servicio
  - capacidad
resumen: >
  Código A/S/c/K que describe una cola: la ley de los tiempos entre llegadas, la ley del servicio, el
  número de servidores y la capacidad total del sistema.
formula: 'A/S/c/K, \qquad A, S \in \{M, D, E_k, H, G\}'
visualizacion:
  componente: QueueSimulator
  parametros:
    modo: kendall
    llegadas: M
    servicio: M
    servidores: 1
    capacidad: sin-limite
    lambda: 0.8
    mu: 1
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

Una farmacia de barrio con un solo mostrador, una ventanilla de banco con tres cajeros y un taller con espacio para cinco autos son sistemas distintos, pero todos tienen los mismos ingredientes: clientes que llegan de alguna manera, un servicio que dura algo, cierto número de personas atendiendo y, a veces, un límite de lugar. Para comparar modelos sin describirlos con párrafos, David Kendall propuso un código corto que resume esos ingredientes.

El código A/S/c/K se lee de izquierda a derecha. La primera letra dice cómo son los tiempos entre llegadas; la segunda, cómo son los tiempos de servicio; el número c es la cantidad de servidores, y K, cuando aparece, es la capacidad total: cuántos clientes caben en el sistema contando a los que están siendo atendidos. La letra M, por Markov, indica tiempos exponenciales; D, tiempos constantes; E con un subíndice, tiempos Erlang; H, hiperexponenciales, y G, una ley cualquiera.

Así, M/M/1 es la farmacia con llegadas de Poisson, servicio exponencial y un mostrador; M/D/3 es una ventanilla con tres cajeros que tardan siempre lo mismo, y M/M/1/5 es el taller en el que el sexto auto ya no encuentra lugar y se va. El código no solo nombra el modelo: dice qué fórmulas se pueden usar y cuáles no.

## Definición

:::definicion[Notación de Kendall]
Una cola se describe con el código
$$
A/S/c/K,
$$
donde $A$ es la ley de los tiempos entre llegadas, $S$ la ley de los tiempos de servicio, $c \ge 1$ el número de servidores en paralelo y $K \ge c$ la capacidad total del sistema (en servicio más en espera). Si se omite $K$, la capacidad es ilimitada. Las letras usuales son $M$ (exponencial), $D$ (determinista), $E_k$ (Erlang de $k$ fases), $H$ (hiperexponencial) y $G$ (general).
:::

Se supone además, salvo que se diga otra cosa, que los tiempos entre llegadas son independientes entre sí, que los servicios son independientes entre sí y de las llegadas, y que la disciplina es primero en llegar, primero en ser atendido. Un cliente que llega con el sistema lleno, es decir, con $K$ clientes dentro, se pierde.

:::nota[Qué significa cada símbolo]
- $A$: ley de los tiempos entre llegadas consecutivas.
- $S$: ley de los tiempos de servicio.
- $c$: número de servidores que atienden en paralelo.
- $K$: capacidad total del sistema, contando a los que están en servicio.
- $M$: tiempos exponenciales; las llegadas forman un proceso de Poisson.
- $D$: tiempos constantes.
- $E_k$: tiempos Erlang, suma de $k$ exponenciales.
- $H$: tiempos hiperexponenciales, mezcla de exponenciales con medias distintas.
- $G$: ley general, cualquier distribución positiva.
:::

## Cómo usar la visualización

La escena muestra la fila: las personas que esperan, cada servidor con la persona que atiende y una barra con el avance de su servicio. Abajo, la primera gráfica es el número de clientes en el sistema a lo largo del tiempo y la segunda, la fracción del tiempo con cada número de clientes, comparada con la teoría cuando el modelo tiene fórmula. El encabezado escribe el código de Kendall del modelo elegido.

Los controles cambian la letra de las llegadas, la del servicio, el número de servidores, la capacidad y las tasas.

Experimentos sugeridos:

- Con M/M/1, compara el número medio simulado con el teórico, 4.
- Cambia el servicio a D y observa que la fila se acorta aunque la tasa de servicio sea la misma.
- Pon la capacidad en 5 y observa cómo aparecen clientes rechazados.

## Ejemplo

Un taller mecánico recibe autos como un proceso de Poisson con tasa $\lambda = 0.8$ por hora, cada reparación dura un tiempo exponencial de media una hora ($\mu = 1$) y solo hay espacio para 5 autos, contando el que se repara.

1. El código es M/M/1/5: llegadas de Poisson, servicio exponencial, un mecánico, capacidad 5.
2. Sin el límite, la cola sería M/M/1 con $\rho = 0.8$ y número medio $L = 4$.
3. Con el límite, la probabilidad de encontrar el taller lleno es $\pi_5 = \frac{(1 - \rho)\rho^5}{1 - \rho^6} = \frac{0.2 \times 0.328}{0.738} = 0.089$.
4. Uno de cada 11 autos, aproximadamente, se va sin ser atendido; la tasa efectiva de entrada es $0.8 \times (1 - 0.089) = 0.729$.
5. El número medio en el taller baja a 1.87, porque los autos que sobrarían se pierden.

:::figura[El ejemplo del taller M/M/1/5: cerca de 9 % de los autos encuentran el taller lleno y se van.]{componente="QueueSimulator"}
```yaml
modo: kendall
llegadas: M
servicio: M
servidores: 1
capacidad: '5'
lambda: 0.8
mu: 1
```
:::

## Propiedades

- **El código fija las herramientas.** M/M/c y M/M/c/K se resuelven como procesos de nacimiento y muerte; M/G/1 tiene la fórmula de Pollaczek-Khinchine; G/G/c en general solo admite aproximaciones o simulación.
- **La variabilidad importa.** Con las mismas tasas, M/D/1 tiene la mitad de espera en la fila que M/M/1.
- **Capacidad y pérdida.** Con $K$ finito siempre hay régimen estacionario, aun con $\rho \ge 1$, porque los clientes que sobran se pierden.
- **Extensiones.** Se agregan campos para la población que genera clientes y la disciplina de servicio (por ejemplo, prioridades), pero el núcleo A/S/c/K es el más usado.

:::figura[Propiedad de la variabilidad: una ventanilla M/D/1 con λ = 0.8 y μ = 1 tiene espera media en la fila de 2, la mitad que M/M/1.]{componente="QueueSimulator"}
```yaml
modo: kendall
llegadas: M
servicio: D
servidores: 1
capacidad: sin-limite
lambda: 0.8
mu: 1
```
:::

## Errores comunes

- **Confundir K con el tamaño de la fila.** $K$ cuenta también a los clientes en servicio: en M/M/2/3 solo cabe una persona esperando.
- **Leer M como "media".** La M viene de Markov: indica tiempos exponenciales, sin memoria.
- **Aplicar fórmulas de M/M/1 a cualquier cola.** Si el servicio no es exponencial o hay varios servidores, las fórmulas cambian.

:::figura[Error común: K no es la fila. En una caseta de cobro M/M/2/3 con dos cajeros, solo una persona puede esperar; la siguiente se rechaza.]{componente="QueueSimulator"}
```yaml
modo: kendall
llegadas: M
servicio: M
servidores: 2
capacidad: '3'
lambda: 1.8
mu: 1
```
:::

## Conexiones

Las letras describen leyes conocidas: $M$ es la [[distribucion-exponencial]], que hace de las llegadas un [[proceso-de-poisson]], y $E_k$ es la [[distribucion-de-erlang]]. Los modelos [[cola-mm1]], [[cola-mmc]] y [[cola-mm-infinito]] son los casos markovianos, que se resuelven como [[procesos-de-nacimiento-y-muerte]], y [[cola-mg1-y-formula-de-pollaczek-khinchine|M/G/1]] es el primer caso con servicio general.

## Formulario

:::formula[Código de Kendall]
$$
A/S/c/K
$$

- $A$: ley de los tiempos entre llegadas.
- $S$: ley de los tiempos de servicio.
- $c$: número de servidores.
- $K$: capacidad total del sistema; si se omite, es ilimitada.
:::

:::formula[Letras usuales]
$$
A, S \in \{M, D, E_k, H, G\}
$$

- $M$: exponencial (Markov).
- $D$: determinista.
- $E_k$: Erlang de $k$ fases.
- $H$: hiperexponencial.
- $G$: general.
:::

:::formula[Pérdida en M/M/1/K]
$$
\pi_K = \frac{(1 - \rho)\,\rho^K}{1 - \rho^{K+1}}, \qquad \lambda_{\text{ef}} = \lambda(1 - \pi_K)
$$

- $\pi_K$: probabilidad de encontrar el sistema lleno.
- $\rho = \lambda/\mu$: cociente entre la tasa de llegadas y la de servicio, distinto de 1.
- $K$: capacidad.
- $\lambda_{\text{ef}}$: tasa de clientes que sí entran.
- $\lambda$, $\mu$: tasas de llegadas y de servicio.
:::
