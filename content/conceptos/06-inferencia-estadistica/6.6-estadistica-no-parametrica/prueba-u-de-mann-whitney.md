---
id: prueba-u-de-mann-whitney
titulo: Prueba U de Mann-Whitney
titulo_en: Mann-Whitney U test
alias:
  - prueba de la suma de rangos de Wilcoxon
  - Wilcoxon-Mann-Whitney
  - prueba WMW
modulo: 6
submodulo: '6.6'
orden: 4
nivel: intermedio
prerrequisitos:
  - estadistica-no-parametrica
  - prueba-t-de-dos-muestras
etiquetas:
  - inferencia
  - no paramétrica
  - rangos
  - dos muestras
resumen: >
  Compara dos grupos independientes juntando los datos, ordenándolos y sumando los rangos de uno de
  ellos. U cuenta los pares en que un grupo supera al otro y tiene ley exacta bajo la nula.
formula: 'U = R_1 - \frac{n_1(n_1+1)}{2} = \#\{(i, j) : X_i > Y_j\}'
visualizacion:
  componente: RankTestLab
  parametros:
    modo: rangos
    grupos: 2
    n: 8
    efecto: 1
referencias:
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

Dos sucursales de un banco quieren saber si en una se espera más que en la otra. Se juntan las esperas de los clientes de ambas, se ordenan de la más corta a la más larga y se anota a qué sucursal pertenece cada posición. Si las dos sucursales fueran iguales, las etiquetas quedarían revueltas a lo largo de la fila; si en una se espera más, sus clientes se amontonan al final.

La suma de rangos de una sucursal mide ese amontonamiento. Equivale a contar, entre todos los pares formados por un cliente de cada sucursal, en cuántos esperó más el de la primera. Bajo la nula de distribuciones iguales, todas las maneras de repartir los rangos entre los dos grupos son igual de probables, y la ley del estadístico se obtiene contando, sin suponer normalidad. Un cliente que esperó una hora recibe el rango más alto, no un peso desproporcionado.

## Definición

:::definicion[Prueba U de Mann-Whitney]
Sean $X_1, \dots, X_{n_1}$ con distribución continua $F$ y $Y_1, \dots, Y_{n_2}$ con distribución continua $G$, todas independientes. Para $H_0: F = G$ se ordena la muestra combinada de tamaño $N = n_1 + n_2$, se asigna a cada observación su rango y se suma el de las $X$: $R_1$. El estadístico es
$$
U = R_1 - \frac{n_1(n_1 + 1)}{2} = \sum_{i=1}^{n_1}\sum_{j=1}^{n_2} \mathbf{1}\{X_i > Y_j\}.
$$
Bajo $H_0$ las $\binom{N}{n_1}$ asignaciones de rangos al primer grupo son equiprobables, con
$$
\mathbb{E}[U] = \frac{n_1 n_2}{2},\qquad \operatorname{Var}(U) = \frac{n_1 n_2 (N + 1)}{12}.
$$
:::

$U/(n_1 n_2)$ estima $P(X > Y)$, la probabilidad de que un cliente de la primera sucursal espere más que uno de la segunda. La prueba detecta alternativas en que esa probabilidad difiere de 1/2.

:::nota[Qué significa cada símbolo]
- $X_i$, $Y_j$: observaciones de los grupos 1 y 2; $F$, $G$: sus distribuciones; $n_1$, $n_2$: tamaños; $N$: tamaño total.
- $R_1$: suma de los rangos del grupo 1 en la muestra combinada; $U$: número de pares con $X_i > Y_j$.
- $\mathbf{1}\{\cdot\}$: indicadora; $\binom{N}{n_1}$: número de formas de elegir los rangos del grupo 1.
- $\mathbb{E}[U]$, $\operatorname{Var}(U)$: media y varianza de $U$ bajo $H_0$ sin empates.
:::

## Cómo usar la visualización

Arriba, cada cliente aparece en la fila de su sucursal según su espera en minutos. En cada paso, la siguiente espera más corta baja a la recta de rangos. Al terminar se muestran las sumas de rangos, $U$ y su posición en la ley exacta bajo la nula (barras grises), con la región al menos tan extrema en rojo. Las lecturas comparan el valor p con el de la t de Welch.

Experimentos sugeridos:

1. Activar "Un cliente esperó 60 min": en la recta de rangos ese cliente solo ocupa el último lugar y $U$ apenas cambia, mientras el valor p de Welch sube.
2. Llevar la diferencia a 0 y comprobar que $U$ cae cerca del centro de la ley, $n^2/2$.
3. Elegir la forma Cauchy y comparar los dos valores p.

## Ejemplo

Se mide el tiempo de secado (horas) de dos pinturas: A: 5.1, 6.3, 4.8, 7.0; B: 7.4, 6.8, 8.1, 7.9, 6.5.

