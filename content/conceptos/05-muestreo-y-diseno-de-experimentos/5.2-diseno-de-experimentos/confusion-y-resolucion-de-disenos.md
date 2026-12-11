---
id: confusion-y-resolucion-de-disenos
titulo: Confusión (aliasing) y resolución de diseños
titulo_en: Aliasing and design resolution
alias:
  - aliasing
  - alias
  - resolución III
  - resolución IV
  - resolución V
  - estructura de alias
modulo: 5
submodulo: '5.2'
orden: 13
nivel: avanzado
prerrequisitos:
  - disenos-factoriales-fraccionados
relaciones:
  - tipo: relacionado
    id: efectos-principales-e-interacciones
etiquetas:
  - alias
  - resolución
  - diseños fraccionados
  - relación definitoria
resumen: >
  En un diseño fraccionado, dos efectos confundidos tienen la misma columna de signos y no pueden
  separarse. La resolución, longitud de la palabra más corta de la relación definitoria, indica cuáles.
formula: '\text{Resolución} = \min\{|w| : w \in \text{relación definitoria}\}'
visualizacion:
  componente: FactorialLab
  parametros:
    modo: fraccionado
    k: 5
    generadores:
      - ['D=AB', 'E=AC']
      - ['E=ABCD']
    nombresFactores: [Harina, Azúcar, Mantequilla, Huevo, Temperatura]
    modelo:
      A: 2
      B: 1.5
      C: -1
      D: 0.5
      E: 1.2
      AB: 1
    media: 7
    ruido: 0.2
    variable: Calificación del pastel
    unidad: puntos
referencias:
  - clave: montgomery-doe
    capitulo: '8'
publicado: true
---

## Intuición

Un panadero quiere estudiar cinco ingredientes del pastel con pocas horneadas. Con 8 horneadas (un diseño $2^{5-2}$) cada columna del diseño representa a la vez un efecto principal y una o varias interacciones: lo que se mide como "efecto del huevo" puede ser, en parte, el efecto conjunto de harina y azúcar. Cuando dos efectos comparten la misma columna de signos, los datos no pueden distinguirlos: están **confundidos** (en inglés, *aliased*).

La **resolución** resume qué tan grave es la confusión. En resolución III, los efectos principales están confundidos con interacciones dobles: solo sirve si se puede suponer que esas interacciones no existen. En resolución IV, los efectos principales quedan libres de interacciones dobles, aunque estas se confunden entre sí. En resolución V, los efectos principales y las interacciones dobles se estiman sin confundirse entre ellos. Con 16 horneadas ($2^{5-1}$) se alcanza resolución V para los cinco ingredientes.

## Definición

:::definicion[Confusión y resolución]
En un diseño $2^{k-p}$, dos efectos $w_1$ y $w_2$ están **confundidos** (son alias) si sus columnas de signos son iguales o una es el negativo de la otra en todas las corridas; esto ocurre si y solo si $w_1 w_2$ pertenece a la relación definitoria. La **resolución** del diseño es la longitud de la palabra más corta de la relación definitoria:
$$
R = \min\{|w| : w \in \text{relación definitoria}\}.
$$
:::

Si la resolución es $R$, ningún efecto de orden $i$ está confundido con un efecto de orden menor que $R - i$. En particular:

- **Resolución III:** efectos principales confundidos con interacciones dobles.
- **Resolución IV:** efectos principales libres de interacciones dobles; interacciones dobles confundidas entre sí.
- **Resolución V:** efectos principales e interacciones dobles libres entre sí; las dobles se confunden con las triples.

Con varios generadores, la relación definitoria contiene los productos de todos ellos: con $D = AB$ y $E = AC$ es $I = ABD = ACE = BCDE$, de resolución III.

:::nota[Qué significa cada símbolo]
- $k$: factores; $p$: generadores; $2^{k-p}$: corridas.
- $w$, $w_1$, $w_2$: efectos, escritos como palabras de letras de factores.
- $|w|$: longitud de la palabra, el número de factores que contiene.
- $R$: resolución del diseño, que se escribe con números romanos.
- $I$: columna de unos; la relación definitoria lista las palabras iguales a $I$.
:::

## Cómo usar la visualización

El selector alterna entre dos diseños para los cinco ingredientes: la fracción de 8 corridas con $D = AB$ y $E = AC$, y la de 16 corridas con $E = ABCD$. Al reproducir se construyen las columnas, la relación definitoria y las respuestas. Las lecturas indican la resolución y qué efectos estima cada columna, junto con el valor real de cada efecto.

Experimentos sugeridos:

- Con la fracción de 8 corridas, observa que la columna del huevo ($D$) estima $D + AB$: como la interacción de harina y azúcar existe, el efecto del huevo sale muy inflado.
- Cambia a la fracción de 16 corridas: la resolución pasa de III a V y cada efecto principal se estima cerca de su valor real.
- Cuenta las palabras de la relación definitoria en cada caso: tres en la primera fracción, una en la segunda.

## Ejemplo

Para cinco factores en 8 corridas con generadores $D = AB$ y $E = AC$:

