---
id: irreducibilidad
titulo: Irreducibilidad
titulo_en: Irreducibility
alias:
  - cadena irreducible
modulo: 10
submodulo: '10.3'
orden: 7
nivel: intermedio
prerrequisitos:
  - clases-de-comunicacion
etiquetas:
  - cadenas de Markov
  - accesibilidad
  - conectividad
  - estructura de la cadena
resumen: >
  Una cadena es irreducible si todos sus estados se comunican: desde cualquier estado se puede llegar
  a cualquier otro con probabilidad positiva en algún número de pasos. Tiene una sola clase.
formula: '\forall\, i, j \in S\ \ \exists\, n \ge 0: \ p_{ij}^{(n)} > 0'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: alcance
    estados:
      - Norte
      - Centro
      - Sur
      - Costa
    matriz:
      - [0.5, 0.5, 0, 0]
      - [0, 0.4, 0.6, 0]
      - [0.2, 0, 0.3, 0.5]
      - [0, 0, 0.7, 0.3]
referencias:
  - clave: norris
  - clave: ross-procesos
publicado: true
---

## Intuición

Una empresa de renta de autos tiene sucursales en cuatro regiones. Los clientes devuelven el auto en la región de destino, así que cada auto se mueve al azar entre sucursales. Si desde cualquier sucursal un auto puede, tarde o temprano, terminar en cualquier otra, la flota nunca se queda atrapada en una parte de la red: el sistema es irreducible.

Irreducible significa que la cadena no se puede descomponer en partes separadas. No hace falta que haya una flecha directa entre cada par de estados; basta con que exista algún camino, quizá largo, de cada estado a cada otro. Si en cambio hubiera una sucursal de la que los autos nunca salen, o una región a la que nunca regresan, la cadena se partiría en clases.

La irreducibilidad es la condición básica para hablar del comportamiento a largo plazo sin depender del punto de partida: en una cadena finita irreducible existe una única distribución estacionaria, todos los estados se visitan infinitas veces y la fracción de tiempo en cada uno converge, empiece donde empiece.

## Definición

:::definicion[Cadena irreducible]
Una cadena de Markov con espacio de estados $S$ es irreducible si todo par de estados se comunica: para todos $i, j \in S$ existe $n \ge 0$ con $p_{ij}^{(n)} > 0$. Equivalentemente, tiene una sola clase de comunicación, o su diagrama de estados es un grafo dirigido fuertemente conexo.
:::

Para una cadena finita con $m$ estados basta revisar caminos de longitud a lo más $m - 1$: la cadena es irreducible si y solo si todas las entradas de $\sum_{n=0}^{m-1}\mathbf{P}^n$ son positivas.

:::nota[Qué significa cada símbolo]
- $S$: espacio de estados.
- $i$, $j$: estados cualesquiera.
- $p_{ij}^{(n)}$: probabilidad de ir de $i$ a $j$ en $n$ pasos.
- $n$: número de pasos.
- $m$: número de estados.
- $\mathbf{P}^n$: matriz de transición en $n$ pasos.
:::

## Cómo usar la visualización

La matriz de la derecha se llena por longitud de camino: en la etapa $k$ aparecen las parejas $(i, j)$ cuyo camino más corto mide exactamente $k$ pasos, y en el diagrama se resalta el último paso de esos caminos nuevos. Cuando ya no aparecen caminos nuevos, la fórmula indica si la cadena es irreducible o qué pareja falta. El panel cuenta las parejas conectadas.

Experimentos sugeridos:

- Observa que de Norte a Costa no hay flecha directa, pero en la etapa 3 aparece el camino Norte, Centro, Sur, Costa.
- Verifica que al final las 16 entradas están llenas: la red de sucursales es irreducible.

## Ejemplo

Con las cuatro sucursales (Norte, Centro, Sur, Costa) y la matriz de la visualización:

1. Flechas directas: Norte a Centro, Centro a Sur, Sur a Norte y a Costa, Costa a Sur, además de los lazos.
2. De Norte a Costa: Norte, Centro, Sur, Costa, con probabilidad $0.5 \cdot 0.6 \cdot 0.5 = 0.15$ en tres pasos.
3. De Costa a Norte: Costa, Sur, Norte, con probabilidad $0.7 \cdot 0.2 = 0.14$ en dos pasos.
4. De Centro a Norte: Centro, Sur, Norte, $0.6 \cdot 0.2 = 0.12$ en dos pasos.
5. Todas las parejas se conectan con caminos de a lo más 3 pasos, así que la cadena es irreducible. Si Sur dejara de enviar autos a Norte, ningún estado podría volver a Norte ni, por tanto, a Centro, y la cadena se partiría en tres clases: {Norte}, {Centro} y {Sur, Costa}.

