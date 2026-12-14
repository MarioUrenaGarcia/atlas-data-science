---
id: clasificacion-uno-contra-todos-y-uno-contra-uno
titulo: Clasificación uno contra todos y uno contra uno
titulo_en: One-vs-rest and one-vs-one classification
alias:
  - uno contra el resto
  - OvR
  - OvA
  - OvO
  - descomposición multiclase
modulo: 13
submodulo: '13.3'
orden: 7
nivel: intermedio
prerrequisitos:
  - regresion-logistica-como-clasificador
etiquetas:
  - clasificación multiclase
  - modelos lineales
  - combinación de clasificadores
  - votación
resumen: >
  Estrategias para resolver un problema de K clases con clasificadores binarios: uno contra todos entrena K
  modelos y elige el más confiado; uno contra uno entrena uno por cada par de clases y decide por votación.
formula: '\text{OvR: } \hat{y} = \arg\max_k P_k(\mathbf{x}), \qquad \text{OvO: } \hat{y} = \arg\max_k \sum_{j \ne k} \mathbf{1}\{\text{el modelo } (k, j) \text{ elige } k\}'
visualizacion:
  componente: LinearClassifierLab
  parametros:
    modo: multiclase
    estrategia: uno-contra-todos
    clases: 3
    dispersion: 1
    puntos: 120
referencias:
  - clave: bishop
  - clave: hastie-esl
publicado: true
---

## Intuición

Muchos algoritmos, como el perceptrón o las máquinas de vectores de soporte, saben separar solo dos clases. Para clasificar frutas en manzanas, naranjas y peras hay dos formas de reutilizarlos. La primera, uno contra todos, entrena un clasificador por fruta: manzana contra el resto, naranja contra el resto y pera contra el resto; ante una fruta nueva, gana la clase cuyo clasificador está más seguro.

La segunda, uno contra uno, entrena un clasificador por cada par: manzana contra naranja, manzana contra pera y naranja contra pera. Cada uno vota y gana la clase con más votos. Cada modelo ve menos datos, solo los de sus dos clases, pero el número de modelos crece como el cuadrado del número de clases.

Ninguna de las dos es perfecta. Con uno contra todos, en algunas zonas ningún clasificador dice "es mi clase" o lo dicen varios; con uno contra uno, puede haber empates en los votos. En esas zonas se necesita una regla de desempate, como la probabilidad más alta. La función softmax evita el problema entrenando un solo modelo conjunto.

## Definición

:::definicion[Uno contra todos y uno contra uno]
Para $K$ clases:

- **Uno contra todos (OvR).** Para cada $k$ se entrena un clasificador binario $P_k(\mathbf{x})$ con la clase $k$ como positiva y las demás como negativas. La predicción es $\hat{y} = \arg\max_k P_k(\mathbf{x})$. Se entrenan $K$ modelos, cada uno con todos los datos.
- **Uno contra uno (OvO).** Para cada par $k < j$ se entrena un clasificador con solo los datos de las clases $k$ y $j$. Cada modelo vota por una de sus dos clases y la predicción es la clase con más votos. Se entrenan $K(K - 1)/2$ modelos.
:::

Con clasificadores lineales, cada modelo binario tiene una frontera recta; las regiones combinadas tienen bordes formados por tramos de esas rectas.

:::nota[Qué significa cada símbolo]
- $K$: número de clases.
- $P_k(\mathbf{x})$: probabilidad o puntaje del clasificador de la clase $k$ contra el resto.
- $\arg\max_k$: clase que alcanza el valor máximo.
- $\mathbf{1}\{\cdot\}$: indicadora; vale 1 si el modelo del par $(k, j)$ elige $k$.
- $K(K - 1)/2$: número de pares de clases.
:::

## Cómo usar la visualización

La animación agrega un modelo binario por paso: su frontera aparece sólida, las anteriores quedan punteadas, y el fondo muestra la decisión de ese modelo. En el último paso se combinan todos los modelos y el fondo muestra la clase predicha; las zonas tenues son aquellas en que los modelos binarios no coinciden, donde decide la regla de desempate. El panel da el número de modelos, los puntos que usa cada uno, la exactitud combinada y la fracción del plano en conflicto.

Se controlan la estrategia y la dispersión de los grupos.

Experimentos sugeridos:

