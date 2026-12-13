---
id: prueba-de-levene
titulo: Prueba de Levene
titulo_en: Levene's test
alias:
  - prueba de Brown-Forsythe
  - homogeneidad de varianzas
modulo: 6
submodulo: '6.4'
orden: 29
nivel: intermedio
prerrequisitos:
  - prueba-f-para-igualdad-de-varianzas
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - varianzas
  - robustez
resumen: >
  Prueba la igualdad de varianzas de varios grupos con un análisis de varianza sobre las desviaciones
  absolutas respecto al centro de cada grupo. Con la mediana como centro es robusta a la falta de normalidad.
formula: 'Z_{ij} = |X_{ij} - \tilde{X}_i|,\qquad W = \frac{(N - k)\sum_i n_i(\bar{Z}_i - \bar{Z})^2}{(k - 1)\sum_i\sum_j(Z_{ij} - \bar{Z}_i)^2} \;\dot\sim\; F_{k-1,\,N-k}'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: varianzas
    grupos: 3
    n: 20
    razon: 1
    poblacion: colas-pesadas
    resaltar: levene
referencias:
  - clave: montgomery-doe
  - clave: wasserman
publicado: true
---

## Intuición

Si un grupo es más disperso que otro, sus datos están, en promedio, más lejos de su centro. La **prueba de Levene** convierte esa idea en una comparación de medias: calcula para cada dato su distancia absoluta al centro de su grupo y luego aplica un análisis de varianza a esas distancias. Si los grupos tienen la misma dispersión, las distancias medias serán parecidas.

Usar distancias absolutas en lugar de cuadrados reduce el peso de los valores extremos, y usar la mediana como centro (la variante de Brown-Forsythe) la hace todavía más resistente. El resultado es una prueba que mantiene su nivel aunque los datos tengan colas pesadas o sean asimétricos, a diferencia de las pruebas F y de Bartlett.

## Definición

:::definicion[Prueba de Levene]
Para $k$ grupos con datos $X_{ij}$, sea $\tilde{X}_i$ la mediana (o la media) del grupo $i$ y $Z_{ij} = |X_{ij} - \tilde{X}_i|$. El estadístico es el $F$ del análisis de varianza de un factor aplicado a los $Z_{ij}$:
$$
W = \frac{(N - k)\sum_i n_i(\bar{Z}_i - \bar{Z})^2}{(k - 1)\sum_i\sum_j(Z_{ij} - \bar{Z}_i)^2} \;\dot\sim\; F_{k-1,\,N-k}\ \text{bajo}\ H_0: \sigma_1^2 = \dots = \sigma_k^2.
$$
:::

:::nota[Qué significa cada símbolo]
- $X_{ij}$: dato $j$ del grupo $i$; $\tilde{X}_i$: mediana del grupo; $Z_{ij}$: desviación absoluta.
- $\bar{Z}_i$: media de las desviaciones del grupo $i$; $\bar{Z}$: media global; $n_i$: tamaño del grupo; $N$: total; $k$: grupos.
- $W$: estadístico; $F_{k-1,\,N-k}$: distribución $F$.
:::

## Cómo usar la visualización

Tres grupos de 20 con la misma varianza pero colas pesadas. Las barras comparan la proporción de rechazos de F, Levene y Bartlett; la línea roja marca el 5 %.

Experimentos sugeridos:

1. Levene se mantiene cerca del 5 %, mientras F y Bartlett lo superan con creces.
2. Subir la razón de desviaciones a 2: Levene detecta la diferencia con frecuencia.
3. Cambiar a población normal: las tres pruebas rechazan cerca del 5 %; si además se sube la razón, Bartlett y F resultan más potentes que Levene.

## Ejemplo

Duración en horas de dos modelos de batería: A con 6 unidades (12.1, 13.2, 12.4, 13.5, 11.9 y 12.6) y B con 8 (11.2, 11.6, 11.0, 11.9, 11.4, 10.9, 11.8 y 11.5).

1. Medianas: A 12.5, B 11.45.
2. Desviaciones absolutas respecto a la mediana: en A, 0.4, 0.7, 0.1, 1.0, 0.6 y 0.1; en B, 0.25, 0.15, 0.45, 0.45, 0.05, 0.55, 0.35 y 0.05.
3. ANOVA de un factor sobre esas desviaciones: $W = 1.78$ con $(1, 12)$ grados de libertad.
4. $p = 0.21$: no hay evidencia de varianzas distintas, aunque la varianza muestral de A (0.39) triplica la de B (0.13); con tan pocos datos la prueba tiene poca potencia.

:::figura[Dos grupos de 8 con datos normales y razón de desviaciones 1.4: Levene tiene poca potencia con tan pocos datos.]{componente="HypothesisTestViz"}
```yaml
modo: varianzas
grupos: 2
n: 8
razon: 1.4
poblacion: normal
resaltar: levene
```
:::

## Propiedades

- **Robusta** a la falta de normalidad, sobre todo con la mediana.
- **Varios grupos:** compara $k \ge 2$ grupos a la vez.
- **Menos potente** que Bartlett cuando los datos sí son normales.
- **Es un ANOVA:** hereda su interpretación y sus grados de libertad.

:::figura[Cuatro grupos asimétricos con razón 2 en el último: Levene detecta la diferencia en más de la mitad de los estudios; con razón 1 y la misma población, su tasa de rechazo se queda cerca del 5 %.]{componente="HypothesisTestViz"}
```yaml
modo: varianzas
grupos: 4
n: 25
razon: 2
poblacion: asimetrica
resaltar: levene
```
:::

## Errores comunes

- **Confundir la versión con media y con mediana.** La de media es menos robusta a la asimetría.
- **Interpretar un no rechazo como igualdad probada.** Con grupos pequeños la potencia es baja.
- **Usarla como filtro obligatorio antes de comparar medias.** Es mejor usar directamente métodos que no supongan varianzas iguales.

:::figura[Normal y varianzas iguales con tres grupos de 10: aun la prueba robusta rechaza alrededor del 5 % por azar.]{componente="HypothesisTestViz"}
```yaml
modo: varianzas
grupos: 3
n: 10
razon: 1
poblacion: normal
resaltar: levene
```
:::

## Conexiones

Es una alternativa robusta a la [[prueba-f-para-igualdad-de-varianzas]] y a la [[prueba-de-bartlett]], basada en la [[desviacion-absoluta-mediana|desviación absoluta]] y en el análisis de varianza.

## Formulario

:::formula[Desviaciones absolutas]
$$
Z_{ij} = |X_{ij} - \tilde{X}_i|
$$

- $Z_{ij}$: desviación absoluta del dato $j$ del grupo $i$; $X_{ij}$: el dato; $\tilde{X}_i$: mediana del grupo $i$.
:::

:::formula[Estadístico de Levene]
$$
W = \frac{(N - k)\sum_i n_i(\bar{Z}_i - \bar{Z})^2}{(k - 1)\sum_i\sum_j(Z_{ij} - \bar{Z}_i)^2}
$$

- $W$: estadístico, comparado con $F_{k-1,\,N-k}$; $N$: total; $k$: grupos; $n_i$: tamaño del grupo $i$; $Z_{ij}$: desviaciones absolutas; $\bar{Z}_i$: su media en el grupo $i$; $\bar{Z}$: su media global.
:::
