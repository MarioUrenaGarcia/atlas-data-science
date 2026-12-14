---
id: prueba-de-rangos-con-signo-de-wilcoxon
titulo: Prueba de rangos con signo de Wilcoxon
titulo_en: Wilcoxon signed-rank test
alias:
  - Wilcoxon de una muestra
  - Wilcoxon pareada
  - prueba de los rangos signados
modulo: 6
submodulo: '6.6'
orden: 3
nivel: intermedio
prerrequisitos:
  - prueba-de-los-signos
etiquetas:
  - inferencia
  - no paramétrica
  - rangos
  - datos pareados
  - simetría
resumen: >
  Ordena las diferencias por su tamaño absoluto y suma los rangos de las positivas. Usa el signo y la
  magnitud relativa de cada cambio, y supone simetría alrededor de la mediana bajo la nula.
formula: 'W^+ = \sum_{i=1}^{n} R_i\,\mathbf{1}\{D_i > 0\},\quad \mathbb{E}_{H_0}[W^+] = \frac{n(n+1)}{4}'
visualizacion:
  componente: RankTestLab
  parametros:
    modo: pareadas
    prueba: wilcoxon
    n: 10
    efecto: -0.6
referencias:
  - clave: wasserman
  - clave: casella-berger
publicado: true
---

## Intuición

La prueba de los signos trata igual un cambio de presión de 1 mmHg que uno de 25. La de Wilcoxon conserva algo más: ordena los cambios por su tamaño, sin importar el signo, y les asigna rangos 1, 2, 3... Después suma los rangos de los cambios positivos.

Si el tratamiento no hace nada y los cambios son simétricos alrededor de cero, cada rango tiene la misma probabilidad de llevar signo positivo que negativo, y la suma de los rangos positivos queda cerca de la mitad del total. Si los cambios grandes son casi todos negativos, la suma de positivos sale pequeña, porque solo le tocan rangos bajos.

Al usar rangos y no los valores, un cambio enorme recibe el rango más alto y nada más: la prueba gana potencia respecto a la de los signos sin perder la robustez frente a valores extremos.

## Definición

:::definicion[Prueba de rangos con signo]
Sean $D_1, \dots, D_n$ diferencias independientes con distribución continua y simétrica alrededor de $\theta$. Para $H_0: \theta = 0$ se descartan las diferencias nulas, se asigna a cada $|D_i|$ su rango $R_i$ entre $1$ y $n$ y se calcula
$$
W^+ = \sum_{i=1}^{n} R_i\,\mathbf{1}\{D_i > 0\}.
$$
Bajo $H_0$, los signos son independientes de los rangos y valen $+$ o $-$ con probabilidad 1/2, de modo que $W^+$ tiene la misma ley que $\sum_{k=1}^{n} k\,B_k$ con $B_k$ Bernoulli(1/2) independientes:
$$
\mathbb{E}[W^+] = \frac{n(n+1)}{4}, \qquad \operatorname{Var}(W^+) = \frac{n(n+1)(2n+1)}{24}.
$$
:::

:::nota[Qué significa cada símbolo]
- $D_i$: diferencia del par $i$ (después menos antes); $\theta$: centro de simetría de las diferencias.
- $R_i$: rango de $|D_i|$ entre los valores absolutos; $n$: número de diferencias distintas de cero.
- $\mathbf{1}\{D_i > 0\}$: vale 1 si la diferencia es positiva y 0 si no; $W^+$: suma de rangos positivos.
- $B_k$: variable que vale 1 si el rango $k$ tiene signo positivo; $\mathbb{E}$ y $\operatorname{Var}$: esperanza y varianza bajo $H_0$.
:::

## Cómo usar la visualización

Arriba, el cambio de presión de cada paciente en mmHg. Abajo, los cambios ya revisados ordenados por tamaño absoluto: la altura de cada barra es el rango, hacia arriba si la presión subió y hacia abajo si bajó. La animación avanza del cambio más pequeño al más grande. La gráfica final es la ley exacta de $W^+$ bajo la nula, con la región al menos tan extrema en rojo.

Experimentos sugeridos:

1. Con el cambio mediano en 0, observar que las barras hacia arriba y hacia abajo se mezclan y $W^+$ queda cerca de $n(n+1)/4$.
2. Con un efecto moderado, notar que las barras largas apuntan casi todas hacia abajo.
3. Comparar el valor p con el de la prueba de los signos para los mismos datos: Wilcoxon suele dar uno menor.

## Ejemplo