1. Orden conjunto: 4.8 (A), 5.1 (A), 6.3 (A), 6.5 (B), 6.8 (B), 7.0 (A), 7.4 (B), 7.9 (B), 8.1 (B).
2. Rangos de A: 1, 2, 3, 6; $R_1 = 12$.
3. $U = 12 - 4 \cdot 5/2 = 2$: solo en 2 de los 20 pares la pintura A tarda más (7.0 frente a 6.5 y 6.8).
4. De las $\binom{9}{4} = 126$ asignaciones equiprobables, $U \le 2$ ocurre en 4 ($U = 0$: 1, $U = 1$: 1, $U = 2$: 2). Valor p bilateral: $2 \times 4/126 = 0.063$.

:::figura[Dos sucursales con 6 clientes cada una y una diferencia clara: los clientes de B ocupan casi todos los rangos altos, U = 1 y el valor p exacto es 0.004.]{componente="RankTestLab"}
```yaml
modo: rangos
grupos: 2
n: 6
efecto: 2
semilla: 1
```
:::

## Propiedades

- **Equivalencia:** la suma de rangos $R_1$ y $U$ dan la misma prueba; $U_1 + U_2 = n_1 n_2$.
- **Invariancia:** no cambia con transformaciones crecientes de los datos.
- **Eficiencia:** $3/\pi \approx 0.955$ frente a la t con datos normales, y mayor con colas pesadas.
- **Hipótesis que contrasta:** en general, $P(X > Y) = 1/2$; solo bajo un modelo de desplazamiento ($G(x) = F(x - \delta)$) se convierte en una prueba de medianas.
- **Empates:** se usan rangos promedio y la varianza $\frac{n_1 n_2}{12}\big(N + 1 - \frac{\sum_k (t_k^3 - t_k)}{N(N-1)}\big)$, con $t_k$ el tamaño de cada grupo de empates.

:::figura[Con una espera de 60 minutos en la sucursal B, ese cliente solo toma el último rango: Mann-Whitney da un valor p de 0.065 y la t de Welch, inflada por esa espera, 0.21.]{componente="RankTestLab"}
```yaml
modo: rangos
grupos: 2
n: 8
efecto: 1
atipico: true
```
:::

## Errores comunes

- **Decir que compara medianas sin más.** Si las formas difieren (por ejemplo, varianzas distintas), puede rechazar con medianas iguales o no rechazar con medianas distintas.
- **Aplicarla a datos pareados.** Si cada sujeto se mide dos veces corresponde la prueba de rangos con signo.
- **Olvidar la corrección por empates** en datos discretos, como escalas de 1 a 5.

:::figura[Grupos sin diferencia: los colores se mezclan a lo largo de la recta de rangos y U = 32 cae justo en el centro de su ley, con valor p 1.]{componente="RankTestLab"}
```yaml
modo: rangos
grupos: 2
n: 8
efecto: 0
semilla: 6
```
:::

## Conexiones

Es la alternativa no paramétrica a la [[prueba-t-de-dos-muestras]]. Se generaliza a más grupos con la [[prueba-de-kruskal-wallis]]; su estimador asociado es el [[estimador-de-hodges-lehmann]] de dos muestras y es un caso de [[estadisticos-u]].

## Formulario

:::formula[Estadístico U]
$$
U = R_1 - \frac{n_1(n_1+1)}{2} = \sum_{i=1}^{n_1}\sum_{j=1}^{n_2} \mathbf{1}\{X_i > Y_j\}
$$

- $U$: pares en que el grupo 1 supera al 2; $R_1$: suma de rangos del grupo 1; $n_1$, $n_2$: tamaños; $X_i$, $Y_j$: observaciones; $\mathbf{1}\{\cdot\}$: indicadora.
:::

:::formula[Media y varianza bajo la nula]
$$
\mathbb{E}[U] = \frac{n_1 n_2}{2},\qquad \operatorname{Var}(U) = \frac{n_1 n_2 (N+1)}{12}
$$

- $N = n_1 + n_2$: tamaño total; $\mathbb{E}[U]$, $\operatorname{Var}(U)$: media y varianza de $U$ sin empates.
:::

:::formula[Varianza con empates]
$$
\operatorname{Var}(U) = \frac{n_1 n_2}{12}\Big(N + 1 - \frac{\sum_k (t_k^3 - t_k)}{N(N-1)}\Big)
$$

- $t_k$: número de observaciones en el grupo de empates $k$; la suma recorre todos los grupos de valores repetidos.
:::

:::formula[Probabilidad de superioridad]
$$
\hat{P}(X > Y) = \frac{U}{n_1 n_2}
$$

- $\hat{P}(X > Y)$: estimación de la probabilidad de que una observación del grupo 1 supere a una del grupo 2.
:::
