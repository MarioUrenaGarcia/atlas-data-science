---
id: redes-de-colas-de-jackson
titulo: Redes de colas de Jackson
titulo_en: Jackson networks
alias:
  - red de Jackson
  - teorema de Jackson
  - redes abiertas de colas
modulo: 10
submodulo: '10.5'
orden: 8
nivel: avanzado
prerrequisitos:
  - cola-mmc
  - ley-de-little
etiquetas:
  - teoría de colas
  - redes de colas
  - ecuaciones de tráfico
  - forma producto
resumen: >
  Red de estaciones M/M/c con enrutamiento probabilístico. Las ecuaciones de tráfico dan la tasa total
  de cada estación y, si todas son estables, cada una se comporta como una M/M/c independiente.
formula: '\lambda_j = \gamma_j + \sum_i \lambda_i P_{ij}, \qquad P(N_1 = n_1, \dots, N_k = n_k) = \prod_{j=1}^{k} P_j(n_j)'
visualizacion:
  componente: QueueSimulator
  parametros:
    modo: jackson
    red: clinica
    lambda: 1
    retorno: 0.5
referencias:
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

En una clínica, cada paciente pasa por recepción y después a consulta. De la consulta, 40 % de los pacientes son enviados al laboratorio, y de ellos la mitad vuelve a consulta con sus resultados; los demás se van. Cada etapa es una cola con sus propios servidores, y los pacientes se mueven entre ellas según probabilidades. Es una red de colas.

Analizar una red parece complicado: lo que entra a una estación depende de lo que sale de otras, y con retornos hay clientes que pasan dos veces por la misma. El primer paso es contable: en régimen estacionario, lo que entra a cada estación por unidad de tiempo es lo que llega de fuera más lo que le envían las demás. Esas son las ecuaciones de tráfico, un sistema lineal.

El segundo paso es el teorema de Jackson, sorprendente: si las llegadas externas son de Poisson, los servicios exponenciales y el enrutamiento probabilístico, entonces cada estación se comporta como una cola M/M/c aislada con la tasa total que dan las ecuaciones de tráfico, y las estaciones son independientes entre sí en un instante dado. La red se resuelve estación por estación.

## Definición

:::definicion[Red abierta de Jackson]
Una red de $k$ estaciones en la que la estación $j$ tiene $c_j$ servidores exponenciales de tasa $\mu_j$, recibe llegadas externas de Poisson de tasa $\gamma_j$ y, al terminar el servicio en $i$, un cliente pasa a $j$ con probabilidad $P_{ij}$ o sale de la red con probabilidad $1 - \sum_j P_{ij}$. La red es abierta si todo cliente sale tarde o temprano.
:::

:::teorema[Teorema de Jackson]
Sean $\lambda_j$ las soluciones de las ecuaciones de tráfico
$$
\lambda_j = \gamma_j + \sum_{i=1}^{k} \lambda_i P_{ij}, \qquad j = 1, \dots, k.
$$
Si $\rho_j = \lambda_j/(c_j\mu_j) < 1$ para toda $j$, la distribución estacionaria del vector de números de clientes es el producto
$$
P(N_1 = n_1, \dots, N_k = n_k) = \prod_{j=1}^{k} P_j(n_j),
$$
donde $P_j$ es la distribución estacionaria de una cola M/M/$c_j$ con llegadas de tasa $\lambda_j$ y servicio de tasa $\mu_j$.
:::

:::nota[Qué significa cada símbolo]
- $k$: número de estaciones; $i$, $j$: índices de estación.
- $c_j$: servidores de la estación $j$; $\mu_j$: tasa de cada uno.
- $\gamma_j$: tasa de llegadas externas a la estación $j$.
- $P_{ij}$: probabilidad de pasar de $i$ a $j$ al terminar el servicio.
- $\lambda_j$: tasa total de llegadas a la estación $j$, externas más internas.
- $\rho_j$: utilización de la estación $j$.
- $N_j$: número de clientes en la estación $j$; $n_j$: un valor posible.
- $P_j(n)$: distribución estacionaria de la M/M/$c_j$ equivalente.
:::

## Cómo usar la visualización

La escena muestra las estaciones como cajas con sus servidores y pacientes en espera; las flechas llevan las probabilidades de enrutamiento, los arcos de arriba son retornos y las flechas de abajo, salidas de la red. El encabezado resuelve las ecuaciones de tráfico con los números actuales. Las barras comparan el número medio simulado en cada estación con el que da el teorema de Jackson.

Los controles eligen la red, la tasa de llegadas externas y la probabilidad de retorno.

Experimentos sugeridos:

- En la clínica, verifica que la tasa simulada de llegadas a consulta se acerca a 1.25, aunque solo entra un paciente por minuto.
- Sube la probabilidad de retorno a 0.9 y observa cómo se congestiona la consulta.
- Cambia a la línea de dos estaciones y verifica que cada una tiene el número medio de una M/M/1 aislada.

## Ejemplo

En la clínica llegan $\gamma = 1$ pacientes por minuto a recepción ($\mu = 2$, un servidor). Consulta tiene dos médicos ($\mu = 0.9$ cada uno) y laboratorio un técnico ($\mu = 1.5$). De consulta pasa 40 % al laboratorio y del laboratorio vuelve a consulta la mitad.

