---
id: prueba-t-de-dos-muestras
titulo: Prueba t de dos muestras
titulo_en: Two-sample t-test
alias:
  - prueba t de Student para muestras independientes
  - prueba t con varianza combinada
modulo: 6
submodulo: '6.4'
orden: 20
nivel: basico
prerrequisitos:
  - prueba-t-de-una-muestra
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - dos grupos
  - medias
resumen: >
  Compara las medias de dos grupos independientes suponiendo varianzas iguales, que se combinan en una sola
  estimación. El estadístico sigue una t con n1 + n2 - 2 grados de libertad.
formula: 'T = \frac{\bar{X}_1 - \bar{X}_2}{S_p\sqrt{1/n_1 + 1/n_2}} \sim t_{n_1 + n_2 - 2}'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: t
    prueba: dos-muestras
    n1: 12
    n2: 12
    diferencia: 1
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: montgomery-doe
publicado: true
---

## Intuición

Para saber si un fertilizante nuevo mejora el rendimiento, se siembran parcelas con él y otras con el habitual. Las medias de los dos grupos difieren siempre algo, por pura variabilidad entre parcelas. La **prueba $t$ de dos muestras** pregunta si la diferencia observada es grande comparada con la que produciría el azar.

Si las dos poblaciones tienen la misma variabilidad, la mejor forma de estimarla es combinar los dos grupos en una varianza común, la **varianza combinada**, que usa todos los datos. Ese supuesto es cómodo pero no inocuo: si el grupo pequeño es el más variable, la prueba subestima la incertidumbre y rechaza de más. En esos casos se usa la versión de Welch.

## Definición

:::definicion[Prueba t con varianza combinada]
Para grupos independientes normales con varianza común y $H_0: \mu_1 = \mu_2$,
$$
S_p^2 = \frac{(n_1 - 1)S_1^2 + (n_2 - 1)S_2^2}{n_1 + n_2 - 2},\qquad T = \frac{\bar{X}_1 - \bar{X}_2}{S_p\sqrt{1/n_1 + 1/n_2}} \sim t_{n_1 + n_2 - 2}.
$$
:::

:::nota[Qué significa cada símbolo]
- $\bar{X}_1$, $\bar{X}_2$: medias de cada grupo; $S_1^2$, $S_2^2$: varianzas; $n_1$, $n_2$: tamaños.
- $S_p^2$: varianza combinada; $\mu_1$, $\mu_2$: medias poblacionales.
- $t_{n_1 + n_2 - 2}$: $t$ de Student con $n_1 + n_2 - 2$ grados de libertad.
:::

## Cómo usar la visualización

Dos grupos de 12 con diferencia real de una desviación. A la izquierda los datos y las medias de cada grupo; a la derecha el estadístico sobre la $t_{22}$. Las lecturas acumulan los rechazos.

Experimentos sugeridos:

1. Con diferencia 1, la potencia ronda 0.65.
2. Poner la diferencia en 0 con desviaciones iguales: rechazos cerca del 5 %.
3. Con diferencia 0, poner $\sigma_1 = 3$, $n_1 = 5$ y $n_2 = 30$: los rechazos superan claramente el 5 %.

## Ejemplo

Rendimiento en t/ha: variedad A, 6 parcelas, $\bar{x}_1 = 12.617$, $s_1^2 = 0.358$; variedad B, 8 parcelas, $\bar{x}_2 = 11.425$, $s_2^2 = 0.194$.

1. $s_p^2 = (5 \times 0.358 + 7 \times 0.194)/12 = 0.262$, $s_p = 0.512$.
2. Error estándar: $0.512\sqrt{1/6 + 1/8} = 0.276$.
3. $t = 1.192/0.276 = 4.31$ con 12 grados de libertad.
4. $p = 0.001$: la variedad A rinde más.

:::figura[Dos grupos de 6 y 8 con una diferencia grande, como la del trigo: la prueba casi siempre rechaza.]{componente="HypothesisTestViz"}
```yaml
modo: t
prueba: dos-muestras
n1: 6
n2: 8
diferencia: 2.3
```
:::

## Propiedades

- **Exacta** con normalidad y varianzas iguales.
- **Equivalente al ANOVA de un factor** con dos grupos: $F = T^2$.
- **Diseños balanceados** ($n_1 = n_2$) son más robustos a varianzas distintas.
- **Potencia máxima** para un total fijo cuando los grupos son del mismo tamaño.

:::figura[Sin diferencia y con varianzas iguales: la prueba rechaza en promedio en el 5 % de los estudios; en estos 500, en el 3.4 %.]{componente="HypothesisTestViz"}
```yaml
modo: t
prueba: dos-muestras
n1: 12
n2: 12
diferencia: 0
```
:::

## Errores comunes

- **Suponer varianzas iguales sin motivo.** Con grupos desbalanceados y varianzas distintas el nivel real se distorsiona.
- **Usarla con datos pareados.** Ignora la correlación y pierde potencia.
- **Decidir entre combinada y Welch con una prueba previa de varianzas.** Esa estrategia en dos pasos tiene mal comportamiento; Welch por defecto es más seguro.

:::figura[Sin diferencia real, grupo pequeño muy variable: la prueba combinada rechaza mucho más que el 5 %.]{componente="HypothesisTestViz"}
```yaml
modo: t
prueba: dos-muestras
n1: 5
n2: 30
sigma1: 3
sigma2: 1
diferencia: 0
```
:::

## Conexiones

Extiende la [[prueba-t-de-una-muestra]] a dos grupos; su variante sin varianzas iguales es la [[prueba-t-de-welch]] y para datos pareados la [[prueba-t-pareada]]. Corresponde al [[intervalo-para-la-diferencia-de-medias]] y su efecto se resume con el [[tamano-del-efecto]].

## Formulario

:::formula[Varianza combinada]
$$
S_p^2 = \frac{(n_1 - 1)S_1^2 + (n_2 - 1)S_2^2}{n_1 + n_2 - 2}
$$

- $S_p^2$: varianza combinada; $S_1^2$, $S_2^2$: varianzas muestrales; $n_1$, $n_2$: tamaños.
:::

:::formula[Estadístico]
$$
T = \frac{\bar{X}_1 - \bar{X}_2}{S_p\sqrt{1/n_1 + 1/n_2}}
$$

- $T$: estadístico, $t$ con $n_1 + n_2 - 2$ grados de libertad bajo $H_0$; $\bar{X}_1$, $\bar{X}_2$: medias; $S_p$: desviación combinada; $n_1$, $n_2$: tamaños.
:::
