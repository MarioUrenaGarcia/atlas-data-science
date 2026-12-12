---
id: prueba-de-bartlett
titulo: Prueba de Bartlett
titulo_en: Bartlett's test
alias:
  - Bartlett
  - homogeneidad de varianzas bajo normalidad
modulo: 6
submodulo: '6.4'
orden: 30
nivel: intermedio
prerrequisitos:
  - prueba-f-para-igualdad-de-varianzas
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - varianzas
  - normalidad
resumen: >
  Prueba la igualdad de varianzas de varios grupos normales comparando el logaritmo de la varianza combinada
  con el promedio de los logaritmos de las varianzas de cada grupo. Es potente bajo normalidad y frágil fuera de ella.
formula: 'B = \frac{(N - k)\log S_p^2 - \sum_i (n_i - 1)\log S_i^2}{1 + \frac{1}{3(k - 1)}\Big(\sum_i \frac{1}{n_i - 1} - \frac{1}{N - k}\Big)} \;\dot\sim\; \chi^2_{k-1}'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: varianzas
    grupos: 4
    n: 15
    razon: 1.8
    poblacion: normal
    resaltar: bartlett
referencias:
  - clave: montgomery-doe
  - clave: casella-berger
    capitulo: '8'
publicado: true
---

## Intuición

El logaritmo es una función cóncava: el logaritmo de un promedio es mayor o igual que el promedio de los logaritmos, con igualdad solo si todos los valores son iguales. Bartlett aprovechó esa propiedad para comparar varianzas: si todas las varianzas de los grupos son iguales, el logaritmo de la varianza combinada coincide con el promedio ponderado de los logaritmos de cada varianza; si difieren, el primero supera al segundo.

La diferencia, con una corrección para muestras pequeñas, sigue aproximadamente una ji cuadrada. Bajo normalidad es la prueba más potente para este problema; pero como la F, se basa en varianzas muestrales y es muy sensible a colas pesadas: una distribución con valores extremos puede hacerla rechazar sin que las varianzas difieran.

## Definición

:::definicion[Prueba de Bartlett]
Para $k$ grupos normales con varianzas muestrales $S_i^2$, tamaños $n_i$, $N = \sum n_i$ y varianza combinada $S_p^2 = \sum(n_i - 1)S_i^2/(N - k)$,
$$
B = \frac{(N - k)\log S_p^2 - \sum_i (n_i - 1)\log S_i^2}{1 + \frac{1}{3(k - 1)}\big(\sum_i \frac{1}{n_i - 1} - \frac{1}{N - k}\big)} \;\dot\sim\; \chi^2_{k-1}\ \text{bajo}\ H_0.
$$
:::

:::nota[Qué significa cada símbolo]
- $S_i^2$: varianza del grupo $i$; $n_i$: su tamaño; $k$: número de grupos; $N$: total.
- $S_p^2$: varianza combinada; $\log$: logaritmo natural.
- $B$: estadístico; $\chi^2_{k-1}$: ji cuadrada con $k - 1$ grados de libertad.
:::

## Cómo usar la visualización

Cuatro grupos normales de 15; el último tiene desviación 1.8 veces mayor. Las barras comparan las tasas de rechazo de F (primer contra último grupo), Levene y Bartlett.

Experimentos sugeridos:

1. Con datos normales, Bartlett suele tener la tasa de rechazo más alta: es la más potente.
2. Poner la razón en 1 y la población en colas pesadas: Bartlett rechaza muy por encima del 5 %.
3. En ese mismo escenario, Levene se mantiene cerca del 5 %.

## Ejemplo

Pureza, en porcentaje, de un reactivo de dos proveedores: $s_1^2 = 0.358$ ($n_1 = 6$ lotes), $s_2^2 = 0.194$ ($n_2 = 8$ lotes).

1. $s_p^2 = 0.262$; numerador: $12\log 0.262 - (5\log 0.358 + 7\log 0.194) = 0.56$.
2. Corrección: $1 + \frac{1}{3}(1/5 + 1/7 - 1/12) = 1.087$.
3. $B = 0.56/1.087 = 0.51$ con 1 grado de libertad.
4. $p = 0.47$: no hay evidencia de varianzas distintas.

:::figura[Dos grupos normales de 6 y razón 1.4, como los proveedores del ejemplo: con tan pocos datos Bartlett rara vez rechaza.]{componente="HypothesisTestViz"}
```yaml
modo: varianzas
grupos: 2
n: 6
razon: 1.4
poblacion: normal
resaltar: bartlett
```
:::

## Propiedades

- **Potente bajo normalidad** para varios grupos.
- **Sensible a la curtosis**, igual que la prueba F.
- **Con dos grupos** es equivalente a la prueba F bilateral en muestras grandes.
- **Corrección de Bartlett** mejora la aproximación ji cuadrada con muestras pequeñas.

:::figura[Varianzas iguales y colas pesadas: Bartlett rechaza con mucha más frecuencia que el 5 %.]{componente="HypothesisTestViz"}
```yaml
modo: varianzas
grupos: 4
n: 20
razon: 1
poblacion: colas-pesadas
resaltar: bartlett
```
:::

## Errores comunes

- **Usarla sin verificar normalidad.** Un rechazo puede deberse a colas pesadas, no a varianzas distintas.
- **Preferirla a Levene por ser más potente** sin considerar su fragilidad.
- **Olvidar la corrección** con grupos pequeños.

:::figura[Población asimétrica con varianzas iguales: Bartlett también se equivoca con frecuencia.]{componente="HypothesisTestViz"}
```yaml
modo: varianzas
grupos: 3
n: 25
razon: 1
poblacion: asimetrica
resaltar: bartlett
```
:::

## Conexiones

Generaliza la [[prueba-f-para-igualdad-de-varianzas]] a varios grupos; su alternativa robusta es la [[prueba-de-levene]]. Su distribución de referencia es la [[distribucion-chi-cuadrada]].

## Formulario

:::formula[Estadístico de Bartlett]
$$
B = \frac{(N - k)\log S_p^2 - \sum_i (n_i - 1)\log S_i^2}{1 + \frac{1}{3(k - 1)}\big(\sum_i \frac{1}{n_i - 1} - \frac{1}{N - k}\big)}
$$

- $B$: estadístico, aproximadamente $\chi^2_{k-1}$ bajo $H_0$; $N$: total de datos; $k$: grupos; $n_i$: tamaño del grupo $i$; $S_i^2$: su varianza muestral; $S_p^2$: varianza combinada; $\log$: logaritmo natural.
:::

:::formula[Varianza combinada]
$$
S_p^2 = \frac{\sum_i (n_i - 1)S_i^2}{N - k}
$$

- $S_p^2$: varianza combinada; $n_i$, $S_i^2$: tamaño y varianza del grupo $i$; $N$: total de datos; $k$: grupos.
:::
