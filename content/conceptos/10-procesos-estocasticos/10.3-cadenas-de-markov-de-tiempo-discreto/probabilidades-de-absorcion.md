---
id: probabilidades-de-absorcion
titulo: Probabilidades de absorción
titulo_en: Absorption probabilities
alias:
  - probabilidad de terminar en un estado absorbente
  - matriz B
  - análisis del primer paso
modulo: 10
submodulo: '10.3'
orden: 12
nivel: intermedio
prerrequisitos:
  - estados-absorbentes
  - ley-de-probabilidad-total
etiquetas:
  - cadenas de Markov
  - absorción
  - análisis del primer paso
  - sistemas lineales
resumen: >
  La probabilidad bᵢₖ de que la cadena termine en el estado absorbente k partiendo de i resuelve un
  sistema lineal por análisis del primer paso; en forma matricial, B = (I - Q)⁻¹R.
formula: 'b_{ik} = p_{ik} + \sum_{j \text{ transitorio}} p_{ij}\, b_{jk}, \qquad \mathbf{B} = (\mathbf{I} - \mathbf{Q})^{-1}\mathbf{R}'
visualizacion:
  componente: MarkovAnalysis
  parametros:
    modo: absorcion
    vista: probabilidades
    estados:
      - Ventaja A
      - Iguales
      - Ventaja B
      - Gana A
      - Gana B
    matriz:
      - [0, 0.4, 0, 0.6, 0]
      - [0.6, 0, 0.4, 0, 0]
      - [0, 0.6, 0, 0, 0.4]
      - [0, 0, 0, 1, 0]
      - [0, 0, 0, 0, 1]
    inicial: 1
    corridas: 1500
referencias:
  - clave: ross-procesos
  - clave: blitzstein-hwang
publicado: true
---

## Intuición

En tenis, cuando el marcador de un juego llega a 40 iguales, se necesita ganar dos puntos seguidos para llevarse el juego. Si la jugadora A gana cada punto con probabilidad 0.6, ¿qué probabilidad tiene de ganar el juego desde iguales? El marcador puede ir y venir entre ventaja A, iguales y ventaja B muchas veces antes de terminar.

La clave es el análisis del primer paso: después de un punto, la jugadora está en otro estado del mismo juego, y su probabilidad de ganar desde ahí es la misma incógnita para ese estado. Desde iguales, con probabilidad 0.6 pasa a ventaja A y con 0.4 a ventaja B; desde ventaja A, con 0.6 gana y con 0.4 regresa a iguales. Estas relaciones forman un sistema de ecuaciones lineales que se resuelve sin necesidad de sumar sobre todas las secuencias posibles de puntos.

El resultado es más extremo que la probabilidad de ganar un punto: la ventaja de 0.6 por punto se convierte en 0.69 por juego desde iguales. Esa amplificación de pequeñas ventajas es típica de las cadenas absorbentes.

## Definición

:::teorema[Probabilidades de absorción]
En una cadena absorbente, sea $b_{ik}$ la probabilidad de terminar en el estado absorbente $k$ partiendo del transitorio $i$. Entonces
$$
b_{ik} = p_{ik} + \sum_{j \in T} p_{ij}\, b_{jk},
$$
donde $T$ es el conjunto de estados transitorios. En forma matricial, con la forma canónica de $\mathbf{P}$,
$$
\mathbf{B} = \mathbf{R} + \mathbf{Q}\mathbf{B} \quad\Longrightarrow\quad \mathbf{B} = (\mathbf{I} - \mathbf{Q})^{-1}\mathbf{R} = \mathbf{N}\mathbf{R}.
$$
:::

Cada renglón de $\mathbf{B}$ suma 1, porque la absorción es segura.

