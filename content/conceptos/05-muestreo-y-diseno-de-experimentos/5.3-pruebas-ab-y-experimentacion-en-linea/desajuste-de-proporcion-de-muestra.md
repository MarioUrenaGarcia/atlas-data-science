---
id: desajuste-de-proporcion-de-muestra
titulo: Desajuste de proporción de muestra (SRM)
titulo_en: Sample ratio mismatch
alias:
  - SRM
  - desbalance de asignación
  - sample ratio mismatch
modulo: 5
submodulo: '5.3'
orden: 9
nivel: intermedio
prerrequisitos:
  - prueba-a-b
  - distribucion-chi-cuadrada
relaciones:
  - tipo: relacionado
    id: sesgo-de-seleccion
etiquetas:
  - calidad de datos
  - prueba chi-cuadrada
  - asignación
  - plataforma de experimentación
resumen: >
  Diferencia entre la proporción de usuarios que se planeó asignar a cada variante y la que realmente
  quedó registrada. Indica que algo pierde o duplica usuarios de forma desigual y vuelve sospechoso todo
  el resultado.
formula: '\chi^2 = \sum_{j} \frac{(n_j - N\pi_j)^2}{N\pi_j}'
visualizacion:
  componente: ABTestSimulator
  parametros:
    modo: srm
    visitasDiarias: 3000
    dias: 14
    perdida: 0.05
    selectividad: 1
    tasa: 0.08
referencias:
  - clave: kohavi
publicado: true
---

## Intuición

Una prueba A/B debía repartir a los usuarios mitad y mitad, y al final hay 51.3 % en la versión actual y 48.7 % en la nueva. Parece una diferencia menor, pero con decenas de miles de usuarios es imposible por azar. Algo hizo que se perdieran usuarios de la variante: quizá la página nueva tarda más en cargar y algunos navegadores abandonan antes de registrar la visita, o una redirección falla en cierto tipo de teléfono.

Ese **desajuste de proporción de muestra** importa porque los usuarios que se pierden no son al azar. Si los que abandonan son los menos interesados, la variante se queda con usuarios más comprometidos y su conversión sube sin que el cambio lo merezca. El resultado del experimento deja de ser una comparación entre grupos equivalentes. Por eso, antes de mirar cualquier métrica, se verifica con una prueba chi-cuadrada que la proporción observada coincide con la planeada.

## Definición

:::definicion[Desajuste de proporción de muestra]
Si el diseño asigna cada unidad a la variante $j$ con probabilidad $\pi_j$ y al final se observan $n_j$ unidades en cada variante, con $N = \sum_j n_j$, hay un **desajuste de proporción de muestra** cuando los conteos son incompatibles con las probabilidades planeadas según la prueba
$$
\chi^2 = \sum_{j} \frac{(n_j - N\pi_j)^2}{N\pi_j},
$$
que bajo una asignación correcta sigue aproximadamente una distribución chi-cuadrada con $k - 1$ grados de libertad, siendo $k$ el número de variantes.
:::

Como la prueba se aplica en todos los experimentos y un desajuste invalida el resultado, se usa un umbral estricto, típicamente $p < 0.001$. Un desajuste no dice cuál es la causa, pero sí que la comparación de métricas no es confiable hasta encontrarla.

:::nota[Qué significa cada símbolo]
- $\pi_j$: proporción planeada de unidades en la variante $j$.
- $n_j$: unidades observadas en la variante $j$; $N$: total de unidades.
- $N\pi_j$: número esperado de unidades en la variante $j$.
- $\chi^2$: estadístico de bondad de ajuste; $k$: número de variantes.
:::

## Cómo usar la visualización

La gráfica de arriba muestra la proporción acumulada de usuarios asignados a la versión actual; sin problemas oscilaría muy cerca de 50 %. La de abajo es el valor p de la prueba chi-cuadrada día con día, con el umbral de 0.001. En esta simulación, el 5 % de los usuarios asignados a la variante se pierde, y los que se pierden son sobre todo los menos activos.

Experimentos sugeridos:

- Observa que, conforme pasan los días, el valor p de la prueba de desajuste cae por debajo de 0.001 y se queda ahí.
- Revisa la proporción en A: se aleja de 50 % y se estabiliza cerca de 51 %.
- Lleva la pérdida a 0: la proporción oscila alrededor de 50 % y el valor p varía libremente.

