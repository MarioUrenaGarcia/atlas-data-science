---
id: espacio-de-estados-y-conjunto-indice
titulo: Espacio de estados y conjunto índice
titulo_en: State space and index set
alias:
  - espacio de estados
  - conjunto índice
  - tiempo discreto y tiempo continuo
modulo: 10
submodulo: '10.1'
orden: 2
nivel: intermedio
prerrequisitos:
  - proceso-estocastico
  - cardinalidad-finita-numerable-y-no-numerable
etiquetas:
  - clasificación de procesos
  - tiempo discreto
  - tiempo continuo
  - espacio de estados
resumen: >
  El conjunto índice T dice en qué instantes está definido el proceso y el espacio de estados S qué
  valores puede tomar. Que cada uno sea discreto o continuo da cuatro familias de procesos.
formula: 'X : T \times \Omega \to S, \qquad T \in \{\mathbb{N}, [0, \infty)\}, \quad S \in \{\text{discreto}, \mathbb{R}^d\}'
visualizacion:
  componente: ProcessFoundations
  parametros:
    modo: galeria
    procesos:
      - markov
      - poisson
      - ar1
      - browniano
    trayectorias: 3
referencias:
  - clave: karlin-taylor
  - clave: ross-procesos
publicado: true
---

## Intuición

Para describir un fenómeno que cambia al azar hay que decidir dos cosas antes de hablar de probabilidades: cuándo se observa y qué se anota en cada observación.

Un hospital que registra cuántas camas están ocupadas al cierre de cada día observa en instantes separados (día 1, día 2, ...) y anota un número entero. Un sismógrafo registra el desplazamiento del suelo en cada instante y anota un número real. Un centro de llamadas que cuenta las llamadas recibidas desde las 8 h puede consultar el contador en cualquier momento, pero el contador solo toma valores enteros y avanza a saltos.

La primera elección es el conjunto índice: los instantes en que el proceso está definido. La segunda es el espacio de estados: el conjunto de valores posibles. Cada una puede ser discreta o continua, y la combinación determina las herramientas matemáticas que se usan. Con tiempo y estados discretos basta con matrices y sumas; con tiempo continuo aparecen tasas y ecuaciones diferenciales; con estados continuos aparecen densidades. Elegir bien ambos conjuntos es la primera decisión de modelación, y a veces el mismo fenómeno admite varias elecciones razonables.

## Definición

:::definicion[Conjunto índice y espacio de estados]
Dado un proceso $\{X_t\}_{t \in T}$ con $X_t : \Omega \to S$:

- El **conjunto índice** es $T$. Si es numerable, típicamente $T = \{0, 1, 2, \dots\}$, el proceso es de **tiempo discreto**; si es un intervalo, típicamente $T = [0, \infty)$, es de **tiempo continuo**.
- El **espacio de estados** es $S$, el conjunto donde toman valores todas las $X_t$. Si es finito o numerable, como $\{0, 1, \dots, N\}$ o $\mathbb{Z}$, el proceso tiene **estados discretos**; si es $\mathbb{R}$ o $\mathbb{R}^d$, tiene **estados continuos**.
:::

El conjunto índice no tiene que ser el tiempo: puede ser un conjunto de posiciones en el espacio, $T \subseteq \mathbb{R}^2$, en cuyo caso el proceso se llama campo aleatorio.

:::nota[Qué significa cada símbolo]
- $T$: conjunto índice; sus elementos son instantes o posiciones.
- $S$: espacio de estados; sus elementos son los valores posibles del proceso.
- $X_t$: estado del proceso en el índice $t$.
- $\Omega$: espacio muestral sobre el que están definidas todas las $X_t$.
- $\mathbb{N}$, $\mathbb{Z}$, $\mathbb{R}$: naturales, enteros y reales.
- $\mathbb{R}^d$: vectores reales de $d$ componentes.
:::

## Cómo usar la visualización

Los cuatro paneles muestran un ejemplo de cada combinación, simulados al mismo ritmo: una cadena de Markov del clima (tiempo y estados discretos), un proceso de Poisson (tiempo continuo, estados discretos), un proceso AR(1) (tiempo discreto, estados continuos) y un movimiento browniano (tiempo y estados continuos). Bajo cada panel aparecen $T$ y $S$; en el panel de lecturas se repiten en palabras.

Los puntos aislados indican tiempo discreto: entre dos instantes el proceso no está definido. Las curvas sin huecos indican tiempo continuo.

Experimentos sugeridos:

- Reinicia la animación y observa que en el proceso de Poisson el valor está definido en todo instante, pero solo cambia a saltos de una unidad.
- Compara el AR(1) con el browniano: ambos toman valores reales, pero solo el segundo tiene un valor entre dos enteros consecutivos del eje del tiempo.

## Ejemplo

Una línea de manufactura produce tornillos y se modela de cuatro maneras distintas:

1. Número de tornillos defectuosos en cada lote de 100, lote por lote: $T = \{1, 2, 3, \dots\}$ y $S = \{0, 1, \dots, 100\}$. Tiempo discreto, estados discretos.
2. Número acumulado de defectuosos desde las 7 h, consultado en cualquier momento: $T = [0, \infty)$ en horas y $S = \{0, 1, 2, \dots\}$. Tiempo continuo, estados discretos.
3. Diámetro promedio en milímetros de cada lote: $T = \{1, 2, 3, \dots\}$ y $S = (0, \infty) \subset \mathbb{R}$. Tiempo discreto, estados continuos.
4. Temperatura de la máquina registrada por un sensor continuo: $T = [0, \infty)$ y $S = \mathbb{R}$. Tiempo y estados continuos.

