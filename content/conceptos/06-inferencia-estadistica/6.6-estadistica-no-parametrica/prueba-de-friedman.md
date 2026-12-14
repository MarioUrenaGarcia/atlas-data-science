---
id: prueba-de-friedman
titulo: Prueba de Friedman
titulo_en: Friedman test
alias:
  - ANOVA de rangos de dos factores
  - prueba de rangos por bloques
modulo: 6
submodulo: '6.6'
orden: 6
nivel: intermedio
prerrequisitos:
  - prueba-de-kruskal-wallis
  - diseno-de-bloques-completos-aleatorizados
etiquetas:
  - inferencia
  - no paramétrica
  - rangos
  - bloques
  - medidas repetidas
resumen: >
  Compara k tratamientos medidos en los mismos b bloques ordenando los valores dentro de cada bloque;
  así las diferencias entre bloques no afectan la prueba. Q se compara con una ji cuadrada.
formula: 'Q = \frac{12}{b k (k+1)} \sum_{j=1}^{k} R_j^2 - 3b(k+1)'
visualizacion:
  componente: RankTestLab
  parametros:
    modo: friedman
    bloques: 6
    tratamientos: 3
    efecto: 1.5
    bloque: 3
referencias:
  - clave: wasserman
  - clave: montgomery-doe
publicado: true
---

## Intuición

Seis conductores ven tres diseños de señal de tránsito y se mide su tiempo de reacción. Unos conductores son mucho más lentos que otros en todo; esa diferencia es enorme comparada con la que pueda haber entre señales. Si se juntaran todos los tiempos, los conductores lentos ocuparían los rangos altos sin importar la señal, y la diferencia entre señales quedaría oculta.

La prueba de Friedman ordena los tiempos dentro de cada conductor: a cada uno le pregunta solo cuál señal vio más rápido, cuál en segundo lugar y cuál al final. Cada conductor reparte los rangos 1, 2 y 3. Si las señales fueran equivalentes, cada orden sería igual de probable y las sumas de rangos por señal quedarían parecidas. Si una señal es consistentemente la más rápida, acumula muchos rangos 1 y su suma se separa.

## Definición

:::definicion[Prueba de Friedman]
Sean $X_{ij}$ las mediciones del tratamiento $j = 1, \dots, k$ en el bloque $i = 1, \dots, b$, independientes entre bloques. Dentro de cada bloque se asignan rangos $r_{ij}$ de $1$ a $k$ y se suman por tratamiento: $R_j = \sum_{i=1}^{b} r_{ij}$. Para $H_0$: dentro de cada bloque, todas las ordenaciones de los tratamientos son igualmente probables,
$$
Q = \frac{12}{b k (k+1)} \sum_{j=1}^{k} R_j^2 - 3b(k+1) = \frac{12}{b k (k+1)} \sum_{j=1}^{k} \Big(R_j - \frac{b(k+1)}{2}\Big)^2.
$$
Para $b$ moderado, $Q \approx \chi^2_{k-1}$ bajo $H_0$ y el valor p es $P(\chi^2_{k-1} \ge Q)$.
:::

:::nota[Qué significa cada símbolo]
- $X_{ij}$: medición del tratamiento $j$ en el bloque $i$; $b$: número de bloques; $k$: número de tratamientos.
- $r_{ij}$: rango de $X_{ij}$ dentro de su bloque; $R_j$: suma de rangos del tratamiento $j$.
- $b(k+1)/2$: valor esperado de $R_j$ bajo $H_0$; $Q$: estadístico de Friedman; $\chi^2_{k-1}$: ji cuadrada con $k - 1$ grados de libertad.
:::

## Cómo usar la visualización

La tabla muestra los tiempos de reacción en milisegundos; cada paso ordena una fila (un conductor) y escribe junto a cada tiempo su rango dentro de la fila. A la derecha crecen las sumas de rangos de cada señal, con la línea punteada del valor esperado sin efecto. Al final, $Q$ se ubica en la densidad ji cuadrada. Las lecturas comparan con Kruskal-Wallis aplicado a los mismos números sin tomar en cuenta los bloques.

Experimentos sugeridos:

1. Subir las diferencias entre conductores: Friedman no cambia, Kruskal-Wallis pierde la señal.
2. Poner la diferencia entre señales en 0 y observar que las barras quedan cerca de la línea punteada.
3. Aumentar el número de conductores con un efecto pequeño: Q crece y el valor p baja.

## Ejemplo

Cuatro catadores ordenan tres cafés (A, B, C) según su preferencia, 1 = el que menos les gustó:

