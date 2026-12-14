---
id: prueba-de-rachas
titulo: Prueba de rachas
titulo_en: Runs test
alias:
  - prueba de Wald-Wolfowitz
  - prueba de aleatoriedad
modulo: 6
submodulo: '6.6'
orden: 7
nivel: intermedio
prerrequisitos:
  - estadistica-no-parametrica
  - coeficiente-binomial
etiquetas:
  - inferencia
  - no paramétrica
  - aleatoriedad
  - secuencias
resumen: >
  Cuenta los bloques de símbolos iguales consecutivos en una sucesión de dos tipos. Muy pocas rachas
  indican agrupamiento y demasiadas, alternancia; bajo aleatoriedad su ley se obtiene contando.
formula: 'R = 1 + \#\{t : S_t \ne S_{t-1}\},\quad \mathbb{E}[R] = \frac{2 n_1 n_2}{N} + 1'
visualizacion:
  componente: RankTestLab
  parametros:
    modo: rachas
    n: 30
    persistencia: 0.75
referencias:
  - clave: wasserman
  - clave: brockwell-davis
publicado: true
---

## Intuición

Durante 30 días se anota si llovió (L) o no (S). Si el clima de un día no dependiera del anterior, las L y las S aparecerían mezcladas: habría rachas de dos o tres días iguales, pero también cambios frecuentes. Si el clima tiende a repetirse, aparecen pocas rachas largas: una semana lluviosa, luego otra seca. Si tiende a alternarse, aparecen muchísimas rachas de un solo día.

La prueba de rachas cuenta cuántos bloques de símbolos iguales hay y compara ese número con el que se esperaría si el orden fuera aleatorio. Para esa comparación no hace falta un modelo de lluvia: basta con saber cuántas L y cuántas S hubo y contar cuántas de las ordenaciones posibles tienen cada número de rachas.

## Definición

:::definicion[Número de rachas]
Sea $S_1, \dots, S_N$ una sucesión con $n_1$ símbolos de un tipo y $n_2$ del otro, $N = n_1 + n_2$. Una **racha** es un bloque maximal de símbolos iguales consecutivos y $R$ es el número de rachas. Bajo $H_0$: las $\binom{N}{n_1}$ ordenaciones son igualmente probables,
$$
P(R = 2m) = \frac{2\binom{n_1 - 1}{m - 1}\binom{n_2 - 1}{m - 1}}{\binom{N}{n_1}},\qquad
P(R = 2m + 1) = \frac{\binom{n_1 - 1}{m}\binom{n_2 - 1}{m - 1} + \binom{n_1 - 1}{m - 1}\binom{n_2 - 1}{m}}{\binom{N}{n_1}},
$$
$$
\mathbb{E}[R] = \frac{2 n_1 n_2}{N} + 1,\qquad \operatorname{Var}(R) = \frac{2 n_1 n_2 (2 n_1 n_2 - N)}{N^2 (N - 1)}.
$$
:::

Un valor de $R$ pequeño indica agrupamiento (dependencia positiva o un cambio de nivel); uno grande, alternancia. La prueba bilateral rechaza en ambos extremos.

:::nota[Qué significa cada símbolo]
- $S_t$: símbolo del día $t$; $n_1$, $n_2$: cuántos símbolos hay de cada tipo; $N$: longitud de la sucesión.
- $R$: número de rachas; $m$: número de rachas de cada tipo cuando $R$ es par.
- $\binom{a}{b}$: coeficiente binomial; $\mathbb{E}[R]$, $\operatorname{Var}(R)$: media y varianza de $R$ bajo $H_0$.
:::

## Cómo usar la visualización

Cada cuadro es un día: L con lluvia y S sin lluvia; la raya bajo los cuadros une los días de una misma racha. La animación recorre los días y cuenta una racha nueva cada vez que el clima cambia. Al final, $R$ se ubica en su ley exacta bajo aleatoriedad, con los valores al menos tan extremos en rojo. La probabilidad de repetir el clima controla la dependencia: 0.5 es una sucesión aleatoria.

Experimentos sugeridos:

1. Con persistencia 0.5, repetir con varias semillas: R cae casi siempre en el cuerpo de la distribución.
2. Subir la persistencia a 0.85: pocas rachas largas y un valor p pequeño en la cola izquierda.
3. Bajarla a 0.15: rachas de un día y un valor p pequeño en la cola derecha.

## Ejemplo

Una máquina produce 12 piezas en orden y se marca cada una como buena (B) o defectuosa (D): B B B D D B B B B D D D.