En el segundo modelo, si los defectuosos aparecen a una tasa de 2 por hora, el contador a las 9 h 30 min ($t = 2.5$) tiene media $2 \cdot 2.5 = 5$; el tiempo es continuo aunque los valores sean enteros.

:::figura[El segundo modelo del ejemplo: un contador que se puede consultar en cualquier instante pero solo cambia a saltos enteros.]{componente="ProcessFoundations"}
```yaml
modo: galeria
procesos:
  - poisson
trayectorias: 5
```
:::

## Propiedades

- **Cuatro familias.** Tiempo y estados discretos: cadenas de Markov y caminatas. Tiempo continuo y estados discretos: procesos de conteo y cadenas de tiempo continuo. Tiempo discreto y estados continuos: series de tiempo. Tiempo y estados continuos: difusiones como el browniano.
- **Cardinalidad del índice.** Con $T$ numerable las probabilidades de eventos como "el proceso nunca supera 5" se obtienen como límites de eventos sobre finitos instantes; con $T$ no numerable eso requiere hipótesis de regularidad de las trayectorias.
- **Muestreo.** Observar un proceso de tiempo continuo en una rejilla $t = 0, h, 2h, \dots$ produce un proceso de tiempo discreto; en la práctica, toda serie registrada es de tiempo discreto.
- **Discretización de estados.** Redondear un proceso de estados continuos produce uno de estados discretos, a costa de perder información.

:::figura[Caso tiempo discreto y estados discretos: la cadena del clima salta entre tres estados en los días 0, 1, 2, ...]{componente="ProcessFoundations"}
```yaml
modo: galeria
procesos:
  - markov
trayectorias: 2
```
:::

:::figura[Caso tiempo discreto y estados continuos: el AR(1) toma cualquier valor real, pero solo en instantes enteros.]{componente="ProcessFoundations"}
```yaml
modo: galeria
procesos:
  - ar1
trayectorias: 3
```
:::

:::figura[Caso tiempo y estados continuos: el movimiento browniano está definido en cada instante y toma valores reales.]{componente="ProcessFoundations"}
```yaml
modo: galeria
procesos:
  - browniano
trayectorias: 4
```
:::

:::figura[Propiedad de muestreo: la caminata aleatoria simple es un proceso de tiempo discreto; sus valores solo existen en n = 0, 1, 2, ...]{componente="ProcessFoundations"}
```yaml
modo: galeria
procesos:
  - caminata
  - browniano
trayectorias: 3
```
:::

## Errores comunes

- **Creer que estados enteros implican tiempo discreto.** Un contador de llamadas toma valores enteros y aun así está definido en todo instante: es de tiempo continuo.
- **Unir con líneas los puntos de un proceso de tiempo discreto y leer valores intermedios.** La línea es una ayuda visual; entre $n = 3$ y $n = 4$ el proceso no tiene valor.
- **Confundir el espacio de estados con los valores observados.** $S$ incluye todos los valores posibles, aunque en una trayectoria particular aparezcan pocos.

:::figura[Error común: estados enteros con tiempo continuo. El contador de Poisson y la caminata toman valores enteros, pero solo el primero está definido entre instantes enteros.]{componente="ProcessFoundations"}
```yaml
modo: galeria
procesos:
  - poisson
  - caminata
trayectorias: 3
```
:::

## Conexiones

Precisa los dos conjuntos que aparecen en la definición de [[proceso-estocastico]]. La distinción entre conjuntos numerables y no numerables, estudiada en [[cardinalidad-finita-numerable-y-no-numerable]], es la que separa el tiempo discreto del continuo. Para estados discretos, cada $X_t$ se describe con una [[funcion-de-masa-de-probabilidad]]; para estados continuos, con una [[funcion-de-densidad-de-probabilidad]]. La [[distribucion-de-poisson]] aparece como ley del contador de tiempo continuo.

## Formulario

:::formula[Proceso con índice y estados]
$$
\{X_t\}_{t \in T}, \qquad X_t \in S
$$

- $X_t$: estado del proceso en el índice $t$.
- $t$: índice, normalmente un instante.
- $T$: conjunto índice.
- $S$: espacio de estados.
:::

:::formula[Tiempo discreto y continuo]
$$
T = \{0, 1, 2, \dots\} \quad \text{o} \quad T = [0, \infty)
$$

- $T$: conjunto índice.
- $\{0, 1, 2, \dots\}$: instantes separados; el proceso se escribe $X_n$.
- $[0, \infty)$: todos los instantes no negativos; el proceso se escribe $X_t$.
:::

:::formula[Estados discretos y continuos]
$$
S \subseteq \mathbb{Z} \quad \text{o} \quad S \subseteq \mathbb{R}^d
$$

- $S$: espacio de estados.
- $\subseteq$: contenido en.
- $\mathbb{Z}$: números enteros; estados que se pueden contar.
- $\mathbb{R}^d$: vectores reales de dimensión $d$; estados continuos.
- $d$: número de componentes del estado.
:::

:::formula[Media de un contador con tasa constante]
$$
\mathbb{E}[N_t] = \lambda t
$$

- $\mathbb{E}$: esperanza.
- $N_t$: número de eventos hasta el instante $t$.
- $\lambda$: tasa de eventos por unidad de tiempo.
- $t$: tiempo transcurrido.
:::