:::figura[El ejemplo de las sucursales: la matriz de pasos mínimos se completa en tres etapas, así que la cadena es irreducible.]{componente="MarkovAnalysis"}
```yaml
modo: alcance
estados:
  - Norte
  - Centro
  - Sur
  - Costa
matriz:
  - [0.5, 0.5, 0, 0]
  - [0, 0.4, 0.6, 0]
  - [0.2, 0, 0.3, 0.5]
  - [0, 0, 0.7, 0.3]
```
:::

## Propiedades

- **Una sola clase.** Irreducible equivale a que la partición en clases tenga un solo bloque.
- **Estacionaria única.** Una cadena finita irreducible tiene una única distribución estacionaria, con todas sus entradas positivas.
- **Recurrencia.** En una cadena finita irreducible todos los estados son recurrentes positivos.
- **Criterio matricial.** Para $m$ estados, irreducible si y solo si $(\mathbf{I} + \mathbf{P})^{m-1}$ tiene todas sus entradas positivas.
- **No implica convergencia.** Una cadena irreducible puede ser periódica, y entonces $\mathbf{P}^n$ no converge.

:::figura[Propiedad de una sola clase rota: si Sur deja de enviar autos a Norte, la matriz de pasos mínimos queda con huecos y la cadena no es irreducible.]{componente="MarkovAnalysis"}
```yaml
modo: alcance
estados:
  - Norte
  - Centro
  - Sur
  - Costa
matriz:
  - [0.5, 0.5, 0, 0]
  - [0, 0.4, 0.6, 0]
  - [0, 0, 0.5, 0.5]
  - [0, 0, 0.7, 0.3]
```
:::

:::figura[Propiedad de que no implica convergencia: un ciclo de turnos de vigilancia es irreducible, aunque la cadena es periódica.]{componente="MarkovAnalysis"}
```yaml
modo: alcance
estados:
  - Mañana
  - Tarde
  - Noche
matriz:
  - [0, 1, 0]
  - [0, 0, 1]
  - [1, 0, 0]
```
:::

## Errores comunes

- **Exigir flechas directas entre todos los pares.** Basta con un camino; la matriz de transición puede tener muchos ceros.
- **Revisar solo un sentido.** Que todos los estados sean accesibles desde uno no basta; también hay que poder volver.
- **Confundir irreducible con aperiódica.** Son condiciones distintas; la convergencia a la distribución estacionaria necesita ambas.

:::figura[Error común: revisar un solo sentido. En un embudo de ventas todos los estados son accesibles desde Prospecto, pero Cliente no regresa a ninguno, así que la cadena no es irreducible.]{componente="MarkovAnalysis"}
```yaml
modo: alcance
estados:
  - Prospecto
  - Contacto
  - Propuesta
  - Cliente
matriz:
  - [0.5, 0.5, 0, 0]
  - [0.2, 0.3, 0.5, 0]
  - [0.1, 0.2, 0.3, 0.4]
  - [0, 0, 0, 1]
```
:::

## Conexiones

Es el caso de [[clases-de-comunicacion]] con un solo bloque, y se reconoce en el [[diagrama-de-estados]] como conexidad fuerte. Las [[caminatas-aleatorias-en-grafos]] conexos son cadenas irreducibles, y el criterio con potencias usa las [[ecuaciones-de-chapman-kolmogorov]]. La matriz de pasos mínimos es una forma de recorrer el grafo por niveles.

## Formulario

:::formula[Irreducibilidad]
$$
\forall\, i, j \in S\ \ \exists\, n \ge 0: \ p_{ij}^{(n)} > 0
$$

- $\forall$: para todo; $\exists$: existe.
- $i$, $j$: estados del espacio $S$.
- $n$: número de pasos.
- $p_{ij}^{(n)}$: probabilidad de ir de $i$ a $j$ en $n$ pasos.
:::

:::formula[Criterio matricial]
$$
\big((\mathbf{I} + \mathbf{P})^{m-1}\big)_{ij} > 0 \quad \text{para todos } i, j
$$

- $\mathbf{I}$: matriz identidad.
- $\mathbf{P}$: matriz de transición.
- $m$: número de estados.
- $i$, $j$: índices de renglón y columna.
:::

:::formula[Probabilidad de un camino]
$$
P(i \to k_1 \to \cdots \to j) = p_{i k_1} \cdots p_{k_{r} j}
$$

- $k_1, \dots, k_r$: estados intermedios del camino.
- $p_{ab}$: probabilidades de transición de cada paso.
:::
