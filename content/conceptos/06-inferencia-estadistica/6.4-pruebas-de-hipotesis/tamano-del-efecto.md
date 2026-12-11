---
id: tamano-del-efecto
titulo: Tamaño del efecto (d de Cohen, g de Hedges, r, razón de momios)
titulo_en: Effect size
alias:
  - d de Cohen
  - g de Hedges
  - razón de momios
  - magnitud del efecto
modulo: 6
submodulo: '6.4'
orden: 37
nivel: intermedio
prerrequisitos:
  - prueba-t-de-dos-muestras
etiquetas:
  - inferencia
  - tamaño del efecto
  - magnitud
  - metaanálisis
resumen: >
  Mide qué tan grande es una diferencia o una asociación, independientemente del tamaño de muestra: la
  diferencia de medias en desviaciones (d, g), una correlación (r) o un cociente de momios para proporciones.
formula: 'd = \frac{\bar{x}_1 - \bar{x}_2}{s_p},\qquad g = d\Big(1 - \frac{3}{4(n_1 + n_2) - 9}\Big),\qquad \text{RM} = \frac{p_1/(1 - p_1)}{p_2/(1 - p_2)}'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: efecto
    d: 0.5
    n: 10
referencias:
  - clave: wasserman
  - clave: agresti
  - clave: kohavi
publicado: true
---

## Intuición

Un valor p pequeño dice que un efecto probablemente existe, no que sea importante. Con muestras grandes, diferencias insignificantes son significativas. El **tamaño del efecto** responde la otra pregunta: cuánto. Para medias, la medida más usada es la **d de Cohen**: la diferencia de medias expresada en desviaciones estándar. Un $d = 0.5$ significa que el grupo tratado está media desviación por encima del control; en ese caso las distribuciones se traslapan en un 80 % y una persona tratada al azar supera a una no tratada con probabilidad 0.64.

Otras medidas sirven para otros datos: la correlación $r$ para asociaciones entre variables numéricas y la razón de momios para proporciones. Todas permiten comparar estudios de distinto tamaño y combinarlos en un metaanálisis.

## Definición

:::definicion[Medidas de tamaño del efecto]
- **d de Cohen:** $d = (\bar{x}_1 - \bar{x}_2)/s_p$, con $s_p$ la desviación combinada.
- **g de Hedges:** $g = d\big(1 - 3/(4(n_1 + n_2) - 9)\big)$, que corrige el sesgo de $d$ con muestras pequeñas.
- **r a partir de t:** $r = t/\sqrt{t^2 + \nu}$, con $\nu$ los grados de libertad.
- **Razón de momios:** $\text{RM} = \dfrac{p_1/(1 - p_1)}{p_2/(1 - p_2)}$.
:::

Para grupos normales con igual varianza, $d$ se traduce en el traslape $2\Phi(-|d|/2)$ y en la probabilidad de superioridad $P(X_1 > X_2) = \Phi(d/\sqrt{2})$.

:::nota[Qué significa cada símbolo]
- $\bar{x}_1$, $\bar{x}_2$: medias; $s_p$: desviación combinada; $n_1$, $n_2$: tamaños.
- $d$, $g$: diferencias estandarizadas; $t$: estadístico de la prueba; $\nu$: grados de libertad; $r$: correlación.
- $p_1$, $p_2$: proporciones de éxito; RM: razón de momios; $\Phi$: normal estándar.
:::

## Cómo usar la visualización

A la izquierda, dos distribuciones normales separadas por $d = 0.5$ con su zona de traslape. A la derecha, el histograma de las $d$ estimadas en estudios de 10 por grupo, con la línea del valor verdadero y la media de $g$.

Experimentos sugeridos:

1. Mover $d$: el traslape baja de 1 hacia 0 (0.13 con $d = 3$) y la probabilidad de superioridad sube de 0.5 a casi 1.
2. Observar el histograma con $n = 10$: las estimaciones son muy variables y en promedio exageran ligeramente $d$.
3. Subir $n$ a 100: las estimaciones se concentran y $d$ y $g$ casi coinciden.

