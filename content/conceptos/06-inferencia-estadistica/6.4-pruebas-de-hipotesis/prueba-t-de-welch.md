---
id: prueba-t-de-welch
titulo: Prueba t de Welch
titulo_en: Welch's t-test
alias:
  - prueba t para varianzas desiguales
  - prueba de Welch-Satterthwaite
modulo: 6
submodulo: '6.4'
orden: 21
nivel: intermedio
prerrequisitos:
  - prueba-t-de-dos-muestras
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - dos grupos
  - varianzas desiguales
resumen: >
  Compara dos medias sin suponer varianzas iguales: usa el error estándar con cada varianza por separado y
  grados de libertad aproximados de Welch-Satterthwaite. Mantiene el nivel cuando las varianzas difieren.
formula: 'T = \frac{\bar{X}_1 - \bar{X}_2}{\sqrt{S_1^2/n_1 + S_2^2/n_2}},\qquad \nu = \frac{(S_1^2/n_1 + S_2^2/n_2)^2}{\frac{(S_1^2/n_1)^2}{n_1 - 1} + \frac{(S_2^2/n_2)^2}{n_2 - 1}}'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: t
    prueba: welch
    n1: 5
    n2: 30
    sigma1: 3
    sigma2: 1
    diferencia: 0
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: wasserman
publicado: true
---

## Intuición

La prueba $t$ clásica de dos muestras supone que ambos grupos tienen la misma variabilidad. Cuando no es así, y sobre todo cuando el grupo más pequeño es el más variable, la varianza combinada queda dominada por el grupo grande y estable, el error estándar resulta demasiado chico y la prueba rechaza de más.

La **prueba de Welch** no combina: estima la varianza de cada grupo por separado y ajusta los grados de libertad para reflejar cuánta información aporta cada uno. Si las varianzas son iguales, pierde muy poca potencia frente a la prueba clásica; si son distintas, conserva el nivel. Por eso muchos textos y programas la recomiendan como opción predeterminada.

## Definición

:::definicion[Prueba de Welch]
Para dos grupos independientes normales con varianzas posiblemente distintas y $H_0: \mu_1 = \mu_2$,
$$
T = \frac{\bar{X}_1 - \bar{X}_2}{\sqrt{S_1^2/n_1 + S_2^2/n_2}} \;\dot\sim\; t_\nu,
$$
con $\nu$ de Welch-Satterthwaite, que no tiene por qué ser entero.
:::

Los grados de libertad $\nu$ están entre $\min(n_1, n_2) - 1$ y $n_1 + n_2 - 2$.

:::nota[Qué significa cada símbolo]
- $\bar{X}_i$, $S_i^2$, $n_i$: media, varianza y tamaño del grupo $i$.
- $\nu$: grados de libertad aproximados; $t_\nu$: $t$ de Student con $\nu$ grados.
- $\mu_1$, $\mu_2$: medias poblacionales.
:::

## Cómo usar la visualización

Sin diferencia real, un grupo de 5 con desviación 3 y otro de 30 con desviación 1. Las lecturas muestran la proporción de rechazos, que debe estar cerca de 5 %. El selector permite cambiar a la prueba de varianza combinada con los mismos datos.

Experimentos sugeridos:

1. Con Welch, la proporción de rechazos ronda 0.05.
2. Cambiar a varianza combinada: los rechazos suben a más del 20 %.
3. Igualar las desviaciones: las dos pruebas se comportan casi igual.

## Ejemplo

Tiempos de entrega de dos rutas de reparto, en horas: $\bar{x}_1 - \bar{x}_2 = 1.192$, $s_1^2 = 0.358$ ($n_1 = 6$ viajes), $s_2^2 = 0.194$ ($n_2 = 8$ viajes).

1. Error estándar: $\sqrt{0.358/6 + 0.194/8} = 0.290$.
2. $t = 1.192/0.290 = 4.12$.
3. $\nu = 8.84$ grados de libertad.
4. $p = 0.003$: misma conclusión que la combinada ($p = 0.001$), con menos grados de libertad.

:::figura[Dos grupos de 6 y 8 con desviaciones distintas y una diferencia grande, como las rutas del ejemplo.]{componente="HypothesisTestViz"}
```yaml
modo: t
prueba: welch
n1: 6
n2: 8
sigma1: 1.5
sigma2: 1
diferencia: 2.3
```
:::

## Propiedades

- **Nivel casi exacto** con varianzas distintas.
- **Pérdida mínima de potencia** cuando las varianzas son iguales.
- **Grados de libertad fraccionarios.**
- **Base del intervalo de Welch** para la diferencia de medias.

:::figura[Varianzas iguales y diferencia de una desviación: Welch tiene casi la misma potencia que la prueba combinada.]{componente="HypothesisTestViz"}
```yaml
modo: t
prueba: welch
n1: 12
n2: 12
diferencia: 1
```
:::

## Errores comunes

- **Hacer primero una prueba de igualdad de varianzas para elegir.** Tiene poca potencia y distorsiona el nivel global.
- **Redondear $\nu$ a un entero grande.** Debe usarse el valor calculado.
- **Creer que corrige la falta de normalidad.** Solo resuelve el problema de varianzas distintas.

:::figura[Con el grupo grande más variable, la prueba combinada se vuelve conservadora: rechaza menos del 5 %.]{componente="HypothesisTestViz"}
```yaml
modo: t
prueba: dos-muestras
n1: 30
n2: 5
sigma1: 3
sigma2: 1
diferencia: 0
```
:::

## Conexiones

Corrige la [[prueba-t-de-dos-muestras]] cuando las varianzas difieren; su intervalo es el de Welch en el [[intervalo-para-la-diferencia-de-medias]]. Hace innecesaria, para este fin, la [[prueba-f-para-igualdad-de-varianzas]].

## Formulario

:::formula[Estadístico de Welch]
$$
T = \frac{\bar{X}_1 - \bar{X}_2}{\sqrt{S_1^2/n_1 + S_2^2/n_2}}
$$

- $T$: estadístico; $\bar{X}_1$, $\bar{X}_2$: medias; $S_1^2$, $S_2^2$: varianzas de cada grupo; $n_1$, $n_2$: tamaños.
:::

:::formula[Grados de libertad]
$$
\nu = \frac{(S_1^2/n_1 + S_2^2/n_2)^2}{\frac{(S_1^2/n_1)^2}{n_1 - 1} + \frac{(S_2^2/n_2)^2}{n_2 - 1}}
$$

- $\nu$: grados de libertad de Welch-Satterthwaite, que no tienen que ser enteros; $S_1^2$, $S_2^2$: varianzas; $n_1$, $n_2$: tamaños.
:::
