---
id: martingala
titulo: Martingala
titulo_en: Martingale
alias:
  - juego justo
  - proceso martingala
modulo: 10
submodulo: '10.6'
orden: 1
nivel: avanzado
prerrequisitos:
  - esperanza-condicional
  - filtraciones
etiquetas:
  - martingalas
  - juego justo
  - esperanza condicional
  - procesos estocásticos
resumen: >
  Proceso cuyo valor esperado en el siguiente paso, dada toda la historia observada, es su valor
  actual. Es el modelo matemático de un juego justo.
formula: '\mathbb{E}[M_{n+1} \mid \mathcal{F}_n] = M_n, \qquad \mathbb{E}[|M_n|] < \infty'
visualizacion:
  componente: MartingaleLab
  parametros:
    modo: juego-justo
    juego: volado
    trayectorias: 200
    pasos: 100
referencias:
  - clave: durrett
  - clave: ross-procesos
  - clave: karlin-taylor
publicado: true
---

## Intuición

Un jugador apuesta un peso a un volado con una moneda honesta en cada ronda. Su capital sube o baja un peso con la misma probabilidad. Antes de cada ronda, por mucho que el jugador conozca su historia (cuánto ha ganado, cuántas rachas ha tenido, cuánto tiempo lleva jugando), su mejor pronóstico del capital después de la siguiente ronda es el capital que tiene ahora. Esa es la propiedad que define una martingala.

La palabra no dice que el capital se quede quieto: cada trayectoria se aleja de su punto de partida, y con muchas rondas la dispersión crece. Lo que se mantiene es el promedio. Si mil personas juegan al mismo tiempo, el promedio de sus capitales se queda cerca del capital inicial ronda tras ronda, aunque cada una tenga un destino distinto.

La condición es sobre la esperanza condicional, no sobre los incrementos por separado: el tamaño de la apuesta puede depender de la historia, el juego puede multiplicar el capital en lugar de sumarle, y el proceso sigue siendo martingala mientras el pronóstico del siguiente valor sea el valor presente.

## Definición

:::definicion[Martingala]
Sea $(\mathcal{F}_n)_{n \ge 0}$ una filtración. Un proceso $(M_n)_{n \ge 0}$ es una martingala respecto a $(\mathcal{F}_n)$ si para todo $n$:

1. $M_n$ es adaptado: su valor se conoce con la información $\mathcal{F}_n$.
2. $M_n$ es integrable: $\mathbb{E}[|M_n|] < \infty$.
3. $\mathbb{E}[M_{n+1} \mid \mathcal{F}_n] = M_n$ casi seguramente.
:::

Si $D_{n+1} = M_{n+1} - M_n$ es la ganancia de la ronda $n + 1$, la tercera condición equivale a $\mathbb{E}[D_{n+1} \mid \mathcal{F}_n] = 0$: ninguna información disponible antes de jugar permite anticipar una ganancia promedio distinta de cero. Por la propiedad de la torre, la condición de un paso implica la de varios: $\mathbb{E}[M_m \mid \mathcal{F}_n] = M_n$ para todo $m \ge n$.

:::nota[Qué significa cada símbolo]
- $M_n$: valor del proceso en el tiempo $n$; en un juego, el capital después de $n$ rondas.
- $\mathcal{F}_n$: información disponible en el tiempo $n$ (la filtración); suele ser la historia $M_0, \dots, M_n$.
- $\mathbb{E}[M_{n+1} \mid \mathcal{F}_n]$: esperanza condicional del siguiente valor dada la información actual.
- $\mathbb{E}[|M_n|]$: esperanza del valor absoluto; que sea finita garantiza que la esperanza condicional existe.
- $D_{n+1} = M_{n+1} - M_n$: incremento o ganancia de la ronda $n + 1$.
- $m \ge n$: cualquier tiempo futuro.
:::

## Cómo usar la visualización

Cada línea gris es el capital de un jugador; tres jugadores se destacan en color y la línea gruesa es el promedio de todos. Al reproducir, las rondas avanzan y a la derecha se acumula el histograma de los capitales en la ronda actual. El panel muestra el promedio, la mediana, la desviación estándar y la fracción de jugadores que van perdiendo.