| Catador | A | B | C |
| --- | --- | --- | --- |
| 1 | 1 | 3 | 2 |
| 2 | 1 | 3 | 2 |
| 3 | 2 | 3 | 1 |
| 4 | 1 | 3 | 2 |

1. Sumas: $R_A = 5$, $R_B = 12$, $R_C = 7$; bajo $H_0$ cada una vale en promedio $4 \cdot 4/2 = 8$.
2. $\sum R_j^2 = 25 + 144 + 49 = 218$.
3. $Q = \frac{12}{4 \cdot 3 \cdot 4} \cdot 218 - 3 \cdot 4 \cdot 4 = 54.5 - 48 = 6.5$.
4. $P(\chi^2_2 \ge 6.5) = e^{-3.25} = 0.039$. Con solo 4 bloques la aproximación es gruesa; la ley exacta da un valor p de 0.042, y la conclusión al 5 % es la misma.

:::figura[Seis conductores muy distintos entre sí: dentro de cada fila la señal S3 suele ser la más lenta (sumas de rangos 6, 13 y 17) y Friedman da un valor p de 0.006, aunque los tiempos absolutos varíen cientos de milisegundos.]{componente="RankTestLab"}
```yaml
modo: friedman
bloques: 6
tratamientos: 3
efecto: 3
bloque: 5
semilla: 3
```
:::

## Propiedades

- **Elimina el efecto de bloque** sin estimarlo: solo importa el orden dentro de cada bloque.
- **Libre de distribución** bajo $H_0$; no supone normalidad ni varianzas iguales entre tratamientos.
- **Con $k = 2$** equivale a la prueba de los signos sobre las diferencias de cada bloque.
- **Eficiencia:** frente al ANOVA de dos factores con datos normales vale $\frac{3k}{\pi(k+1)}$, que crece hacia $3/\pi$ con $k$.
- **Comparaciones posteriores:** si se rechaza, se comparan pares de tratamientos con sus sumas de rangos y un ajuste de comparaciones múltiples.

:::figura[Sin diferencia entre señales: las sumas de rangos (20.5, 18.5, 26 y 15) rondan el valor esperado de 20 y Q = 4.76 cae en el cuerpo de la ji cuadrada (valor p 0.19).]{componente="RankTestLab"}
```yaml
modo: friedman
bloques: 8
tratamientos: 4
efecto: 0
bloque: 3
```
:::

## Errores comunes

- **Ignorar los bloques y usar Kruskal-Wallis.** La variación entre sujetos se suma al error y la prueba pierde potencia.
- **Usarla con bloques incompletos.** Si a un bloque le falta un tratamiento, hacen falta versiones adaptadas (Durbin, Skillings-Mack).
- **Leer el rechazo como "cada tratamiento difiere de los demás".** Solo indica que no todas las ordenaciones son equiprobables.

:::figura[Diferencias enormes entre conductores con un efecto pequeño de las señales: Friedman, que compara dentro de cada fila, da un valor p de 0.007; Kruskal-Wallis con los mismos números, 0.82.]{componente="RankTestLab"}
```yaml
modo: friedman
bloques: 10
tratamientos: 3
efecto: 1.5
bloque: 8
semilla: 7
```
:::

## Conexiones

Es la versión por bloques de la [[prueba-de-kruskal-wallis]] y el análogo no paramétrico del [[diseno-de-bloques-completos-aleatorizados]]. Con dos tratamientos se reduce a la [[prueba-de-los-signos]].

## Formulario

:::formula[Estadístico de Friedman]
$$
Q = \frac{12}{b k (k+1)} \sum_{j=1}^{k} R_j^2 - 3b(k+1)
$$

- $Q$: estadístico; $b$: número de bloques; $k$: número de tratamientos; $R_j$: suma de rangos del tratamiento $j$.
:::

:::formula[Suma de rangos de un tratamiento]
$$
R_j = \sum_{i=1}^{b} r_{ij},\qquad \mathbb{E}_{H_0}[R_j] = \frac{b(k+1)}{2}
$$

- $r_{ij}$: rango del tratamiento $j$ dentro del bloque $i$; $\mathbb{E}_{H_0}$: esperanza bajo la nula.
:::

:::formula[Valor p aproximado]
$$
p = P\big(\chi^2_{k-1} \ge Q\big)
$$

- $\chi^2_{k-1}$: ji cuadrada con $k - 1$ grados de libertad; $p$: valor p.
:::

:::formula[Eficiencia frente al ANOVA de dos factores]
$$
\text{ERA} = \frac{3k}{\pi(k+1)}
$$

- $\text{ERA}$: eficiencia relativa asintótica con datos normales; $k$: número de tratamientos; $\pi$: la constante 3.14159...
:::
