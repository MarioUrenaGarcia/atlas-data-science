---
id: pruebas-de-permutacion
titulo: Pruebas de permutación
titulo_en: Permutation tests
alias:
  - pruebas de aleatorización
  - pruebas exactas de Fisher-Pitman
modulo: 6
submodulo: '6.6'
orden: 8
nivel: intermedio
prerrequisitos:
  - estadistica-no-parametrica
etiquetas:
  - inferencia
  - no paramétrica
  - permutaciones
  - simulación
  - experimentos
resumen: >
  Bajo la nula de que las etiquetas de grupo son intercambiables, se recalcula el estadístico con
  todas (o muchas) reasignaciones de etiquetas; el valor p es la fracción al menos tan extrema.
formula: 'p = \frac{1 + \#\{b : |T^{*}_b| \ge |T_{\text{obs}}|\}}{1 + B}'
visualizacion:
  componente: ResamplingViz
  parametros:
    modo: permutacion
    n: 8
    efecto: 1
referencias:
  - clave: wasserman
  - clave: hastie-esl
publicado: true
---

## Intuición

Ocho pacientes reciben un fármaco y ocho un placebo; se mide cuántos días tardan en recuperarse. Si el fármaco no hace nada, cada paciente habría tardado lo mismo con cualquiera de los dos, y las etiquetas "fármaco" y "placebo" serían arbitrarias: el sorteo pudo haberlas repartido de cualquier otra forma.

La prueba de permutación toma esa idea literalmente. Deja fijos los 16 números, reparte las etiquetas al azar muchas veces y en cada reparto calcula la diferencia de medias. El histograma de esas diferencias es la distribución de la diferencia cuando el fármaco no tiene efecto, obtenida sin fórmulas ni supuestos de normalidad. Si la diferencia observada está entre las más extremas de ese histograma, las etiquetas reales no parecen arbitrarias. Funciona con cualquier estadístico: diferencia de medias, de medianas, una correlación o un coeficiente de regresión.

## Definición