## Ejemplo

Trigo: $\bar{x}_1 - \bar{x}_2 = 1.192$, $s_p = 0.512$, $n_1 = 6$, $n_2 = 8$.

1. $d = 1.192/0.512 = 2.33$.
2. $g = 2.33 \times (1 - 3/47) = 2.18$.
3. $r = 4.31/\sqrt{4.31^2 + 12} = 0.78$.
4. Para proporciones (45 de 100 contra 30 de 100): $\text{RM} = (0.45/0.55)/(0.30/0.70) = 1.91$.

:::figura[Diferencia de 2.3 desviaciones con grupos de 6, como en el trigo: distribuciones con poco traslape, 25 %.]{componente="HypothesisTestViz"}
```yaml
modo: efecto
d: 2.3
n: 6
```
:::

## Propiedades

- **Independiente de $n$** en su definición, a diferencia del valor p.
- **Sesgo de $d$** hacia valores grandes con muestras pequeñas, corregido por $g$.
- **Referencias de Cohen** (0.2 pequeño, 0.5 mediano, 0.8 grande), útiles solo sin contexto mejor.
- **Base del metaanálisis** y del cálculo de potencia.

:::figura[Efecto pequeño, 0.2, con 200 por grupo: estimaciones precisas de una diferencia modesta.]{componente="HypothesisTestViz"}
```yaml
modo: efecto
d: 0.2
n: 200
```
:::

## Errores comunes

- **Aplicar mecánicamente "pequeño, mediano, grande".** Un $d = 0.2$ puede ser enorme en salud pública.
- **Reportar $d$ de estudios pequeños sin corregir.** Exagera el efecto.
- **Confundir razón de momios con razón de riesgos.** Solo se parecen cuando el evento es raro.

:::figura[Grupos de 4: las d estimadas varían enormemente y en promedio exageran el efecto real de 0.5.]{componente="HypothesisTestViz"}
```yaml
modo: efecto
d: 0.5
n: 4
```
:::

## Conexiones

Complementa a la [[prueba-t-de-dos-muestras]] y al [[valor-p]]. Es el insumo del [[analisis-de-potencia-y-tamano-de-muestra]] y la clave de la [[significancia-estadistica-vs-significancia-practica]]. La $r$ es una [[coeficiente-de-correlacion-de-pearson|correlación de Pearson]].

## Formulario

:::formula[d de Cohen]
$$
d = \frac{\bar{x}_1 - \bar{x}_2}{s_p}
$$

- $d$: efecto estandarizado; $\bar{x}_1$, $\bar{x}_2$: medias de los grupos; $s_p$: desviación combinada.
:::

:::formula[g de Hedges]
$$
g = d\Big(1 - \frac{3}{4(n_1 + n_2) - 9}\Big)
$$

- $g$: $d$ corregida por el sesgo con muestras pequeñas; $d$: d de Cohen; $n_1$, $n_2$: tamaños.
:::

:::formula[Traslape y superioridad]
$$
\text{traslape} = 2\Phi(-|d|/2),\qquad P(X_1 > X_2) = \Phi(d/\sqrt{2})
$$

- $d$: efecto estandarizado; $\Phi$: normal estándar; $P(X_1 > X_2)$: probabilidad de que un dato del grupo 1 supere a uno del grupo 2. Valen para dos normales con igual varianza.
:::

:::formula[r y razón de momios]
$$
r = \frac{t}{\sqrt{t^2 + \nu}},\qquad \text{RM} = \frac{p_1/(1 - p_1)}{p_2/(1 - p_2)}
$$

- $r$: correlación equivalente; $t$: estadístico $t$; $\nu$: sus grados de libertad; $\text{RM}$: razón de momios; $p_1$, $p_2$: proporciones de cada grupo.
:::
