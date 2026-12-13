---
id: prueba-de-dunnett
titulo: Prueba de Dunnett
titulo_en: Dunnett's test
alias:
  - método de Dunnett
  - comparaciones con un control
modulo: 6
submodulo: '6.5'
orden: 13
nivel: intermedio
prerrequisitos:
  - prueba-hsd-de-tukey
etiquetas:
  - inferencia
  - comparaciones múltiples
  - grupo control
  - intervalos simultáneos
resumen: >
  Compara cada uno de varios tratamientos con un único grupo control, con un valor crítico que tiene en
  cuenta la correlación entre esas comparaciones. Es más potente que Tukey cuando solo interesan esos pares.
formula: '|\bar{x}_i - \bar{x}_0| > d_{\alpha;\,k-1,\,\nu}\;s\sqrt{\frac{2}{n}}'
visualizacion:
  componente: MultipleTestingGrid
  parametros:
    modo: simultaneos
    grupos: 4
    n: 10
    diferencia: 0
    metodo: dunnett
referencias:
  - clave: montgomery-doe
publicado: true
---

## Intuición

En muchos experimentos la pregunta no es cuáles grupos difieren entre sí, sino cuáles tratamientos superan al estándar. Con un control y 3 tratamientos hay solo 3 comparaciones de interés, no las 6 de todos los pares. Usar Tukey para las 6 sería pagar por protección que no se necesita.

Las 3 comparaciones con el control comparten la media del control, así que están correlacionadas: si el control salió bajo por azar, los tres tratamientos parecen mejores a la vez. Dunnett calcula el valor crítico exacto para el máximo de esas comparaciones correlacionadas. El resultado es menor que el de Tukey y que el de Bonferroni para las mismas 3 comparaciones.

## Definición

:::definicion[Prueba de Dunnett]
Con un grupo control $0$ y $k - 1$ tratamientos, todos de tamaño $n$, y varianza combinada $s^2$ con $\nu = k(n - 1)$ grados de libertad, el tratamiento $i$ difiere del control si
$$
|\bar{x}_i - \bar{x}_0| > d_{\alpha;\,k-1,\,\nu}\;s\sqrt{\frac{2}{n}},
$$
donde $d_{\alpha;\,k-1,\,\nu}$ cumple
$$
P\Big(\max_{1 \le i \le k-1}|T_i| \le d_{\alpha;\,k-1,\,\nu}\Big) = 1 - \alpha,\qquad T_i = \frac{\bar{X}_i - \bar{X}_0}{S\sqrt{2/n}},
$$
bajo la hipótesis de que todas las medias son iguales. Con grupos de igual tamaño, las $T_i$ tienen correlación $1/2$ entre sí.
:::

Existen versiones de una cola, para cuando solo interesa saber si los tratamientos superan al control.

:::nota[Qué significa cada símbolo]
- $\bar{x}_0$: media del control; $\bar{x}_i$: media del tratamiento $i$; $k - 1$: número de tratamientos; $n$: tamaño de cada grupo.
- $s$: desviación combinada; $\nu = k(n - 1)$: sus grados de libertad; $\alpha$: FWER deseada.
- $d_{\alpha;\,k-1,\,\nu}$: valor crítico de Dunnett; $T_i$: estadístico de la comparación $i$; $\bar{X}_i$, $S$: versiones aleatorias de las medias y la desviación.
:::

## Cómo usar la visualización

Experimentos repetidos con un control y 3 tratamientos de 10 datos, todos con la misma media. A la derecha, los 3 intervalos de Dunnett, uno por tratamiento contra el control. El valor crítico es 2.45.

Experimentos sugeridos:

1. Reproducir: los 3 intervalos cubren a la vez en cerca del 95 % de los experimentos.
2. Cambiar a "Intervalos t sin ajuste": se muestran los 6 pares y la cobertura simultánea cae.
3. Cambiar a HSD de Tukey: se muestran los 6 pares con valor crítico 2.69; para los pares con el control, Dunnett es más angosto.

## Ejemplo