El selector cambia el juego: volado de un peso, dado centrado (se gana el dado menos 3.5) o juego multiplicativo (el capital se multiplica por 1.5 o por 0.5). También se controlan el número de jugadores y de rondas.

Experimentos sugeridos:

- Con el volado, observa que el promedio se queda cerca de 0 mientras el abanico de trayectorias se abre como $\sqrt{n}$.
- Cambia al dado y verifica que la desviación estándar en la ronda 100 se acerca a 17.
- Cambia al juego multiplicativo y observa que el promedio teórico sigue siendo 1, aunque casi todos los jugadores terminan perdiendo.

## Ejemplo

En cada ronda se lanza un dado honesto y el jugador recibe el resultado menos 3.5 pesos: gana 2.5 con un seis, pierde 2.5 con un uno. Sea $M_n$ el capital acumulado, con $M_0 = 0$.

1. Incremento: $D_{n+1} = R_{n+1} - 3.5$, con $R_{n+1}$ el dado de la ronda $n + 1$, independiente de la historia.
2. Esperanza condicional: $\mathbb{E}[M_{n+1} \mid \mathcal{F}_n] = M_n + \mathbb{E}[R_{n+1}] - 3.5 = M_n + 3.5 - 3.5 = M_n$. Es martingala.
3. Integrabilidad: $|M_n| \le 2.5\,n$, así que $\mathbb{E}[|M_n|] < \infty$.
4. Varianza de un incremento: $\operatorname{Var}(R) = 35/12 = 2.917$.
5. Después de 100 rondas: $\mathbb{E}[M_{100}] = 0$ y $\operatorname{Var}(M_{100}) = 100 \cdot 2.917 = 291.7$, desviación estándar $17.1$ pesos.

:::figura[El ejemplo del dado centrado: el promedio de 200 jugadores se mantiene cerca de 0 y la desviación estándar en la ronda 100 se acerca a 17.1.]{componente="MartingaleLab"}
```yaml
modo: juego-justo
juego: dado
trayectorias: 200
pasos: 100
```
:::

## Propiedades

- **Esperanza constante.** $\mathbb{E}[M_n] = \mathbb{E}[M_0]$ para todo $n$, por la ley de la esperanza total.
- **Incrementos no correlacionados.** Si $\mathbb{E}[M_n^2] < \infty$, los incrementos $D_k$ tienen media cero y no están correlacionados entre sí, de modo que $\operatorname{Var}(M_n) = \operatorname{Var}(M_0) + \sum_{k=1}^{n} \operatorname{Var}(D_k)$. Por eso el abanico de un juego de volados crece como $\sqrt{n}$.
- **Transformada de martingala.** Si el jugador apuesta $H_k$ en la ronda $k$ y $H_k$ se decide con la información $\mathcal{F}_{k-1}$, la ganancia $\sum_{k=1}^{n} H_k D_k$ vuelve a ser martingala: ninguna estrategia de apuestas convierte un juego justo en favorable.
- **Funciones convexas.** Si $\varphi$ es convexa y $\varphi(M_n)$ es integrable, $\varphi(M_n)$ es una submartingala, por la desigualdad de Jensen condicional.

:::figura[Propiedad de varianza aditiva: en el volado de un peso cada ronda suma 1 a la varianza, y en la ronda 100 la desviación estándar de los capitales se acerca a 10.]{componente="MartingaleLab"}
```yaml
modo: juego-justo
juego: volado
trayectorias: 300
pasos: 100
```
:::

## Errores comunes

