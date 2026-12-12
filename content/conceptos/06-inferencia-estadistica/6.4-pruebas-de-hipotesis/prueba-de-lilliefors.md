---
id: prueba-de-lilliefors
titulo: Prueba de Lilliefors
titulo_en: Lilliefors test
alias:
  - Kolmogorov-Smirnov con parámetros estimados
  - Lilliefors
modulo: 6
submodulo: '6.4'
orden: 34
nivel: avanzado
prerrequisitos:
  - prueba-de-kolmogorov-smirnov
etiquetas:
  - inferencia
  - normalidad
  - simulación
  - bondad de ajuste
resumen: >
  Es la prueba de Kolmogorov-Smirnov para normalidad cuando la media y la desviación se estiman con los mismos
  datos. Como la normal ajustada se acerca a los datos, el estadístico es menor y requiere sus propios valores críticos.
formula: 'D = \sup_x \Big|\hat{F}_n(x) - \Phi\Big(\frac{x - \bar{x}}{s}\Big)\Big|'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: normalidad
    poblacion: asimetrica
    n: 40
    resaltar: lilliefors
referencias:
  - clave: wasserman
publicado: true
---

## Intuición

Para probar si unos datos son normales casi nunca se conocen la media y la desviación de la normal; se estiman con los datos. Pero una normal ajustada a los propios datos se parece a ellos más que una normal fijada de antemano, así que la distancia de Kolmogorov-Smirnov sale sistemáticamente menor. Usar las tablas originales hace la prueba muy conservadora: casi nunca rechaza.

Lilliefors resolvió el problema calculando por simulación la distribución de la distancia cuando se estiman los parámetros: se generan muchas muestras normales del mismo tamaño, se ajusta la normal a cada una y se registra su distancia. Los valores críticos así obtenidos son más pequeños que los de Kolmogorov y la prueba recupera su nivel.

## Definición

:::definicion[Prueba de Lilliefors]
Con $\bar{x}$ y $s$ estimados de la muestra,
$$
D = \sup_x \Big|\hat{F}_n(x) - \Phi\Big(\frac{x - \bar{x}}{s}\Big)\Big|.
$$
Se rechaza la normalidad si $D$ supera el cuantil $1 - \alpha$ de su distribución bajo $H_0$, obtenido por simulación de muestras normales de tamaño $n$ (o con tablas y aproximaciones).
:::

:::nota[Qué significa cada símbolo]
- $\hat{F}_n$: distribución empírica; $\Phi$: distribución normal estándar.
- $\bar{x}$, $s$: media y desviación de la muestra; $n$: tamaño.
- $D$: distancia máxima; $\alpha$: nivel.
:::

## Cómo usar la visualización

Muestras de 40 datos asimétricos. El valor crítico de Lilliefors se simula una vez con 800 muestras normales del mismo tamaño; las barras comparan sus rechazos con los de las otras pruebas.

Experimentos sugeridos:

1. Lilliefors rechaza mucho más que Kolmogorov-Smirnov aplicada con una normal fijada de antemano, porque usa la distribución nula que corresponde a estimar la media y la desviación con la misma muestra, con valores críticos menores.
2. Comparar con Shapiro-Wilk: esta suele ser algo más potente.
3. Cambiar a normal: Lilliefors rechaza cerca del 5 %, como debe.

## Ejemplo

Los tiempos de reparación de 12 equipos (2.1, 3.4, 1.2, 2.8, 0.5, 2.2, 2.9, 5.8, 1.9, 2.4, 3.1 y 7.2 horas) ($\bar{x} = 2.96$, $s = 1.86$).

1. Distancia a la normal ajustada: $D = 0.240$.
2. Valor crítico de Lilliefors al 5 % con $n = 12$: aproximadamente 0.24; el de Kolmogorov sería cerca de 0.375.
3. Por simulación con 2000 muestras normales: $p \approx 0.058$.
4. Con las tablas de Kolmogorov se habría obtenido un valor p mucho mayor y la conclusión engañosa de un buen ajuste.

:::figura[Doce datos bimodales: con tan pocos datos Lilliefors, como las demás pruebas, rechaza en menos de un tercio de las muestras.]{componente="HypothesisTestViz"}
```yaml
modo: normalidad
poblacion: bimodal
n: 12
resaltar: lilliefors
```
:::

## Propiedades

- **Nivel correcto** con parámetros estimados.
- **Valores críticos menores** que los de Kolmogorov, aproximadamente $0.886/\sqrt{n}$ al 5 % para $n$ grande.
- **Menos potente** que Shapiro-Wilk o Anderson-Darling en muchas situaciones.
- **Idea general:** la simulación de la distribución nula sirve para cualquier prueba con parámetros estimados.

:::figura[Uniforme con 80 datos: Lilliefors detecta las colas ligeras, aunque con menos potencia que Shapiro-Wilk.]{componente="HypothesisTestViz"}
```yaml
modo: normalidad
poblacion: uniforme
n: 80
resaltar: lilliefors
```
:::

## Errores comunes

- **Usar Kolmogorov-Smirnov con media y desviación estimadas.** Es la razón de ser de esta prueba.
- **Confiar en ella como única prueba de normalidad.** Conviene complementar con la gráfica cuantil-cuantil.
- **Olvidar que el valor p es aproximado** cuando se obtiene por simulación.

:::figura[Normal con 40 datos: Lilliefors rechaza alrededor del 5 %.]{componente="HypothesisTestViz"}
```yaml
modo: normalidad
poblacion: normal
n: 40
resaltar: lilliefors
```
:::

## Conexiones

Corrige la [[prueba-de-kolmogorov-smirnov]] cuando se estiman parámetros y se compara con la [[prueba-de-shapiro-wilk]] y la [[prueba-de-anderson-darling]]. Su valor crítico se obtiene por [[estimacion-de-probabilidades-por-simulacion-monte-carlo|simulación Monte Carlo]].

## Formulario

:::formula[Estadístico de Lilliefors]
$$
D = \sup_x \Big|\hat{F}_n(x) - \Phi\Big(\frac{x - \bar{x}}{s}\Big)\Big|
$$

- $D$: estadístico; $\sup_x$: supremo sobre todos los $x$; $\hat{F}_n$: distribución empírica; $\Phi$: normal estándar; $\bar{x}$, $s$: media y desviación estimadas de la muestra.
:::

:::formula[Valor crítico aproximado al 5 %]
$$
d_{0.05} \approx \frac{0.886}{\sqrt{n}}
$$

- $d_{0.05}$: valor crítico; $n$: tamaño. Vale para $n$ grande; con $n$ pequeño se usan tablas o simulación.
:::
