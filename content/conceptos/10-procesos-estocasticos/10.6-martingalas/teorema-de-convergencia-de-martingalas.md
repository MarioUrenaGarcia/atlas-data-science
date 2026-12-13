---
id: teorema-de-convergencia-de-martingalas
titulo: Teorema de convergencia de martingalas
titulo_en: Martingale convergence theorem
alias:
  - teorema de convergencia de Doob
  - urna de Polya
  - convergencia casi segura de martingalas
modulo: 10
submodulo: '10.6'
orden: 6
nivel: avanzado
prerrequisitos:
  - martingala
  - convergencia-casi-segura
  - distribucion-beta
etiquetas:
  - martingalas
  - convergencia
  - urna de Polya
  - límite aleatorio
resumen: >
  Una martingala acotada en media converge casi seguramente a un límite finito. El límite suele ser
  aleatorio, como la proporción final de la urna de Polya, que sigue una distribución beta.
formula: '\sup_n \mathbb{E}[|M_n|] < \infty \ \Longrightarrow \ M_n \to M_\infty \text{ casi seguramente}'
visualizacion:
  componente: MartingaleLab
  parametros:
    modo: polya
    rojas: 1
    azules: 1
    extracciones: 500
    urnas: 200
referencias:
  - clave: durrett
  - clave: karlin-taylor
  - clave: blitzstein-hwang
publicado: true
---

## Intuición

Una urna empieza con una bola roja y una azul. En cada paso se saca una bola al azar, se regresa y se agrega otra del mismo color. Al principio la proporción de rojas brinca mucho: después de la primera extracción vale $2/3$ o $1/3$. Con 500 bolas en la urna, una extracción más la mueve menos de dos milésimas. La proporción se va asentando.

Lo sorprendente es dónde se asienta. Cada urna termina en un valor distinto: una en 0.83, otra en 0.21, otra en 0.55. Las primeras extracciones, por azar, fijan una tendencia que las siguientes refuerzan. La proporción de rojas es una martingala, y el teorema de convergencia garantiza que cada trayectoria tiene un límite, aunque el límite sea aleatorio.

La idea detrás del teorema es que una martingala que oscila sin parar entre dos niveles permitiría una estrategia ganadora: comprar barato al cruzar el nivel bajo y vender caro al cruzar el alto. Como ninguna estrategia gana en un juego justo, el número de cruces debe ser finito, y una trayectoria con finitos cruces de cada par de niveles converge.

## Definición

:::teorema[Convergencia de martingalas]
Sea $(M_n)$ una martingala, o una submartingala, con $\sup_n \mathbb{E}[|M_n|] < \infty$. Entonces existe una variable aleatoria $M_\infty$ con $\mathbb{E}[|M_\infty|] < \infty$ tal que
$$
M_n \to M_\infty \quad \text{casi seguramente}.
$$
En particular, toda martingala no negativa converge casi seguramente, y toda supermartingala acotada inferiormente también.
:::

Si además $\sup_n \mathbb{E}[M_n^2] < \infty$, la convergencia también es en media cuadrática y $\mathbb{E}[M_\infty] = \mathbb{E}[M_0]$. Sin esa condición la esperanza del límite puede ser distinta.

La herramienta de la demostración es la desigualdad de cruces ascendentes: si $U_n[a, b]$ es el número de veces que la trayectoria pasa de abajo de $a$ a arriba de $b$ hasta el tiempo $n$, entonces $(b - a)\,\mathbb{E}[U_n[a, b]] \le \mathbb{E}[(M_n - a)^+]$.

:::nota[Qué significa cada símbolo]
- $M_n$: martingala en el tiempo $n$.
- $\sup_n \mathbb{E}[|M_n|]$: mayor valor de la esperanza del valor absoluto sobre todos los tiempos.
- $M_\infty$: límite de la martingala, en general aleatorio.
- $\mathbb{E}[M_n^2]$: segundo momento.
- $U_n[a, b]$: número de cruces ascendentes del intervalo $[a, b]$ hasta el tiempo $n$.
- $a < b$: niveles del intervalo.
- $(M_n - a)^+$: parte positiva de $M_n - a$.
:::

## Cómo usar la visualización

Se simulan muchas urnas de Polya. Cada línea es la proporción de rojas $R_n$ de una urna; las destacadas llevan color y la línea gruesa es el promedio de todas, que se queda en la proporción inicial. A la derecha, el histograma de las proporciones en la extracción actual se compara con la densidad beta del límite. El panel muestra el tamaño del último cambio de la urna destacada, que se reduce como $1/n$.

Se controlan las bolas rojas y azules iniciales, el número de extracciones y el número de urnas.

Experimentos sugeridos:

- Con una roja y una azul, verifica que las proporciones finales se reparten casi uniformemente entre 0 y 1.
- Empieza con 5 rojas y 5 azules y observa que los límites se concentran cerca de 0.5.
- Observa en el panel que el último cambio de la urna destacada se vuelve cada vez más pequeño.

## Ejemplo

Una urna empieza con $a = 2$ rojas y $b = 1$ azul. Sea $R_n$ la proporción de rojas después de $n$ extracciones.