- **Creer que una martingala protege de perder.** El juego multiplicativo, que multiplica el capital por 1.5 o por 0.5 con la misma probabilidad, es martingala: $\mathbb{E}[M_{n+1} \mid \mathcal{F}_n] = M_n(0.75 + 0.25) = M_n$. Sin embargo, $\log M_n$ cambia en promedio $\tfrac{1}{2}(\log 1.5 + \log 0.5) = -0.144$ por ronda y en la ronda 100 más del 99 % de los jugadores tiene menos que al inicio; el promedio se sostiene gracias a unos pocos jugadores con capitales enormes.
- **Confundir martingala con incrementos independientes.** En el juego multiplicativo los incrementos $M_{n+1} - M_n = \pm 0.5\,M_n$ dependen del capital actual, y aun así el proceso es martingala. Lo que importa es la media condicional del incremento, no su independencia.
- **Olvidar la filtración.** Un proceso puede ser martingala respecto a su propia historia y dejar de serlo si se agrega información sobre el futuro, por ejemplo el resultado del siguiente volado.

:::figura[Error común: martingala no significa que la mayoría conserve su capital. En el juego multiplicativo, la mediana cae hacia 0 y casi todos los jugadores van perdiendo, aunque la esperanza siga en 1.]{componente="MartingaleLab"}
```yaml
modo: juego-justo
juego: multiplicativo
trayectorias: 300
pasos: 100
```
:::

## Conexiones

La definición se apoya en la [[esperanza-condicional]] y en las [[filtraciones]]; la constancia de la esperanza es la [[ley-de-la-esperanza-total]]. La [[caminata-aleatoria-simple]] simétrica es el ejemplo básico, y la [[ruina-del-jugador-como-proceso|ruina del jugador]] se resuelve con martingalas. Si el pronóstico del siguiente valor es mayor o menor que el valor actual se obtienen las [[submartingalas-y-supermartingalas]]. Las predicciones sucesivas de una cantidad fija forman la [[martingala-de-doob]], y las reglas para dejar de jugar se estudian en el [[teorema-de-paro-opcional]]. En el [[procesos-de-ramificacion-de-galton-watson|proceso de Galton-Watson]], $Z_n/m^n$ es una martingala.

## Formulario

:::formula[Definición de martingala]
$$
\mathbb{E}[M_{n+1} \mid \mathcal{F}_n] = M_n, \qquad \mathbb{E}[|M_n|] < \infty
$$

- $M_n$: valor del proceso en el tiempo $n$.
- $\mathcal{F}_n$: información disponible en el tiempo $n$.
- $\mathbb{E}[\cdot \mid \mathcal{F}_n]$: esperanza condicional dada esa información.
- $\mathbb{E}[|M_n|]$: esperanza del valor absoluto, que debe ser finita.
:::

:::formula[Incremento de media cero]
$$
\mathbb{E}[D_{n+1} \mid \mathcal{F}_n] = 0, \qquad D_{n+1} = M_{n+1} - M_n
$$

- $D_{n+1}$: ganancia de la ronda $n + 1$.
- $M_{n+1}$, $M_n$: valores del proceso en dos tiempos consecutivos.
- $\mathcal{F}_n$: información antes de jugar la ronda $n + 1$.
:::

:::formula[Esperanza constante]
$$
\mathbb{E}[M_n] = \mathbb{E}[M_0]
$$

- $\mathbb{E}[M_n]$: esperanza del proceso en el tiempo $n$.
- $M_0$: valor inicial del proceso.
:::

:::formula[Varianza de una martingala cuadrado integrable]
$$
\operatorname{Var}(M_n) = \operatorname{Var}(M_0) + \sum_{k=1}^{n} \operatorname{Var}(D_k)
$$

- $\operatorname{Var}(M_n)$: varianza del proceso en el tiempo $n$.
- $\operatorname{Var}(M_0)$: varianza del valor inicial.
- $D_k$: incremento de la ronda $k$; $\operatorname{Var}(D_k)$ es su varianza.
- $n$: número de rondas.
:::

:::formula[Transformada de martingala]
$$
G_n = \sum_{k=1}^{n} H_k D_k
$$

- $G_n$: ganancia acumulada de una estrategia de apuestas después de $n$ rondas.
- $H_k$: monto apostado en la ronda $k$, decidido con la información $\mathcal{F}_{k-1}$.
- $D_k$: incremento de la martingala en la ronda $k$.
:::
