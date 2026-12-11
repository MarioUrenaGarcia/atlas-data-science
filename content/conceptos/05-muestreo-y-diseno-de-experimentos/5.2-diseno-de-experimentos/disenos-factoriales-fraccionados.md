---
id: disenos-factoriales-fraccionados
titulo: Diseños factoriales fraccionados
titulo_en: Fractional factorial designs
alias:
  - factorial fraccionado
  - diseño 2 a la k menos p
  - fracción de un factorial
modulo: 5
submodulo: '5.2'
orden: 12
nivel: avanzado
prerrequisitos:
  - efectos-principales-e-interacciones
relaciones:
  - tipo: caso-particular
    id: disenos-factoriales
etiquetas:
  - generadores
  - cribado de factores
  - diseño de experimentos
  - eficiencia
resumen: >
  Experimento que corre solo una fracción de las combinaciones de un factorial 2 a la k, elegida con
  generadores. Ahorra corridas a cambio de que ciertos efectos se estimen mezclados con otros.
formula: '2^{k-p}\ \text{corridas}, \qquad D = ABC \;\Rightarrow\; I = ABCD'
visualizacion:
  componente: FactorialLab
  parametros:
    modo: fraccionado
    k: 4
    generadores:
      - ['D=ABC']
      - ['D=AB']
    nombresFactores: [Temperatura, Presión, Concentración, Agitación]
    modelo:
      A: 3
      B: -2
      C: 1.5
      D: 2.5
      AB: 1
    media: 70
    ruido: 0.4
    variable: Pureza del producto
    unidad: '%'
referencias:
  - clave: montgomery-doe
    capitulo: '8'
publicado: true
---

## Intuición

Un ingeniero sospecha que cuatro factores afectan la pureza de un producto químico. Un factorial completo $2^4$ requiere 16 corridas, y cada corrida tarda un día. Pero es razonable pensar que solo los efectos principales y algunas interacciones dobles importan; las interacciones de tres o cuatro factores casi nunca son grandes. ¿Hace falta gastar 16 corridas para estimar efectos que se supone nulos?

Un **diseño factorial fraccionado** corre la mitad (o un cuarto, o un octavo) de las combinaciones, elegida con cuidado. Se arma un factorial completo con tres factores (8 corridas) y el cuarto factor se fija con una regla, el **generador**: por ejemplo, el nivel de agitación es el producto de los signos de los otros tres, $D = ABC$. Las 8 corridas resultantes siguen equilibradas para cada factor, y los efectos principales se estiman casi como en el completo. El precio es que cada columna estima la suma de dos efectos, por ejemplo $A$ junto con $BCD$; si esa interacción triple es despreciable, no se pierde nada.

## Definición

:::definicion[Diseño factorial fraccionado]
Un diseño $2^{k-p}$ tiene $k$ factores de dos niveles y $2^{k-p}$ corridas. Se construye con un factorial completo en $k - p$ factores básicos y $p$ factores adicionales definidos por **generadores** de la forma $D = ABC$, que asignan a cada corrida el producto de los signos de los factores indicados. Los generadores determinan la **relación definitoria**, el conjunto de palabras $I$ cuyas columnas de signos son constantes $+1$.
:::

Con $D = ABC$, al multiplicar ambos lados por $D$ y usar $D^2 = I$ se obtiene $I = ABCD$. Multiplicando cualquier efecto por la relación definitoria se obtienen sus **alias**, los efectos cuyas columnas de signos coinciden con la suya en las corridas del diseño:
$$
A \cdot ABCD = BCD, \qquad AB \cdot ABCD = CD,
$$
de modo que la columna de $A$ estima $A + BCD$ y la de $AB$ estima $AB + CD$.

:::nota[Qué significa cada símbolo]
- $k$: número de factores; $p$: número de generadores.
- $2^{k-p}$: número de corridas, la fracción $1/2^p$ del factorial completo.
- $A, B, C, D$: factores y, también, sus columnas de signos.
- $D = ABC$: generador; $I$: columna de unos.
- $I = ABCD$: relación definitoria.
- $A + BCD$: los dos efectos que la columna de $A$ no puede separar.
:::

## Cómo usar la visualización

La tabla muestra las 8 corridas con los signos de cada factor; la última columna es la pureza obtenida. Al reproducir aparecen primero las columnas del factorial básico, luego la columna generada con su regla, la relación definitoria y las respuestas. Al final, las lecturas indican qué efectos estima cada columna y comparan la estimación con el efecto real.

Experimentos sugeridos:

- Con $D = ABC$, observa que la estimación de cada efecto principal queda cerca de su valor real.
- Cambia el generador a $D = AB$: la columna de $D$ ahora estima $D + AB$, y como hay una interacción $AB$ real, el efecto de la agitación sale inflado.
- Revisa en la tabla que cada columna tiene cuatro signos más y cuatro menos.

## Ejemplo