:::definicion[Prueba de permutación para dos grupos]
Sean $z_1, \dots, z_N$ los datos combinados, con etiquetas $g_1, \dots, g_N$ que asignan $n_1$ observaciones al grupo 1 y $n_2$ al grupo 2, y sea $T = T(z, g)$ un estadístico, por ejemplo $\bar{z}_{(1)} - \bar{z}_{(2)}$. Si bajo $H_0$ las etiquetas son intercambiables, todas las $\binom{N}{n_1}$ reasignaciones $g^{*}$ son igualmente probables y el valor p exacto es
$$
p = \frac{\#\{g^{*} : |T(z, g^{*})| \ge |T(z, g)|\}}{\binom{N}{n_1}}.
$$
Con $B$ permutaciones al azar $g^{*}_1, \dots, g^{*}_B$ se usa la aproximación de Monte Carlo
$$
\hat{p} = \frac{1 + \#\{b : |T^{*}_b| \ge |T_{\text{obs}}|\}}{1 + B},
$$
que tiene nivel exacto porque cuenta la asignación observada como una más.
:::

:::nota[Qué significa cada símbolo]
- $z_i$: observación $i$ de la muestra combinada; $g_i$: su etiqueta de grupo; $N = n_1 + n_2$.
- $T$: estadístico; $\bar{z}_{(1)}$, $\bar{z}_{(2)}$: medias de cada grupo; $g^{*}$: reasignación de etiquetas.
- $B$: número de permutaciones simuladas; $T^{*}_b$: estadístico en la permutación $b$; $T_{\text{obs}}$: estadístico observado.
- $\binom{N}{n_1}$: número de reasignaciones posibles; $p$, $\hat{p}$: valor p exacto y aproximado.
:::

## Cómo usar la visualización

Las fichas son los pacientes con sus días de recuperación; el color dice qué tomaron en realidad y la fila, qué etiqueta les tocó en la permutación actual. En cada paso se reparten de nuevo las etiquetas y la diferencia fármaco menos placebo cae en el histograma. La línea ámbar es la diferencia observada y las barras rojas, las permutaciones al menos tan extremas en valor absoluto. Las lecturas muestran el valor p y el de la t de Welch.

Experimentos sugeridos:

1. Con el efecto en 0, observar que la línea observada cae dentro del cuerpo del histograma.
2. Subir el efecto a 4 días: casi ninguna permutación alcanza la diferencia observada.
3. Cambiar a diferencia de medianas: el histograma se vuelve más irregular, pero el procedimiento es el mismo.

## Ejemplo

Tres semillas tratadas crecen 12, 15 y 14 cm; tres sin tratar, 9, 11 y 10 cm. Diferencia de medias observada: $13.67 - 10 = 3.67$.

1. Hay $\binom{6}{3} = 20$ maneras de elegir qué tres plantas se llaman "tratadas".
2. La suma total es 71. Para cada reparto, la diferencia es $(2S - 71)/3$, con $S$ la suma de las tres "tratadas".
3. La observada tiene $S = 41$. Ningún reparto da más: 41 es la mayor suma posible de tres valores. Por simetría, solo el reparto opuesto ($S = 30$, diferencia $-3.67$) es igual de extremo.
4. Valor p bilateral exacto: $2/20 = 0.10$. Con tres plantas por grupo, el valor p más pequeño alcanzable es 0.10.

:::figura[Un fármaco que ahorra 4 días: casi ninguna de las 500 reasignaciones alcanza la diferencia observada y el valor p es muy pequeño.]{componente="ResamplingViz"}
```yaml
modo: permutacion
n: 8
efecto: 1.6
semilla: 12
```
:::

## Propiedades

- **Nivel exacto con supuestos mínimos:** solo requiere intercambiabilidad bajo $H_0$, que garantiza la asignación aleatoria de un experimento.
- **Cualquier estadístico:** se elige el que mejor detecte la alternativa de interés.
- **Valor p mínimo:** con la enumeración completa vale $1/\binom{N}{n_1}$ en una cola; con muestras pequeñas limita lo que se puede concluir.
- **Error de Monte Carlo:** el valor p estimado tiene error estándar $\sqrt{p(1-p)/B}$; con $B = 10000$ es a lo más 0.005.
- **Relación con pruebas de rangos:** aplicar la prueba de permutación a los rangos en lugar de a los valores da exactamente Mann-Whitney.

:::figura[Sin efecto del fármaco: la diferencia observada queda dentro del cuerpo de la distribución de permutación y muchas reasignaciones son más extremas.]{componente="ResamplingViz"}
```yaml
modo: permutacion
n: 8
efecto: 0
```
:::

## Errores comunes

- **Permutar cuando la nula no implica intercambiabilidad.** Si los grupos tienen varianzas distintas, permutar contrasta "distribuciones iguales", no "medias iguales".
- **Permutar datos pareados entre pares.** En un diseño pareado se permuta el signo dentro de cada par, no las etiquetas entre sujetos.
- **Olvidar el "+1".** Sin él, el valor p estimado puede ser 0, lo que nunca es correcto.

:::figura[La misma prueba con la diferencia de medianas: el histograma es más irregular porque la mediana toma pocos valores distintos.]{componente="ResamplingViz"}
```yaml
modo: permutacion
n: 8
efecto: 1
estadistico: mediana
```
:::

## Conexiones

Es la idea detrás de la [[prueba-u-de-mann-whitney]] y de la [[prueba-exacta-de-fisher]]. Comparte con el [[bootstrap-no-parametrico]] el uso de remuestreo, pero contesta otra pregunta: el bootstrap estima la variabilidad de un estimador y la permutación construye la distribución nula de una prueba.

## Formulario

:::formula[Valor p exacto]
$$
p = \frac{\#\{g^{*} : |T(z, g^{*})| \ge |T(z, g)|\}}{\binom{N}{n_1}}
$$

- $g^{*}$: reasignación de etiquetas; $T(z, g)$: estadístico con los datos $z$ y las etiquetas $g$; $N$: tamaño total; $n_1$: tamaño del grupo 1.
:::

:::formula[Valor p de Monte Carlo]
$$
\hat{p} = \frac{1 + \#\{b : |T^{*}_b| \ge |T_{\text{obs}}|\}}{1 + B}
$$

- $B$: número de permutaciones al azar; $T^{*}_b$: estadístico en la permutación $b$; $T_{\text{obs}}$: estadístico observado.
:::

:::formula[Error estándar de Monte Carlo]
$$
\operatorname{ee}(\hat{p}) \approx \sqrt{\frac{p(1-p)}{B}}
$$

- $\operatorname{ee}$: error estándar del valor p estimado; $p$: valor p exacto.
:::