:::nota[Qué significa cada símbolo]
- $b_{ik}$: probabilidad de ser absorbido en $k$ partiendo de $i$.
- $i$, $j$: estados transitorios; $k$: estado absorbente.
- $T$: conjunto de estados transitorios.
- $p_{ik}$: probabilidad de ir directamente de $i$ a $k$.
- $p_{ij}$: probabilidad de pasar de $i$ al transitorio $j$.
- $\mathbf{B}$: matriz de probabilidades de absorción, renglones transitorios y columnas absorbentes.
- $\mathbf{Q}$, $\mathbf{R}$: bloques de la forma canónica.
- $\mathbf{I}$: identidad; $\mathbf{N} = (\mathbf{I} - \mathbf{Q})^{-1}$: matriz fundamental.
:::

## Cómo usar la visualización

Muchas corridas parten del estado inicial y se registra en qué estado absorbente termina cada una. Las barras comparan la fracción observada con la probabilidad exacta $b_{ik}$. La fórmula de arriba muestra el renglón de $\mathbf{B}$ del estado inicial como producto de $\mathbf{N}$ y $\mathbf{R}$, y debajo aparecen las tres matrices.

El selector cambia el estado inicial.

Experimentos sugeridos:

- Desde Iguales, observa que la fracción de juegos ganados por A se acerca a 0.692.
- Cambia el estado inicial a Ventaja A y verifica que la probabilidad sube a 0.877.

## Ejemplo

La jugadora A gana cada punto con probabilidad $p = 0.6$. Sean $x$, $y$, $z$ las probabilidades de que A gane el juego desde Ventaja A, Iguales y Ventaja B.

1. Desde Ventaja A: $x = 0.6 + 0.4\,y$.
2. Desde Iguales: $y = 0.6\,x + 0.4\,z$.
3. Desde Ventaja B: $z = 0.6\,y$ (si pierde el punto, pierde el juego).
4. Sustituyendo: $y = 0.6(0.6 + 0.4y) + 0.4(0.6y) = 0.36 + 0.24y + 0.24y$, de donde $y = 0.36/0.52 = 0.692$.
5. Entonces $x = 0.6 + 0.4 \cdot 0.692 = 0.877$ y $z = 0.6 \cdot 0.692 = 0.415$. En general, desde iguales $y = p^2/(p^2 + q^2)$.

:::figura[El ejemplo del tenis: desde Iguales la fracción de juegos ganados por A se acerca a 0.692.]{componente="MarkovAnalysis"}
```yaml
modo: absorcion
vista: probabilidades
estados:
  - Ventaja A
  - Iguales
  - Ventaja B
  - Gana A
  - Gana B
matriz:
  - [0, 0.4, 0, 0.6, 0]
  - [0.6, 0, 0.4, 0, 0]
  - [0, 0.6, 0, 0, 0.4]
  - [0, 0, 0, 1, 0]
  - [0, 0, 0, 0, 1]
inicial: 1
corridas: 1500
```
:::

## Propiedades

- **Renglones que suman 1.** $\sum_k b_{ik} = 1$ para cada transitorio $i$.
- **Funciones armónicas.** Para un $k$ fijo, $h(i) = b_{ik}$ satisface $h(i) = \sum_j p_{ij} h(j)$ en los transitorios, con $h = 1$ en $k$ y $h = 0$ en los otros absorbentes.
- **Amplificación.** En el tenis, $p^2/(p^2 + q^2)$ es mayor que $p$ cuando $p > \tfrac12$.
- **Monotonía.** Aumentar las probabilidades de acercarse a $k$ aumenta $b_{ik}$.
- **Martingala asociada.** $b_{X_n k}$ es una martingala: la probabilidad de terminar en $k$, evaluada en el estado actual, no tiene deriva.

:::figura[Propiedad de los renglones: desde Ventaja A, la jugadora gana 87.7 % de los juegos y pierde 12.3 %; las dos barras suman 1.]{componente="MarkovAnalysis"}
```yaml
modo: absorcion
vista: probabilidades
estados:
  - Ventaja A
  - Iguales
  - Ventaja B
  - Gana A
  - Gana B
matriz:
  - [0, 0.4, 0, 0.6, 0]
  - [0.6, 0, 0.4, 0, 0]
  - [0, 0.6, 0, 0, 0.4]
  - [0, 0, 0, 1, 0]
  - [0, 0, 0, 0, 1]
inicial: 0
corridas: 1500
```
:::