1. Palabras básicas: $ABD$ y $ACE$.
2. Su producto: $ABD \cdot ACE = A^2 BCDE = BCDE$.
3. Relación definitoria: $I = ABD = ACE = BCDE$; la palabra más corta tiene 3 letras, resolución III.
4. Alias de $D$: $D \cdot ABD = AB$, $D \cdot ACE = ACDE$, $D \cdot BCDE = BCE$; la columna de $D$ estima $D + AB + ACDE + BCE$.
5. Con generadores $D = ABC$ y $E = ABC$ el diseño no serviría: $D$ y $E$ tendrían la misma columna. Una mejor elección para 8 corridas no existe con cinco factores: todas las fracciones $2^{5-2}$ tienen resolución III.

:::figura[Una fracción de resolución IV con 8 corridas para cuatro factores de un proceso de impresión: los efectos principales se estiman sin interferencia de las interacciones dobles, que quedan confundidas por pares.]{componente="FactorialLab"}
```yaml
modo: fraccionado
k: 4
generadores:
  - ['D=ABC']
nombresFactores: [Tinta, Papel, Velocidad, Humedad]
modelo:
  A: 1.5
  B: -1
  C: 2
  D: 0.8
  AB: 0.6
  CD: 0.4
media: 90
ruido: 0.3
variable: Nitidez de la impresión
unidad: puntos
```
:::

## Propiedades

- **Mayor resolución, menos confusión entre efectos de orden bajo**, a cambio de más corridas o menos factores.
- **Principio de jerarquía de efectos:** en la práctica, los efectos principales y las interacciones dobles dominan; por eso resolución IV o V suele bastar.
- **Proyección:** un diseño de resolución $R$ contiene un factorial completo en cualquier subconjunto de $R - 1$ factores.
- **La confusión puede usarse a propósito:** al correr un factorial en bloques, se confunde con los bloques una interacción de orden alto para no perder efectos importantes.

:::figura[Propiedad de la jerarquía: si no existe la interacción de harina y azúcar, incluso la fracción de resolución III estima bien los efectos principales.]{componente="FactorialLab"}
```yaml
modo: fraccionado
k: 5
generadores:
  - ['D=AB', 'E=AC']
nombresFactores: [Harina, Azúcar, Mantequilla, Huevo, Temperatura]
modelo:
  A: 2
  B: 1.5
  C: -1
  D: 0.5
  E: 1.2
media: 7
ruido: 0.2
variable: Calificación del pastel
unidad: puntos
```
:::

## Errores comunes

- **Elegir la fracción solo por el número de corridas**, sin revisar su resolución ni su estructura de alias.
- **Interpretar un efecto grande en resolución III como efecto principal seguro.** Puede ser la interacción confundida con él.
- **Creer que la resolución lo resume todo:** dos diseños con la misma resolución pueden tener distinta cantidad de palabras cortas; se prefiere el de menor aberración, con menos palabras de longitud mínima.

:::figura[Error de leer un efecto grande en resolución III como efecto principal: en un pan, la columna de la levadura estima C + AB. La levadura apenas cambia la altura (0.6 cm), pero la interacción de temperatura y tiempo sí (4 cm), y la columna sale cerca de 4.6 cm.]{componente="FactorialLab"}
```yaml
modo: fraccionado
k: 3
generadores:
  - ['C=AB']
nombresFactores: [Temperatura del horno, Tiempo de horneado, Levadura]
modelo:
  A: 1.5
  B: 1
  C: 0.3
  AB: 2
media: 6
ruido: 0.2
variable: Altura del pan
unidad: cm
```
:::

## Conexiones

La confusión es la consecuencia inevitable de los [[disenos-factoriales-fraccionados]], y la resolución resume cuáles [[efectos-principales-e-interacciones]] quedan separados. Algebraicamente, las palabras de la relación definitoria forman un grupo bajo la multiplicación con cancelación de letras repetidas, y los alias son las clases de ese grupo. La misma idea de confundir deliberadamente efectos poco importantes se usa para dividir un factorial en bloques.

## Formulario

:::formula[Resolución]
$$
R = \min\{|w| : w \in \text{relación definitoria}\}
$$

- $R$: resolución del diseño, que se escribe con números romanos (III, IV, V).
- $w$: palabra de la relación definitoria; $|w|$: su número de letras.
:::

:::formula[Confusión entre dos efectos]
$$
w_1 \text{ y } w_2 \text{ confundidos} \iff w_1 w_2 \in \text{relación definitoria}
$$

- $w_1$, $w_2$: palabras que nombran dos efectos, por ejemplo $A$ y $BD$.
- El producto de palabras cancela las letras repetidas, porque cada columna al cuadrado es la columna de unos $I$.
:::

:::formula[Relación definitoria con dos generadores]
$$
I = W_1 = W_2 = W_1 W_2
$$

- $I$: columna de unos, la identidad del producto de columnas.
- $W_1$, $W_2$: palabras básicas obtenidas de cada generador, por ejemplo $D = AB \Rightarrow W_1 = ABD$.
- $W_1 W_2$: su producto, con las letras repetidas canceladas.
:::