1. Ecuaciones de tráfico: $\lambda_R = 1$, $\lambda_C = \lambda_R + 0.5\,\lambda_L$, $\lambda_L = 0.4\,\lambda_C$.
2. Sustituyendo: $\lambda_C = 1 + 0.2\,\lambda_C$, así que $\lambda_C = 1.25$ y $\lambda_L = 0.5$.
3. Utilizaciones: $\rho_R = 0.5$, $\rho_C = 1.25/1.8 = 0.694$ y $\rho_L = 0.333$; todas menores que 1.
4. Números medios como colas aisladas: $L_R = 1$ (M/M/1), $L_C = 2.68$ (M/M/2) y $L_L = 0.5$ (M/M/1).
5. Total en la red: $L = 4.18$; por la ley de Little, cada paciente pasa en promedio $W = 4.18/1 = 4.18$ minutos en la clínica.

:::figura[El ejemplo de la clínica: la tasa de llegadas a consulta se acerca a 1.25 y los números medios simulados de cada estación, a 1, 2.68 y 0.5.]{componente="QueueSimulator"}
```yaml
modo: jackson
red: clinica
lambda: 1
retorno: 0.5
clientes: 6000
```
:::

## Propiedades

- **Forma producto.** En un instante dado, los números de clientes de las estaciones son independientes.
- **Las llegadas internas no son de Poisson.** Con retornos, el flujo que entra a una estación no es un proceso de Poisson; aun así, la distribución estacionaria es la de una M/M/c.
- **Ley de Little en la red.** El tiempo medio en la red es $W = \sum_j L_j / \sum_j \gamma_j$.
- **Visitas.** El número medio de visitas a la estación $j$ por cliente es $\lambda_j / \sum_i \gamma_i$.
- **Estaciones en serie.** Sin retornos, una línea de estaciones M/M/1 se resuelve como colas independientes con la misma tasa $\gamma$.

:::figura[Propiedad de estaciones en serie: en una línea con corte (μ = 1.5) y pintura (μ = 1.2) que recibe 0.9 piezas por minuto, los números medios son 1.5 y 3, como dos M/M/1 aisladas.]{componente="QueueSimulator"}
```yaml
modo: jackson
red: tandem
lambda: 0.9
clientes: 6000
```
:::

## Errores comunes

- **Usar solo las llegadas externas.** En una inspección con retrabajo (γ = 0.8, retorno 0.4, μ = 2), la tasa que ve la estación es $0.8/(1 - 0.4) = 1.33$, no 0.8, y la utilización es 0.67, no 0.4.
- **Creer que el flujo interno es de Poisson.** Los retornos crean rachas; el teorema de Jackson no lo requiere, pero otras fórmulas sí.
- **Aplicarlo con servicios no exponenciales.** Con servicio general la forma producto ya no vale en general.

:::figura[Error común: solo las llegadas externas. En la inspección con retrabajo, con γ = 0.8 y retorno 0.4, la estación recibe 1.33 piezas por minuto y su número medio es 2.]{componente="QueueSimulator"}
```yaml
modo: jackson
red: retroalimentacion
lambda: 0.8
retorno: 0.4
clientes: 6000
```
:::

## Conexiones

Cada estación es una [[cola-mmc]] (o una [[cola-mm1]]), y la red completa es una [[cadenas-de-markov-de-tiempo-continuo|cadena de tiempo continuo]] cuya estacionaria tiene forma producto. Las ecuaciones de tráfico son un sistema lineal como los de la [[matriz-de-transicion]], la [[ley-de-little]] da el tiempo en la red y cada estación debe cumplir la [[utilizacion-y-estabilidad-del-sistema|condición de estabilidad]]. Las salidas de una M/M/1 estable forman un [[proceso-de-poisson]], lo que explica el caso en serie.

## Formulario

:::formula[Ecuaciones de tráfico]
$$
\lambda_j = \gamma_j + \sum_{i=1}^{k} \lambda_i P_{ij}
$$

- $\lambda_j$: tasa total de llegadas a la estación $j$.
- $\gamma_j$: tasa de llegadas externas a $j$.
- $P_{ij}$: probabilidad de pasar de $i$ a $j$.
- $k$: número de estaciones.
:::

:::formula[Utilización de cada estación]
$$
\rho_j = \frac{\lambda_j}{c_j\mu_j} < 1
$$

- $\rho_j$: utilización de la estación $j$.
- $c_j$: servidores; $\mu_j$: tasa de cada uno.
:::

:::formula[Forma producto]
$$
P(N_1 = n_1, \dots, N_k = n_k) = \prod_{j=1}^{k} P_j(n_j)
$$

- $N_j$: clientes en la estación $j$; $n_j$: un valor posible.
- $P_j$: estacionaria de la M/M/$c_j$ con tasas $\lambda_j$ y $\mu_j$.
:::

:::formula[Tiempo en la red]
$$
W = \frac{\sum_{j} L_j}{\sum_{j} \gamma_j}
$$

- $W$: tiempo medio que un cliente pasa en la red.
- $L_j$: número medio en la estación $j$.
- $\gamma_j$: llegadas externas a $j$.
:::
