---
id: problema-de-comparaciones-multiples
titulo: Problema de comparaciones múltiples
titulo_en: Multiple comparisons problem
alias:
  - pruebas múltiples
  - multiplicidad
  - problema de multiplicidad
modulo: 6
submodulo: '6.5'
orden: 1
nivel: intermedio
prerrequisitos:
  - error-tipo-i-y-error-tipo-ii
etiquetas:
  - inferencia
  - comparaciones múltiples
  - falsos positivos
  - error tipo I
resumen: >
  Cuando se realizan muchas pruebas a la vez, cada una al nivel alfa, la probabilidad de obtener al menos un
  falso positivo crece rápidamente con el número de pruebas, aunque ninguna hipótesis nula sea falsa.
formula: 'P(\text{al menos un falso positivo}) = 1 - (1 - \alpha)^{m}'
visualizacion:
  componente: MultipleTestingGrid
  parametros:
    modo: cuadricula
    pruebas: 20
    nulas: 1
    procedimiento: ninguno
referencias:
  - clave: wasserman
  - clave: hastie-esl
  - clave: kohavi
publicado: true
---

## Intuición

Un hospital compara un tratamiento con el habitual en 20 indicadores de laboratorio distintos y prueba cada uno al 5 %. Supongamos que el tratamiento no cambia nada. Cada indicador tiene una probabilidad de 5 % de dar un resultado significativo por azar, así que con 20 indicadores lo esperable es encontrar uno "significativo" y la probabilidad de encontrar al menos uno es de 64 %. El informe que diga "el tratamiento mejora la glucosa ($p = 0.03$)" omite que se miraron otros 19 indicadores.

El nivel $\alpha$ controla el error de una prueba aislada, no el de una colección de pruebas. Con muchas pruebas a la vez, los falsos positivos dejan de ser raros y pasan a ser casi seguros. Las correcciones por comparaciones múltiples ajustan los umbrales para que la colección completa tenga una garantía de error.

## Definición

:::definicion[Familia de pruebas y multiplicidad]
Una **familia** es un conjunto de $m$ hipótesis nulas $H_{0,1}, \dots, H_{0,m}$ que se prueban con los mismos datos o en el mismo estudio y cuyas conclusiones se interpretan en conjunto. Si cada prueba tiene nivel $\alpha$ y $m_0$ de las nulas son verdaderas, el número de falsos positivos $V$ cumple
$$
\mathbb{E}[V] = m_0\,\alpha,
$$
y, si las $m_0$ pruebas son independientes,
$$
P(V \ge 1) = 1 - (1 - \alpha)^{m_0}.
$$
:::

El problema no desaparece si las pruebas son dependientes: la probabilidad cambia, pero sigue creciendo con $m_0$.

:::nota[Qué significa cada símbolo]
- $m$: número de pruebas de la familia; $m_0$: cuántas de sus hipótesis nulas son verdaderas.
- $H_{0,i}$: hipótesis nula de la prueba $i$; $\alpha$: nivel de cada prueba.
- $V$: número de falsos positivos, nulas verdaderas rechazadas; $\mathbb{E}[V]$: su valor esperado.
- $P(V \ge 1)$: probabilidad de al menos un falso positivo.
:::

## Cómo usar la visualización

Cada paso simula una familia de 20 pruebas $z$ bilaterales sin ningún efecto real. La cuadrícula muestra la última familia: los cuadros rojos son falsos positivos. La gráfica de la derecha acumula la proporción de familias con al menos un falso positivo; la recta punteada marca $\alpha$.

Experimentos sugeridos:

1. Reproducir: la proporción de familias con algún falso positivo se estabiliza cerca de 0.64, muy por encima de 0.05.
2. Bajar el número de pruebas a 2: la proporción baja a cerca de $1 - 0.95^2 = 0.098$.
3. Cambiar el procedimiento a Bonferroni: la proporción cae por debajo de 0.05.

## Ejemplo

Veinte indicadores de laboratorio, cada uno probado al 5 %, con un tratamiento que no cambia ninguno.

1. Falsos positivos esperados: $\mathbb{E}[V] = 20 \times 0.05 = 1$.
2. Si las pruebas son independientes, $P(V = 0) = 0.95^{20} = 0.358$.
3. Por lo tanto $P(V \ge 1) = 1 - 0.358 = 0.642$: en casi dos de cada tres estudios así aparecería al menos un indicador "significativo".
4. Con 100 indicadores, $P(V \ge 1) = 1 - 0.95^{100} = 0.994$.

:::figura[Veinte pruebas sin ningún efecto real: la gráfica acumula la proporción de familias con algún falso positivo, que tiende a 0.64.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 20
nulas: 1
procedimiento: ninguno
semilla: 11
```
:::

## Propiedades

- **Crece con el número de pruebas:** $1 - (1 - \alpha)^{m_0}$ se acerca a 1 cuando $m_0$ crece; con $\alpha = 0.05$ supera 0.5 desde $m_0 = 14$.
- **El número esperado de falsos positivos es lineal:** $m_0\,\alpha$, con o sin independencia.
- **Dos maneras de controlar el error:** la tasa de error por familia (probabilidad de algún falso positivo) y la tasa de falsos descubrimientos (proporción esperada de falsos entre los rechazos).
- **El costo de corregir es potencia:** umbrales más exigentes rechazan menos nulas falsas.

:::figura[Cien pruebas sin efecto real: casi todas las familias tienen al menos un falso positivo.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 100
nulas: 1
procedimiento: ninguno
```
:::

## Errores comunes

- **Reportar solo las pruebas significativas.** Ocultar cuántas se hicieron impide juzgar cuántas de ellas son falsas alarmas esperables.
- **Creer que el problema solo existe sin efectos reales.** Aunque haya efectos verdaderos, las nulas verdaderas de la familia siguen produciendo falsos positivos.
- **Corregir solo cuando conviene.** La familia se define antes de ver los datos, no después de elegir qué pruebas mostrar.

:::figura[Veinte pruebas con diez efectos reales: los cuadros verdes son aciertos, pero los rojos muestran que las diez nulas verdaderas siguen produciendo falsos positivos.]{componente="MultipleTestingGrid"}
```yaml
modo: cuadricula
pruebas: 20
nulas: 0.5
efecto: 3
procedimiento: ninguno
```
:::

## Conexiones

Generaliza el [[error-tipo-i-y-error-tipo-ii]] y el [[nivel-de-significancia]] a varias pruebas. Se controla con la [[tasa-de-error-por-familia]], por ejemplo con la [[correccion-de-bonferroni]], o con la [[tasa-de-falsos-descubrimientos]]. Es el mecanismo detrás del [[p-hacking]] y de [[el-jardin-de-los-senderos-que-se-bifurcan]].

## Formulario

:::formula[Falsos positivos esperados]
$$
\mathbb{E}[V] = m_0\,\alpha
$$

- $V$: número de falsos positivos; $m_0$: número de nulas verdaderas; $\alpha$: nivel de cada prueba.
:::

:::formula[Al menos un falso positivo con pruebas independientes]
$$
P(V \ge 1) = 1 - (1 - \alpha)^{m_0}
$$

- $V$: número de falsos positivos; $m_0$: nulas verdaderas, probadas de forma independiente; $\alpha$: nivel de cada prueba.
:::
