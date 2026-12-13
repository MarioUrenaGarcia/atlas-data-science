---
id: cadena-embebida
titulo: Cadena embebida
titulo_en: Embedded jump chain
alias:
  - cadena de saltos
  - cadena de Markov encajada
  - jump chain
modulo: 10
submodulo: '10.4'
orden: 10
nivel: intermedio
prerrequisitos:
  - tiempos-de-permanencia-exponenciales
  - distribucion-estacionaria
etiquetas:
  - cadenas de Markov
  - tiempo continuo
  - cadena de saltos
  - distribución estacionaria
resumen: >
  Sucesión de estados que visita una cadena de tiempo continuo, ignorando cuánto dura cada visita. Es
  una cadena de tiempo discreto con probabilidades Pᵢⱼ = qᵢⱼ/qᵢ.
formula: 'P_{ij} = \frac{q_{ij}}{q_i}\ (i \ne j), \qquad \pi_i = \frac{\nu_i / q_i}{\sum_j \nu_j / q_j}'
visualizacion:
  componente: ContinuousMarkovViz
  parametros:
    modo: embebida
    estados:
      - Aeropuerto
      - Centro
      - Suburbios
    tasas:
      - [0, 0.8, 0.2]
      - [1, 0, 3]
      - [0.5, 1.5, 0]
    horizonte: 120
referencias:
  - clave: norris
  - clave: ross-procesos
publicado: true
---

## Intuición

Un taxi de una ciudad recorre tres zonas: el aeropuerto, el centro y los suburbios. Su historia completa dice en qué zona estuvo en cada instante. Pero si solo se anota la lista de zonas en el orden en que las visitó, sin importar cuánto tiempo estuvo en cada una, se obtiene otra secuencia más simple: Aeropuerto, Centro, Suburbios, Centro, Aeropuerto, y así.

Esa lista es la cadena embebida. Es una cadena de Markov de tiempo discreto: el "tiempo" es el número de salto. Sus probabilidades de transición se obtienen del generador repartiendo cada tasa de salida entre el total, como en una carrera de relojes. Nunca se queda en el mismo estado, porque cada salto es un cambio.

Separar los dos ingredientes, a dónde se va y cuánto se tarda, simplifica el análisis y la simulación. Pero hay que recordar que cuentan cosas distintas. En el centro el taxi encuentra pasaje rápido y sale pronto, así que es la zona más visitada aunque no sea donde pasa más tiempo. La fracción de visitas sale de la cadena embebida; la fracción de tiempo requiere pesar cada visita por su duración media.

## Definición

:::definicion[Cadena embebida]
Sea $\{X(t)\}$ una cadena de Markov de tiempo continuo con generador $\mathbf{Q}$ y tiempos de salto $0 = J_0 < J_1 < J_2 < \cdots$. La cadena embebida es $Y_n = X(J_n)$, el estado tras el salto $n$. Es una cadena de tiempo discreto con matriz
$$
P_{ij} = \begin{cases} q_{ij}/q_i, & j \ne i,\ q_i > 0, \\ 0, & j = i,\ q_i > 0, \end{cases}
$$
y, para estados absorbentes ($q_i = 0$), $P_{ii} = 1$.
:::

Si $\boldsymbol{\nu}$ es estacionaria para $\mathbf{P}$ ($\boldsymbol{\nu}\mathbf{P} = \boldsymbol{\nu}$), la estacionaria de la cadena en tiempo continuo pesa cada estado por la duración media de sus visitas:
$$
\pi_i = \frac{\nu_i / q_i}{\sum_j \nu_j / q_j}.
$$

:::nota[Qué significa cada símbolo]
- $X(t)$: estado en el instante $t$.
- $J_n$: instante del salto $n$.
- $Y_n$: estado de la cadena embebida tras el salto $n$.
- $\mathbf{P}$, $P_{ij}$: matriz de la cadena embebida y su entrada.
- $q_{ij}$: tasa de $i$ a $j$; $q_i$: tasa total de salida de $i$.
- $\boldsymbol{\nu}$, $\nu_i$: estacionaria de la cadena embebida (fracción de saltos hacia $i$).
- $\boldsymbol{\pi}$, $\pi_i$: estacionaria en tiempo continuo (fracción de tiempo en $i$).
- $1/q_i$: duración media de una visita a $i$.
:::

## Cómo usar la visualización

Una misma trayectoria se dibuja con dos relojes. Arriba, en tiempo real, es una escalera con escalones de longitud aleatoria. Abajo, contando saltos en lugar de tiempo, cada escalón mide uno: es la cadena embebida. Las barras comparan la fracción de saltos hacia cada zona con $\boldsymbol{\nu}$ y la fracción de tiempo con $\boldsymbol{\pi}$; la fórmula muestra cómo una se obtiene de la otra.

Experimentos sugeridos:

- Observa que en el reloj de saltos nunca hay dos escalones seguidos en la misma zona.
- Deja correr hasta el final y verifica que Centro recibe cerca de 43 % de los saltos pero ocupa solo 22 % del tiempo.

## Ejemplo

Las tasas por hora del taxi son: Aeropuerto a Centro 0.8 y a Suburbios 0.2; Centro a Aeropuerto 1 y a Suburbios 3; Suburbios a Aeropuerto 0.5 y a Centro 1.5.