Rendimiento, en porcentaje, de un catalizador estándar y 3 nuevos, con 10 lotes cada uno: control 62.0; nuevos 64.1, 66.1 y 61.2; $s = 3.5$ con $\nu = 36$.

1. Error estándar de cada diferencia: $3.5\sqrt{2/10} = 1.565$.
2. Valor crítico de Dunnett: $d_{0.05;\,3,\,36} = 2.452$; margen $2.452 \times 1.565 = 3.84$.
3. Diferencias con el control: 2.1, 4.1 y $-0.8$. Solo el segundo catalizador difiere ($4.1 > 3.84$).
4. Con Tukey el margen sería $2.693 \times 1.565 = 4.21$ y el segundo catalizador no alcanzaría significancia.

:::figura[Tratamientos con medias que crecen respecto al control: los intervalos de Dunnett que excluyen el 0 marcan los tratamientos que difieren.]{componente="MultipleTestingGrid"}
```yaml
modo: simultaneos
grupos: 4
n: 10
diferencia: 1.5
metodo: dunnett
```
:::

## Propiedades

- **Más angosta que Tukey** cuando solo interesan las comparaciones con el control: 2.45 frente a 2.69 con 4 grupos y 36 grados de libertad.
- **Más angosta que Bonferroni** para las mismas $k - 1$ comparaciones, porque aprovecha su correlación positiva.
- **Exacta bajo normalidad** con grupos de igual tamaño y varianzas iguales.
- **Conviene un control más grande:** con $n_0 \approx n\sqrt{k - 1}$ se minimiza la varianza de las comparaciones.

:::figura[Seis tratamientos contra un control: el valor crítico de Dunnett crece poco con el número de tratamientos.]{componente="MultipleTestingGrid"}
```yaml
modo: simultaneos
grupos: 7
n: 10
diferencia: 0
metodo: dunnett
```
:::

## Errores comunes

- **Usarla para comparar los tratamientos entre sí.** Solo protege las comparaciones con el control.
- **Elegir el control después de ver los datos.** El control se fija en el diseño.
- **Usar pruebas t sin ajuste contra el control.** Con 3 tratamientos, la cobertura simultánea de los intervalos sin ajuste baja a cerca de 88 %.

:::figura[Todos los pares con intervalos t sin ajuste: en muchos experimentos alguno de los 6 falla, lo que muestra por qué hace falta un ajuste.]{componente="MultipleTestingGrid"}
```yaml
modo: simultaneos
grupos: 4
n: 10
diferencia: 0
metodo: sin-ajuste
semilla: 41
```
:::

## Conexiones

Especializa la [[prueba-hsd-de-tukey]] a las comparaciones contra un control y controla la [[tasa-de-error-por-familia]]. Es habitual en el [[diseno-completamente-aleatorizado]] con un tratamiento de referencia.

## Formulario

:::formula[Regla de Dunnett]
$$
|\bar{x}_i - \bar{x}_0| > d_{\alpha;\,k-1,\,\nu}\;s\sqrt{\frac{2}{n}}
$$

- $\bar{x}_i$, $\bar{x}_0$: medias del tratamiento $i$ y del control; $d_{\alpha;\,k-1,\,\nu}$: valor crítico; $k - 1$: tratamientos; $\nu$: grados de libertad; $s$: desviación combinada; $n$: tamaño de cada grupo; $\alpha$: FWER.
:::

:::formula[Definición del valor crítico]
$$
P\Big(\max_{1 \le i \le k-1}|T_i| \le d_{\alpha;\,k-1,\,\nu}\Big) = 1 - \alpha
$$

- $T_i = (\bar{X}_i - \bar{X}_0)/(S\sqrt{2/n})$: estadístico de cada comparación con medias iguales; $k - 1$: número de comparaciones; $\alpha$: nivel.
:::

:::formula[Tamaño óptimo del control]
$$
n_0 \approx n\,\sqrt{k - 1}
$$

- $n_0$: tamaño del grupo control; $n$: tamaño de cada tratamiento; $k - 1$: número de tratamientos.
:::
