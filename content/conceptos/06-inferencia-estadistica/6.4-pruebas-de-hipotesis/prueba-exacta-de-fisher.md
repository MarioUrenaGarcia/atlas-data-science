---
id: prueba-exacta-de-fisher
titulo: Prueba exacta de Fisher
titulo_en: Fisher's exact test
alias:
  - prueba de Fisher
  - prueba hipergeométrica
modulo: 6
submodulo: '6.4'
orden: 26
nivel: intermedio
prerrequisitos:
  - prueba-chi-cuadrada-de-independencia
  - distribucion-hipergeometrica
etiquetas:
  - inferencia
  - pruebas exactas
  - tablas 2 x 2
  - conteos pequeños
resumen: >
  Para una tabla 2 x 2 con márgenes fijos, la celda superior izquierda sigue una distribución hipergeométrica
  bajo independencia. El valor p suma las probabilidades exactas de las tablas tan o menos probables que la observada.
formula: 'P(a \mid \text{márgenes}) = \frac{\binom{a + b}{a}\binom{c + d}{c}}{\binom{n}{a + c}},\qquad p = \sum_{P(a'') \le P(a)} P(a'')'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: conteos
    prueba: fisher
    n: 12
    efecto: 0.4
referencias:
  - clave: agresti
  - clave: casella-berger
    capitulo: '8'
publicado: true
---

## Intuición

Ronald Fisher contaba la historia de una colega que afirmaba distinguir si en su taza se había servido primero la leche o el té. Se prepararon 8 tazas, 4 de cada tipo, y ella debía señalar las 4 con leche primero. Si adivinara al azar, el número de aciertos seguiría una distribución hipergeométrica, porque se eligen 4 tazas de 8 sin reemplazo. Acertar 3 de 4 ocurre con probabilidad $16/70$, y algo igual o más extremo, en cualquier sentido, con probabilidad 0.49: no es evidencia de una habilidad especial.

La **prueba exacta de Fisher** generaliza esa idea a cualquier tabla 2 x 2: fija los totales y calcula la probabilidad exacta de cada tabla posible bajo independencia. No usa aproximaciones, así que sirve con muestras muy pequeñas.

## Definición

:::definicion[Prueba exacta de Fisher]
Sea la tabla $\begin{pmatrix} a & b \\ c & d \end{pmatrix}$ con $n = a + b + c + d$. Condicionando a los márgenes, bajo independencia $a$ sigue una hipergeométrica:
$$
P(a \mid \text{márgenes}) = \frac{\binom{a + b}{a}\binom{c + d}{c}}{\binom{n}{a + c}}.
$$
El valor p bilateral suma las probabilidades de todas las tablas con los mismos márgenes cuya probabilidad no supera la de la observada.
:::

:::nota[Qué significa cada símbolo]
- $a$, $b$, $c$, $d$: conteos de la tabla; $n$: total.
- $a + b$, $c + d$: totales de fila; $a + c$: total de la primera columna.
- $\binom{m}{k}$: coeficiente binomial; $p$: valor p.
:::

## Cómo usar la visualización

Dos grupos de 12 con proporciones de éxito 0.3 y 0.7. A la izquierda la tabla observada; a la derecha, la distribución exacta de la celda del tratamiento dados los márgenes, con las barras que cuentan para el valor p en rojo y la observada con contorno.

Experimentos sugeridos:

1. Observar cómo el valor p es la suma de las barras rojas.
2. Bajar los grupos a 5: con tan pocos datos la prueba rara vez rechaza.
3. Poner el efecto en 0: la prueba es conservadora y rechaza menos del 5 %.

## Ejemplo

La degustación de té: $\begin{pmatrix} 3 & 1 \\ 1 & 3 \end{pmatrix}$, márgenes 4 y 4.

1. $P(a = 3) = \binom{4}{3}\binom{4}{1}/\binom{8}{4} = 16/70 = 0.229$.
2. Tablas posibles: $a = 0, 1, 2, 3, 4$ con probabilidades $1/70$, $16/70$, $36/70$, $16/70$ y $1/70$.
3. Las de probabilidad no mayor a $16/70$: $a = 0, 1, 3, 4$.
4. $p = (1 + 16 + 16 + 1)/70 = 0.486$.

:::figura[Grupos de 8 con proporciones 0.3 y 0.7: la distribución exacta tiene pocas tablas posibles.]{componente="HypothesisTestViz"}
```yaml
modo: conteos
prueba: fisher
n: 8
efecto: 0.4
```
:::

## Propiedades

- **Exacta:** no requiere conteos grandes.
- **Conservadora:** por la discreción, su nivel real suele ser menor que $\alpha$.
- **Condicional a los márgenes:** la inferencia trata los totales como fijos.
- **Con muestras grandes** coincide prácticamente con la ji cuadrada.

:::figura[Grupos de 40: con más datos la distribución exacta se parece a una normal y la prueba gana potencia.]{componente="HypothesisTestViz"}
```yaml
modo: conteos
prueba: fisher
n: 40
efecto: 0.3
```
:::

## Errores comunes

- **Usar la ji cuadrada con esperados pequeños** cuando se puede usar la prueba exacta.
- **Esperar que su nivel sea exactamente α.** Es exacta en el cálculo, pero conservadora en el nivel.
- **Usarla con datos pareados.** Para pares se usa McNemar.

:::figura[Sin efecto y grupos de 10: la prueba rechaza menos del 5 % de las veces por ser conservadora.]{componente="HypothesisTestViz"}
```yaml
modo: conteos
prueba: fisher
n: 10
efecto: 0
```
:::

## Conexiones

Sustituye a la [[prueba-chi-cuadrada-de-independencia]] con conteos pequeños usando la [[distribucion-hipergeometrica]]. Para proporciones con muestras grandes coincide con la [[prueba-de-proporciones]].

## Formulario

:::formula[Probabilidad hipergeométrica]
$$
P(a \mid \text{márgenes}) = \frac{\binom{a + b}{a}\binom{c + d}{c}}{\binom{n}{a + c}}
$$

- $a$, $b$, $c$, $d$: celdas de la tabla de 2 por 2, con $a$ y $b$ en la primera fila; $n$: total; $\binom{m}{k}$: coeficiente binomial.
:::

:::formula[Valor p bilateral]
$$
p = \sum_{a' :\ P(a') \le P(a)} P(a' \mid \text{márgenes})
$$

- $p$: valor p; $a$: celda observada; $a'$: cada valor posible de esa celda con los márgenes fijos; $P(a')$: su probabilidad hipergeométrica. Se suman las tablas no más probables que la observada.
:::