1. Tasas de salida: $q_A = 1$, $q_C = 4$, $q_S = 2$.
2. Cadena embebida: $P_{A\cdot} = (0, 0.8, 0.2)$, $P_{C\cdot} = (0.25, 0, 0.75)$, $P_{S\cdot} = (0.25, 0.75, 0)$.
3. Estacionaria de saltos: de $\nu_A = 0.25(\nu_C + \nu_S) = 0.25(1 - \nu_A)$ sale $\nu_A = 0.2$, y luego $\nu_C = 0.434$, $\nu_S = 0.366$.
4. Pesos por duración: $\nu_A/q_A = 0.2$, $\nu_C/q_C = 0.109$, $\nu_S/q_S = 0.183$, con suma 0.491.
5. Fracción de tiempo: $\boldsymbol{\pi} = (0.407,\ 0.221,\ 0.372)$. El aeropuerto recibe solo 20 % de los saltos pero ocupa 41 % del tiempo, porque cada espera ahí dura en promedio una hora.

:::figura[El ejemplo del taxi: la fracción de saltos tiende a ν = (0.200, 0.434, 0.366) y la fracción de tiempo a π = (0.407, 0.221, 0.372).]{componente="ContinuousMarkovViz"}
```yaml
modo: embebida
estados:
  - Aeropuerto
  - Centro
  - Suburbios
tasas:
  - [0, 0.8, 0.2]
  - [1, 0, 3]
  - [0.5, 1.5, 0]
horizonte: 400
semilla: 6
```
:::

## Propiedades

- **Construcción de la cadena.** Una cadena de tiempo continuo es la cadena embebida con permanencias $\operatorname{Exp}(q_{Y_n})$ independientes entre saltos.
- **Sin autolazos.** $P_{ii} = 0$ para todo estado no absorbente.
- **Mismas clases.** La cadena continua y la embebida tienen las mismas clases de comunicación y los mismos estados recurrentes.
- **Relación entre estacionarias.** $\pi_i \propto \nu_i / q_i$ y, a la inversa, $\nu_i \propto \pi_i q_i$.
- **Uniformización.** Si $q_i = q$ para todos los estados, las dos estacionarias coinciden.

:::figura[Propiedad de uniformización: en una red de tres impresoras donde cada una cede el trabajo a tasa total 2, la fracción de saltos y la fracción de tiempo coinciden.]{componente="ContinuousMarkovViz"}
```yaml
modo: embebida
estados:
  - Impresora 1
  - Impresora 2
  - Impresora 3
tasas:
  - [0, 1.5, 0.5]
  - [1, 0, 1]
  - [0.4, 1.6, 0]
horizonte: 300
```
:::

## Errores comunes

- **Usar $\boldsymbol{\nu}$ como fracción de tiempo.** La cadena embebida cuenta visitas; para tiempo hay que dividir entre $q_i$ y normalizar.
- **Poner en la diagonal la probabilidad de quedarse.** En la cadena embebida cada paso es un cambio de estado; quedarse corresponde a no saltar.
- **Heredar la periodicidad.** La cadena embebida puede ser periódica aunque la cadena continua converja: con dos estados, los saltos alternan siempre, pero $p_{ij}(t) \to \pi_j$.

:::figura[Error común: periodicidad heredada. Un elevador que alterna entre Planta baja y Piso alto tiene una cadena embebida de periodo 2, pero en tiempo continuo la ocupación converge a 0.4 y 0.6.]{componente="ContinuousMarkovViz"}
```yaml
modo: embebida
estados:
  - Planta baja
  - Piso alto
tasas:
  - [0, 3]
  - [2, 0]
horizonte: 60
```
:::

## Conexiones

Separa los dos ingredientes de una [[cadenas-de-markov-de-tiempo-continuo|cadena de tiempo continuo]]: los [[tiempos-de-permanencia-exponenciales]] y los saltos, que forman una cadena de tiempo discreto con su [[matriz-de-transicion]] y su [[distribucion-estacionaria]]. Las probabilidades de salto se leen del [[generador-infinitesimal]], y la [[periodicidad]] de la cadena embebida no pasa al tiempo continuo. Los [[procesos-semi-markov]] conservan la cadena embebida y cambian solo las duraciones.

## Formulario

:::formula[Probabilidades de salto]
$$
P_{ij} = \frac{q_{ij}}{q_i}\ (j \ne i), \qquad P_{ii} = 0, \qquad q_i = \sum_{j \ne i} q_{ij}
$$

- $P_{ij}$: probabilidad de que el siguiente salto vaya de $i$ a $j$.
- $P_{ii}$: probabilidad de quedarse, nula en la cadena de saltos.
- $q_{ij}$: tasa de $i$ a $j$.
- $q_i$: tasa total de salida de $i$.
:::

:::formula[Cadena embebida]
$$
Y_n = X(J_n)
$$

- $Y_n$: estado tras el salto $n$.
- $X(t)$: estado de la cadena continua en el instante $t$.
- $J_n$: instante del salto $n$.
:::

:::formula[Estacionaria de saltos]
$$
\boldsymbol{\nu}\mathbf{P} = \boldsymbol{\nu}, \qquad \sum_i \nu_i = 1
$$

- $\boldsymbol{\nu}$, $\nu_i$: fracción de largo plazo de los saltos que llegan a cada estado.
- $\mathbf{P}$: matriz de la cadena embebida.
- $i$: índice de estado.
:::

:::formula[De saltos a tiempo]
$$
\pi_i = \frac{\nu_i / q_i}{\sum_j \nu_j / q_j}
$$

- $\pi_i$: fracción de largo plazo del tiempo en $i$.
- $\nu_i$: fracción de saltos hacia $i$.
- $q_i$: tasa total de salida de $i$; $1/q_i$: duración media de una visita.
- $j$: índice de la suma sobre estados.
:::