:::figura[Propiedad de la amplificación: con jugadoras parejas (p = 0.5) la probabilidad desde Iguales es exactamente 0.5; no hay nada que amplificar.]{componente="MarkovAnalysis"}
```yaml
modo: absorcion
vista: probabilidades
estados:
  - Ventaja A
  - Iguales
  - Ventaja B
  - Gana A
  - Gana B
matriz:
  - [0, 0.5, 0, 0.5, 0]
  - [0.5, 0, 0.5, 0, 0]
  - [0, 0.5, 0, 0, 0.5]
  - [0, 0, 0, 1, 0]
  - [0, 0, 0, 0, 1]
inicial: 1
corridas: 1500
```
:::

## Errores comunes

- **Usar solo la transición directa.** La probabilidad de terminar en $k$ no es $p_{ik}$: incluye todos los caminos que pasan por otros transitorios.
- **Olvidar las condiciones de frontera.** En los absorbentes $b_{kk} = 1$ y $b_{k'k} = 0$; sin ellas el sistema no tiene solución única.
- **Multiplicar $\mathbf{R}\mathbf{N}$ en lugar de $\mathbf{N}\mathbf{R}$.** Si el número de estados transitorios y el de absorbentes son distintos, el producto ni siquiera está definido; si coinciden, se puede calcular pero no tiene significado: el orden importa.

:::figura[Error común: solo la transición directa. Desde Iguales no hay flecha directa a Gana A, y aun así la probabilidad de ganar es 0.692.]{componente="MarkovAnalysis"}
```yaml
modo: absorcion
vista: probabilidades
estados:
  - Ventaja A
  - Iguales
  - Ventaja B
  - Gana A
  - Gana B
matriz:
  - [0, 0.4, 0, 0.6, 0]
  - [0.6, 0, 0.4, 0, 0]
  - [0, 0.6, 0, 0, 0.4]
  - [0, 0, 0, 1, 0]
  - [0, 0, 0, 0, 1]
inicial: 1
corridas: 300
semilla: 3
```
:::

## Conexiones

Se calculan sobre [[estados-absorbentes]] con la [[ley-de-probabilidad-total]] aplicada al primer paso, y resolver el sistema es un problema de [[sistemas-de-ecuaciones-lineales]]. La [[ruina-del-jugador-como-proceso]] es el ejemplo con dos absorbentes en una línea, y la inversa $(\mathbf{I} - \mathbf{Q})^{-1}$ es la de [[matriz-identidad-y-matriz-inversa]].

## Formulario

:::formula[Análisis del primer paso]
$$
b_{ik} = p_{ik} + \sum_{j \in T} p_{ij}\, b_{jk}
$$

- $b_{ik}$, $b_{jk}$: probabilidades de absorción en $k$ desde $i$ y desde $j$.
- $p_{ik}$: transición directa al absorbente $k$.
- $p_{ij}$: transición al transitorio $j$.
- $T$: estados transitorios.
:::

:::formula[Forma matricial]
$$
\mathbf{B} = (\mathbf{I} - \mathbf{Q})^{-1}\mathbf{R} = \mathbf{N}\mathbf{R}
$$

- $\mathbf{B}$: probabilidades de absorción.
- $\mathbf{I}$: identidad.
- $\mathbf{Q}$: transiciones entre transitorios.
- $\mathbf{R}$: transiciones de transitorios a absorbentes.
- $\mathbf{N}$: matriz fundamental.
:::

:::formula[Juego de tenis desde iguales]
$$
P(\text{gana A} \mid \text{iguales}) = \frac{p^2}{p^2 + q^2}
$$

- $p$: probabilidad de que A gane un punto.
- $q = 1 - p$: probabilidad de que lo pierda.
:::

:::formula[Renglones de B]
$$
\sum_{k} b_{ik} = 1
$$

- $k$: recorre los estados absorbentes.
- $b_{ik}$: probabilidad de terminar en $k$ desde $i$.
:::