Un diseño $2^{3-1}$ con generador $C = AB$:

| Corrida | $A$ | $B$ | $C = AB$ |
| --- | --- | --- | --- |
| 1 | $-$ | $-$ | $+$ |
| 2 | $+$ | $-$ | $-$ |
| 3 | $-$ | $+$ | $-$ |
| 4 | $+$ | $+$ | $+$ |

1. Relación definitoria: $C = AB \Rightarrow I = ABC$.
2. Alias: $A = BC$, $B = AC$, $C = AB$; cada efecto principal está mezclado con una interacción doble.
3. Con 4 corridas se estiman tres columnas: $A + BC$, $B + AC$ y $C + AB$.
4. Si las respuestas son 20, 26, 23 y 35, la columna de $A$ da $\frac{26 + 35}{2} - \frac{20 + 23}{2} = 30.5 - 21.5 = 9$, que es $A + BC$.

:::figura[El diseño 2 a la 3 menos 1 del ejemplo, para un proceso de soldadura: cada efecto principal queda mezclado con una interacción doble.]{componente="FactorialLab"}
```yaml
modo: fraccionado
k: 3
generadores:
  - ['C=AB']
nombresFactores: [Corriente, Velocidad, Gas]
modelo:
  A: 4
  B: 1.5
  C: 2
media: 26
ruido: 0.3
variable: Resistencia de la soldadura
unidad: MPa
```
:::

## Propiedades

- **Equilibrio:** cada columna tiene la mitad de signos positivos, y las columnas de los factores son ortogonales.
- **Ahorro:** la fracción $1/2^p$ reduce las corridas a la mitad, la cuarta parte o menos.
- **Alias:** cada columna estima la suma de $2^p$ efectos; la elección de generadores decide qué efectos se mezclan.
- **Secuencialidad:** si un alias resulta ambiguo, se puede correr la fracción complementaria (con el generador de signo opuesto) y separar los efectos.

:::figura[Propiedad del generador: con D = AB (segunda opción del selector) la columna de agitación estima D + AB. Como la interacción de temperatura y presión es real, la estimación de la agitación se desvía de su valor.]{componente="FactorialLab"}
```yaml
modo: fraccionado
k: 4
generadores:
  - ['D=AB']
  - ['D=ABC']
nombresFactores: [Temperatura, Presión, Concentración, Agitación]
modelo:
  A: 3
  B: -2
  C: 1.5
  D: 2.5
  AB: 1
media: 70
ruido: 0.4
variable: Pureza del producto
unidad: '%'
```
:::

## Errores comunes

- **Olvidar los alias al interpretar.** Atribuir a $D$ un efecto que en realidad es $AB$ lleva a ajustar el factor equivocado.
- **Elegir generadores sin pensar en qué interacciones pueden existir.** Conviene mezclar los efectos importantes con interacciones de orden alto.
- **No aleatorizar el orden de las corridas**, igual que en un factorial completo.

:::figura[Error de olvidar los alias: en una soldadura, la fracción con D = AB hace que la columna del gas protector estime D + AB. El gas casi no influye (0.4 MPa), pero la interacción de corriente y velocidad sí (3 MPa), y se termina ajustando el factor equivocado.]{componente="FactorialLab"}
```yaml
modo: fraccionado
k: 4
generadores:
  - ['D=AB']
nombresFactores: [Corriente, Velocidad, Precalentamiento, Gas protector]
modelo:
  A: 4
  B: -2
  C: 1
  D: 0.2
  AB: 1.5
media: 420
ruido: 0.3
variable: Resistencia de la unión
unidad: MPa
```
:::

## Conexiones

Los diseños fraccionados son subconjuntos de los [[disenos-factoriales|diseños factoriales]] completos y se interpretan con [[efectos-principales-e-interacciones]]. La calidad de una fracción se mide con su resolución y la estructura de alias que generan sus generadores. Se usan sobre todo para cribar muchos factores antes de estudiarlos a fondo con la metodología de superficie de respuesta.

## Formulario

:::formula[Número de corridas]
$$
2^{k-p}
$$

- $k$: factores; $p$: generadores; $2^{k-p}$: corridas de la fracción, una de cada $2^p$ del factorial completo.
:::

:::formula[Relación definitoria a partir de un generador]
$$
D = ABC \;\Rightarrow\; I = ABCD
$$

- $A$, $B$, $C$, $D$: columnas de signos de los factores.
- $I$: columna de signos constantes $+1$; multiplicando el generador por $D$ y usando $D^2 = I$ se obtiene $I = ABCD$.
:::

:::formula[Alias de un efecto]
$$
\text{alias}(w) = w \cdot \text{palabra de } I
$$

- $w$: un efecto; $I$: identidad de la relación definitoria, cuyas palabras se multiplican por $w$.
- Las letras repetidas se cancelan, por ejemplo $A \cdot ABCD = BCD$.
:::