1. Rachas: BBB, DD, BBBB, DDD. $R = 4$, con $n_1 = 7$ buenas y $n_2 = 5$ defectuosas.
2. $\mathbb{E}[R] = 2 \cdot 7 \cdot 5/12 + 1 = 6.83$.
3. Ordenaciones: $\binom{12}{5} = 792$. Con $R = 2$ hay 2; con $R = 3$, $\binom{6}{1}\binom{4}{0} + \binom{6}{0}\binom{4}{1} = 10$; con $R = 4$, $2\binom{6}{1}\binom{4}{1} = 48$.
4. $P(R \le 4) = 60/792 = 0.076$; el valor p bilateral es aproximadamente $0.15$. Hay indicios de que los defectos llegan agrupados, pero no son concluyentes con 12 piezas.

:::figura[Clima persistente: los días se agrupan en pocas rachas largas, R queda muy por debajo de su media y cae en la cola izquierda.]{componente="RankTestLab"}
```yaml
modo: rachas
n: 40
persistencia: 0.85
semilla: 2
```
:::

## Propiedades

- **Libre de distribución:** solo condiciona en $n_1$ y $n_2$, no en ninguna probabilidad de lluvia.
- **Sirve para datos numéricos:** se marca cada valor como arriba o abajo de la mediana, o los residuos de un modelo como positivos o negativos.
- **Aproximación normal:** $(R - \mathbb{E}[R])/\sqrt{\operatorname{Var}(R)}$ es aproximadamente normal estándar para $n_1, n_2 \ge 10$.
- **Potencia limitada:** detecta agrupamiento o alternancia, pero no otros patrones, por ejemplo ciclos largos con la misma proporción de rachas.
- **Dos muestras (Wald-Wolfowitz):** al ordenar juntas dos muestras y marcar su origen, pocas rachas indican que las distribuciones difieren.

:::figura[Clima que tiende a alternarse: abundan las rachas de un día y R cae en la cola derecha de su distribución.]{componente="RankTestLab"}
```yaml
modo: rachas
n: 30
persistencia: 0.2
semilla: 6
```
:::

## Errores comunes

- **Pensar que solo detecta "muy pocas" rachas.** Demasiadas rachas también contradicen la aleatoriedad.
- **Concluir aleatoriedad cuando no se rechaza.** Solo indica que el número de rachas es compatible con ella.
- **Aplicarla a una variable continua sin dicotomizar.** Primero se clasifica cada valor como arriba o abajo de un umbral.

:::figura[Sucesión aleatoria (persistencia 0.5): el número de rachas queda cerca de su media y el valor p es grande.]{componente="RankTestLab"}
```yaml
modo: rachas
n: 30
persistencia: 0.5
```
:::

## Conexiones

Usa el [[coeficiente-binomial]] para contar ordenaciones, como las demás pruebas de la [[estadistica-no-parametrica]]. En series de tiempo complementa a la [[funcion-de-autocorrelacion]] para revisar si unos residuos se comportan como [[ruido-blanco]].

## Formulario

:::formula[Número de rachas]
$$
R = 1 + \#\{t \ge 2 : S_t \ne S_{t-1}\}
$$

- $R$: número de rachas; $S_t$: símbolo en la posición $t$; $\#$: número de cambios de símbolo.
:::

:::formula[Ley exacta para R par]
$$
P(R = 2m) = \frac{2\binom{n_1 - 1}{m - 1}\binom{n_2 - 1}{m - 1}}{\binom{N}{n_1}}
$$

- $m$: rachas de cada tipo; $n_1$, $n_2$: símbolos de cada tipo; $N = n_1 + n_2$; $\binom{a}{b}$: coeficiente binomial.
:::

:::formula[Ley exacta para R impar]
$$
P(R = 2m + 1) = \frac{\binom{n_1 - 1}{m}\binom{n_2 - 1}{m - 1} + \binom{n_1 - 1}{m - 1}\binom{n_2 - 1}{m}}{\binom{N}{n_1}}
$$

- Los dos sumandos corresponden a que haya una racha más del primer tipo o del segundo.
:::

:::formula[Media y varianza bajo aleatoriedad]
$$
\mathbb{E}[R] = \frac{2 n_1 n_2}{N} + 1,\qquad \operatorname{Var}(R) = \frac{2 n_1 n_2 (2 n_1 n_2 - N)}{N^2 (N - 1)}
$$

- $\mathbb{E}[R]$: número esperado de rachas; $\operatorname{Var}(R)$: su varianza.
:::