- Con uno contra todos, observa la zona central tenue donde ningún modelo, o más de uno, reclama el punto.
- Cambia a uno contra uno y verifica que cada modelo usa solo los puntos de sus dos clases.
- Sube la dispersión y observa que baja la exactitud y que las zonas en conflicto se llenan de puntos.

## Ejemplo

Clasificación de frutas en $K = 3$ clases con 300 frutas, 100 de cada clase.

1. Uno contra todos: 3 modelos, cada uno entrenado con las 300 frutas, de las cuales 100 son positivas y 200 negativas.
2. Uno contra uno: $3 \cdot 2/2 = 3$ modelos, cada uno con 200 frutas balanceadas.
3. Con $K = 10$ clases: OvR entrena 10 modelos con todos los datos; OvO entrena 45 modelos, cada uno con una quinta parte de los datos.
4. Una fruta con probabilidades OvR $(0.62, 0.55, 0.10)$ se asigna a la clase 1, aunque dos modelos la reclaman.
5. En OvO, si los votos quedan $(1, 1, 1)$, hay empate total y se desempata con la suma de probabilidades.

:::figura[El ejemplo de tres clases con uno contra todos: los tres modelos binarios dejan una zona central en conflicto, que la combinación resuelve con la probabilidad más alta.]{componente="LinearClassifierLab"}
```yaml
modo: multiclase
estrategia: uno-contra-todos
clases: 3
dispersion: 1
puntos: 120
```
:::

## Propiedades

- **Número de modelos.** OvR entrena $K$ modelos y OvO $K(K - 1)/2$.
- **Datos por modelo.** En OvR cada modelo usa todos los datos y está desbalanceado (una clase contra $K - 1$); en OvO cada modelo usa solo dos clases, balanceadas si las clases lo están.
- **Zonas ambiguas.** Ambas estrategias dejan regiones donde los modelos binarios se contradicen y hace falta una regla de desempate.
- **Alternativa conjunta.** La regresión logística multinomial con softmax produce probabilidades coherentes sin zonas ambiguas.

:::figura[Propiedad de uno contra uno con cuatro clases: se entrenan seis modelos, uno por par, y las regiones finales se deciden por votación.]{componente="LinearClassifierLab"}
```yaml
modo: multiclase
estrategia: uno-contra-uno
clases: 4
dispersion: 1
puntos: 160
```
:::

## Errores comunes

- **Comparar puntajes de modelos OvR que no están calibrados.** Si los modelos dan puntajes en escalas distintas, el máximo no es una comparación justa.
- **Ignorar el desbalance de OvR.** Cada modelo ve una clase contra muchas y tiende a decir "resto".
- **Creer que OvO siempre es más lento.** Entrena más modelos, pero cada uno con menos datos; para algoritmos cuyo costo crece más que linealmente con los datos puede ser más rápido.

:::figura[Error común: ignorar las zonas en conflicto. Con grupos dispersos y uno contra todos, cerca de una cuarta parte del plano queda en zonas donde los modelos se contradicen, y ahí caen muchos puntos.]{componente="LinearClassifierLab"}
```yaml
modo: multiclase
estrategia: uno-contra-todos
clases: 3
dispersion: 2.2
puntos: 120
```
:::

## Conexiones

Reutiliza clasificadores binarios como el [[perceptron]] o la [[regresion-logistica-como-clasificador|regresión logística]], cada uno con su [[frontera-de-decision-lineal]]. La [[funcion-softmax]] es la alternativa con un solo modelo. Su evaluación usa la [[matriz-de-confusion]] con varias clases.

## Formulario

:::formula[Uno contra todos]
$$
\hat{y} = \arg\max_{k = 1, \dots, K} P_k(\mathbf{x})
$$

- $P_k$: probabilidad del modelo de la clase $k$ contra el resto.
:::

:::formula[Uno contra uno]
$$
\hat{y} = \arg\max_{k} \sum_{j \ne k} \mathbf{1}\{\text{el modelo } (k, j) \text{ elige } k\}
$$

- La suma cuenta los votos que recibe la clase $k$ de los modelos en que participa.
:::

:::formula[Número de modelos]
$$
\text{OvR: } K, \qquad \text{OvO: } \frac{K(K - 1)}{2}
$$

- $K$: número de clases.
:::