## Ejemplo

Una prueba planeada 50/50 termina con 50500 usuarios en $A$ y 49500 en $B$.

1. Esperados: $N\pi_j = 100000 \cdot 0.5 = 50000$ en cada variante.
2. $\chi^2 = \frac{500^2}{50000} + \frac{500^2}{50000} = 5 + 5 = 10$, con 1 grado de libertad.
3. Valor p $\approx 0.0016$: sospechoso, aunque no cruza el umbral de 0.001.
4. Con 51300 contra 48700 el estadístico sería $67.6$ y el valor p, prácticamente cero: desajuste claro.
5. En una prueba pequeña, 5100 contra 4900 da $\chi^2 = 4$ y $p = 0.046$, compatible con el azar con el umbral estricto.

:::figura[Una pérdida al azar: el 5 % de los usuarios de la variante se pierde por un error técnico, sin relación con su actividad. El desajuste se detecta igual, aunque en este caso la conversión no se sesga.]{componente="ABTestSimulator"}
```yaml
modo: srm
visitasDiarias: 3000
dias: 14
perdida: 0.05
selectividad: 0
tasa: 0.08
```
:::

## Propiedades

- **Es un diagnóstico, no una métrica:** se revisa antes de interpretar resultados.
- **Su potencia crece con el tráfico:** con muchos usuarios, pérdidas de una fracción de punto porcentual se detectan.
- **Las causas típicas** son redirecciones, tiempos de carga distintos, filtros de bots, errores de registro y usuarios que cambian de dispositivo.
- **Una pérdida selectiva sesga las métricas**: si los perdidos son distintos de los que quedan, la comparación deja de ser aleatoria.

:::figura[Propiedad del sesgo por pérdida selectiva: un sitio con 20000 visitas diarias pierde el 10 % de los usuarios de la variante, sobre todo los de baja actividad. La variante muestra una conversión más alta que el control aunque sea idéntica.]{componente="ABTestSimulator"}
```yaml
modo: srm
visitasDiarias: 20000
dias: 14
perdida: 0.1
selectividad: 1
tasa: 0.08
```
:::

## Errores comunes

- **Ignorar un desajuste "pequeño"** porque la diferencia de proporciones parece insignificante.
- **Corregir el desajuste reponderando a los usuarios**: no arregla el sesgo si los perdidos son distintos de los que quedan.
- **Revisar solo la proporción total:** a veces el desajuste aparece en un segmento (un navegador, un país) y se diluye en el total.

:::figura[Error de ignorar un desajuste "pequeño": con 20000 visitas diarias durante cuatro semanas, perder solo el 1 % de los usuarios de la variante deja la proporción en A apenas por encima de 50 %, pero el valor p de la prueba de desajuste queda por debajo del umbral de 0.001.]{componente="ABTestSimulator"}
```yaml
modo: srm
visitasDiarias: 20000
dias: 28
perdida: 0.01
selectividad: 1
tasa: 0.08
```
:::

## Conexiones

El desajuste de proporción de muestra es una forma de [[sesgo-de-seleccion]] dentro de una [[prueba-a-b]]: la aleatorización funcionó, pero la muestra observada ya no es la asignada. Se detecta con una prueba de bondad de ajuste cuyo estadístico sigue una [[distribucion-chi-cuadrada]]. Se relaciona con el [[sesgo-de-no-respuesta]] de las encuestas, donde también quienes faltan pueden ser distintos de quienes se observan.

## Formulario

:::formula[Estadístico chi-cuadrada del desajuste]
$$
\chi^2 = \sum_{j=1}^{k} \frac{(n_j - N\pi_j)^2}{N\pi_j}
$$

- $\chi^2$: estadístico de bondad de ajuste.
- $n_j$: unidades observadas en la variante $j$; $N$: total de unidades; $\pi_j$: proporción planeada; $N\pi_j$: unidades esperadas.
- $k$: número de variantes; se compara con una chi-cuadrada de $k - 1$ grados de libertad.
:::

:::formula[Caso de dos variantes 50/50]
$$
\chi^2 = \frac{(n_A - n_B)^2}{n_A + n_B}
$$

- $\chi^2$: estadístico con 1 grado de libertad.
- $n_A$, $n_B$: usuarios observados en cada variante.
:::