Ocho corredores prueban unos tenis nuevos; diferencia de tiempo en 5 km (segundos, nuevo menos anterior): $-14, -3, +5, -22, -9, -1, -17, +2$.

1. Valores absolutos ordenados: 1, 2, 3, 5, 9, 14, 17, 22, con rangos 1 a 8.
2. Positivos: $+5$ (rango 4) y $+2$ (rango 2). Entonces $W^+ = 6$.
3. Bajo $H_0$: $\mathbb{E}[W^+] = 8 \cdot 9/4 = 18$. De los $2^8 = 256$ patrones de signos, 14 dan $W^+ \le 6$, así que $P(W^+ \le 6) = 14/256 = 0.0547$.
4. Valor p bilateral: $0.109$. La prueba de los signos, con 2 positivos de 8, da $p = 2 \times 37/256 = 0.289$.

:::figura[Diez pacientes con efecto moderado: las barras largas apuntan hacia abajo, la suma de rangos positivos es pequeña y su valor p exacto es 0.027.]{componente="RankTestLab"}
```yaml
modo: pareadas
prueba: wilcoxon
n: 10
efecto: -0.5
semilla: 4
```
:::

## Propiedades

- **Exacta y libre de distribución** dentro de la clase de distribuciones continuas simétricas.
- **Eficiencia alta:** frente a la t con datos normales vale $3/\pi \approx 0.955$, y nunca baja de 0.864 en distribuciones simétricas.
- **Estimador asociado:** el estimador de Hodges-Lehmann, mediana de los promedios $(D_i + D_j)/2$, es el valor de $\theta$ que equilibra $W^+$.
- **Empates:** con valores absolutos repetidos se usan rangos promedio y una varianza corregida.
- **Aproximación normal:** $(W^+ - n(n+1)/4)/\sqrt{n(n+1)(2n+1)/24}$ es aproximadamente normal estándar para $n$ de unos 20 en adelante.

:::figura[Sin efecto: las barras hacia arriba y hacia abajo se alternan y W⁺ = 50 queda cerca de su media de 39 (valor p 0.42).]{componente="RankTestLab"}
```yaml
modo: pareadas
prueba: wilcoxon
n: 12
efecto: 0
```
:::

## Errores comunes

- **Aplicarla con diferencias muy asimétricas.** La simetría es parte de la nula; si falla, la prueba puede rechazar aunque la mediana sea 0.
- **Usarla para dos muestras independientes.** Para grupos independientes corresponde la prueba de Mann-Whitney.
- **Ordenar los valores con signo.** Los rangos se asignan a los valores absolutos.

:::figura[Los mismos diez pacientes con la prueba de los signos: al ignorar el tamaño de los cambios, el valor p sube a 0.109.]{componente="RankTestLab"}
```yaml
modo: pareadas
prueba: signos
n: 10
efecto: -0.5
semilla: 4
```
:::

## Conexiones

Mejora la [[prueba-de-los-signos]] y es la alternativa no paramétrica de la [[prueba-t-pareada]]. Su versión para dos muestras es la [[prueba-u-de-mann-whitney]], y su estimador asociado es el [[estimador-de-hodges-lehmann]].

## Formulario

:::formula[Estadístico de rangos con signo]
$$
W^+ = \sum_{i=1}^{n} R_i\,\mathbf{1}\{D_i > 0\}
$$

- $W^+$: suma de rangos positivos; $R_i$: rango de $|D_i|$; $D_i$: diferencia $i$; $n$: diferencias distintas de 0; $\mathbf{1}\{\cdot\}$: indicadora.
:::

:::formula[Media y varianza bajo la nula]
$$
\mathbb{E}[W^+] = \frac{n(n+1)}{4},\qquad \operatorname{Var}(W^+) = \frac{n(n+1)(2n+1)}{24}
$$

- $\mathbb{E}[W^+]$: esperanza de $W^+$ bajo $H_0$; $\operatorname{Var}(W^+)$: su varianza; $n$: número de diferencias.
:::

:::formula[Aproximación normal]
$$
Z = \frac{W^+ - n(n+1)/4}{\sqrt{n(n+1)(2n+1)/24}} \approx \mathcal{N}(0, 1)
$$

- $Z$: estadístico estandarizado; $\mathcal{N}(0, 1)$: normal estándar.
:::

:::formula[Eficiencia frente a la t con datos normales]
$$
\text{ERA} = \frac{3}{\pi} \approx 0.955
$$

- $\text{ERA}$: eficiencia relativa asintótica; $\pi$: la constante 3.14159...
:::
