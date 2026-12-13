---
id: prueba-chi-cuadrada-de-bondad-de-ajuste
titulo: Prueba chi-cuadrada de bondad de ajuste
titulo_en: Chi-square goodness-of-fit test
alias:
  - prueba ji cuadrada de Pearson
  - bondad de ajuste
modulo: 6
submodulo: '6.4'
orden: 24
nivel: intermedio
prerrequisitos:
  - valor-p
  - distribucion-chi-cuadrada
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - conteos
  - ji cuadrada
resumen: >
  Compara los conteos observados en categorías con los esperados según una distribución propuesta. La suma de
  las diferencias al cuadrado relativas a lo esperado sigue aproximadamente una ji cuadrada.
formula: '\chi^2 = \sum_{i=1}^{k}\frac{(O_i - E_i)^2}{E_i} \;\dot\sim\; \chi^2_{k - 1 - m}'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: conteos
    prueba: bondad
    n: 120
    efecto: 0.05
referencias:
  - clave: agresti
  - clave: casella-berger
    capitulo: '10'
publicado: true
---

## Intuición

Un dado se lanza 60 veces. Si es justo, se esperan 10 resultados de cada cara, pero aun un dado perfecto da conteos como 8, 9, 12, 7, 10 y 14. La pregunta es si las desviaciones respecto a 10 son de las que el azar produce o son demasiado grandes. La **prueba ji cuadrada de bondad de ajuste** suma, en cada categoría, la diferencia entre lo observado y lo esperado al cuadrado, dividida entre lo esperado.

Dividir entre lo esperado pone las celdas en la misma escala: una diferencia de 5 importa mucho donde se esperaban 10 y poco donde se esperaban 1000. Con conteos suficientemente grandes la suma sigue una ji cuadrada con tantos grados de libertad como categorías libres.

## Definición

:::definicion[Prueba de bondad de ajuste de Pearson]
Con $n$ observaciones clasificadas en $k$ categorías con conteos $O_i$ y probabilidades bajo $H_0$ iguales a $p_i$, los esperados son $E_i = np_i$ y
$$
\chi^2 = \sum_{i=1}^{k}\frac{(O_i - E_i)^2}{E_i} \;\dot\sim\; \chi^2_{k-1-m}\quad \text{bajo}\ H_0,
$$
donde $m$ es el número de parámetros estimados con los datos para calcular los $p_i$.
:::

La aproximación requiere conteos esperados no muy pequeños; una regla habitual pide $E_i \ge 5$ en la mayoría de las celdas.

:::nota[Qué significa cada símbolo]
- $O_i$: conteo observado en la categoría $i$; $E_i$: conteo esperado; $p_i$: probabilidad bajo $H_0$.
- $n$: total de observaciones; $k$: número de categorías; $m$: parámetros estimados.
- $\chi^2_{k-1-m}$: ji cuadrada con $k - 1 - m$ grados de libertad.
:::

## Cómo usar la visualización

Se lanza 120 veces un dado cuya cara 6 tiene una probabilidad extra de 0.05. La tabla muestra los conteos con su esperado y las celdas coloreadas según el residuo; a la derecha, el estadístico sobre la ji cuadrada con 5 grados de libertad.

Experimentos sugeridos:

1. La cara 6 suele mostrar un residuo positivo, pero la prueba solo rechaza a veces: la potencia es moderada.
2. Subir los lanzamientos a 600: la potencia aumenta mucho.
3. Poner el efecto en 0: el dado es justo y se rechaza en cerca del 5 % de los estudios.

## Ejemplo

Dado lanzado 60 veces: 8, 9, 12, 7, 10, 14.

1. Esperados: 10 en cada cara.
2. Contribuciones: $0.4 + 0.1 + 0.4 + 0.9 + 0 + 1.6 = 3.4$.
3. Grados de libertad: $6 - 1 = 5$.
4. $p = P(\chi^2_5 > 3.4) = 0.64$: no hay evidencia de que el dado esté cargado.

:::figura[Sesenta lanzamientos de un dado ligeramente cargado: la ji cuadrada rara vez lo detecta.]{componente="HypothesisTestViz"}
```yaml
modo: conteos
prueba: bondad
n: 60
efecto: 0.05
```
:::

## Propiedades

- **Grados de libertad** $k - 1$, menos uno por cada parámetro estimado.
- **Equivalencia con la razón de verosimilitudes** para muestras grandes ($G^2 = 2\sum O_i\log(O_i/E_i)$).
- **Prueba global:** no indica qué categorías difieren; para eso se examinan los residuos.
- **Variables continuas:** se pueden agrupar en intervalos, a costa de perder información.

:::figura[Dado justo con 300 lanzamientos: el estadístico sigue la ji cuadrada con 5 grados de libertad.]{componente="HypothesisTestViz"}
```yaml
modo: conteos
prueba: bondad
n: 300
efecto: 0
```
:::

## Errores comunes

- **Usarla con conteos esperados muy pequeños.** La aproximación ji cuadrada falla.
- **No restar grados de libertad por parámetros estimados.** Infla el valor p.
- **Aplicarla a proporciones o porcentajes en lugar de conteos.** El estadístico depende de los conteos absolutos.

:::figura[Doce lanzamientos de un dado justo: con 2 esperados por cara, el estadístico toma pocos valores y la aproximación es mala.]{componente="HypothesisTestViz"}
```yaml
modo: conteos
prueba: bondad
n: 12
efecto: 0
```
:::

## Conexiones

Usa la [[distribucion-chi-cuadrada]] y el [[valor-p]]. Su extensión a tablas de doble entrada es la [[prueba-chi-cuadrada-de-independencia]], y su versión para distribuciones continuas sin agrupar son la [[prueba-de-kolmogorov-smirnov]] y la [[prueba-de-anderson-darling]].

## Formulario

:::formula[Estadístico de Pearson]
$$
\chi^2 = \sum_{i=1}^{k}\frac{(O_i - E_i)^2}{E_i}
$$

- $\chi^2$: estadístico; $k$: número de categorías; $O_i$: conteo observado en la categoría $i$; $E_i = np_i$: conteo esperado; $n$: total; $p_i$: probabilidad de la categoría bajo $H_0$.
:::

:::formula[Grados de libertad]
$$
\nu = k - 1 - m
$$

- $\nu$: grados de libertad; $k$: categorías; $m$: parámetros estimados con los datos.
:::

:::formula[Estadístico de razón de verosimilitudes]
$$
G^2 = 2\sum_{i=1}^{k} O_i\log\frac{O_i}{E_i}
$$

- $G^2$: estadístico; $k$: categorías; $O_i$, $E_i$: observados y esperados; $\log$: logaritmo natural. Es asintóticamente equivalente a la ji cuadrada de Pearson.
:::