1. Total de bolas después de $n$ extracciones: $a + b + n = 3 + n$.
2. Martingala: si hay $r$ rojas, la siguiente proporción es $(r + 1)/(4 + n)$ con probabilidad $r/(3 + n)$ y $r/(4 + n)$ con probabilidad $1 - r/(3 + n)$. Su esperanza es $\frac{r(r + 1) + r(3 + n - r)}{(3 + n)(4 + n)} = \frac{r}{3 + n} = R_n$.
3. Como $0 \le R_n \le 1$, la martingala está acotada y converge casi seguramente a $R_\infty$.
4. Por la acotación, $\mathbb{E}[R_\infty] = R_0 = 2/3$.
5. El límite sigue una distribución $\text{Beta}(2, 1)$, con densidad $2x$ en $[0, 1]$: la probabilidad de que la proporción final supere 0.5 es $1 - 0.5^2 = 0.75$.

:::figura[El ejemplo con 2 rojas y 1 azul: el promedio de las proporciones se queda en 2/3 y el histograma de los límites sigue la densidad 2x de la Beta(2, 1).]{componente="MartingaleLab"}
```yaml
modo: polya
rojas: 2
azules: 1
extracciones: 500
urnas: 300
```
:::

## Propiedades

- **Límite aleatorio.** El teorema garantiza que el límite existe, no que sea una constante: en la urna de Polya con $a$ rojas y $b$ azules el límite sigue $\text{Beta}(a, b)$.
- **Concentración con más bolas iniciales.** La varianza del límite es $ab/\big((a + b)^2(a + b + 1)\big)$; con 5 y 5 vale $0.023$, desviación 0.15.
- **Martingalas no negativas.** Siempre convergen casi seguramente, aunque no estén acotadas superiormente.
- **Martingalas de Doob.** $\mathbb{E}[X \mid \mathcal{F}_n]$ converge casi seguramente y en media a $\mathbb{E}[X \mid \mathcal{F}_\infty]$.

:::figura[Propiedad de concentración: con 5 rojas y 5 azules iniciales, los límites se agrupan cerca de 0.5 con desviación estándar cercana a 0.15.]{componente="MartingaleLab"}
```yaml
modo: polya
rojas: 5
azules: 5
extracciones: 500
urnas: 300
```
:::

## Errores comunes

- **Pensar que todas las trayectorias convergen al mismo valor.** Cada urna de Polya tiene su propio límite; lo que es constante es el promedio de los límites.
- **Suponer que la esperanza pasa al límite.** El juego multiplicativo que multiplica el capital por 1.5 o por 0.5 es una martingala no negativa con $\mathbb{E}[M_n] = 1$. Converge casi seguramente a 0, así que $\mathbb{E}[M_\infty] = 0 \ne 1$. Sin integrabilidad uniforme no hay convergencia en media.
- **Aplicarlo sin la acotación.** La caminata simétrica es martingala pero $\mathbb{E}[|S_n|]$ crece como $\sqrt{n}$, y la caminata no converge: oscila sin fin.

:::figura[Error común: la esperanza no siempre pasa al límite. En el juego multiplicativo, cada capital tiende a 0 aunque la esperanza siga en 1.]{componente="MartingaleLab"}
```yaml
modo: juego-justo
juego: multiplicativo
trayectorias: 300
pasos: 200
```
:::

## Conexiones

Es la versión para [[martingala|martingalas]] de la [[convergencia-casi-segura]], y su límite en la urna de Polya sigue la [[distribucion-beta]]. La urna es un modelo de refuerzo cuyo límite coincide con una posterior beta, como en las [[distribuciones-conjugadas]]. Con la [[martingala-de-doob]] da la convergencia de las predicciones, y en el [[procesos-de-ramificacion-de-galton-watson|proceso de Galton-Watson]] explica la convergencia de $Z_n/m^n$. Las [[desigualdades-maximales-de-doob]] dan la versión en media cuadrática, y el [[modelo-de-urnas-de-ehrenfest|modelo de Ehrenfest]] es una urna que, en contraste, no converge sino que fluctúa.

## Formulario

:::formula[Convergencia de martingalas]
$$
\sup_n \mathbb{E}[|M_n|] < \infty \ \Longrightarrow \ M_n \to M_\infty \text{ casi seguramente}
$$

- $M_n$: martingala o submartingala.
- $\sup_n \mathbb{E}[|M_n|]$: cota uniforme de la esperanza del valor absoluto.
- $M_\infty$: límite, integrable y en general aleatorio.
:::

:::formula[Desigualdad de cruces ascendentes]
$$
(b - a)\,\mathbb{E}[U_n[a, b]] \le \mathbb{E}[(M_n - a)^+]
$$

- $U_n[a, b]$: cruces ascendentes del intervalo $[a, b]$ hasta el tiempo $n$.
- $a < b$: niveles.
- $(M_n - a)^+$: parte positiva de $M_n - a$.
:::

:::formula[Proporción de la urna de Polya]
$$
R_n = \frac{r_n}{a + b + n}
$$

- $R_n$: proporción de rojas después de $n$ extracciones.
- $r_n$: número de bolas rojas en ese momento.
- $a$, $b$: bolas rojas y azules iniciales.
- $n$: extracciones realizadas.
:::

:::formula[Límite de la urna de Polya]
$$
R_\infty \sim \text{Beta}(a, b), \qquad \mathbb{E}[R_\infty] = \frac{a}{a + b}, \qquad \operatorname{Var}(R_\infty) = \frac{ab}{(a + b)^2(a + b + 1)}
$$

- $R_\infty$: proporción límite de rojas.
- $a$, $b$: bolas rojas y azules iniciales, que hacen de parámetros de la beta.
:::
